import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  HiOutlineHome,
  HiOutlineUsers,
  HiOutlineInboxArrowDown,
  HiOutlineBanknotes,
  HiOutlineBuildingLibrary,
  HiOutlineCog6Tooth,
  HiOutlineArrowRightOnRectangle,
  HiOutlineKey,
  HiOutlineBars3,
  HiOutlineXMark,
  HiOutlineChevronDown,
  HiOutlineChevronDoubleLeft,
  HiOutlineChevronDoubleRight,
} from 'react-icons/hi2';
import { useAuth } from './AuthContext.jsx';
import ChangePasswordModal from './components/ChangePasswordModal.jsx';

const links = [
  { to: '/', end: true, label: 'Dashboard', icon: HiOutlineHome },
  { to: '/users', label: 'Users', icon: HiOutlineUsers },
  { to: '/loads', label: 'Loads', icon: HiOutlineInboxArrowDown },
  { to: '/withdrawals', label: 'Withdrawals', icon: HiOutlineBanknotes },
  { to: '/treasury', label: 'Treasury', icon: HiOutlineBuildingLibrary },
  { to: '/settings', label: 'Settings', icon: HiOutlineCog6Tooth },
];

const titles = {
  '/': ['Dashboard', 'Operations overview'],
  '/users': ['Users', 'Accounts, credits, and passwords'],
  '/loads': ['Loads', 'Verify deposits before crediting'],
  '/withdrawals': ['Withdrawals', 'Approve, reject, or retry payouts'],
  '/treasury': ['Treasury', 'Payout wallets'],
  '/settings': ['Settings', 'Limits, fees, and payout mode'],
};

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('tf_admin_sidebar') === '1');
  const [menu, setMenu] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const menuRef = useRef(null);
  const [title, subtitle] = titles[location.pathname] || ['Admin', ''];
  const initial = (user?.name || user?.username || 'A').slice(0, 1).toUpperCase();

  useEffect(() => {
    localStorage.setItem('tf_admin_sidebar', collapsed ? '1' : '0');
  }, [collapsed]);

  useEffect(() => {
    function close(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false);
    }
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <div className={`app-shell${collapsed ? ' collapsed' : ''}`}>
      <div className={`overlay${mobileOpen ? ' show' : ''}`} onClick={() => setMobileOpen(false)} />
      <aside className={`sidebar${mobileOpen ? ' open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">TA</div>
          <div className="brand-copy">
            <strong>TokenFlow</strong>
            <span>Admin control</span>
          </div>
        </div>
        <nav className="nav">
          {links.map(({ to, end, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={end} title={label} onClick={() => setMobileOpen(false)}>
              <Icon />
              <span className="nav-label">{label}</span>
            </NavLink>
          ))}
        </nav>
        <button
          className="collapse-btn"
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <HiOutlineChevronDoubleRight /> : <HiOutlineChevronDoubleLeft />}
          <span className="nav-label">{collapsed ? 'Expand' : 'Collapse'}</span>
        </button>
      </aside>
      <div className="workspace">
        <header className="navbar">
          <button className="menu-btn" type="button" onClick={() => setMobileOpen((v) => !v)}>
            {mobileOpen ? <HiOutlineXMark size={20} /> : <HiOutlineBars3 size={20} />}
          </button>
          <div className="navbar-title">
            <div className="top-meta">Operations console</div>
            <strong>{title}</strong>
            <span className="top-meta hide-sm">{subtitle}</span>
          </div>
          <div className="profile-wrap" ref={menuRef}>
            <button className="profile-btn" type="button" onClick={() => setMenu((v) => !v)}>
              <span className="avatar">{initial}</span>
              <span className="profile-copy">
                <strong>{user?.name || user?.username}</strong>
                <small>@{user?.username}</small>
              </span>
              <HiOutlineChevronDown />
            </button>
            {menu && (
              <div className="profile-menu">
                <div className="profile-menu-head">
                  <div className="avatar">{initial}</div>
                  <div>
                    <strong>{user?.name || user?.username}</strong>
                    <small>@{user?.username} · administrator</small>
                  </div>
                </div>
                <button className="nav-btn" type="button" onClick={() => { setMenu(false); setPasswordOpen(true); }}>
                  <HiOutlineKey />
                  Change password
                </button>
                <button className="nav-btn" type="button" onClick={logout}>
                  <HiOutlineArrowRightOnRectangle />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </header>
        <main className="main">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <ChangePasswordModal open={passwordOpen} onClose={() => setPasswordOpen(false)} />
    </div>
  );
}
