import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { ConfigModule } from '@nestjs/config';
import { MailerModule } from '@nestjs-modules/mailer';
import { APP_FILTER, APP_GUARD } from '@nestjs/core'; // Added APP_FILTER

// Controllers & Services
import { AppController } from './app.controller';
import { AppService } from './app.service';

// Common & Core
import { DatabaseModule } from './common/database.module';
import { SeederModule } from './common/seeder.module';
import { CorrelationMiddleware } from './common/middleware/correlation.middleware';
import { RequestContextService } from './common/context/request-context.service';
import { AuthGuard } from './auth/auth.guard';
import { HttpExceptionFilter } from './common/filters/http-exception.filter'; // Imported your catch-all filter

// Modules
import { UsersModule } from './users/users.module';
import { ClientsModule } from './clients/clients.module';
import { AuthModule } from './auth/auth.module';
import { RolesModule } from './roles/roles.module';
import { BranchesModule } from './branches/branches.module';
import { ProductsModule } from './products/products.module';
import { CategoriesModule } from './categories/categories.module';
import { ProductItemModule } from './product_item/product_item.module';
import { UnitsModule } from './units/units.module';
import { CurrencyModule } from './currency/currency.module';
import { StatusModule } from './status/status.module';
import { VariationModule } from './variation/variation.module';
import { VariationOptionModule } from './variation_option/variation_option.module';
import { OrderModule } from './order/order.module';
import { CouponModule } from './coupon/coupon.module';
import { ReturnModule } from './return/return.module';
import { LoggingModule } from './logging/logging.module';
import { NotificationsModule } from './notifications/notifications.module';

import { CartModule } from './cart/cart.module';
import { AddressModule } from './address/address.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ConfigModule.forRoot({ isGlobal: true }),
    MailerModule.forRoot({
      transport: {
        host: process.env.MAIL_HOST,
        port: 587,
        secure: false,
        auth: {
          user: process.env.MAIL_USER,
          pass: process.env.MAIL_APP_PASSWORD,
        },
      },
      defaults: {
        from: '"Hadoota" <zrafat80@gmail.com>',
      },
    }),
    DatabaseModule,
    SeederModule,

    // App modules

    UsersModule,
    ClientsModule,
    AuthModule,
    RolesModule,
    BranchesModule,
    ProductsModule,
    CategoriesModule,
    ProductItemModule,

    UnitsModule,
    CurrencyModule,

    StatusModule,
    VariationModule,
    VariationOptionModule,
    OrderModule,
    CouponModule,
    ReturnModule,
    LoggingModule,
    NotificationsModule,

    CartModule,
    AddressModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    RequestContextService, // Provides the AsyncLocalStorage context
    {
      provide: APP_GUARD,
      useClass: AuthGuard,
    },
    {
      provide: APP_FILTER, // Registers the Global Filter with Dependency Injection
      useClass: HttpExceptionFilter,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(CorrelationMiddleware)
      .forRoutes({ path: '*', method: RequestMethod.ALL });
  }
}
