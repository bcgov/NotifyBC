import { Injectable } from '@nestjs/common';
import { HealthIndicatorService } from '@nestjs/terminus';
import Redis from 'ioredis';
import { AppConfigService } from 'src/config/app-config.service';

@Injectable()
export class RedisHealthService {
  constructor(
    private appConfigService: AppConfigService,
    private readonly healthIndicatorService: HealthIndicatorService,
  ) {}

  isHealthy(key: string) {
    return this.healthIndicatorService
      .check(key)
      .attempt(async () => {
        const redis = new Redis(this.appConfigService.get('queue.connection'));
        const msg = 'hello';
        if ((await redis.ping(msg)) !== msg) {
          throw new Error('redis error');
        }
      })
      .withFailureData({ message: 'redis error' });
  }
}
