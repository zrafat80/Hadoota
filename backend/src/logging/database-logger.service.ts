import { Inject, Injectable, LoggerService } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Log } from './log.entity';

@Injectable()
export class DatabaseLoggerService implements LoggerService {
  constructor(
    @Inject('LOG_REPOSITORY')
    private readonly logRepository: Repository<Log>,
  ) {}

  /**
   * Helper to format terminal output
   */
  private printToConsole(log: Log) {
    const idTag = `\x1b[36m[ID: ${log.correlationId || 'N/A'}]\x1b[0m`;
    const methodTag = `\x1b[33m${log.method || 'SYS'}\x1b[0m`;
    const endpoint = log.endpoint || '';
    
    if (log.level === 'error') {
      console.error(
        `\x1b[31m[ERROR]\x1b[0m ${idTag} ${methodTag} ${endpoint} -> ${log.errorMessage}`,
      );
      if (log.trace) {
        // Print only the first two lines of the stack trace to keep console clean
        const shortTrace = log.trace.split('\n').slice(0, 2).join('\n');
        console.error(`\x1b[90m${shortTrace}\x1b[0m`);
      }
    } else {
      console.log(
        `\x1b[32m[LOG]\x1b[0m   ${idTag} ${methodTag} ${endpoint}`,
      );
    }
  }

  async log(log: Log) {
    log.level = 'log';
    this.printToConsole(log);
    await this.logRepository.save(log);
  }

  async error(log: Log) {
    log.level = 'error';
    this.printToConsole(log);
    await this.logRepository.save(log);
  }

  async warn(log: Log) {
    log.level = 'warn';
    console.warn(`\x1b[33m[WARN]\x1b[0m [ID: ${log.correlationId}] ${log.action}`);
    await this.logRepository.save(log);
  }

  async debug(log: Log) {
    log.level = 'debug';
    // Debug logs usually only go to console in dev mode
    if (process.env.NODE_ENV !== 'production') {
       console.debug(`\x1b[34m[DEBUG]\x1b[0m ${log.action}`);
    }
    await this.logRepository.save(log);
  }

  async verbose(log: Log) {
    log.level = 'verbose';
    await this.logRepository.save(log);
  }

  /**
   * Retrieve logs for the Admin Dashboard
   */
  async getLogs(userId?: number): Promise<Log[]> {
    const queryBuilder = this.logRepository.createQueryBuilder('log');
    
    if (userId) {
      queryBuilder.where('log.userId = :userId', { userId });
    }

    return await queryBuilder
      .orderBy('log.timestamp', 'DESC')
      .take(100) // Limit to last 100 for performance
      .getMany();
  }
}