import { PhoneModule } from '@faker-js/faker/.';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPhoneNumber,
  IsString,
} from 'class-validator';
import { IsNull } from 'typeorm';

export class CreateAddressDto {
  @IsNotEmpty()
  @IsString()
  street: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  postalCode?: string;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsString()
  @IsPhoneNumber('EG')
  phone?: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;
}
