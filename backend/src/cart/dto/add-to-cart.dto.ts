import { IsNotEmpty, IsNumber } from "class-validator";

export class AddToCartDto {
  @IsNumber()
  @IsNotEmpty()
  
  productItemId: number;
  
  @IsNumber()
  @IsNotEmpty()
  
  quantity: number;
}
