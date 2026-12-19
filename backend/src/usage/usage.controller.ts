import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiUsageFilters, summarySchema, usageSchema } from './usage.docs';
import { UsageService } from './usage.service';
import type { Filters } from './usage.types';

@ApiTags('Service health')
@Controller('api')
export class UsageController {
  constructor(private readonly usageService: UsageService) {}

  @Get('services')
  @ApiOperation({ summary: 'List available services' })
  @ApiOkResponse({
    description: 'Unique service names in alphabetical order.',
    schema: {
      type: 'array',
      items: { type: 'string' },
      example: [
        'auth-api',
        'ledger',
        'media-resize',
        'notifications',
        'payments-api',
        'reports',
        'search',
        'web-gateway',
      ],
    },
  })
  getServices() {
    return this.usageService.getServices();
  }

  @Get('usage')
  @ApiOperation({
    summary: 'Explore daily service readings',
    description:
      'Results are sorted by date. To reproduce the example, select search and set both dates to 2026-10-30.',
  })
  @ApiUsageFilters()
  @ApiOkResponse({
    description: 'Cleaned readings, or an empty list if nothing matches.',
    schema: { type: 'array', items: usageSchema },
  })
  getUsage(@Query() filters: Filters) {
    return this.usageService.getRecords(filters);
  }

  @Get('summary')
  @ApiOperation({
    summary: 'Get totals, service comparisons and alerts',
    description:
      'Compare the last seven days in view with earlier days. A warning means the error rate more than doubled and exceeded 1%, or average daily P95 more than doubled. The example covers search for the full month of available data.',
  })
  @ApiUsageFilters()
  @ApiOkResponse({ description: 'Totals and alerts for the selected records.', schema: summarySchema })
  getSummary(@Query() filters: Filters) {
    return this.usageService.getSummary(filters);
  }
}
