import React, { useEffect, useRef, useState } from 'react';
import { searchCustomers } from '../../api/customers.js';

/**
 * Type a customer's name: existing customers are suggested; a name that matches nobody is created as a new customer
 * when the sale is saved. onChange({ customerId, customerName }).
 */
export default function CustomerInput({ value, onChange, placeholder = 'Customer name' }) {
  const [text, setText] = useState(value?.customerName || '');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    const q = text.trim();
    if (q.length < 2) { setResults([]); return undefined; }
    const t = setTimeout(() => {
      searchCustomers(q).then((rows) => setResults((rows || []).slice(0, 6))).catch(() => setResults([]));
    }, 250);
    return () => clearTimeout(t);
  }, [text]);

  useEffect(() => {
    const onDown = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const typed = (v) => { setText(v); setOpen(true); onChange({ customerId: null, customerName: v }); };
  const pick = (c) => { setText(c.name); setOpen(false); onChange({ customerId: c.id, customerName: c.name }); };
  const isNew = text.trim().length > 1 && !value?.customerId;

  return (
    <div ref={boxRef} className="relative">
      <input className="input" value={text} onChange={(e) => typed(e.target.value)} onFocus={() => setOpen(true)} placeholder={placeholder} autoComplete="off" />
      {open && results.length > 0 && (
        <ul className="absolute left-0 right-0 top-full z-30 mt-1 overflow-hidden rounded-xl border bg-cream-50 shadow-overlay" style={{ borderColor: 'var(--card-border)' }}>
          {results.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => pick(c)} className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm hover:bg-cream-100">
                <span className="font-medium text-ink-900">{c.name}</span>
                {c.phone && <span className="text-xs text-ink-400">{c.phone}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {isNew && <p className="field-hint">New customer: will be added when you save.</p>}
    </div>
  );
}
