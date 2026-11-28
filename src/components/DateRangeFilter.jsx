import React, { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import Modal from './Modal.jsx';
import { DATE_PRESETS, presetKeyFor, presetRange, rangeLabel } from '../utils/dateRange.js';
import { usePhone } from '../utils/useMediaQuery.js';

/**
 * Picking a period without a wall of buttons: ONE dropdown (Today, This week, This month, ... Custom range).
 * "Custom range" reveals two date fields. On a phone the list opens as a bottom sheet with big touch rows;
 * on a desktop it is a small popover under the button.
 *
 * Building blocks (FilterBar uses them separately to lay them out its own way):
 *   useRangeMode()      which choice is active + how to pick one
 *   PeriodDropdown      the button + list
 *   CustomRangeInputs   the From / To fields
 * DateRangeFilter below is the ready-made combination for pages that just need "a date range".
 */
export function useRangeMode({ from, to, allowAll = true, onChange }) {
  const presets = useMemo(() => (allowAll ? DATE_PRESETS : DATE_PRESETS.filter(([k]) => k !== 'all')), [allowAll]);
  const matched = presetKeyFor(from, to, allowAll);
  const [custom, setCustom] = useState(() => !matched);

  // The page cleared its filters: fall back to "All dates".
  useEffect(() => { if (allowAll && !from && !to) setCustom(false); }, [from, to, allowAll]);

  const mode = custom ? 'custom' : (matched || 'custom');
  const text = mode === 'custom'
    ? rangeLabel(from, to)
    : (presets.find(([k]) => k === mode)?.[1] ?? 'Custom range');

  const pick = (key) => {
    if (key === 'custom') { setCustom(true); return; }
    setCustom(false);
    onChange(presetRange(key));
  };
  return { mode, text, presets, pick };
}

export function PeriodDropdown({ mode, text, presets, onPick, label = 'Period', popover = false, className = '' }) {
  const phone = usePhone();
  const asSheet = phone && !popover;
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open || asSheet) return undefined;
    const onDown = (e) => { if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open, asSheet]);

  const choose = (key) => { setOpen(false); onPick(key); };
  const items = [...presets, ['custom', 'Custom range']];
  const list = (
    <ul role="listbox" aria-label={label} className={asSheet ? 'period-list' : 'period-menu'}>
      {items.map(([key, name]) => (
        <li key={key} role="none" className={key === 'custom' ? 'period-sep' : undefined}>
          <button
            type="button" role="option" aria-selected={mode === key}
            onClick={() => choose(key)}
            className={`period-item ${mode === key ? 'is-active' : ''}`}
          >
            <span className="flex items-center gap-2.5">
              {key === 'custom' && <Icon name="calendar" size={15} />}
              {name}
            </span>
            {mode === key && <Icon name="check" size={16} strokeWidth={2.4} />}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button" className="period-btn" aria-haspopup="listbox" aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name="calendar" size={16} className="period-btn-icon" />
        <span className="period-btn-text">{text}</span>
        <Icon name="chevronDown" size={15} className={`period-btn-chev ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && !asSheet && list}
      {asSheet && <Modal open={open} title={label} onClose={() => setOpen(false)}>{list}</Modal>}
    </div>
  );
}

export function CustomRangeInputs({ from, to, onChange, maxDate, dateLabel = 'Date', stacked = false }) {
  return (
    <div className={stacked ? 'grid grid-cols-2 gap-2' : 'grid grid-cols-2 gap-2 sm:flex sm:items-end'}>
      <label className="block min-w-0">
        <span className="period-mini">From</span>
        <input
          type="date" aria-label={`${dateLabel} from`} className="input period-date"
          value={from || ''} max={to || maxDate || undefined}
          onChange={(e) => onChange({ from: e.target.value, to })}
        />
      </label>
      <label className="block min-w-0">
        <span className="period-mini">To</span>
        <input
          type="date" aria-label={`${dateLabel} to`} className="input period-date"
          value={to || ''} min={from || undefined} max={maxDate || undefined}
          onChange={(e) => onChange({ from, to: e.target.value })}
        />
      </label>
    </div>
  );
}

export default function DateRangeFilter({
  from, to, onChange, label = 'Period', dateLabel = 'Date', allowAll = true, maxDate, popover = false, stack = false, className = '',
}) {
  const range = useRangeMode({ from, to, allowAll, onChange });
  return (
    <div className={`flex flex-col gap-2 ${stack ? '' : 'sm:flex-row sm:items-end'} ${className}`}>
      <PeriodDropdown mode={range.mode} text={range.text} presets={range.presets} onPick={range.pick} label={label} popover={popover} />
      {range.mode === 'custom' && (
        <CustomRangeInputs from={from} to={to} onChange={onChange} maxDate={maxDate} dateLabel={dateLabel} stacked={stack || undefined} />
      )}
    </div>
  );
}
