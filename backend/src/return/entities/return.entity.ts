import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Order } from 'src/order/entities/order.entity';
import { ReturnItem } from './return_item.entity';
import { Status } from 'src/status/entities/status.entity';
import { User } from 'src/users/entities/user.entity';

@Entity()
export class Return {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn()
  date: Date;

  @Column({ nullable: true })
  reason: string;

  // ----------------

  @Column()
  orderId: number;

  @ManyToOne(() => Order, (order) => order.returns)
  @JoinColumn({ name: 'orderId' })
  order: Order;

  // ----------------

  @Column()
  statusId: number;

  @ManyToOne(() => Status, { nullable: false })
  @JoinColumn({ name: 'statusId' })
  status: Status;

  // ----------------

  @Column()
  userId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  // ----------------

  @OneToMany(() => ReturnItem, (item) => item.return, {
    cascade: true,
  })
  items: ReturnItem[];
}
