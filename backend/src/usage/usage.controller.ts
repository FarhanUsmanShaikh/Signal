import { Controller, Get, Query } from '@nestjs/common';
import { UsageService } from './usage.service';
import { Filters } from './usage.types';

@Controller('api')
export class UsageController {
  constructor(private readonly usageService: UsageService) {}

  @Get('services')
  getServices() {
    return this.usageService.getServices();
  }

  @Get('usage')
  getUsage(@Query() filters: Filters) {
    return this.usageService.getRecords(filters);
  }

  @Get('summary')
  getSummary(@Query() filters: Filters) {
    return this.usageService.getSummary(filters);
  }
}
