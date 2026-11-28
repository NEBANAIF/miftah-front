import React, { useEffect, useRef, useState } from 'react';
import { listWarehouseEntries } from '../../api/warehouse.js';
import { extractErrorMessage } from '../../api/client.js';
import { useBranchScope } from '../../branch/BranchContext.jsx';
import FilterBar, { FilterField } from '../../components/FilterBar.jsx';
import ElegantSelect from '../../components/ElegantSelect.jsx';
import SearchInput from '../../components/SearchInput.jsx';
import ListFooter from './ListFooter.jsx';
import LoadingState from '../../components/LoadingState.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import EntryCard from './EntryCard.jsx';


/**
 * A server-paged list of warehouse entries with the standard filters.
 *  - fixedType: lock the list to RECEIVE or ISSUE (the "to settle" tab uses ISSUE)
 *  - showSettlement: offer an Open / Settled filter
 */
export default function EntriesList({ fixedType, defaultSettlement = '', showSettlement = false, canSettle, onSettle, refreshKey }) {
  const { scopeParams } = useBranchScope();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [type, setType] = useState('');
  const [settlement, setSettlement] = useState(defaultSettlement);
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const latest = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => { setPage(0); setTerm(search.trim()); }, 300);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => { setPage(0); }, [scopeParams.scope, scopeParams.branchId]);

  useEffect(() => {
    const ticket = ++latest.current;
    setStatus('loading');
    listWarehouseEntries({ ...scopeParams, type: fixedType || type, settlement, search: term, from, to, page, size })
      .then((res) => { if (ticket === latest.current) { setData(res); setStatus('ready'); } })
      .catch((err) => { if (ticket === latest.current) { setError(extractErrorMessage(err)); setStatus('error'); } });
  }, [scopeParams.scope, scopeParams.branchId, fixedType, type, settlement, term, from, to, page, size, refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const active = Boolean(from || to || type || term || (showSettlement && settlement !== defaultSettlement));
  const clear = () => { setFrom(''); setTo(''); setType(''); setSearch(''); setTerm(''); setSettlement(defaultSettlement); setPage(0); };
  const rows = data?.content ?? [];

  return (
    <div>
      <FilterBar
        from={from} to={to} dateLabel="Date"
        onDates={(r) => { setPage(0); setFrom(r.from); setTo(r.to); }}
        active={active} onClear={clear}
      >
        <FilterField label="Search">
          <SearchInput value={search} onChange={setSearch} placeholder="Product, SKU or note…" width="w-full sm:w-56" />
        </FilterField>
        {!fixedType && (
          <FilterField label="Type">
            <ElegantSelect value={type} onChange={(v) => { setPage(0); setType(v); }} ariaLabel="Filter by type" minWidth={150}>
              <option value="">Received and given out</option>
              <option value="RECEIVE">Received</option>
              <option value="ISSUE">Given out</option>
            </ElegantSelect>
          </FilterField>
        )}
        {showSettlement && (
          <FilterField label="Status">
            <ElegantSelect value={settlement} onChange={(v) => { setPage(0); setSettlement(v); }} ariaLabel="Filter by settlement" minWidth={150}>
              <option value="">All</option>
              <option value="OPEN">To settle</option>
              <option value="SETTLED">Settled</option>
            </ElegantSelect>
          </FilterField>
        )}
      </FilterBar>

      {status === 'error' && <ErrorState message={error} />}
      {status === 'loading' && !data && <LoadingState />}
      {data && status !== 'error' && (rows.length === 0 ? (
        <EmptyState title={fixedType === 'ISSUE' && settlement === 'OPEN' ? 'Nothing to settle' : 'Nothing recorded yet'} />
      ) : (
        <div className={status === 'loading' ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
          <ul className="grid gap-2.5 lg:grid-cols-2">
            {rows.map((entry) => <EntryCard key={entry.id} entry={entry} canSettle={canSettle} onSettle={onSettle} />)}
          </ul>
          <ListFooter data={data} size={size} onSize={(n) => { setPage(0); setSize(n); }} onPage={setPage} />
        </div>
      ))}
    </div>
  );
}
