import { IsNotEmpty, IsNumber } from 'class-validator';

export class CreateReturnItemDto {
  @IsNotEmpty()
  @IsNumber()
  orderItemId: number;

  @IsNotEmpty()
  @IsNumber()
  quantity: number;
}
