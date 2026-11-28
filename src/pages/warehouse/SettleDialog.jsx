import React, { useEffect, useState } from 'react';
import Modal from '../../components/Modal.jsx';
import BankSelect from '../../components/BankSelect.jsx';
import Icon from '../../components/Icon.jsx';
import CustomerInput from './CustomerInput.jsx';
import { settleWarehouseEntry } from '../../api/warehouse.js';
import { extractErrorMessage } from '../../api/client.js';
import { formatMoney, toLocalIsoDate } from '../../utils/format.js';

let rowId = 0;
const newRow = (quantity = '') => ({
  key: ++rowId, customerId: null, customerName: '', quantity: String(quantity), unitPrice: '',
  payment: 'FULL', amountPaid: '', method: 'CASH', bankId: '',
});

/**
 * The admin's side: "of the 15 cartons given out, 10 went to Abebe (paid), 5 to Kebede (on loan)". Each row becomes an
 * ordinary sale with its own customer, price and payment; the unpaid part of a row becomes a customer loan.
 */
export default function SettleDialog({ entry, onClose, onSettled }) {
  const [rows, setRows] = useState([]);
  const [saleDate, setSaleDate] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (entry) {
      // the name the warehouse wrote (if any) becomes the first customer's name; the admin can change or clear it
      setRows([{ ...newRow(entry.unsettledQuantity), customerName: entry.recipientName || '' }]);
      setSaleDate(toLocalIsoDate(new Date(entry.createdAt)));
      setError('');
      setResult(null);
    }
  }, [entry?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!entry) return null;
  const left = entry.unsettledQuantity;
  const used = rows.reduce((s, r) => s + (Number.parseInt(r.quantity, 10) || 0), 0);
  const remaining = left - used;
  const patch = (key, changes) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...changes } : r)));
  const lineTotal = (r) => (Number.parseInt(r.quantity, 10) || 0) * (Number(r.unitPrice) || 0);

  const validate = () => {
    if (used < 1) return 'Enter the quantity for at least one customer.';
    if (remaining < 0) return `Only ${left} left to settle, but ${used} entered.`;
    for (const [i, r] of rows.entries()) {
      const n = i + 1;
      if (!(Number.parseInt(r.quantity, 10) > 0)) return `Row ${n}: enter the quantity.`;
      if (r.unitPrice === '' || Number(r.unitPrice) < 0) return `Row ${n}: enter the price per unit.`;
      if (r.payment !== 'FULL' && !r.customerName.trim()) return `Row ${n}: a customer is needed when it is not paid in full.`;
      if (r.payment === 'PARTIAL' && !(Number(r.amountPaid) > 0 && Number(r.amountPaid) < lineTotal(r))) return `Row ${n}: the amount paid must be more than 0 and less than ${formatMoney(lineTotal(r))}.`;
      if (r.method === 'BANK' && r.payment !== 'LOAN' && !r.bankId) return `Row ${n}: choose the bank.`;
    }
    return '';
  };

  const submit = async (e) => {
    e.preventDefault();
    const problem = validate();
    if (problem) { setError(problem); return; }
    setBusy(true);
    setError('');
    try {
      const res = await settleWarehouseEntry(entry.id, {
        saleDate: saleDate || undefined,
        lines: rows.map((r) => ({
          customerId: r.customerId || undefined,
          customerName: r.customerId ? undefined : (r.customerName.trim() || undefined),
          quantity: Number.parseInt(r.quantity, 10),
          unitPrice: Number(r.unitPrice),
          amountPaid: r.payment === 'FULL' ? undefined : r.payment === 'LOAN' ? 0 : Number(r.amountPaid),
          paymentMethod: r.method,
          bankId: r.method === 'BANK' && r.payment !== 'LOAN' ? r.bankId : undefined,
        })),
      });
      setResult(res);
      onSettled();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open title="Settle into sales" onClose={onClose} size="lg">
      {result ? (
        <div className="space-y-3">
          <p className="text-sm font-medium text-green-700">
            {result.saleNumbers.length} {result.saleNumbers.length === 1 ? 'sale' : 'sales'} created.
          </p>
          <ul className="space-y-1 text-sm text-ink-700">
            {result.saleNumbers.map((n) => <li key={n} className="tabular">{n}</li>)}
          </ul>
          {result.entry.unsettledQuantity > 0 && (
            <p className="text-sm text-ink-500">{result.entry.unsettledQuantity} units are still left to settle on this entry.</p>
          )}
          <div className="flex justify-end"><button type="button" onClick={onClose} className="btn btn-primary">Close</button></div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="rounded-2xl border border-cream-200 bg-cream-50/70 px-4 py-3">
            <p className="text-base font-semibold text-ink-900">{entry.productName}</p>
            <p className="text-xs text-ink-400">
              Given out {entry.quantity} {entry.unit} · <span className="font-semibold text-ink-700">{left} left to settle</span>
              {entry.note ? ` · ${entry.note}` : ''}
            </p>
          </div>

          <label className="block max-w-[14rem]">
            <span className="label">Sale date</span>
            <input type="date" className="input" value={saleDate} max={toLocalIsoDate(new Date())} onChange={(e) => setSaleDate(e.target.value)} />
          </label>

          <div className="space-y-3">
            {rows.map((r, i) => (
              <div key={r.key} className="space-y-3 rounded-2xl border p-3" style={{ borderColor: 'var(--card-border)' }}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-ink-400">Customer {i + 1}</span>
                  {rows.length > 1 && (
                    <button type="button" onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))} className="text-xs text-red-600">Remove</button>
                  )}
                </div>
                <CustomerInput value={r} onChange={(c) => patch(r.key, c)} placeholder="Customer name (optional if paid in full)" />
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="period-mini">Quantity</span>
                    <input type="number" inputMode="numeric" min="1" className="input" value={r.quantity} onChange={(e) => patch(r.key, { quantity: e.target.value })} />
                  </label>
                  <label className="block">
                    <span className="period-mini">Price per unit</span>
                    <input type="number" inputMode="decimal" min="0" step="0.01" className="input" value={r.unitPrice} onChange={(e) => patch(r.key, { unitPrice: e.target.value })} />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="period-mini">Payment</span>
                    <select className="input" value={r.payment} onChange={(e) => patch(r.key, { payment: e.target.value })}>
                      <option value="FULL">Paid in full</option>
                      <option value="PARTIAL">Partly paid</option>
                      <option value="LOAN">On loan (not paid)</option>
                    </select>
                  </label>
                  {r.payment === 'PARTIAL' ? (
                    <label className="block">
                      <span className="period-mini">Amount paid</span>
                      <input type="number" inputMode="decimal" min="0" step="0.01" className="input" value={r.amountPaid} onChange={(e) => patch(r.key, { amountPaid: e.target.value })} />
                    </label>
                  ) : <div />}
                </div>
                {r.payment !== 'LOAN' && (
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="period-mini">Paid by</span>
                      <select className="input" value={r.method} onChange={(e) => patch(r.key, { method: e.target.value })}>
                        <option value="CASH">Cash</option>
                        <option value="BANK">Bank</option>
                      </select>
                    </label>
                    {r.method === 'BANK' && (
                      <label className="block">
                        <span className="period-mini">Bank</span>
                        <BankSelect value={r.bankId} onChange={(id) => patch(r.key, { bankId: id })} />
                      </label>
                    )}
                  </div>
                )}
                <p className="text-right text-sm text-ink-500">Total: <span className="font-semibold text-ink-900 tabular">{formatMoney(lineTotal(r))}</span></p>
              </div>
            ))}
          </div>

          <button type="button" onClick={() => setRows((rs) => [...rs, newRow(Math.max(remaining, 0) || '')])} className="btn btn-secondary btn-sm">
            <Icon name="plus" size={15} /> Add another customer
          </button>

          <p className={`text-sm font-medium ${remaining < 0 ? 'text-red-600' : 'text-ink-500'}`}>
            {remaining < 0 ? `${-remaining} too many` : `${remaining} still unassigned after this`}
          </p>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} className="btn btn-secondary">Cancel</button>
            <button type="submit" disabled={busy || remaining < 0} className="btn btn-primary">{busy ? 'Saving...' : 'Create sales'}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
