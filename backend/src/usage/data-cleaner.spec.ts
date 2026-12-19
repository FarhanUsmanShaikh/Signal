import { cleanData } from './data-cleaner';
import { RawUsageRecord } from './usage.types';

const base: RawUsageRecord = {
  date: '2026-10-01',
  service: 'auth-api',
  region: 'ap-south-1',
  requests: 100000,
  errors: 500,
  p95_ms: 100,
  cost_usd: 50,
};

describe('cleanData', () => {
  it('removes duplicate rows with the same date/service/region', () => {
    const input: RawUsageRecord[] = [base, { ...base }, { ...base }];
    const result = cleanData(input);
    expect(result).toHaveLength(1);
  });

  it('converts negative cost_usd to its absolute value', () => {
    const input: RawUsageRecord[] = [{ ...base, cost_usd: -130.28 }];
    const result = cleanData(input);
    expect(result[0].cost_usd).toBe(130.28);
  });

  it('keeps p95_ms as null without throwing', () => {
    const input: RawUsageRecord[] = [{ ...base, p95_ms: null }];
    const result = cleanData(input);
    expect(result[0].p95_ms).toBeNull();
  });

  it('normalises service names to lowercase', () => {
    const input: RawUsageRecord[] = [{ ...base, service: 'Payments-API' }];
    const result = cleanData(input);
    expect(result[0].service).toBe('payments-api');
  });

  it('calculates error_rate correctly', () => {
    const input: RawUsageRecord[] = [{ ...base, requests: 100000, errors: 1000 }];
    const result = cleanData(input);
    expect(result[0].error_rate).toBe(1.0);
  });

  it('sorts records by date ascending', () => {
    const input: RawUsageRecord[] = [
      { ...base, date: '2026-10-05', service: 'ledger' },
      { ...base, date: '2026-10-03', service: 'search' },
      { ...base, date: '2026-10-01', service: 'auth-api' },
    ];
    const result = cleanData(input);
    expect(result.map((r) => r.date)).toEqual(['2026-10-01', '2026-10-03', '2026-10-05']);
  });

  it('handles zero requests without dividing by zero', () => {
    const input: RawUsageRecord[] = [{ ...base, requests: 0, errors: 0 }];
    const result = cleanData(input);
    expect(result[0].error_rate).toBe(0);
  });
});
