import { Module } from '@nestjs/common';
import { DatabaseModule } from 'src/common/database.module';
import { ReturnService } from './return.service';
import { ReturnController } from './return.controller';
import { returnProviders } from './return.providers';
import { returnItemProviders } from './return_item.providers';
import { orderProviders } from 'src/order/order.providers';
import { orderItemProviders } from 'src/order/order_item.providers';
import { productItemProviders } from 'src/product_item/product_item.providers';
import { statusProviders } from 'src/status/status.providers';
import { userProviders } from 'src/users/users.providers';

@Module({
  imports: [DatabaseModule],
  controllers: [ReturnController],
  providers: [
    ReturnService,
    ...returnProviders,
    ...returnItemProviders,
    ...orderProviders,
    ...orderItemProviders,
    ...productItemProviders,
    ...statusProviders,
    ...userProviders
  ],
})
export class ReturnModule {}
