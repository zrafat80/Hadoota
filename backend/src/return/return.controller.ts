import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  ParseIntPipe,
} from '@nestjs/common';
import { ReturnService } from './return.service';
import { CreateReturnDto } from './dto/create-return.dto';
import { UpdateReturnStatusDto } from './dto/update-return-status.dto';
import { AdminOnly, NormalUser } from 'src/auth/auth.decorator';

@AdminOnly()
@Controller('returns')
export class ReturnController {
  constructor(private readonly returnService: ReturnService) {}

  // 1. POST /returns - Create a new return
  @NormalUser()
  @Post()
  create(@Body() dto: CreateReturnDto, @Req() req) {
    return this.returnService.create(dto, req.user.sub, req.user.branchId);
  }

  // 2. GET /returns - Get all returns (Admin/Branch)
  @Get()
  findAll(@Req() req) {
    return this.returnService.findAll(req.user.branchId);
  }

  // 3. GET /returns/me - Get returns for the current logged-in user
  // This must be above any /:id routes to prevent "me" being treated as an ID
  @NormalUser()
  @Get('me')
  findMyReturns(@Req() req) {
    return this.returnService.findAllByUser(req.user.sub);
  }
  @AdminOnly()
  @NormalUser()
  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number, @Req() req) {
    return this.returnService.findOne(id, req.user.branchId);
  }

  // 4. PATCH /returns/:id/status - Update the status of a specific return
  @Patch(':id/status')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateReturnStatusDto,
    @Req() req,
  ) {
    return this.returnService.updateStatus(id, dto.status, req.user.branchId);
  }
}
