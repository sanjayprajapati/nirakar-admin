import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: '📊' },
  { to: '/events', label: 'Events & Games', icon: '🎯' },
  { to: '/registrations', label: 'Registrations', icon: '👧' },
  { to: '/payments', label: 'Payments & Ledger', icon: '💳' },
  { to: '/check-in', label: 'Entry Check-in', icon: '✅' },
  { to: '/reports', label: 'CSV Reports', icon: '📥' },
  { to: '/audit-logs', label: 'Audit Logs', icon: '🛡️' },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const envMode = import.meta.env.VITE_APP_ENV || 'staging';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="admin-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-title">Nirakar Satguru</div>
          <div className="brand-sub">Kids Event Admin</div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className={`env-pill env-${envMode}`}>
            ENV: {envMode.toUpperCase()}
          </span>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
      )}

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn-icon mobile-menu-btn"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle Menu"
            >
              ☰
            </button>
            <span className="topbar-title">
              {import.meta.env.VITE_APP_NAME || 'Nirakar Satguru Admin'}
            </span>
          </div>

          <div className="topbar-right">
            <div className="user-chip">
              <strong>{user?.name || user?.email || 'Admin'}</strong>
              {user?.role && <span className="role-tag">{user.role}</span>}
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
