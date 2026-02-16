import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  DeleteDateColumn,
} from 'typeorm';
import { Exclude, Expose } from 'class-transformer';
import { Branch } from '../../branches/entities/branch.entity'; // Assuming you have a Branch entity

@Entity()
export class Category {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  name: string;

  // Arabic name
  @Column()
  nameAr: string;

  @Column({ nullable: true })
  description: string;

  // Arabic description
  @Column({ type: 'text', nullable: true })
  descriptionAr: string;

  @DeleteDateColumn()
  deletedAt: Date;

  @Column()
  branchId: number; // Directly store the branchId in Category

  @ManyToOne(() => Branch)
  @JoinColumn({ name: 'branchId' }) // Link to Branch entity using branchId
  branch: Branch; // Establish the foreign key relationship with Branch
}
