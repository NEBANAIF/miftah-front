import React from 'react';
import { useLocation } from 'react-router-dom';
import BranchSelector from '../branch/BranchSelector.jsx';
import Icon from '../components/Icon.jsx';
import NotificationBell from '../components/NotificationBell.jsx';
import UserMenu from '../components/UserMenu.jsx';
import { useAppName } from '../config/BrandContext.jsx';
import LanguageSwitcher from '../i18n/LanguageSwitcher.jsx';
import { NAV_SECTIONS } from '../navigation.js';

export default function Topbar({ onOpenMenu }) {
  const { appName } = useAppName();
  const { pathname } = useLocation();
  const current = NAV_SECTIONS.flatMap((s) => s.items).find((i) => i.to === pathname);

  return (
    <header
      className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-x-2 gap-y-2 px-3 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))] sm:px-5 md:min-h-14 md:flex-nowrap md:py-2"
      style={{
        background: 'var(--bg-translucent)',
        borderBottom: '1px solid var(--card-border)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        fontFamily: 'var(--font-ui)',
      }}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        {/* Phone: the app brand (the page's own heading is shown right below, so the name is not repeated here) */}
        <div className="flex min-w-0 items-center gap-2.5 md:hidden">
          <img src="/icons/icon-192.png" alt="" width="34" height="34" className="h-[34px] w-[34px] shrink-0 rounded-[10px] shadow-xs" />
          <span className="truncate text-[17px] font-bold leading-none" style={{ color: 'var(--text)', fontFamily: 'var(--font-heading)' }}>
            {appName}
          </span>
        </div>
        {/* Desktop / tablet: breadcrumb + branch picker */}
        {current && (
          <div className="hidden min-w-0 items-center gap-2 md:flex">
            <span style={{ color: 'var(--kpi-accent, #a3a676)' }}>
              <Icon name={current.icon || 'dashboard'} size={16} />
            </span>
            <span className="truncate text-sm font-medium" style={{ color: 'var(--text)' }}>
              {current.label}
            </span>
            <span className="mx-1 h-4 w-px" style={{ background: 'var(--card-border)' }} aria-hidden="true" />
          </div>
        )}
        <div className="hidden min-w-0 md:block">
          <BranchSelector />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
        <LanguageSwitcher />
        <NotificationBell />
        <UserMenu />
      </div>

      {/* Phone: branch picker gets a full row of its own (hidden when it has nothing to show) */}
      <div className="w-full min-w-0 empty:hidden md:hidden">
        <BranchSelector />
      </div>
    </header>
  );
}
