import { useRef, useState } from 'react';
import { CalendarDays, Check, ChevronDown, Layers3, Search, X } from 'lucide-react';
import { dateLabel } from '../format';

export function SearchBox({ value, change }: { value: string; change: (s: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="search">
      <Search size={17} />
      <input
        ref={input}
        type="search"
        aria-label="Search service or region"
        placeholder="Search service or region"
        value={value}
        onChange={(e) => change(e.target.value)}
      />
      {value && (
        <button
          aria-label="Clear search"
          onClick={() => {
            change('');
            input.current?.focus();
          }}
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}

export type Range = { from: string; to: string };
interface Props {
  services: string[];
  service: string;
  onService: (name: string) => void;
  range: Range;
  bounds: Range;
  apply: (range: Range) => void;
}

export function Filters({ services, service, onService, range, bounds, apply }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(range);
  const valid =
    draft.from &&
    draft.to &&
    draft.from <= draft.to &&
    draft.from >= bounds.from &&
    draft.to <= bounds.to;
  const label =
    dateLabel(range.from) +
    (range.from !== range.to ? ' – ' + dateLabel(range.to, true) : ', ' + range.from.slice(0, 4));
  return (
    <div className="controls">
      <div className="field select">
        <Layers3 size={16} />
        <select
          value={service}
          aria-label="Filter by service"
          onChange={(e) => onService(e.target.value)}
        >
          <option value="all">All services</option>
          {services.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <ChevronDown size={15} />
      </div>
      <button
        className="field"
        aria-haspopup="dialog"
        onClick={() => {
          setDraft(range);
          dialog.current?.showModal();
        }}
      >
        <CalendarDays size={16} />
        {label}
        <ChevronDown size={15} />
      </button>
      <dialog ref={dialog} aria-label="Date range">
        <div className="row">
          <h2>Date range</h2>
          <button className="icon" aria-label="Close date range" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) {
              apply(draft);
              dialog.current?.close();
            }
          }}
        >
          <div className="quick">
            {[7, 14].map((days) => (
              <button
                className="field"
                type="button"
                key={days}
                onClick={() =>
                  setDraft({
                    from: new Date(Date.parse(bounds.to) - (days - 1) * 86400000)
                      .toISOString()
                      .slice(0, 10),
                    to: bounds.to,
                  })
                }
              >
                Last {days} days
              </button>
            ))}
            <button type="button" className="field" onClick={() => setDraft(bounds)}>
              Full range
            </button>
          </div>
          <div className="dates">
            {(['from', 'to'] as const).map((key) => (
              <label key={key}>
                {key === 'from' ? 'From' : 'To'}
                <input
                  type="date"
                  required
                  min={bounds.from}
                  max={bounds.to}
                  value={draft[key]}
                  onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                />
              </label>
            ))}
          </div>
          {!valid && (
            <p role="alert">
              Choose dates from {dateLabel(bounds.from)} through {dateLabel(bounds.to, true)}, with the
              start first.
            </p>
          )}
          <button className="action" disabled={!valid}>
            <Check size={16} />
            Apply dates
          </button>
        </form>
      </dialog>
    </div>
  );
}
