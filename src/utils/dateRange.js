import { toLocalDay } from './exporter.js';

import { dateLocale } from '../i18n/translate.js';

/** Ready-made date ranges used by the period dropdown (filter bars, Export, Reports, Dashboard...). */
export const DATE_PRESETS = [
  ['today', 'Today'], ['yesterday', 'Yesterday'], ['week', 'This week'], ['7d', 'Last 7 days'], ['30d', 'Last 30 days'],
  ['month', 'This month'], ['lastMonth', 'Last month'], ['year', 'This year'], ['all', 'All dates'],
];

/** { from, to } as 'YYYY-MM-DD' local days for a preset key ('all' = both empty). Weeks start on Monday. */
export function presetRange(key) {
  const now = new Date();
  const day = (d) => toLocalDay(d);
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  switch (key) {
    case 'today': return { from: day(now), to: day(now) };
    case 'yesterday': { const t = day(new Date(y, m, d - 1)); return { from: t, to: t }; }
    case 'week': return { from: day(new Date(y, m, d - ((now.getDay() + 6) % 7))), to: day(now) };
    case '7d': return { from: day(new Date(y, m, d - 6)), to: day(now) };
    case '30d': return { from: day(new Date(y, m, d - 29)), to: day(now) };
    case 'month': return { from: day(new Date(y, m, 1)), to: day(now) };
    case 'lastMonth': return { from: day(new Date(y, m - 1, 1)), to: day(new Date(y, m, 0)) };
    case 'year': return { from: day(new Date(y, 0, 1)), to: day(now) };
    default: return { from: '', to: '' };
  }
}

/** Which preset the current dates equal (null = a custom range). Both empty = 'all' when allowed. */
export function presetKeyFor(from, to, allowAll = true) {
  if (!from && !to) return allowAll ? 'all' : null;
  const hit = DATE_PRESETS.find(([key]) => {
    if (key === 'all') return false;
    const r = presetRange(key);
    return r.from === (from || '') && r.to === (to || '');
  });
  return hit ? hit[0] : null;
}

const shortDay = (day) => {
  const [y, mo, d] = day.split('-').map(Number);
  return new Date(y, mo - 1, d).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
};

/** "4 Mar 2026 – 19 Mar 2026" style text for a custom range. */
export function rangeLabel(from, to) {
  if (from && to) return from === to ? shortDay(from) : `${shortDay(from)} – ${shortDay(to)}`;
  if (from) return `From ${shortDay(from)}`;
  if (to) return `Until ${shortDay(to)}`;
  return 'Custom range';
}

const parts = (day) => day.split('-').map(Number);

/** The exact moment a local calendar day starts, as an ISO instant the server understands. */
export function dayStartIso(day) {
  if (!day) return undefined;
  const [y, m, d] = parts(day);
  return new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
}

/** The last moment of a local calendar day, as an ISO instant. */
export function dayEndIso(day) {
  if (!day) return undefined;
  const [y, m, d] = parts(day);
  return new Date(y, m - 1, d, 23, 59, 59, 999).toISOString();
}
