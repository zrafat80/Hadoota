import {
  Column,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Address } from '../../common/entities/address.entity';

@Entity('branches')
export class Branch {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 255, nullable: false, unique: true })
  name: string;

  // Arabic name
  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
    default: 'اسم الفرع',
  })
  nameAr: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  // Arabic description
  @Column({ type: 'text', nullable: true })
  descriptionAr: string;

  @Column({ type: 'varchar', nullable: true, unique: true })
  phone: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @DeleteDateColumn()
  deletedAt: Date;

  @Column({ nullable: true })
  addressId: number;

  @ManyToOne(() => Address, { cascade: true })
  @JoinColumn({ name: 'addressId' })
  address: Address;

  @OneToMany(() => User, (user) => user.branch)
  users: User[];
}
