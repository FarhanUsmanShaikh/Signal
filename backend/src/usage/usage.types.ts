export interface RawUsageRecord {
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  p95_ms: number | null;
  cost_usd: number;
}

export interface UsageRecord extends RawUsageRecord {
  error_rate: number;
}

export interface Filters {
  service?: string;
  from?: string;
  to?: string;
  search?: string;
}

export interface Totals {
  total_requests: number;
  total_errors: number;
  avg_error_rate: number;
  total_cost_usd: number;
}

export interface Period {
  days: number;
  rate: number;
  latency: number | null;
}

export interface ServiceSummary extends Totals {
  service: string;
  regions: string[];
  avg_p95_ms: number | null;
  comparison: { earlier: Period; recent: Period } | null;
  is_degrading: boolean;
  degrading_reason: string | null;
}

export interface DashboardSummary extends Totals {
  services: ServiceSummary[];
  alerts: string[];
  range: { from: string; to: string };
}
