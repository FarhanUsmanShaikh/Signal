import { ArrowRight, ArrowUpRight, Radio, CheckCircle2, Clock3 } from 'lucide-react';
import type { ServiceSummary } from '../api';
import { latency, percent } from '../format';
import { Landscape } from './Landscape';

export function AlertBanner({
  services,
  inspect,
  extend,
}: {
  services: ServiceSummary[];
  inspect: (name: string) => void;
  extend: () => void;
}) {
  const alert = services.find((s) => s.is_degrading);
  const single = services.length === 1;
  const comparison = alert?.comparison;
  const limited = services.some((s) => !s.comparison);
  const Icon = alert ? Radio : limited ? Clock3 : CheckCircle2;
  return (
    <aside
      id="health"
      tabIndex={-1}
      className={'brief ' + (alert ? 'warning' : 'calm')}
      aria-label="Health check"
    >
      <Landscape />
      <div className="eyebrow">
        <Icon size={18} />
        {alert ? 'Needs attention' : limited ? 'Limited history' : 'Within range'}
      </div>
      {alert && comparison ? (
        <>
          <h2>{alert.service} is degrading</h2>
          <p>Last 7 days vs. previous {comparison.earlier.days} days</p>
          <dl>
            <div>
              <dt>Error rate</dt>
              <dd>
                {percent(comparison.earlier.rate)}
                <ArrowRight />
                <b>{percent(comparison.recent.rate)}</b>
              </dd>
            </div>
            <div>
              <dt>Avg. P95 latency</dt>
              <dd>
                {latency(comparison.earlier.latency)}
                <ArrowRight />
                <b>{latency(comparison.recent.latency)}</b>
              </dd>
            </div>
          </dl>
          <button className="action" onClick={() => inspect(alert.service)}>
            {single ? 'Show all services' : 'Inspect ' + alert.service}
            <ArrowUpRight size={16} />
          </button>
        </>
      ) : (
        <>
          <h2>{limited ? 'More history needed' : 'No spikes detected'}</h2>
          <p>
            {limited
              ? 'Use at least 14 days to compare the last week with an earlier period.'
              : 'Error rates and latency stayed below the alert thresholds for this comparison.'}
          </p>
          {limited ? (
            <button className="action" onClick={extend}>
              Use full range
              <ArrowRight size={16} />
            </button>
          ) : (
            single && (
              <button className="action" onClick={() => inspect(services[0].service)}>
                Show all services
                <ArrowRight size={16} />
              </button>
            )
          )}
        </>
      )}
    </aside>
  );
}
