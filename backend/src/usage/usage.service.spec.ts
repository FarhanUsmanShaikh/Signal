import { BadRequestException } from '@nestjs/common';
import { cleanData } from './data-cleaner';
import { summarizeService, totals, UsageService } from './usage.service';
import { RawUsageRecord } from './usage.types';

const service = new UsageService();
const sample: RawUsageRecord = {
  date: '2026-10-01',
  service: 'demo',
  region: 'us-east-1',
  requests: 1000,
  errors: 5,
  p95_ms: 100,
  cost_usd: 1,
};

describe('supplied dataset', () => {
  it('preserves all 240 service-days and removes only the exact duplicate', () => {
    const rows = service.getRecords({});
    expect(rows).toHaveLength(240);
    expect(service.getServices()).toHaveLength(8);
    for (const name of service.getServices()) {
      const dates = service.getRecords({ service: name }).map((r) => r.date);
      expect(new Set(dates).size).toBe(30);
    }
    expect(totals(rows)).toEqual({
      total_requests: 44817354,
      total_errors: 168255,
      avg_error_rate: 0.3754,
      total_cost_usd: 16990.56,
    });
  });
  it('retains both readings on the conflicting date with the documented gateway inference', () => {
    const rows = service.getRecords({ from: '2026-10-19', to: '2026-10-19' });
    expect(rows.find((r) => r.service === 'payments-api')?.requests).toBe(95398);
    expect(rows.find((r) => r.service === 'web-gateway')?.requests).toBe(588035);
  });
  it('identifies search alone and uses the right dates and weighted rates', () => {
    const summary = service.getSummary({});
    expect(summary.alerts).toHaveLength(1);
    expect(summary.services.filter((s) => s.is_degrading)).toMatchObject([
      {
        service: 'search',
        comparison: {
          earlier: { days: 23, rate: 0.6866, latency: 271.3 },
          recent: { days: 7, rate: 2.6951, latency: 1058.7 },
        },
      },
    ]);
  });
  it('uses inclusive dates and applies region search to the same records as the summary', () => {
    const filters = { search: ' EU-WEST-1 ', from: '2026-10-14', to: '2026-10-21' };
    const rows = service.getRecords(filters);
    expect(rows).toHaveLength(8);
    expect(service.getSummary(filters)).toMatchObject({
      ...totals(rows),
      services: [{ service: 'reports' }],
    });
  });
  it('supports intersecting filters and empty data', () => {
    expect(service.getSummary({ service: 'SEARCH', search: 'eu-west' })).toMatchObject({
      total_requests: 0,
      avg_error_rate: 0,
      services: [],
      alerts: [],
    });
  });
  it.each([{ to: '2026-02-30' }, { from: 'yesterday' }, { from: '2026-10-09', to: '2026-10-08' }])(
    'rejects invalid dates %j',
    (filters) => {
      expect(() => service.getRecords(filters)).toThrow(BadRequestException);
    },
  );
});

describe('quality and thresholds', () => {
  const days = (recent: Partial<RawUsageRecord>, earlier: Partial<RawUsageRecord> = {}) =>
    cleanData(
      Array.from({ length: 14 }, (_, i) => ({
        ...sample,
        date: '2026-10-' + String(i + 1).padStart(2, '0'),
        ...(i < 7 ? earlier : recent),
      })),
    );
  const assess = (rows: ReturnType<typeof days>) => summarizeService('demo', rows, '2026-10-14');
  it('rejects an unknown conflict instead of dropping or relabeling it', () => {
    expect(() => cleanData([sample, { ...sample, requests: 1500 }])).toThrow(/Conflicting/);
  });
  it('rejects impossible error counts', () => {
    expect(() => cleanData([{ ...sample, errors: 1001 }])).toThrow(/Invalid/);
  });
  it('requires strictly more than double and above 1% for errors', () => {
    expect(assess(days({ errors: 10, p95_ms: 200 })).is_degrading).toBe(false);
    expect(assess(days({ errors: 10 }, { errors: 0 })).is_degrading).toBe(false);
    expect(assess(days({ errors: 11 }, { errors: 0 })).is_degrading).toBe(true);
  });
  it('can detect a latency-only spike', () => {
    expect(assess(days({ p95_ms: 201 })).degrading_reason).toMatch(/p95/);
  });
  it('excludes missing latency readings', () => {
    expect(assess(days({ p95_ms: null })).avg_p95_ms).toBe(100);
    expect(assess(days({ p95_ms: null }, { p95_ms: null })).avg_p95_ms).toBeNull();
  });
  it('does not use multiple regions to fill a missing calendar day', () => {
    const rows = days({ errors: 25 });
    rows.pop();
    rows.push({ ...rows[12], region: 'eu-west-1' });
    expect(assess(rows).comparison).toBeNull();
  });
  it('does not label a short or zero-traffic baseline healthy', () => {
    expect(assess(days({}).slice(1)).comparison).toBeNull();
    expect(assess(days({}, { requests: 0, errors: 0 })).comparison).toBeNull();
  });
});
