import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import type { ServiceSummary } from '../api';
import { identity, latency, percent, count, money } from '../format';

const columns = {
  service: 'Service',
  is_degrading: 'Status',
  total_requests: 'Requests',
  total_errors: 'Errors',
  avg_error_rate: 'Error rate',
  avg_p95_ms: 'Avg. P95',
  total_cost_usd: 'Cost',
};
type Sort = keyof typeof columns;

export function ServiceTable({
  services,
  inspect,
}: {
  services: ServiceSummary[];
  inspect: (name: string) => void;
}) {
  const [sort, setSort] = useState<Sort>('is_degrading');
  const [desc, setDesc] = useState(true);
  const rows = [...services].sort((a, b) => {
    const left = a[sort],
      right = b[sort];
    if (left === right) return b.total_requests - a.total_requests;
    if (left === null) return 1;
    if (right === null) return -1;
    return (left < right ? -1 : 1) * (desc ? -1 : 1);
  });
  return (
    <section className="panel breakdown">
      <h2>
        Service breakdown <span>{services.length}</span>
      </h2>
      <div className="tableWrap">
        <table aria-label="Service breakdown">
          <thead>
            <tr>
              {(Object.keys(columns) as Sort[]).map((key) => {
                const Icon = sort !== key ? ArrowUpDown : desc ? ArrowDown : ArrowUp;
                return (
                  <th key={key} aria-sort={sort === key ? (desc ? 'descending' : 'ascending') : 'none'}>
                    <button
                      onClick={() => {
                        setSort(key);
                        setDesc(key === sort ? !desc : key !== 'service');
                      }}
                    >
                      {columns[key]}
                      <Icon size={13} />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => {
              const [color, Icon] = identity(s.service);
              const status = s.is_degrading ? 'Degrading' : s.comparison ? 'Healthy' : 'Limited history';
              return (
                <tr key={s.service}>
                  <th scope="row">
                    <button
                      className="service"
                      onClick={() => inspect(s.service)}
                      title={rows.length === 1 ? 'Show all services' : 'Inspect ' + s.service}
                    >
                      <span style={{ color }}>
                        <Icon size={17} />
                      </span>
                      <span>
                        {s.service}
                        <small>{s.regions.join(', ')}</small>
                      </span>
                      <ChevronRight size={14} />
                    </button>
                  </th>
                  <td>
                    <span
                      className={'badge ' + (s.is_degrading ? 'bad' : s.comparison ? 'good' : 'limited')}
                      title={s.degrading_reason ?? undefined}
                    >
                      {status}
                    </span>
                  </td>
                  <td>{count(s.total_requests)}</td>
                  <td>{count(s.total_errors)}</td>
                  <td>{percent(s.avg_error_rate)}</td>
                  <td>{latency(s.avg_p95_ms)}</td>
                  <td>{money(s.total_cost_usd)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
