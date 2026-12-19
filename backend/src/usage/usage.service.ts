import { BadRequestException, Injectable } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanData, errorRate, validDate } from './data-cleaner';
import { DashboardSummary, Filters, Period, ServiceSummary, Totals, UsageRecord } from './usage.types';

export function totals(rows: UsageRecord[]): Totals {
  let requests = 0,
    errors = 0,
    cents = 0;
  for (const row of rows) {
    requests += row.requests;
    errors += row.errors;
    cents += Math.round(row.cost_usd * 100);
  }
  return {
    total_requests: requests,
    total_errors: errors,
    avg_error_rate: errorRate(errors, requests),
    total_cost_usd: cents / 100,
  };
}

function meanLatency(rows: UsageRecord[]) {
  const values = rows.flatMap((r) => (r.p95_ms === null ? [] : [r.p95_ms]));
  return values.length ? Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(1)) : null;
}

function period(rows: UsageRecord[]): Period | null {
  const days = new Set(rows.map((r) => r.date)).size;
  const { total_requests, avg_error_rate } = totals(rows);
  if (days < 7 || !total_requests) return null;
  return { days, rate: avg_error_rate, latency: meanLatency(rows) };
}

// Use the same calendar boundary for all services, even if one has missing dates.
export function summarizeService(
  service: string,
  rows: UsageRecord[],
  lastDate: string,
): ServiceSummary {
  const start = new Date(Date.parse(lastDate) - 6 * 86400000).toISOString().slice(0, 10);
  const earlier = period(rows.filter((r) => r.date < start));
  const recent = period(rows.filter((r) => r.date >= start));
  const comparison = earlier && recent ? { earlier, recent } : null;
  const reasons: string[] = [];
  if (earlier && recent) {
    if (recent.rate > 1 && recent.rate > 2 * earlier.rate) {
      reasons.push(
        'Error rate rose from ' + earlier.rate.toFixed(2) + '% to ' + recent.rate.toFixed(2) + '%',
      );
    }
    if (earlier.latency !== null && recent.latency !== null && recent.latency > 2 * earlier.latency) {
      reasons.push(
        'Average p95 rose from ' +
          Math.round(earlier.latency) +
          ' ms to ' +
          Math.round(recent.latency) +
          ' ms',
      );
    }
  }
  return {
    service,
    ...totals(rows),
    regions: [...new Set(rows.map((r) => r.region))],
    avg_p95_ms: meanLatency(rows),
    comparison,
    is_degrading: reasons.length > 0,
    degrading_reason: reasons.length ? reasons.join('. ') + '.' : null,
  };
}

@Injectable()
export class UsageService {
  private readonly records = cleanData(
    JSON.parse(readFileSync(join(__dirname, '..', 'service-usage.json'), 'utf8')),
  );

  getRecords(filters: Filters): UsageRecord[] {
    for (const value of [filters.service, filters.search, filters.from, filters.to]) {
      if (value !== undefined && typeof value !== 'string') {
        throw new BadRequestException('Use each filter only once.');
      }
    }
    const { from, to } = filters;
    if ((from && !validDate(from)) || (to && !validDate(to)) || (from && to && from > to)) {
      throw new BadRequestException('Choose a valid date range in YYYY-MM-DD format.');
    }
    const service = filters.service?.trim().toLowerCase();
    const q = filters.search?.trim().toLowerCase();
    return this.records.filter(
      (r) =>
        (!service || service === 'all' || r.service === service) &&
        (!from || r.date >= from) &&
        (!to || r.date <= to) &&
        (!q || r.service.includes(q) || r.region.includes(q)),
    );
  }

  getSummary(filters: Filters): DashboardSummary {
    const rows = this.getRecords(filters);
    const range = { from: this.records[0].date, to: this.records[this.records.length - 1].date };
    const last = rows.length ? rows[rows.length - 1].date : range.to;
    const groups = new Map<string, UsageRecord[]>();
    for (const row of rows) {
      if (!groups.has(row.service)) groups.set(row.service, []);
      groups.get(row.service)!.push(row);
    }
    const services = Array.from(groups, ([name, group]) => summarizeService(name, group, last)).sort(
      (a, b) => b.total_requests - a.total_requests,
    );
    const alerts = services
      .filter((s) => s.is_degrading)
      .map((s) => s.service + ': ' + s.degrading_reason);
    return { ...totals(rows), services, alerts, range };
  }

  getServices(): string[] {
    return [...new Set(this.records.map((r) => r.service))].sort();
  }
}
