import React, { Children, Fragment, cloneElement, createContext, isValidElement, useContext, useState } from 'react';
import Icon from './Icon.jsx';
import Modal from './Modal.jsx';
import SearchInput from './SearchInput.jsx';
import { CustomRangeInputs, PeriodDropdown, useRangeMode } from './DateRangeFilter.jsx';
import { usePhone } from '../utils/useMediaQuery.js';

const InSheet = createContext(false);

/** A labelled slot for one extra filter inside FilterBar. */
export function FilterField({ label, children, className = '' }) {
  const inSheet = useContext(InSheet);
  return (
    <div className={inSheet ? 'filter-sheet-field' : className}>
      <span className="filter-label">{label}</span>
      {children}
    </div>
  );
}

/** Fragments and conditionals in the page's JSX -> one flat list of elements (keys kept unique). */
function flatten(children, prefix = '') {
  const out = [];
  Children.toArray(children).forEach((child) => {
    if (!isValidElement(child)) return;
    if (child.type === Fragment) out.push(...flatten(child.props.children, `${prefix}${child.key}/`));
    else out.push(cloneElement(child, { key: `${prefix}${child.key}` }));
  });
  return out;
}

const isSearchField = (el) => el.type === FilterField && isValidElement(el.props.children) && el.props.children.type === SearchInput;

/**
 * The filters of a list page.
 *  Desktop: one tidy row - a period dropdown (Today / This week / This month / ... / Custom range), then the page's own
 *           filters, then "Clear filters".
 *  Phone:   a compact bar - the search box (if the page has one), the period dropdown and a "Filters" button that opens
 *           everything else in a bottom sheet. No wall of controls on a small screen.
 * The same choices pre-fill the Export dialog.
 *
 * Props
 *  - from, to        'YYYY-MM-DD' strings ('' = no limit); leave both out to hide the date part
 *  - onDates         ({ from, to }) => void
 *  - dateLabel       what the dates mean, e.g. "Sale date"
 *  - active          true when any filter (including the extras) is in use - shows "Clear filters"
 *  - onClear         () => void - the page resets all of its filters
 */
export default function FilterBar({ from, to, onDates, dateLabel = 'Date', active = false, onClear, children }) {
  const phone = usePhone();
  const [sheet, setSheet] = useState(false);
  const hasDates = typeof onDates === 'function';
  const rangeInvalid = Boolean(from && to && from > to);
  const range = useRangeMode({ from, to, allowAll: true, onChange: onDates || (() => {}) });

  const items = flatten(children);
  const pinned = phone ? items.filter(isSearchField) : [];
  const rest = phone ? items.filter((el) => !isSearchField(el)) : items;

  const dropdown = hasDates && (
    <PeriodDropdown mode={range.mode} text={range.text} presets={range.presets} onPick={range.pick} label={dateLabel} />
  );
  const custom = hasDates && range.mode === 'custom' && (
    <CustomRangeInputs from={from} to={to} onChange={onDates} dateLabel={dateLabel} stacked={phone} />
  );

  // -------------------------------------------------------------------- phone
  if (phone) {
    return (
      <div className="filter-card space-y-2.5">
        {pinned.map((el) => <div key={el.key} className="filter-pinned">{el.props.children}</div>)}
        {(hasDates || rest.length > 0) && (
          <div className="flex items-stretch gap-2">
            {hasDates && <div className="min-w-0 flex-1">{dropdown}</div>}
            {rest.length > 0 && (
              <button type="button" onClick={() => setSheet(true)} className={`filters-btn ${hasDates ? '' : 'flex-1'}`} aria-haspopup="dialog">
                <Icon name="filter" size={16} />
                <span>Filters</span>
                {active && <span className="filters-dot" aria-hidden="true" />}
              </button>
            )}
          </div>
        )}
        {custom}
        {rangeInvalid && <p className="text-xs text-red-600">“From” must be on or before “To”.</p>}

        <Modal
          open={sheet}
          title="Filters"
          onClose={() => setSheet(false)}
          footer={(
            <>
              {active && onClear && (
                <button type="button" className="btn btn-secondary" onClick={onClear}>Clear filters</button>
              )}
              <button type="button" className="btn btn-primary" onClick={() => setSheet(false)}>Show results</button>
            </>
          )}
        >
          <InSheet.Provider value>
            <div className="filter-sheet">{rest}</div>
          </InSheet.Provider>
        </Modal>
      </div>
    );
  }

  // ------------------------------------------------------------------ desktop
  return (
    <div className="filter-card">
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
        {hasDates && (
          <div>
            <span className="filter-label">{dateLabel}</span>
            <div className="flex flex-wrap items-end gap-2">
              {dropdown}
              {custom}
            </div>
          </div>
        )}
        {rest}
        {active && onClear && (
          <button type="button" className="btn btn-ghost btn-sm text-xs underline" onClick={onClear}>Clear filters</button>
        )}
      </div>
      {rangeInvalid && <p className="mt-1.5 text-xs text-red-600">“From” must be on or before “To”.</p>}
    </div>
  );
}
