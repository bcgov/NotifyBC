import { Injectable } from '@nestjs/common';
import { HealthIndicatorService } from '@nestjs/terminus';
import { ConfigurationsService } from '../configurations/configurations.service';

@Injectable()
export class ConfigHealthService {
  constructor(
    readonly configurationsService: ConfigurationsService,
    private readonly healthIndicatorService: HealthIndicatorService,
  ) {}

  async isHealthy(key: string) {
    const count = (await this.configurationsService.count()).count;
    const indicator = this.healthIndicatorService.check(key);
    return count >= 2
      ? indicator.up({ count })
      : indicator.down({ count, message: 'config item count error' });
  }
}
