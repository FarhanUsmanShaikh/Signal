import { useId } from 'react';
import { Activity, CircleDollarSign, Layers } from 'lucide-react';
import type { DashboardSummary, UsageRecord } from '../api';
import { count, money, percent } from '../format';

function Sparkline({ values }: { values: number[] }) {
  const id = useId().replace(/:/g, '');
  if (values.length < 2) return null;
  const min = Math.min(...values),
    span = Math.max(...values) - min;
  const points = values.map((v, i) => [
    (i * 118) / (values.length - 1),
    span ? 36 - (31 * (v - min)) / span : 20,
  ]);
  const line = points.map(([x, y], i) => (i ? 'L' : 'M') + x + ',' + y).join(' ');
  return (
    <svg aria-hidden="true" className="spark" viewBox="0 0 120 46">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".24" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={line + 'V46H0Z'} fill={'url(#' + id + ')'} />
      <path
        d={line}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function KpiCards({ records, summary }: { records: UsageRecord[]; summary: DashboardSummary }) {
  const daily = new Map<string, { requests: number; errors: number; cost: number }>();
  for (const r of records) {
    const item = daily.get(r.date) ?? { requests: 0, errors: 0, cost: 0 };
    item.requests += r.requests;
    item.errors += r.errors;
    item.cost += r.cost_usd;
    daily.set(r.date, item);
  }
  const days = [...daily.values()];
  const cards = [
    {
      title: 'Total requests',
      value: count(summary.total_requests),
      Icon: Layers,
      series: days.map((d) => d.requests),
      tone: 'green',
    },
    {
      title: 'Error rate',
      value: percent(summary.avg_error_rate),
      Icon: Activity,
      series: days.map((d) => (d.requests ? d.errors / d.requests : 0)),
      tone: 'orange',
    },
    {
      title: 'Total cost',
      value: money(summary.total_cost_usd),
      Icon: CircleDollarSign,
      series: days.map((d) => d.cost),
      tone: 'purple',
    },
  ];
  return (
    <section className="kpis" aria-label="Summary">
      {cards.map(({ title, value, Icon, series, tone }) => (
        <article key={title} className={'panel kpi ' + tone}>
          <h2>
            <span>
              <Icon size={17} />
            </span>
            {title}
          </h2>
          <div className="number">{value}</div>
          <Sparkline values={series} />
        </article>
      ))}
    </section>
  );
}
