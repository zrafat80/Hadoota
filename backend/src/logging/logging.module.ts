import { Global, Module } from '@nestjs/common';
import { DatabaseLoggerService } from './database-logger.service';
import { logRepositoryProvider } from './log.repository';
import { DatabaseModule } from '../common/database.module';
import { LogsController } from './logs.controller';
import { RequestContextService } from '../common/context/request-context.service'; // Import
@Global()
@Module({
  imports: [DatabaseModule],
  providers: [
    DatabaseLoggerService, 
    logRepositoryProvider, 
    RequestContextService // Add here
  ],
  controllers: [LogsController],
  exports: [DatabaseLoggerService, RequestContextService], // Export if used elsewhere
})
export class LoggingModule {}