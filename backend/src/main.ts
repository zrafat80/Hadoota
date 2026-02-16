import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { QueryFailedErrorFilter } from './common/filters/query-failed-error.filter';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { SuccessInterceptor } from './common/interceptors/success.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // ✅ FIXED CORS (browser-safe)
  app.enableCors({
    origin: [
      'http://localhost:3000',
      'http://localhost:5173',
      'http://localhost:3001',
    ],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  app.setGlobalPrefix('api/v1');

  // ✅ Swagger
  const config = new DocumentBuilder()
    .setTitle('ERP backend API')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        in: 'header',
      },
      'JWT-auth',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);

  // Apply JWT to all endpoints except auth
  Object.keys(document.paths).forEach((path) => {
    Object.keys(document.paths[path]).forEach((method) => {
      if (!path.includes('/auth/login') && !path.includes('/auth/register')) {
        document.paths[path][method].security = [{ 'JWT-auth': [] }];
      }
    });
  });

  SwaggerModule.setup('api/v1/docs/swagger', app, document);

  // ✅ Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  // ✅ Filters
  app.useGlobalFilters(new QueryFailedErrorFilter());

  // ✅ Interceptors
  app.useGlobalInterceptors(new SuccessInterceptor());

  await app.listen(process.env.PORT ?? 3000);
}

bootstrap();
