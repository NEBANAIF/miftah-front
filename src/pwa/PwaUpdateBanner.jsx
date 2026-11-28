import React from 'react';
import { applyUpdate, usePwa } from './pwa.js';

/** "A new version is available" - appears only when a newer build has been downloaded and is waiting. */
export default function PwaUpdateBanner() {
  const { updateReady } = usePwa();
  if (!updateReady) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-3 z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-overlay bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-5 md:left-auto md:right-5 md:mx-0"
      style={{ background: 'var(--card-bg)', borderColor: 'var(--card-border)', color: 'var(--text)', fontFamily: 'var(--font-ui)' }}
    >
      <span className="text-sm font-medium">A new version is available.</span>
      <button type="button" onClick={applyUpdate} className="btn btn-primary btn-sm shrink-0">Update</button>
    </div>
  );
}
