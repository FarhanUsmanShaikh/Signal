import { useState } from 'react';
import {
  LineChart,
  Line,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
  ReferenceArea,
} from 'recharts';
import type { UsageRecord, ServiceSummary } from '../api';
import { dateLabel, identity, percent, latency, count } from '../format';

const metrics = { error_rate: 'Error rate', p95_ms: 'P95 latency', requests: 'Requests' };
type Metric = keyof typeof metrics;

export function TrendChart({
  records,
  services,
  inspect,
}: {
  records: UsageRecord[];
  services: ServiceSummary[];
  inspect: (name: string) => void;
}) {
  const [metric, setMetric] = useState<Metric>('error_rate');
  const [hover, setHover] = useState('');
  const grouped = new Map<string, Record<string, number | null>>();
  for (const r of records) {
    if (!grouped.has(r.date)) grouped.set(r.date, {});
    grouped.get(r.date)![r.service] = r[metric];
  }
  const data = Array.from(grouped, ([date, values]) => ({ date, ...values }));
  const values = records.flatMap((r) => r[metric] ?? []);
  // Use four evenly spaced intervals with a little headroom above the peak.
  const peak = Math.max(0, ...values) || 1;
  const scale = 10 ** Math.floor(Math.log10(peak / 4));
  const step = Math.ceil((peak * 1.04) / (4 * scale)) * scale;
  const ticks = [0, 1, 2, 3, 4].map((i) => Number((i * step).toPrecision(5)));
  const alert = services.find((s) => s.is_degrading);
  const format = (n: number) =>
    metric === 'requests' ? count(n) : metric === 'p95_ms' ? latency(n) : percent(n);
  const unit = (n: number) =>
    metric === 'requests'
      ? Intl.NumberFormat('en-US', { notation: 'compact' }).format(n)
      : Number(n.toFixed(2)) + (metric === 'error_rate' ? '%' : ' ms');
  return (
    <section className="panel trends" aria-label="Service trends">
      <div className="row chartHead">
        <h2>Service trends</h2>
        <div className="segments" role="group" aria-label="Chart metric">
          {(Object.keys(metrics) as Metric[]).map((m) => (
            <button key={m} aria-pressed={metric === m} onClick={() => setMetric(m)}>
              {metrics[m]}
            </button>
          ))}
        </div>
      </div>
      <div className="plot" role="group" aria-label={metrics[metric] + ' by day'}>
        {!values.length ? (
          <p className="missing" role="status">
            No P95 reading for this selection.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              accessibilityLayer
              title={metrics[metric] + ' by day. Use the arrow keys to explore.'}
              margin={{ top: 10, right: 24, left: 0, bottom: 0 }}
            >
              <CartesianGrid stroke="#e4e9e7" strokeDasharray="4 4" vertical={false} />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                tickMargin={10}
                tickFormatter={(d) => dateLabel(d)}
                interval="preserveStartEnd"
                minTickGap={28}
                tick={{ fontSize: 11, fill: '#62736e' }}
              />
              <YAxis
                domain={[0, ticks[4]]}
                ticks={ticks}
                tickFormatter={unit}
                width={metric === 'p95_ms' ? 58 : 42}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: '#62736e' }}
              />
              {alert && data.length >= 7 && (
                <ReferenceArea
                  x1={data[data.length - 7].date}
                  x2={data[data.length - 1].date}
                  fill="#fff1e9"
                  fillOpacity={0.72}
                />
              )}
              <Tooltip
                filterNull={false}
                isAnimationActive={false}
                cursor={{ stroke: '#9baba8', strokeDasharray: '3 3' }}
                content={({ active, payload, label }) =>
                  active && payload?.length ? (
                    <div className="tip">
                      <b>{dateLabel(String(label), true)}</b>
                      {payload.map((p) => (
                        <div key={String(p.dataKey)}>
                          <i style={{ background: p.color }} />
                          {p.name}
                          <strong>{typeof p.value === 'number' ? format(p.value) : '—'}</strong>
                        </div>
                      ))}
                    </div>
                  ) : null
                }
              />
              {[...services].reverse().map((s) => (
                <Line
                  key={s.service}
                  dataKey={s.service}
                  stroke={identity(s.service)[0]}
                  type="monotone"
                  dot={data.length <= 3 ? { r: 4 } : false}
                  activeDot={{ r: 4 }}
                  isAnimationActive={false}
                  opacity={hover && hover !== s.service ? 0.13 : 1}
                  strokeWidth={
                    s.is_degrading || hover === s.service || services.length === 1 ? 2.8 : 1.65
                  }
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
      <div className="legend">
        {services.map((s) => (
          <button
            key={s.service}
            onMouseEnter={() => setHover(s.service)}
            onMouseLeave={() => setHover('')}
            onFocus={() => setHover(s.service)}
            onBlur={() => setHover('')}
            onClick={() => {
              setHover('');
              inspect(s.service);
            }}
            title={services.length > 1 ? 'View ' + s.service : 'Show all services'}
          >
            <i style={{ background: identity(s.service)[0] }} />
            {s.service}
          </button>
        ))}
      </div>
    </section>
  );
}
