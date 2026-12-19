import { useEffect, useRef, useState } from 'react';
import { Database, SearchX, X, RotateCcw } from 'lucide-react';
import { fetchServices, fetchDashboard } from './api';
import { Filters, SearchBox, Range } from './components/Filters';
import { KpiCards } from './components/KpiCard';
import { AlertBanner } from './components/AlertBanner';
import { TrendChart } from './components/TrendChart';
import { ServiceTable } from './components/ServiceTable';
import { dayCount } from './format';
import logo from '../signal.svg';

type Result = Awaited<ReturnType<typeof fetchDashboard>>;

function DataNotes() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button className="notes" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog">
        <Database size={16} />
        Data notes
      </button>
      <dialog ref={dialog} aria-label="Data notes">
        <div className="row">
          <h2>Data notes</h2>
          <button className="icon" aria-label="Close data notes" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        <p>
          October 1–30, 2026 · 8 services. This is a snapshot from service-usage.json. The dashboard uses
          240 of 241 rows after removing one exact duplicate.
        </p>
        <h3>One inferred service</h3>
        <p>
          On October 19 two rows were marked as payments. The row with 588,035 requests is counted as
          web-gateway because that service was missing and the traffic and latency fit its history. This
          assignment is unconfirmed. The raw file is unchanged.
        </p>
        <h3>Other adjustments</h3>
        <p>
          We counted the negative search cost as $130.28, standardized names and sorted dates. Two
          missing latency readings appear as gaps and are excluded from averages.
        </p>
        <h3>Reading the chart</h3>
        <p>
          Error rate is failed requests divided by all requests. P95 is the time within which 95% of
          requests finish. The table averages daily P95 readings. Each small chart shows daily changes
          for its own metric.
        </p>
        <h3>When a service is flagged</h3>
        <p>
          We compare the final seven days (shaded when flagged) with all earlier dates in view. A warning
          means the error rate more than doubled and exceeded 1%, or average P95 more than doubled. Both
          periods need at least seven days of records. Healthy means no spike was detected.
        </p>
      </dialog>
    </>
  );
}

export default function App() {
  const namesCache = useRef<string[]>();
  const [result, setResult] = useState<Result>();
  const [service, setService] = useState('all');
  const [range, setRange] = useState<Range>();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const title = useRef<HTMLHeadingElement>(null);
  const hasFilters = service !== 'all' || !!range || !!search;
  const bounds = result?.summary.range;
  const dates = range ?? bounds;
  const visible =
    result?.summary.services.slice().sort((a, b) => Number(b.is_degrading) - Number(a.is_degrading)) ??
    [];
  const busy = loading || search.trim() !== query;
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 240);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setError(false);
    setLoading(true);
    Promise.all([
      namesCache.current ? Promise.resolve(namesCache.current) : fetchServices(signal),
      fetchDashboard({ service, ...range, search: query }, signal),
    ])
      .then(([names, data]) => {
        if (signal.aborted) return;
        namesCache.current = names;

        setResult(data);
      })
      .catch(() => {
        if (!signal.aborted) setError(true);
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [service, range, query, retry]);

  function select(name: string) {
    setSearch('');
    setQuery('');
    setService(name);
  }
  function reset() {
    select('all');
    setRange(undefined);
  }
  function inspect(name: string) {
    select(visible.length === 1 ? 'all' : name);
    title.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }

  return (
    <>
      <header>
        <div className="shell nav">
          <div className="identity">
            <div className="brand">
              <img src={logo} alt="" />
              Signal
            </div>
            <div className="divider" />
            <span className="context">Turn service data into decisions.</span>
          </div>
          <SearchBox value={search} change={setSearch} />
          <DataNotes />
        </div>
      </header>
      <main className="shell">
        <div className="heading">
          <div>
            <h1 ref={title} tabIndex={-1}>
              Service health
            </h1>
            <div className="subtitle" role="status">
              {busy
                ? 'Updating…'
                : error
                  ? 'Data unavailable'
                  : dates && (
                      <>
                        {visible.length === 1 ? visible[0].service : visible.length + ' services'}{' '}
                        <span>·</span> {dayCount(dates.from, dates.to)}{' '}
                        {dates.from === dates.to ? 'day' : 'days'}
                      </>
                    )}
              {!error && !busy && visible[0]?.is_degrading && (
                <a href="#health" className="jump">
                  View alert ↓
                </a>
              )}
              {hasFilters && (
                <button className="reset" onClick={reset}>
                  <RotateCcw size={13} />
                  Reset filters
                </button>
              )}
            </div>
          </div>
          {dates && bounds && (
            <Filters
              services={namesCache.current ?? []}
              service={service}
              onService={setService}
              bounds={bounds}
              range={dates}
              apply={(next) =>
                setRange(next.from === bounds.from && next.to === bounds.to ? undefined : next)
              }
            />
          )}
        </div>
        {error ? (
          <section role="alert" className="panel empty">
            <h2>Unable to load service data</h2>
            <p>Check that the API is running and try again.</p>
            <button className="action" onClick={() => setRetry((n) => n + 1)}>
              Try again
            </button>
          </section>
        ) : !result ? (
          <div className="panel empty">Loading service data…</div>
        ) : !visible.length ? (
          <section className="panel empty">
            <SearchX />
            <h2>No matching services</h2>
            <p>Try another service or region.</p>
            <button className="action" onClick={reset}>
              Clear filters
            </button>
          </section>
        ) : (
          <div className="results" aria-busy={busy}>
            <KpiCards {...result} />
            <div className="insights">
              <TrendChart records={result.records} services={visible} inspect={inspect} />
              <AlertBanner services={visible} inspect={inspect} extend={() => setRange(undefined)} />
            </div>
            <ServiceTable services={visible} inspect={inspect} />
          </div>
        )}
      </main>
    </>
  );
}
