import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { AdminOnly, NormalUser, Public } from 'src/auth/auth.decorator';
import { PaginationDto } from '../common/dtos/pagination.dto';
import { normalize } from 'path';
@AdminOnly()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // Public registration
  @Public()
  @Post('register')
  @HttpCode(201)
  async register(@Body() createUserDto: CreateUserDto) {
    return this.usersService.registerPublic(createUserDto);
  }

  // Existing admin/internal creation
  @Post()
  @HttpCode(201)
  create(@Body() createUserDto: CreateUserDto, @Req() req) {
    return this.usersService.create(createUserDto, req.user?.branchId);
  }
  @Public()
  @Get()
  async findAll(@Query() paginationDto: PaginationDto, @Req() req) {
    return await this.usersService.findAll(paginationDto, req.user.branchId);
  }
  @NormalUser()
  @Get('my-balance')
  async getMyBalance(@Req() req) {
    // Extract user ID from the token payload (req.user.sub)
    const userId = req.user.sub;
    return await this.usersService.getBalance(userId);
  }
  @Get(':name')
  async findOneByName(@Param('name') name: String, @Req() req) {
    return await this.usersService.findOneByCondition(name, req.user.name);
  }

  @Patch(':id')
  update(@Param('id') id: number, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(id, updateUserDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req) {
    return this.usersService.remove(+id, req.user.branchId);
  }
}
