import { Module } from '@nestjs/common';
import { DatabaseModule } from 'src/common/database.module';
import { cartProviders } from './cart.providers';
import { cartItemProviders } from './cart-item.providers';
import { CartService } from './cart.service';
import { CartController } from './cart.controller';
import { ProductItemModule } from 'src/product_item/product_item.module';
import { productItemProviders } from 'src/product_item/product_item.providers';

@Module({
  imports: [DatabaseModule, ProductItemModule],
  controllers: [CartController],
  providers: [...cartProviders, ...cartItemProviders, CartService, ...productItemProviders],
})
export class CartModule {}
