import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { CreateReturnItemDto } from './create-return-item.dto';

export class CreateReturnDto {
  @IsNotEmpty()
  orderId: number;

  @IsArray()
  items: CreateReturnItemDto[];

  @IsOptional()
  @IsString()
  reason?: string;
}
