import { Inject, Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { faker } from '@faker-js/faker';

import { Address } from '../entities/address.entity';
import { Branch } from '../../branches/entities/branch.entity';
import { Role } from '../../roles/entities/role.entity';
import { Permission } from '../../permissions/entities/permission.entity';
import { User } from '../../users/entities/user.entity';
import { Category } from '../../categories/entities/category.entity';
import { Unit } from '../../units/entities/unit.entity';
import { Currency } from '../../currency/entities/currency.entity';
import { Client } from '../../clients/entities/client.entity';
import { Status } from '../../status/entities/status.entity';
import { Product } from '../../products/entities/product.entity';
import { Variation } from '../../variation/entities/variation.entity';
import { VariationOption } from '../../variation_option/entities/variation_option.entity';
import { ProductItem } from '../../product_item/entities/product_item.entity';
import { Coupon } from '../../coupon/entities/coupon.entity';
import { Order } from '../../order/entities/order.entity';
import { OrderItem } from '../../order/entities/order_item.entity';
import { Return } from '../../return/entities/return.entity';
import { ReturnItem } from '../../return/entities/return_item.entity';
import { Notification } from '../../notifications/entities/notification.entity';

@Injectable()
export class SeederService {
  constructor(
    @Inject('ADDRESS_REPOSITORY')
    private addressRepository: Repository<Address>,

    @Inject('BRANCH_REPOSITORY')
    private branchRepository: Repository<Branch>,

    @Inject('ROLE_REPOSITORY')
    private roleRepository: Repository<Role>,

    @Inject('PERMISSION_REPOSITORY')
    private permissionRepository: Repository<Permission>,

    @Inject('USER_REPOSITORY')
    private userRepository: Repository<User>,

    @Inject('CATEGORY_REPOSITORY')
    private categoryRepository: Repository<Category>,

    @Inject('UNIT_REPOSITORY')
    private unitRepository: Repository<Unit>,

    @Inject('CURRENCY_REPOSITORY')
    private currencyRepository: Repository<Currency>,

    @Inject('CLIENT_REPOSITORY')
    private clientRepository: Repository<Client>,

    @Inject('STATUS_REPOSITORY')
    private statusRepository: Repository<Status>,

    @Inject('PRODUCT_REPOSITORY')
    private productRepository: Repository<Product>,

    @Inject('VARIATION_REPOSITORY')
    private variationRepository: Repository<Variation>,

    @Inject('VARIATION_OPTION_REPOSITORY')
    private variationOptionRepository: Repository<VariationOption>,

    @Inject('PRODUCT_ITEM_REPOSITORY')
    private productItemRepository: Repository<ProductItem>,

    @Inject('COUPON_REPOSITORY')
    private couponRepository: Repository<Coupon>,

    @Inject('ORDER_REPOSITORY')
    private orderRepository: Repository<Order>,

    @Inject('ORDER_ITEM_REPOSITORY')
    private orderItemRepository: Repository<OrderItem>,

    @Inject('RETURN_REPOSITORY')
    private returnRepository: Repository<Return>,

    @Inject('RETURN_ITEM_REPOSITORY')
    private returnItemRepository: Repository<ReturnItem>,

    @Inject('NOTIFICATION_REPOSITORY')
    private notificationRepository: Repository<Notification>,
  ) {}

  async translateIntoArabic(text: string) {
    return text; // simplified to avoid API calls during seeding
  }

  async seedDatabase(): Promise<void> {
    console.log('Starting database seeding...');

    const addresses = await this.addressRepository.save(
      Array.from({ length: 20 }).map(() => ({
        street: faker.location.streetAddress(),
        city: faker.location.city(),
        state: faker.location.state(),
        country: faker.location.country(),
        zipCode: faker.location.zipCode(),
        longitude: faker.location.longitude(),
        latitude: faker.location.latitude(),
      })),
    );

    const branches = await this.branchRepository.save(
      Array.from({ length: 5 }).map(() => ({
        name: faker.company.name(),
        description: faker.company.catchPhrase(),
        phone: faker.phone.number(),
        isActive: true,
        address: faker.helpers.arrayElement(addresses),
      })),
    );

    const currencies = await this.currencyRepository.save([
      { name: 'Egyptian Pound', symbol: 'EGP' },
      { name: 'US Dollar', symbol: '$' },
    ]);

    const units = await this.unitRepository.save([
      { name: 'Piece', description: 'Single item', isActive: true },
      { name: 'Box', description: 'Boxed items', isActive: true },
    ]);

    const users = await this.userRepository.save(
      Array.from({ length: 10 }).map(() => ({
        username: faker.internet.username(),
        email: faker.internet.email(),
        password: '123456',
        name: faker.person.fullName(),
        phone: faker.phone.number(),
        isActive: true,
        isBlocked: false,
        branch: faker.helpers.arrayElement(branches),
      })),
    );

    const categories = await this.categoryRepository.save(
      Array.from({ length: 5 }).map(() => ({
        name: faker.commerce.department(),
        description: faker.commerce.productDescription(),
        branch: faker.helpers.arrayElement(branches),
      })),
    );

    const products = await this.productRepository.save(
      Array.from({ length: 20 }).map(() => ({
        name: faker.commerce.productName(),
        brand: faker.company.name(),
        isActive: true,
        branch: faker.helpers.arrayElement(branches),
        category: faker.helpers.arrayElement(categories),
        unit: faker.helpers.arrayElement(units),
        currency: faker.helpers.arrayElement(currencies),
      })),
    );

    const productItems = await this.productItemRepository.save(
      products.map((product) => ({
        barcode: faker.string.numeric(12),
        price: faker.number.float({ min: 10, max: 500 }),
        totalNumberOfValid: 0,
        totalNumberOfDamaged: 0,
        name: product.name,
        mainPhoto: faker.image.url(),
        product,
      })),
    );

    const coupons = await this.couponRepository.save(
      Array.from({ length: 3 }).map(() => ({
        name: 'Discount',
        code: faker.string.alphanumeric(6).toUpperCase(),
        startDate: new Date(),
        endDate: faker.date.future(),
        discountPercentage: 10,
        maxAllowed: 100,
        currentUsage: 0,
        numberOfUsageTimePerUser: 1,
        minInvoiceTotal: 100,
        isActive: true,
      })),
    );

    console.log('Seeding completed successfully!');
  }
}
