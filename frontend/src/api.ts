import type { DashboardSummary, Filters, UsageRecord } from '../../backend/src/usage/usage.types';
export type {
  DashboardSummary,
  Filters,
  UsageRecord,
  ServiceSummary,
} from '../../backend/src/usage/usage.types';

async function get<T>(path: string, signal: AbortSignal): Promise<T> {
  const result = await fetch('/api/' + path, { signal });
  if (!result.ok) throw new Error('Could not load the dashboard.');
  return result.json();
}

export function fetchServices(signal: AbortSignal) {
  return get<string[]>('services', signal);
}

export async function fetchDashboard(filters: Filters, signal: AbortSignal) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    if (value && !(name === 'service' && value === 'all')) params.set(name, value);
  }
  const [records, summary] = await Promise.all([
    get<UsageRecord[]>('usage?' + params, signal),
    get<DashboardSummary>('summary?' + params, signal),
  ]);
  return { records, summary };
}
