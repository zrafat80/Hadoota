import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { In, Repository } from 'typeorm';
import { Order } from './entities/order.entity';
import { Client } from 'src/clients/entities/client.entity';
import { Branch } from '../branches/entities/branch.entity';
import { User } from '../users/entities/user.entity';
import { Currency } from '../currency/entities/currency.entity';
import { OrderItem } from './entities/order_item.entity';
import { ProductItem } from 'src/product_item/entities/product_item.entity';
import { Status } from 'src/status/entities/status.entity';
import { Coupon } from 'src/coupon/entities/coupon.entity';
import { PaginatedResult, PaginationDto } from '../common/dtos/pagination.dto';
import { BaseService } from 'src/common/services/base.service';
import { Address } from 'src/common/entities/address.entity';
import { ORDER_CONSTANTS, ORDER_MESSAGES } from './orders.constants';

@Injectable()
export class OrderService extends BaseService<Order> {
  constructor(
    @Inject('ORDER_REPOSITORY')
    private orderRepo: Repository<Order>,
    @Inject('BRANCH_REPOSITORY')
    private branchRepo: Repository<Branch>,
    @Inject('USER_REPOSITORY')
    private userRepo: Repository<User>,
    @Inject('CLIENT_REPOSITORY')
    private clientRepo: Repository<Client>,
    @Inject('COUPON_REPOSITORY')
    private couponRepo: Repository<Coupon>,
    @Inject('CURRENCY_REPOSITORY')
    private currencyRepo: Repository<Currency>,
    @Inject('ORDER_ITEM_REPOSITORY')
    private orderItemRepo: Repository<OrderItem>,
    @Inject('PRODUCT_ITEM_REPOSITORY')
    private productItemRepo: Repository<ProductItem>,
    @Inject('STATUS_REPOSITORY')
    private statusRepo: Repository<Status>,
    @Inject('ADDRESS_REPOSITORY')
    private addressRepo: Repository<Address>,
  ) {
    super(orderRepo);
  }

  // 1. Create Order
  async create(
    createOrderDto: CreateOrderDto,
    tokenPayload: { sub: number; branchId: number },
  ) {
    const itemMap = new Map<number, number>();
    for (const item of createOrderDto.items) {
      itemMap.set(
        item.productItemId,
        (itemMap.get(item.productItemId) || 0) + item.numberOfItems,
      );
    }
    const uniqueProductIds = Array.from(itemMap.keys());

    const [user, branch, address, currency, status, coupon, products] =
      await Promise.all([
        this.userRepo.findOneBy({ id: tokenPayload.sub }),
        this.branchRepo.findOneBy({ id: tokenPayload.branchId }),
        this.addressRepo.findOne({
          where: { id: createOrderDto.addressId },
          relations: ['user'],
        }),
        this.currencyRepo.findOneBy({ id: createOrderDto.currencyId }),
        this.statusRepo.findOneBy({ name: ORDER_CONSTANTS.STATUS.PENDING }),
        createOrderDto.couponId
          ? this.couponRepo.findOneBy({ id: createOrderDto.couponId })
          : Promise.resolve(null),
        this.productItemRepo.findBy({ id: In(uniqueProductIds) }),
      ]);

    if (!user) throw new NotFoundException(ORDER_MESSAGES.ERROR.USER_NOT_FOUND);
    if (!branch)
      throw new NotFoundException(ORDER_MESSAGES.ERROR.BRANCH_NOT_FOUND);
    if (!currency)
      throw new NotFoundException(ORDER_MESSAGES.ERROR.CURRENCY_NOT_FOUND);
    if (!address || address.user.id !== user.id)
      throw new ForbiddenException(ORDER_MESSAGES.ERROR.ADDRESS_ERROR);
    if (createOrderDto.couponId && (!coupon || !coupon.isActive))
      throw new ConflictException(ORDER_MESSAGES.ERROR.COUPON_ERROR);
    if (products.length !== uniqueProductIds.length)
      throw new ConflictException(ORDER_MESSAGES.ERROR.PRODUCTS_MISSING);

    const orderItems: OrderItem[] = [];
    const productUpdates: ProductItem[] = [];
    const productEntityMap = new Map(products.map((p) => [p.id, p]));

    for (const [pId, qty] of itemMap.entries()) {
      const productItem = productEntityMap.get(pId);
      if (productItem.quantity < qty) {
        throw new ConflictException(
          ORDER_MESSAGES.ERROR.STOCK_ERROR(productItem.name),
        );
      }

      productItem.quantity -= qty;
      productUpdates.push(productItem);

      const orderItem = this.orderItemRepo.create({
        productItem,
        numberOfItems: qty,
        unitPrice: productItem.price,
        name: productItem.name,
        totalPrice: productItem.price * qty,
      });
      orderItems.push(orderItem);
    }

    const newOrder = new Order();
    newOrder.user = user;
    newOrder.branch = branch;
    newOrder.status = status;
    newOrder.currency = currency;
    newOrder.deliveryAddress = address;
    newOrder.coupon = coupon;
    newOrder.date = createOrderDto.date || new Date();
    newOrder.items = orderItems;

    await this.orderRepo.manager.transaction(async (em) => {
      await em.save(Order, newOrder);
      await em.save(User, user);
      orderItems.forEach((oi) => (oi.order = newOrder));
      await em.save(OrderItem, orderItems);
      await em.save(ProductItem, productUpdates);
    });

    return {
      id: newOrder.id,
      totalPrice: newOrder.totalPrice,
      balanceUsed: newOrder.balanceUsed,
      remainingWalletBalance: user.balance,
      items: orderItems.map((i) => ({ name: i.name, qty: i.numberOfItems })),
    };
  }

  // 2. Cancel Order
  async cancelOrder(id: number, userBranchId: number) {
    const order = await this.orderRepo.findOne({
      where: { id, branchId: userBranchId },
      relations: ['items', 'status', 'user', 'items.productItem'],
    });

    if (!order)
      throw new NotFoundException(ORDER_MESSAGES.ERROR.ORDER_NOT_FOUND);
    if (order.status.name !== ORDER_CONSTANTS.STATUS.PENDING)
      throw new ConflictException(ORDER_MESSAGES.ERROR.CANNOT_CANCEL);

    order.status = await this.statusRepo.findOneBy({
      name: ORDER_CONSTANTS.STATUS.CANCELLED,
    });

    await this.orderRepo.manager.transaction(async (em) => {
      for (const orderItem of order.items) {
        orderItem.productItem.quantity += orderItem.numberOfItems;
        await em.save(ProductItem, orderItem.productItem);
      }
      if (order.balanceUsed > 0 && order.user) {
        order.user.balance += order.balanceUsed;
        await em.save(User, order.user);
      }
      await em.save(Order, order);
    });

    return order;
  }

  // 3. Find All (Paginated)
  async findAll(
    paginationDto: PaginationDto,
    branchId: number,
  ): Promise<PaginatedResult> {
    return await super.findAll(paginationDto, branchId);
  }

  // 4. Find All By User (RESTORED)
  async findAllByUser(userId: number, relations?: string[]) {
    return this.orderRepo.find({
      where: { userId },
      relations,
      order: { id: 'DESC' },
    });
  }

  // 5. Find One (Admin or Owner)
  async findOneForUserOrAdmin(
    orderId: number,
    user: { sub: number; branchId: number; roleIds: number[] },
  ) {
    const isAdmin = user.roleIds?.includes(ORDER_CONSTANTS.ADMIN_ROLE_ID);

    const query = this.orderRepo
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.items', 'items')
      .leftJoinAndSelect('items.productItem', 'productItem')
      .leftJoinAndSelect('order.deliveryAddress', 'address')
      .where('order.id = :orderId', { orderId })
      .andWhere('order.branchId = :branchId', { branchId: user.branchId });

    if (!isAdmin)
      query.andWhere('order.userId = :userId', { userId: user.sub });

    query.select([
      'order.id',
      'order.totalPrice',
      'order.balanceUsed',
      'order.date',
      'items.id',
      'items.name',
      'items.numberOfItems',
      'items.unitPrice',
      'items.totalPrice',
      'items.productItemId',
      'productItem.id',
      'productItem.name',
      'productItem.nameAr',
      'productItem.productId',
      'productItem.mainPhoto',
      'productItem.price',
      'productItem.quantity',
      'address.id',
      'address.street',
      'address.city',
      'address.phone',
      'address.country',
    ]);

    const order = await query.getOne();
    if (!order)
      throw new NotFoundException(ORDER_MESSAGES.ERROR.ORDER_NOT_FOUND);
    return order;
  }

  // 6. Remove Order
  async remove(id: number, userBranchId: number) {
    const order = await this.orderRepo.findOne({
      where: { id, branchId: userBranchId },
      relations: ['items', 'status'],
    });
    if (!order)
      throw new NotFoundException(ORDER_MESSAGES.ERROR.ORDER_NOT_FOUND);

    const closableStatuses = [
      ORDER_CONSTANTS.STATUS.COMPLETED,
      ORDER_CONSTANTS.STATUS.CANCELLED,
    ] as string[];
    if (!closableStatuses.includes(order.status.name)) {
      throw new ConflictException(ORDER_MESSAGES.ERROR.DELETE_CLOSED_ONLY);
    }

    await this.orderRepo.manager.transaction(async (em) => {
      for (const item of order.items) await em.softRemove(OrderItem, item);
      await em.softRemove(Order, order);
    });
    return order;
  }

  // 7. Update Status
  async updateOrderStatus(
    orderId: number,
    newStatusName: string,
    branchId: number,
  ) {
    const order = await this.orderRepo.findOne({
      where: { id: orderId, branchId },
      relations: ['status'],
    });
    if (!order)
      throw new NotFoundException(ORDER_MESSAGES.ERROR.ORDER_NOT_FOUND);

    const closedStatuses = [
      ORDER_CONSTANTS.STATUS.COMPLETED,
      ORDER_CONSTANTS.STATUS.CANCELLED,
    ] as string[];
    if (closedStatuses.includes(order.status.name))
      throw new ConflictException(ORDER_MESSAGES.ERROR.ORDER_CLOSED);

    const newStatus = await this.statusRepo.findOneBy({ name: newStatusName });
    order.status = newStatus;
    return this.orderRepo.save(order);
  }
}
