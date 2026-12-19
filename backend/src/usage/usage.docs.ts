import { applyDecorators } from '@nestjs/common';
import { ApiBadRequestResponse, ApiQuery, ApiResponseSchemaHost } from '@nestjs/swagger';
import type { DashboardSummary, Period, ServiceSummary, Totals, UsageRecord } from './usage.types';

type Schema = ApiResponseSchemaHost['schema'];

// Check field names against the same contracts used by the API and dashboard.
function objectSchema<T>(properties: Record<keyof T, Schema>): Schema {
  return { type: 'object', properties, required: Object.keys(properties) };
}

const day = (example: string): Schema => ({ type: 'string', format: 'date', example });
const count = (example: number): Schema => ({ type: 'integer', minimum: 0, example });
const rate = (example: number): Schema => ({
  type: 'number',
  minimum: 0,
  maximum: 100,
  example,
  description: 'Failed requests as a percentage of requests.',
});
const latency = (example: number): Schema => ({
  type: 'number',
  minimum: 0,
  nullable: true,
  example,
  description: 'Milliseconds. Null when no reading is available.',
});
const cost = (example: number): Schema => ({
  type: 'number',
  minimum: 0,
  example,
  description: 'Cost in USD.',
});

export const usageSchema = objectSchema<UsageRecord>({
  date: day('2026-10-30'),
  service: { type: 'string', example: 'search' },
  region: { type: 'string', example: 'ap-southeast-1' },
  requests: count(276439),
  errors: count(9911),
  p95_ms: latency(1389),
  cost_usd: cost(132.04),
  error_rate: rate(3.5852),
});

const totals = {
  total_requests: count(6930654),
  total_errors: count(79002),
  avg_error_rate: rate(1.1399),
  total_cost_usd: cost(3444.49),
} satisfies Record<keyof Totals, Schema>;

function period(days: number, errorRate: number, avgP95: number) {
  return objectSchema<Period>({ days: count(days), rate: rate(errorRate), latency: latency(avgP95) });
}

const reason = 'Error rate rose from 0.69% to 2.70%. Average p95 rose from 271 ms to 1059 ms.';
const serviceSummary = objectSchema<ServiceSummary>({
  service: { type: 'string', example: 'search' },
  regions: { type: 'array', items: { type: 'string' }, example: ['ap-southeast-1'] },
  ...totals,
  avg_p95_ms: latency(455),
  comparison: {
    ...objectSchema<NonNullable<ServiceSummary['comparison']>>({
      earlier: period(23, 0.6866, 271.3),
      recent: period(7, 2.6951, 1058.7),
    }),
    nullable: true,
    description: 'Null if either period has fewer than seven distinct days or no requests.',
  },
  is_degrading: { type: 'boolean', example: true },
  degrading_reason: { type: 'string', nullable: true, example: reason },
});

export const summarySchema = objectSchema<DashboardSummary>({
  ...totals,
  services: { type: 'array', items: serviceSummary },
  alerts: { type: 'array', items: { type: 'string' }, example: ['search: ' + reason] },
  range: {
    ...objectSchema<DashboardSummary['range']>({ from: day('2026-10-01'), to: day('2026-10-30') }),
    description: 'Full dataset bounds, independent of filters.',
  },
});

export function ApiUsageFilters() {
  return applyDecorators(
    ApiQuery({
      name: 'service',
      required: false,
      type: String,
      description: 'Exact service name, ignoring case. Omit or use all for every service.',
      example: 'search',
    }),
    ApiQuery({
      name: 'from',
      required: false,
      schema: day('2026-10-01'),
      description: 'First day to include (YYYY-MM-DD).',
    }),
    ApiQuery({
      name: 'to',
      required: false,
      schema: day('2026-10-30'),
      description: 'Last day to include (YYYY-MM-DD).',
    }),
    ApiQuery({
      name: 'search',
      required: false,
      type: String,
      description:
        'Match part of a service or region, ignoring case. For example, eu-west. Combines with the other filters.',
    }),
    ApiBadRequestResponse({
      description: 'Invalid date, reversed date range or repeated filter.',
      schema: {
        type: 'object',
        required: ['statusCode', 'message', 'error'],
        properties: {
          statusCode: { type: 'integer', example: 400 },
          message: { type: 'string', example: 'Choose a valid date range in YYYY-MM-DD format.' },
          error: { type: 'string', example: 'Bad Request' },
        },
      },
    }),
  );
}
