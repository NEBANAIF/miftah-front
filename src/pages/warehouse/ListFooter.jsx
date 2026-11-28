import React from 'react';
import Pagination from '../../components/Pagination.jsx';

const SIZES = [10, 20, 50];

/** Under every warehouse list: "Showing 1-20 of 83", a rows-per-page choice, and the page buttons (server-side paging). */
export default function ListFooter({ data, size, onSize, onPage }) {
  const first = data.totalElements === 0 ? 0 : data.page * data.size + 1;
  const last = Math.min((data.page + 1) * data.size, data.totalElements);
  return (
    <div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-cream-200 pt-3 text-sm text-ink-500">
        <span className="tabular">Showing {first}–{last} of {data.totalElements}</span>
        <label className="flex items-center gap-2">
          <span>Rows per page</span>
          <select className="input !min-h-[36px] !w-auto !py-1" value={size} onChange={(e) => onSize(Number(e.target.value))} aria-label="Rows per page">
            {SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      </div>
      <Pagination page={data.page} totalPages={data.totalPages} totalElements={data.totalElements} onPageChange={onPage} />
    </div>
  );
}
