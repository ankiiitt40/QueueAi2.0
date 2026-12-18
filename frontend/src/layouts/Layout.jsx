import { useState } from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutGrid,
  PenTool,
  Calendar,
  Workflow,
  BarChart3,
  ShieldCheck,
  Settings,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  ArrowUpRight,
} from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import useAccountStore from '../store/useAccountStore';
import SafeAvatar from '../components/SafeAvatar';

const navItems = [
  { icon: LayoutGrid, label: 'Overview', path: '/' },
  { icon: PenTool, label: 'Composer', path: '/generate' },
  { icon: Calendar, label: 'Schedule', path: '/schedule' },
  { icon: Workflow, label: 'Automation', path: '/automation' },
  { icon: BarChart3, label: 'Analytics', path: '/analytics' },
  { icon: ShieldCheck, label: 'Audit', path: '/audit' },
  { icon: Settings, label: 'Settings', path: '/settings' },
];

export default function Layout() {
  const { user, logout } = useAuthStore();
  const { accounts, selectedAccountId } = useAccountStore();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const selectedAccount = accounts.find((a) => a._id === selectedAccountId);
  const displayName = selectedAccount
    ? `@${selectedAccount.username}`
    : user?.username || 'Workspace';

  const renderSidebar = ({ isMobile = false }) => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        {/* Brand */}
        <div className="mb-8 flex items-center justify-between px-2">
          {(!collapsed || isMobile) && (
            <Link to="/" className="flex items-center gap-2 no-underline">
              <span className="inline-block h-3 w-3 rounded-xs bg-brand" />
              <span className="text-lg font-black tracking-tight text-ink">
                QUEUEAI.
              </span>
            </Link>
          )}
          {!isMobile && (
            <button
              onClick={() => setCollapsed((c) => !c)}
              aria-label="Toggle sidebar"
              className="rounded-md border border-grey-neutral bg-surface p-1.5 text-ink hover:border-ink"
            >
              {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            </button>
          )}
          {isMobile && (
            <button
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="rounded-md border border-grey-neutral bg-surface p-1.5 text-ink"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => isMobile && setMobileOpen(false)}
                className={`group relative flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold no-underline transition-colors ${
                  active
                    ? 'bg-ink text-white'
                    : 'text-grey-data hover:bg-grey-sync hover:text-ink'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeNavBar"
                    className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r bg-brand"
                  />
                )}
                <Icon size={17} className={active ? 'text-brand' : 'text-ink'} />
                {(!collapsed || isMobile) && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer / Profile */}
      <div className="space-y-3 border-t border-grey-neutral pt-4">
        {(!collapsed || isMobile) && user?.plan === 'free' && (
          <Link
            to="/pricing"
            onClick={() => isMobile && setMobileOpen(false)}
            className="flex items-center justify-between rounded-md border border-ink bg-yellow px-3 py-2.5 text-xs font-bold text-ink no-underline hover:bg-brand"
          >
            <span>Upgrade Plan</span>
            <ArrowUpRight size={14} />
          </Link>
        )}

        <div className="flex items-center gap-3 rounded-md border border-grey-neutral bg-surface p-2.5">
          <SafeAvatar
            seed={displayName}
            className="h-9 w-9 shrink-0 rounded-md border border-ink/15 bg-canvas"
          />
          {(!collapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-ink">{displayName}</p>
              <button
                onClick={logout}
                className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-grey-glitch hover:text-brand"
              >
                <LogOut size={11} />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-grey-neutral bg-canvas transition-all duration-200 lg:block ${
          collapsed ? 'w-[76px]' : 'w-[240px]'
        }`}
      >
        <div className="sticky top-0 h-screen">
          {renderSidebar({})}
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="fixed top-0 right-0 left-0 z-40 flex h-14 items-center justify-between border-b border-grey-neutral bg-canvas/95 px-4 backdrop-blur-sm lg:hidden">
        <Link to="/" className="flex items-center gap-2 no-underline">
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-brand" />
          <span className="text-base font-black tracking-tight text-ink">QUEUEAI.</span>
        </Link>
        <button
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
          className="rounded-md border border-grey-neutral bg-surface p-2 text-ink"
        >
          <Menu size={18} />
        </button>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-50 bg-ink/40 lg:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed top-0 bottom-0 left-0 z-50 w-64 border-r border-ink bg-canvas lg:hidden"
            >
              {renderSidebar({ isMobile: true })}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="min-w-0 flex-1 pt-14 lg:pt-0">
        <Outlet />
      </main>
    </div>
  );
}
