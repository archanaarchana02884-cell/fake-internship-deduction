import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  ShieldAlert,
  Menu,
  X,
  Sun,
  Moon,
  LogOut,
  History,
  Radar,
  BellRing,
  Cpu,
  UserCircle2,
  Home,
  Wallet,
  BadgeCheck,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const navLinks = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/checker', label: 'Scanner', icon: Radar },
  { to: '/genuine-internships', label: 'Genuine', icon: BadgeCheck },
  { to: '/stipend-internships', label: 'Stipend', icon: Wallet },
  { to: '/history', label: 'History', icon: History },
  { to: '/alerts', label: 'Alerts', icon: BellRing },
  { to: '/architecture', label: 'Tech', icon: Cpu },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { dark, toggleTheme } = useTheme();
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-[#070B14]/80 backdrop-blur-xl">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="relative h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition-transform">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div className="leading-tight">
            <span className="font-display font-extrabold text-lg tracking-tight text-slate-900 dark:text-white">
              Intern<span className="text-emerald-500">Shield</span>
            </span>
            <p className="text-[10px] font-medium uppercase tracking-widest text-slate-500 dark:text-slate-400 hidden sm:block">
              Scam Detection Portal
            </p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-0.5 bg-slate-100/80 dark:bg-slate-900/70 p-1 rounded-xl border border-slate-200/70 dark:border-slate-800">
          {navLinks.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `relative px-2.5 xl:px-3 py-2 rounded-lg text-xs xl:text-sm font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  isActive
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200/70 dark:border-slate-700/80"
                    />
                  )}
                  <Icon className="w-3.5 h-3.5 xl:w-4 xl:h-4 relative z-10" />
                  <span className="relative z-10">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-emerald-500 hover:border-emerald-500/40 transition-colors cursor-pointer"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {user ? (
            <div className="hidden sm:flex items-center gap-2">
              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-600 dark:text-amber-300 text-xs font-bold hover:bg-amber-500/25 transition"
                >
                  <ShieldAlert className="w-3.5 h-3.5" /> Admin Panel
                </Link>
              )}
              <div
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border ${
                  isAdmin
                    ? 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-300'
                    : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                <UserCircle2 className="w-4 h-4 shrink-0" />
                <span className="text-xs font-semibold max-w-[110px] truncate">{user.name}</span>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-rose-500/40 hover:text-rose-500 text-slate-500 dark:text-slate-400 transition-colors cursor-pointer"
                title="Sign out & revoke token"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-1.5">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 transition shadow-sm"
              >
                <UserCircle2 className="w-3.5 h-3.5" /> User Login
              </Link>
              <Link
                to="/admin/login"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-300 font-bold text-xs hover:bg-amber-500/20 transition"
              >
                <ShieldAlert className="w-3.5 h-3.5" /> Admin
              </Link>
            </div>
          )}

          {/* Mobile Menu Trigger */}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden overflow-hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1220]"
          >
            <div className="px-4 py-4 space-y-1.5">
              {navLinks.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                      isActive
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </NavLink>
              ))}
              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-bold bg-amber-500/15 text-amber-600 dark:text-amber-300"
                >
                  <ShieldAlert className="w-4 h-4" /> Admin Console
                </Link>
              )}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                {user ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                      {user.name} ({user.role})
                    </span>
                    <button
                      onClick={handleLogout}
                      className="px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-500 text-xs font-semibold flex items-center gap-1"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Sign Out
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs text-center"
                    >
                      User Login
                    </Link>
                    <Link
                      to="/admin/login"
                      onClick={() => setMobileOpen(false)}
                      className="py-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-300 font-bold text-xs text-center"
                    >
                      Admin Login
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
