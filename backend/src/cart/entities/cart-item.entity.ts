import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  Column,
  CreateDateColumn,
} from 'typeorm';
import { Cart } from './cart.entity';
import { ProductItem } from 'src/product_item/entities/product_item.entity';

@Entity('cart_items')
export class CartItem {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Cart, (cart) => cart.items, {
    onDelete: 'CASCADE',
  })
  cart: Cart;

  @Column()
  cartId: number;

  @ManyToOne(() => ProductItem)
  productItem: ProductItem;

  @Column()
  productItemId: number;

  @Column()
  quantity: number;

  @CreateDateColumn()
  createdAt: Date;
}
