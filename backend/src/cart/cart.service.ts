import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Cart } from './entities/cart.entity';
import { CartItem } from './entities/cart-item.entity';
import { ProductItem } from 'src/product_item/entities/product_item.entity';
import { AddToCartDto } from './dto/add-to-cart.dto';

@Injectable()
export class CartService {
  constructor(
    @Inject('CART_REPOSITORY')
    private cartRepo: Repository<Cart>,

    @Inject('CART_ITEM_REPOSITORY')
    private cartItemRepo: Repository<CartItem>,

    @Inject('PRODUCT_ITEM_REPOSITORY')
    private productItemRepo: Repository<ProductItem>,
  ) {}

  async getOrCreateCart(userId: number) {
    let cart = await this.cartRepo.findOne({
      where: { userId, isActive: true },
    });

    if (!cart) {
      cart = this.cartRepo.create({
        user: { id: userId } as any, // ✅ THIS IS THE FIX
        userId, // (optional but safe)
      });

      cart = await this.cartRepo.save(cart);
    }

    return cart;
  }

  async addToCart(userId: number, dto: AddToCartDto) {
    const cart = await this.getOrCreateCart(userId);

    const productItem = await this.productItemRepo.findOne({
      where: { id: dto.productItemId },
    });

    if (!productItem) {
      throw new NotFoundException('Product item not found');
    }

    let item = await this.cartItemRepo.findOne({
      where: {
        cartId: cart.id,
        productItemId: dto.productItemId,
      },
    });

    if (item) {
      item.quantity += dto.quantity;
    } else {
      item = this.cartItemRepo.create({
        cartId: cart.id,
        productItemId: dto.productItemId,
        quantity: dto.quantity,
      });
    }

    return this.cartItemRepo.save(item);
  }

  async updateItem(itemId: number, quantity: number) {
    if (quantity <= 0) {
      return this.cartItemRepo.delete(itemId);
    }

    return this.cartItemRepo.update(itemId, { quantity });
  }

  async removeItem(itemId: number) {
    return this.cartItemRepo.delete(itemId);
  }

  async getCart(userId: number) {
    const cart = await this.cartRepo.findOne({
      where: { userId, isActive: true },
      relations: ['items', 'items.productItem'],
    });

    if (!cart) return null;

    const total = cart.items.reduce(
      (sum, item) => sum + item.productItem.price * item.quantity,
      0,
    );

    return {
      ...cart,
      total,
    };
  }

  async clearCart(userId: number) {
    const cart = await this.getOrCreateCart(userId);
    await this.cartItemRepo.delete({ cartId: cart.id });
  }
}
