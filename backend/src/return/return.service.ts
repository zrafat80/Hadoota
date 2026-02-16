import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Repository } from 'typeorm';
import { Return } from './entities/return.entity';
import { ReturnItem } from './entities/return_item.entity';
import { CreateReturnDto } from './dto/create-return.dto';
import { Order } from 'src/order/entities/order.entity';
import { OrderItem } from 'src/order/entities/order_item.entity';
import { ProductItem } from 'src/product_item/entities/product_item.entity';
import { Status } from 'src/status/entities/status.entity';
import { User } from 'src/users/entities/user.entity';
import { RETURN_CONSTANTS, RETURN_MESSAGES } from './return.constants';

@Injectable()
export class ReturnService {
  constructor(
    @Inject('RETURN_REPOSITORY')
    private returnRepo: Repository<Return>,

    @Inject('RETURN_ITEM_REPOSITORY')
    private returnItemRepo: Repository<ReturnItem>,

    @Inject('ORDER_REPOSITORY')
    private orderRepo: Repository<Order>,

    @Inject('ORDER_ITEM_REPOSITORY')
    private orderItemRepo: Repository<OrderItem>,

    @Inject('PRODUCT_ITEM_REPOSITORY')
    private productItemRepo: Repository<ProductItem>,

    @Inject('STATUS_REPOSITORY')
    private statusRepo: Repository<Status>,

    @Inject('USER_REPOSITORY')
    private userRepo: Repository<User>,
  ) {}

  // ================= CREATE RETURN =================
  async create(dto: CreateReturnDto, userId: number, branchId: number) {
    const order = await this.orderRepo.findOne({
      where: { id: dto.orderId, branchId },
      relations: ['items', 'status'],
    });

    if (!order) throw new NotFoundException(RETURN_MESSAGES.ERROR.ORDER_NOT_FOUND);

    if (order.status.name !== RETURN_CONSTANTS.STATUS.ORDER_COMPLETED) {
      throw new ConflictException(RETURN_MESSAGES.ERROR.ONLY_COMPLETED_ORDER);
    }

    const status = await this.statusRepo.findOneBy({
      name: RETURN_CONSTANTS.STATUS.REQUESTED,
    });

    const newReturn = this.returnRepo.create({
      order,
      userId,
      reason: dto.reason,
      status,
    });

    const items: ReturnItem[] = [];

    for (const i of dto.items) {
      const orderItem = order.items.find((oi) => oi.id === i.orderItemId);

      if (!orderItem) {
        throw new ConflictException(RETURN_MESSAGES.ERROR.NOT_BELONG_TO_ORDER);
      }

      const openReturnItem = await this.returnItemRepo
        .createQueryBuilder('ri')
        .innerJoin('ri.return', 'r')
        .innerJoin('r.status', 's')
        .where('ri.orderItemId = :orderItemId', {
          orderItemId: orderItem.id,
        })
        .andWhere('s.name IN (:...statuses)', {
          statuses: [
            RETURN_CONSTANTS.STATUS.REQUESTED,
            RETURN_CONSTANTS.STATUS.APPROVED,
          ],
        })
        .getOne();

      if (openReturnItem) {
        throw new ConflictException(RETURN_MESSAGES.ERROR.ACTIVE_REQUEST_EXISTS);
      }

      const remaining = orderItem.numberOfItems - orderItem.numberOfReturned;

      if (i.quantity > remaining) {
        throw new ConflictException(RETURN_MESSAGES.ERROR.QTY_EXCEEDS);
      }

      items.push(
        this.returnItemRepo.create({
          orderItem,
          quantity: i.quantity,
        }),
      );
    }

    newReturn.items = items;
    return this.returnRepo.save(newReturn);
  }

  // ================= UPDATE RETURN STATUS =================
  async updateStatus(
    returnId: number,
    newStatusName: string,
    branchId: number,
  ) {
    const ret = await this.returnRepo.findOne({
      where: { id: returnId },
      relations: [
        'status',
        'items',
        'items.orderItem',
        'items.orderItem.productItem',
        'order',
        'order.coupon',
      ],
    });

    if (!ret) throw new NotFoundException(RETURN_MESSAGES.ERROR.RETURN_NOT_FOUND);

    if (ret.order.branchId !== branchId) {
      throw new ConflictException(RETURN_MESSAGES.ERROR.UNAUTHORIZED);
    }

    const current = ret.status.name;

    const transitions: Record<string, string[]> = {
      [RETURN_CONSTANTS.STATUS.REQUESTED]: [
        RETURN_CONSTANTS.STATUS.APPROVED,
        RETURN_CONSTANTS.STATUS.REJECTED,
      ],
      [RETURN_CONSTANTS.STATUS.APPROVED]: [
        RETURN_CONSTANTS.STATUS.COMPLETED,
      ],
    };

    if (!transitions[current]?.includes(newStatusName as string)) {
      throw new ConflictException(
        RETURN_MESSAGES.ERROR.INVALID_TRANSITION(current, newStatusName),
      );
    }

    const newStatus = await this.statusRepo.findOneBy({
      name: newStatusName,
    });

    await this.returnRepo.manager.transaction(async (em) => {
      if (newStatusName === RETURN_CONSTANTS.STATUS.COMPLETED) {
        const discountFactor = ret.order.coupon
          ? 1 - ret.order.coupon.discountPercentage / 100
          : 1;

        let totalRefundAmount = 0;

        for (const item of ret.items) {
          const orderItem = item.orderItem;

          orderItem.numberOfReturned += item.quantity;

          const productItem = orderItem.productItem;
          productItem.quantity += item.quantity;

          totalRefundAmount +=
            item.quantity * orderItem.unitPrice * discountFactor;

          await em.save(orderItem);
          await em.save(productItem);
        }

        const user = await em.findOne(User, { where: { id: ret.userId } });
        if (user) {
          user.balance += totalRefundAmount;
          await em.save(User, user);
        }
      }

      ret.status = newStatus;
      await em.save(Return, ret);
    });

    return ret;
  }

  async findAll(branchId?: number) {
    return this.returnRepo.find({
      relations: [
        'items',
        'items.orderItem',
        'items.orderItem.productItem',
        'order',
        'status',
      ],
      order: { id: 'DESC' },
    });
  }

  async findAllByUser(userId: number) {
    return this.returnRepo.find({
      where: { userId },
      relations: [
        'items',
        'items.orderItem',
        'items.orderItem.productItem',
        'order',
        'status',
      ],
      order: { id: 'DESC' },
    });
  }

  async findOne(id: number, branchId: number) {
    const query = this.returnRepo
      .createQueryBuilder('return')
      .leftJoinAndSelect('return.status', 'status')
      .leftJoinAndSelect('return.items', 'items')
      .leftJoinAndSelect('items.orderItem', 'orderItem')
      .leftJoinAndSelect('orderItem.productItem', 'productItem')
      .leftJoinAndSelect('return.order', 'order')
      .where('return.id = :id', { id });

    query.select([
      'return.id',
      'return.date',
      'return.reason',
      'return.orderId',
      'status.id',
      'status.name',
      'status.nameAr',
      'items.id',
      'items.quantity',
      'orderItem.id',
      'orderItem.name',
      'orderItem.unitPrice',
      'orderItem.totalPrice',
      'productItem.id',
      'productItem.productId',
      'productItem.name',
      'productItem.mainPhoto',
      'productItem.price',
      'order.id',
      'order.totalPrice',
      'order.date',
    ]);

    const result = await query.getOne();

    if (!result) {
      throw new NotFoundException(`Return with ID ${id} not found`);
    }

    return result;
  }
}