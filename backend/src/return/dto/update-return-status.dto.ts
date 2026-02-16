import { IsIn, IsString } from 'class-validator';

export class UpdateReturnStatusDto {
  @IsString()
  @IsIn([
    'return_approved',
    'return_rejected',
    'return_completed',
  ])
  status: string;
}
