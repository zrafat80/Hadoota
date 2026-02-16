import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { AdminOnly, NormalUser } from 'src/auth/auth.decorator';
@NormalUser()
@AdminOnly()
@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  getCart(@Req() req) {
    return this.cartService.getCart(req.user.id);
  }

  @Post('add')
  addToCart(@Body() addToCartDto: AddToCartDto, @Req() req) {
    return this.cartService.addToCart(req.user.id, addToCartDto);
  }

  @Patch('item/:id')
  updateItem(@Param('id') id: string, @Body() dto: UpdateCartItemDto) {
    return this.cartService.updateItem(+id, dto.quantity);
  }

  @Delete('item/:id')
  removeItem(@Param('id') id: string) {
    return this.cartService.removeItem(+id);
  }

  @Delete('clear')
  clearCart(@Req() req) {
    return this.cartService.clearCart(req.user.id);
  }
}
