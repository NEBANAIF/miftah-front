import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { visibleSections } from '../navigation.js';
import Icon from '../components/Icon.jsx';
import { useNotificationCounts } from '../notifications/NotificationCountsContext.jsx';

// Phone-only tab bar. It shows the first four of these pages the signed-in user is allowed to open,
// plus "More" which opens the full menu. Same permission rules as the sidebar, so nobody sees a tab they cannot use.
const PREFERRED = ['/dashboard', '/pos', '/sales-history', '/inventory', '/warehouse', '/customers', '/purchases', '/finance', '/reports'];
const SHORT_LABEL = { '/sales-history': 'Sales' }; // "Sales History" is too long for a tab

export default function BottomNav({ onOpenMenu }) {
  const { hasPermission, user } = useAuth();
  const { counts } = useNotificationCounts();
  const unread = counts?.unread ?? 0;

  const allowed = visibleSections(hasPermission, user).flatMap((s) => s.items).filter((i) => i.to);
  const tabs = PREFERRED.map((to) => allowed.find((i) => i.to === to)).filter(Boolean).slice(0, 4);

  return (
    <nav aria-label="Quick navigation" className="bottom-nav md:hidden">
      {tabs.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) => `bottom-tab ${isActive ? 'is-active' : ''}`}
        >
          <span className="bottom-tab-icon">
            <Icon name={item.icon || 'dashboard'} size={20} strokeWidth={2} />
          </span>
          <span className="bottom-tab-label">{SHORT_LABEL[item.to] ?? item.label}</span>
        </NavLink>
      ))}
      <button type="button" onClick={onOpenMenu} className="bottom-tab" aria-label="Open menu">
        <span className="bottom-tab-icon">
          <Icon name="menu" size={20} strokeWidth={2} />
          {unread > 0 && <span className="bottom-tab-dot" aria-hidden="true" />}
        </span>
        <span className="bottom-tab-label">More</span>
      </button>
    </nav>
  );
}
