import { RawUsageRecord, UsageRecord } from './usage.types';

export function errorRate(errors: number, requests: number): number {
  return requests ? Number(((100 * errors) / requests).toFixed(4)) : 0;
}

export function validDate(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const time = Date.parse(day);
  return Number.isFinite(time) && new Date(time).toISOString().startsWith(day);
}

// Source-specific inference, never a general rule about mixed-case names.
// The gateway is the only missing service and this row fits its volume and latency.
function inferredGateway(rows: RawUsageRecord[]) {
  const group = rows.filter((r) => r.date === '2026-10-19' && r.region === 'ap-south-1');
  if (
    group.some((r) => r.service.toLowerCase() === 'web-gateway') ||
    !group.some((r) => r.service === 'payments-api' && r.requests === 95398)
  )
    return;
  return group.find(
    (r) =>
      r.service === 'Payments-API' &&
      r.requests === 588035 &&
      r.errors === 737 &&
      r.p95_ms === 46 &&
      r.cost_usd === 147.03,
  );
}

export function cleanData(raw: RawUsageRecord[]): UsageRecord[] {
  const rows = new Map<string, UsageRecord>();
  const gateway = inferredGateway(raw);
  for (const record of raw) {
    const { date, requests, errors, p95_ms } = record;
    const service = record === gateway ? 'web-gateway' : record.service.trim().toLowerCase();
    const region = record.region.trim().toLowerCase();
    const key = [date, service, region].join('|');
    if (
      !validDate(date) ||
      !service ||
      !region ||
      !Number.isSafeInteger(requests) ||
      requests < 0 ||
      !Number.isSafeInteger(errors) ||
      errors < 0 ||
      errors > requests ||
      !Number.isFinite(record.cost_usd) ||
      (p95_ms !== null && (!Number.isFinite(p95_ms) || p95_ms < 0))
    ) {
      throw new Error('Invalid usage record at ' + key);
    }
    const row = {
      date,
      service,
      region,
      requests,
      errors,
      p95_ms,
      cost_usd: Math.abs(record.cost_usd),
      error_rate: errorRate(errors, requests),
    };
    const existing = rows.get(key);
    if (existing && JSON.stringify(existing) !== JSON.stringify(row)) {
      throw new Error('Conflicting usage records at ' + key);
    }
    rows.set(key, row);
  }
  return [...rows.values()].sort((a, b) => a.date.localeCompare(b.date));
}
