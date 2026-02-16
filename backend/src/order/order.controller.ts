import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseInterceptors,
} from '@nestjs/common';
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { PdfService } from 'src/common/pdf/pdf.service';
import { Response } from 'express';
import { LoggingInterceptor } from 'src/logging/logging.interceptor';
import { PaginationDto } from '../common/dtos/pagination.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { AdminOnly, NormalUser, Public } from 'src/auth/auth.decorator';

@AdminOnly()
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly orderService: OrderService,
    private readonly pdfService: PdfService,
  ) {}

  // 1. POST /orders - Create a new order
  @NormalUser()
  @Post()
  @UseInterceptors(LoggingInterceptor)
  create(@Body() createOrderDto: CreateOrderDto, @Req() req) {
    return this.orderService.create(createOrderDto, req.user);
  }

  // 2. GET /orders - Get all orders (Admin)
  @Get()
  async findAll(@Query() paginationDto: PaginationDto, @Req() req) {
    return await this.orderService.findAll(paginationDto, req.user.branchId);
  }

  // 3. GET /orders/me - Get current user's orders
  // Reordered: Static paths must come BEFORE dynamic /:id paths
  @Get('me')
  @NormalUser()
  findMyOrders(@Req() req) {
    return this.orderService.findAllByUser(req.user.sub, [
      'items',
      'items.productItem',
      'status',
    ]);
  }

  // 4. GET /orders/:id - Get specific order details
  @AdminOnly()
  @NormalUser()
  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number, @Req() req) {
    return this.orderService.findOneForUserOrAdmin(id, req.user)
  }

  // 5. PATCH /orders/:id/status - Update order status (Admin)
  @Patch(':id/status')
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOrderStatusDto,
    @Req() req,
  ) {
    return this.orderService.updateOrderStatus(
      id,
      dto.status,
      req.user.branchId,
    );
  }

  // 6. PATCH /orders/:id/cancel - Specific action on a resource
  @NormalUser()
  @Patch(':id/cancel')
  @UseInterceptors(LoggingInterceptor)
  cancelOrder(@Param('id', ParseIntPipe) id: number, @Req() req) {
    return this.orderService.cancelOrder(id, req.user.branchId);
  }

  // 7. GET /orders/:id/pdf - Get specific representation (PDF)
  @Get(':id/pdf')
  async generateOrderPdf(
    @Param('id', ParseIntPipe) id: number,
    @Req() req,
    @Res() res: Response,
  ) {
    try {
      const orderData = await this.orderService.findOne(id, req.user.branchId);
      const pdfBuffer = await this.pdfService.generatePdf('order', orderData);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="order-${id}.pdf"`,
      );
      res.end(pdfBuffer);
    } catch (error) {
      throw new HttpException(error.message, error.status || 500);
    }
  }

  // 8. DELETE /orders/:id - Remove an order
  @Delete(':id')
  @UseInterceptors(LoggingInterceptor)
  remove(@Param('id', ParseIntPipe) id: number, @Req() req) {
    return this.orderService.remove(id, req.user.branchId);
  }
}
