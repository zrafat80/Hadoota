import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Return } from './return.entity';
import { OrderItem } from 'src/order/entities/order_item.entity';

@Entity()
export class ReturnItem {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  quantity: number;

  // ----------------

  @Column()
  returnId: number;

  @ManyToOne(() => Return, (ret) => ret.items)
  @JoinColumn({ name: 'returnId' })
  return: Return;

  // ----------------

  @Column()
  orderItemId: number;

  @ManyToOne(() => OrderItem, { eager: true })
  @JoinColumn({ name: 'orderItemId' })
  orderItem: OrderItem;
}
