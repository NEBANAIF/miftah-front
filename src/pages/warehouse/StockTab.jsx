import React, { useEffect, useRef, useState } from 'react';
import { listWarehouseProducts } from '../../api/warehouse.js';
import { extractErrorMessage } from '../../api/client.js';
import SearchInput from '../../components/SearchInput.jsx';
import ListFooter from './ListFooter.jsx';
import LoadingState from '../../components/LoadingState.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import Icon from '../../components/Icon.jsx';
import MovementDialog from './MovementDialog.jsx';


/** What is on the shelf, with one-tap "Receive" and "Give out" on every product. Quantities only. */
export default function StockTab({ branchId, refreshKey, onRecorded }) {
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState(null); // { mode, product }
  const latest = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => { setPage(0); setTerm(search.trim()); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    const ticket = ++latest.current;
    setStatus('loading');
    listWarehouseProducts({ branchId, search: term, page, size })
      .then((res) => { if (ticket === latest.current) { setData(res); setStatus('ready'); } })
      .catch((err) => { if (ticket === latest.current) { setError(extractErrorMessage(err)); setStatus('error'); } });
  }, [branchId, term, page, size, refreshKey]);

  const rows = data?.content ?? [];

  return (
    <div>
      <SearchInput value={search} onChange={setSearch} placeholder="Search products…" className="mb-3" />
      {status === 'error' && <ErrorState message={error} />}
      {status === 'loading' && !data && <LoadingState />}
      {data && status !== 'error' && (rows.length === 0 ? (
        <EmptyState title={term ? 'No products found' : 'No products at this warehouse yet'} />
      ) : (
        <div className={status === 'loading' ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
          <ul className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
            {rows.map((p) => (
              <li key={p.id} className="rounded-2xl border bg-cream-50 p-3.5 shadow-xs" style={{ borderColor: 'var(--card-border)' }}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold text-ink-900">{p.name}</p>
                    <p className="text-xs text-ink-400">{p.sku}</p>
                  </div>
                  <p className="shrink-0 text-right">
                    <span className={`text-2xl font-bold tabular ${p.quantity === 0 ? 'text-red-600' : 'text-ink-900'}`}>{p.quantity}</span>
                    <span className="ml-1 text-xs text-ink-400">{p.unit}</span>
                  </p>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setDialog({ mode: 'receive', product: p })} className="btn btn-success btn-sm">
                    <Icon name="plus" size={15} /> Receive
                  </button>
                  <button type="button" disabled={p.quantity === 0} onClick={() => setDialog({ mode: 'issue', product: p })} className="btn btn-secondary btn-sm">
                    <Icon name="trendDown" size={15} /> Give out
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <ListFooter data={data} size={size} onSize={(n) => { setPage(0); setSize(n); }} onPage={setPage} />
        </div>
      ))}

      <MovementDialog
        mode={dialog?.mode} product={dialog?.product} branchId={branchId}
        onClose={() => setDialog(null)}
        onDone={(entry) => { setDialog(null); onRecorded(entry); }}
      />
    </div>
  );
}
