import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AddressController } from './address.controller';
import { AddressService } from './address.service';
import { Address } from '../common/entities/address.entity';
import { User } from '../users/entities/user.entity';
import { addressProviders } from './address.providers';  // Import the providers
import { userProviders } from 'src/users/users.providers';
import { orderProviders } from 'src/order/order.providers';
import { DatabaseModule } from 'src/common/database.module';
 
@Module({
  imports: [DatabaseModule], // ← make sure DatabaseModule provides DATA_SOURCE
  controllers: [AddressController],
  providers: [AddressService, ...addressProviders],
})
export class AddressModule {}
