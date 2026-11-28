import React, { useEffect, useRef, useState } from 'react';
import { getInventoryOverview } from '../../api/inventory.js';
import { extractErrorMessage } from '../../api/client.js';
import { useBranchScope } from '../../branch/BranchContext.jsx';
import LoadingState from '../../components/LoadingState.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import SearchInput from '../../components/SearchInput.jsx';
import Pagination from '../../components/Pagination.jsx';

const PAGE_SIZE = 20;

/**
 * "Product | Main Warehouse | Bole Store | ... | Total" (spec section 10).
 * Not built on DataTable - the column set is DYNAMIC (one per branch in
 * scope), which DataTable's fixed `columns` prop isn't shaped for, and
 * this table is meant to be read as a wide grid, not collapsed to cards
 * (a per-branch quantity comparison loses its point stacked vertically).
 *
 * Paging and search happen on the SERVER: each page asks the backend for just its 20 products
 * (GET /api/inventory/overview?page=&size=&search=), so a catalogue of thousands stays quick.
 */
export default function StockOverviewTab() {
  const { scopeParams } = useBranchScope();
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');            // the search text the server is actually asked for (debounced)
  const [page, setPage] = useState(0);
  const latest = useRef(0);

  // Wait for typing to pause, then search from the first page.
  useEffect(() => {
    const t = setTimeout(() => { setPage(0); setTerm(search.trim()); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  // A different branch selection is a different list: back to page 1.
  useEffect(() => { setPage(0); }, [scopeParams.scope, scopeParams.branchId]);

  useEffect(() => {
    const ticket = ++latest.current;
    setStatus('loading');
    getInventoryOverview({ ...scopeParams, page, size: PAGE_SIZE, search: term })
      .then((res) => {
        if (ticket !== latest.current) return; // an older request finished late - ignore it
        // The list shrank (someone deleted products): jump to the last page that still exists.
        if (res.rows.length === 0 && res.totalPages > 0 && page >= res.totalPages) { setPage(res.totalPages - 1); return; }
        setData(res);
        setStatus('ready');
      })
      .catch((err) => {
        if (ticket !== latest.current) return;
        setError(extractErrorMessage(err));
        setStatus('error');
      });
  }, [scopeParams.scope, scopeParams.branchId, page, term]); // eslint-disable-line react-hooks/exhaustive-deps

  const branches = data?.branches ?? [];
  const rows = data?.rows ?? [];

  return (
    <div>
      <SearchInput value={search} onChange={setSearch} placeholder="Search products…" className="mb-3" />

      {status === 'error' && <ErrorState message={error} />}
      {status === 'loading' && !data && <LoadingState label="Loading stock overview..." />}

      {data && status !== 'error' && (
        rows.length === 0 ? (
          <EmptyState title={term ? 'No products found' : 'No products with stock yet'} />
        ) : (
          <div className={status === 'loading' ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-cream-200 text-left text-xs uppercase tracking-wide text-ink-400">
                    <th className="sticky left-0 z-10 py-2 pr-4 font-medium" style={{ background: 'var(--card-bg)' }}>Product</th>
                    {branches.map((b) => (
                      <th key={b.branchId} className="whitespace-nowrap py-2 pr-4 text-right font-medium">
                        {b.branchName}
                      </th>
                    ))}
                    <th className="py-2 pr-4 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.productId} className="border-b border-slate-50 last:border-0">
                      <td className="sticky left-0 z-10 py-2.5 pr-4" style={{ background: 'var(--card-bg)' }}>
                        <p className="font-medium text-ink-900">{row.productName}</p>
                        <p className="text-xs text-ink-400">{row.sku}</p>
                      </td>
                      {branches.map((b) => (
                        <td key={b.branchId} className="py-2.5 pr-4 text-right tabular-nums">
                          {row.quantityByBranch[b.branchId] ?? 0}
                        </td>
                      ))}
                      <td className="py-2.5 pr-4 text-right font-semibold tabular-nums">{row.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} totalPages={data.totalPages} totalElements={data.totalElements} onPageChange={setPage} />
          </div>
        )
      )}
    </div>
  );
}
