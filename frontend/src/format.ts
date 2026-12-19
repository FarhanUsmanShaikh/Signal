import {
  Bell,
  BookOpen,
  CreditCard,
  FileChartColumn,
  Globe,
  Image,
  KeyRound,
  Search,
  Server,
} from 'lucide-react';

const identities: Record<string, [string, typeof Bell]> = {
  search: ['#eb5e35', Search],
  'web-gateway': ['#008777', Globe],
  notifications: ['#517fdb', Bell],
  'auth-api': ['#9781d7', KeyRound],
  'payments-api': ['#c65391', CreditCard],
  ledger: ['#66962c', BookOpen],
  'media-resize': ['#159fc0', Image],
  reports: ['#d89b1c', FileChartColumn],
};
export const identity = (name: string) => identities[name] ?? ['#546478', Server];
export const count = (n: number) => n.toLocaleString('en-US');
export const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
export const percent = (n: number) => n.toFixed(2) + '%';
export const latency = (n: number | null) => (n === null ? '—' : count(Math.round(n)) + ' ms');
export const dateLabel = (date: string, year = false) =>
  new Date(date + 'T00:00:00Z').toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    year: year ? 'numeric' : undefined,
  });
export const dayCount = (from: string, to: string) =>
  1 + Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
