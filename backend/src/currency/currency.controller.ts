import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrencyService } from './currency.service';
import { CreateCurrencyDto } from './dto/create-currency.dto';
import { UpdateCurrencyDto } from './dto/update-currency.dto';
import { PaginationDto } from '../common/dtos/pagination.dto';
import { AdminOnly, NormalUser } from 'src/auth/auth.decorator';
@AdminOnly()
@Controller('currencies')
export class CurrenciesController {
  constructor(private readonly currencyService: CurrencyService) {}

  @Post('/')
  create(@Body() createCurrencyDto: CreateCurrencyDto) {
    return this.currencyService.create(createCurrencyDto);
  }
  @NormalUser()
  @Get('/')
  async findAll(@Query() paginationDto: PaginationDto) {
    return await this.currencyService.findAll(paginationDto);
  }
  @NormalUser()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.currencyService.findOne(+id);
  }
  
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateCurrencyDto: UpdateCurrencyDto,
  ) {
    return this.currencyService.update(+id, updateCurrencyDto);
  }

  @Delete('/delete/:id')
  remove(@Param('id') id: string) {
    return this.currencyService.remove(+id);
  }
}
