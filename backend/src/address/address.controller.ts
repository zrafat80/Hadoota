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
import { AddressService } from './address.service';
import { CreateAddressDto } from '../common/dtos/create-address.dto';
import { UpdateAddressDto } from '../common/dtos/update-address.dto';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { AdminOnly, NormalUser } from 'src/auth/auth.decorator';
@NormalUser()
@AdminOnly()
@Controller('addresses')
export class AddressController {
  constructor(private readonly addressService: AddressService) {}

  @Post('create')
  create(@Req() req, @Body() dto: CreateAddressDto) {
    return this.addressService.create(req.user.sub, dto);
  }

  @Get('all/:userId')
  getAll(@Param('userId') userId: number) {
    return this.addressService.findAll(userId);
  }

  @Get(':id')
  @UseGuards(AuthGuard)
  findOne(@Param('id') id: number) {
    return this.addressService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(AuthGuard)
  update(@Param('id') id: number, @Body() updateAddressDto: UpdateAddressDto) {
    return this.addressService.update(id, updateAddressDto);
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  remove(@Param('id') id: number) {
    return this.addressService.remove(id);
  }
}
