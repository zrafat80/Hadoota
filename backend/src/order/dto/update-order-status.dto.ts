import { IsIn, IsString } from 'class-validator';

export class UpdateOrderStatusDto {
  @IsString()
  @IsIn(['order_shipped', 'order_completed'])
  status: string;
}
