// src/orders/entities/order.entity.ts

import {
  BeforeInsert,
  BeforeUpdate,
  Column,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Branch } from '../../branches/entities/branch.entity';
import { User } from 'src/users/entities/user.entity';
import { Coupon } from 'src/coupon/entities/coupon.entity';
import { Currency } from 'src/currency/entities/currency.entity';
import { OrderItem } from 'src/order/entities/order_item.entity';
import { Status } from 'src/status/entities/status.entity';
import { Return } from 'src/return/entities/return.entity';
import { Address } from 'src/common/entities/address.entity';
import { ORDER_CONSTANTS } from '../orders.constants';

@Entity()
export class Order {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  date: Date;

  @Column({ type: 'float', default: 0.0 })
  totalPrice: number = 0;

  @Column({ type: 'float', default: 0.0 })
  balanceUsed: number = 0;

  @DeleteDateColumn()
  deletedAt: Date;

  @Column()
  branchId: number;

  @ManyToOne(() => Branch)
  @JoinColumn({ name: 'branchId' })
  branch: Branch;

  @Column()
  userId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  statusId: number;

  @ManyToOne(() => Status, (status) => status.orders)
  @JoinColumn({ name: 'statusId' })
  status: Status;

  @Column({ nullable: true })
  couponId: number;

  @ManyToOne(() => Coupon)
  @JoinColumn({ name: 'couponId' })
  coupon: Coupon;

  @Column()
  currencyId: number;

  @ManyToOne(() => Currency)
  @JoinColumn({ name: 'currencyId' })
  currency: Currency;

  @Column({ nullable: true })
  deliveryAddressId: number;

  @ManyToOne(() => Address)
  @JoinColumn({ name: 'deliveryAddressId' })
  deliveryAddress: Address;

  @OneToMany(() => OrderItem, (orderItem) => orderItem.order)
  items: OrderItem[];

  @OneToMany(() => Return, (ret: Return) => ret.order)
  returns: Return[];

  @BeforeInsert()
  @BeforeUpdate()
  calculateTotalPrice() {
    // PROTECTION: If items aren't loaded, don't touch the price (prevents resetting to 0)
    if (!this.items || this.items.length === 0) return;

    const subtotal = this.items.reduce((total, item) => {
      return total + (item.unitPrice || 0) * item.numberOfItems;
    }, 0);

    let amountAfterCoupon = subtotal;
    if (this.coupon) {
      const discount = (subtotal * this.coupon.discountPercentage) / ORDER_CONSTANTS.FINANCE.PERCENTAGE_DIVISOR;
      amountAfterCoupon = Math.max(ORDER_CONSTANTS.FINANCE.MIN_PRICE, subtotal - discount);
    }

    if (this.user && this.user.balance > 0) {
      this.balanceUsed = Math.min(this.user.balance, amountAfterCoupon);
      this.totalPrice = amountAfterCoupon - this.balanceUsed;
      this.user.balance -= this.balanceUsed;
    } else {
      this.balanceUsed = 0;
      this.totalPrice = amountAfterCoupon;
    }
  }
}