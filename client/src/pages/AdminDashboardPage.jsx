import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShieldAlert,
  Database,
  Users,
  Flag,
  Briefcase,
  Activity,
  Lock,
  Unlock,
  CheckCircle2,
  XCircle,
  Trash2,
  Plus,
  Loader2,
  ShieldCheck,
  UserX,
  UserCheck,
  RefreshCw,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

const tabs = [
  { id: 'overview', label: 'Overview & DB', icon: Database },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'reports', label: 'Scam Moderation', icon: Flag },
  { id: 'internships', label: 'Manage Internships', icon: Briefcase },
  { id: 'audit', label: 'Security Logs', icon: Activity },
];

export default function AdminDashboardPage({ onNotify }) {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [internships, setInternships] = useState([]);
  const [logs, setLogs] = useState([]);
  const [logFilter, setLogFilter] = useState('All');
  const [loading, setLoading] = useState(false);

  const [newIntern, setNewIntern] = useState({
    title: '',
    company: '',
    roleCategory: 'Software Engineering',
    educationLevel: "Bachelor's (B.Tech / B.Sc / BCA)",
    isStipend: true,
    stipendMonthly: '',
    stipendCurrency: 'INR',
    durationMonths: 3,
    workMode: 'Remote',
    location: 'Remote',
    skills: 'React, JavaScript, Git',
    officialUrl: 'https://',
    recruiterEmail: '',
    deadline: '2027-04-30',
    description: '',
  });
  const [creatingIntern, setCreatingIntern] = useState(false);

  const loadTab = async (tab = activeTab) => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      if (tab === 'overview') {
        const d = await api.admin.overview();
        setOverview(d);
      } else if (tab === 'users') {
        const d = await api.admin.users();
        setUsers(d.users || []);
      } else if (tab === 'reports') {
        const d = await api.admin.reports();
        setReports(d.reports || []);
      } else if (tab === 'internships') {
        const d = await api.listInternships({ type: 'all' });
        setInternships(d.internships || []);
      } else if (tab === 'audit') {
        const d = await api.admin.auditLogs(logFilter);
        setLogs(d.logs || []);
      }
    } catch (err) {
      onNotify?.(err.message || 'Failed to load admin data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) loadTab(activeTab);
  }, [isAdmin, activeTab, logFilter]);

  if (authLoading) {
    return (
      <div className="py-28 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20">
        <div className="rounded-3xl border border-amber-500/30 bg-white dark:bg-[#0D1424] p-10 text-center space-y-5 shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            403 — Administrator Access Required
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {user
              ? `You are currently signed in as "${user.email}" (${user.role}). Standard user accounts cannot access the Admin Console.`
              : 'Please authenticate through the dedicated Admin Security Portal to manage the database and security logs.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/admin/login"
              className="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition"
            >
              Go to Admin Login
            </Link>
            <Link
              to="/"
              className="px-6 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-sm"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const toggleUserActive = async (u) => {
    try {
      await api.admin.updateUserStatus(u.id, { isActive: !u.isActive });
      onNotify?.(`${u.email} ${u.isActive ? 'suspended' : 'reactivated'}.`, 'success');
      loadTab('users');
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  const unlockUser = async (u) => {
    try {
      await api.admin.updateUserStatus(u.id, { unlock: true });
      onNotify?.(`${u.email} unlocked.`, 'success');
      loadTab('users');
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  const moderateReport = async (id, status) => {
    try {
      await api.admin.moderateReport(id, status);
      onNotify?.(`Report #${id} marked "${status}".`, 'success');
      loadTab('reports');
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  const deleteReport = async (id) => {
    try {
      await api.admin.deleteReport(id);
      onNotify?.(`Report #${id} deleted.`, 'success');
      loadTab('reports');
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  const handleCreateInternship = async (e) => {
    e.preventDefault();
    setCreatingIntern(true);
    try {
      await api.createInternship({
        ...newIntern,
        stipendMonthly: newIntern.isStipend ? Number(newIntern.stipendMonthly) || 0 : 0,
        durationMonths: Number(newIntern.durationMonths) || 3,
        skills: newIntern.skills.split(',').map((s) => s.trim()).filter(Boolean),
      });
      onNotify?.('Published verified internship to SQLite catalog!', 'success');
      setNewIntern((p) => ({ ...p, title: '', company: '', description: '', stipendMonthly: '' }));
      loadTab('internships');
    } catch (err) {
      onNotify?.(err.message || 'Could not create internship', 'error');
    } finally {
      setCreatingIntern(false);
    }
  };

  const deleteInternship = async (id) => {
    try {
      await api.admin.deleteInternship(id);
      onNotify?.(`Removed internship #${id}.`, 'success');
      loadTab('internships');
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-300 text-xs font-bold">
            <ShieldAlert className="w-3.5 h-3.5" /> Administrator Console • RBAC Protected
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Platform Security & Database Control
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Signed in as <strong className="text-amber-500">{user.email}</strong> (8h JWT session)
          </p>
        </div>

        <button
          onClick={() => loadTab(activeTab)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1424] text-xs font-bold hover:border-amber-500/50 cursor-pointer self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Live Data
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
              activeTab === id
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {loading && activeTab !== 'internships' ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
        </div>
      ) : null}

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && overview && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
          <div className="rounded-3xl border border-emerald-500/30 bg-emerald-500/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-emerald-500 text-slate-950">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <p className="font-display font-bold text-sm text-emerald-700 dark:text-emerald-300">
                  SQLite Database Connected ({overview.database.file} • {overview.database.sizeKb} KB)
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {overview.database.engine} • {overview.database.tables.length} tables: {overview.database.tables.join(', ')}
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-500 text-slate-950 text-[11px] font-extrabold uppercase shrink-0 self-start sm:self-center">
              ● Live Online
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Registered Users', val: overview.metrics.usersCount, sub: `${overview.metrics.suspendedCount} suspended`, color: 'text-cyan-500' },
              { label: 'Total Scam Scans', val: overview.metrics.scansCount, sub: `${overview.metrics.highRiskScans} high risk`, color: 'text-emerald-500' },
              { label: 'Verified Internships', val: overview.metrics.internshipsCount, sub: 'In live catalog', color: 'text-indigo-400' },
              { label: 'Failed / Denied Events', val: overview.metrics.failedEvents, sub: `${overview.metrics.revokedTokens} revoked JWTs`, color: 'text-rose-500' },
            ].map((k) => (
              <div key={k.label} className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-5">
                <p className="text-xs font-semibold text-slate-500">{k.label}</p>
                <p className={`font-display text-3xl font-extrabold mt-1 ${k.color}`}>{k.val}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">{k.sub}</p>
              </div>
            ))}
          </div>

          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-500" /> Recent Platform Scans
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-500 uppercase border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 pr-4">Role / Company</th>
                    <th className="py-2.5 px-3">User</th>
                    <th className="py-2.5 px-3">Verdict</th>
                    <th className="py-2.5 px-3">Trust / Risk</th>
                    <th className="py-2.5 pl-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/70">
                  {overview.recentScans.map((s) => (
                    <tr key={s.id}>
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-slate-900 dark:text-white">{s.title}</p>
                        <p className="text-slate-500">{s.company}</p>
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-500">{s.userEmail || 'Guest'}</td>
                      <td className="py-3 px-3 font-bold">{s.verdict}</td>
                      <td className="py-3 px-3 font-mono">{s.trustScore} / {s.riskScore}</td>
                      <td className="py-3 pl-3 text-slate-500">{String(s.createdAt).slice(0, 16)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </motion.div>
      )}

      {/* USERS TAB */}
      {activeTab === 'users' && (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/70 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Account</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Scans</th>
                  <th className="px-4 py-3.5">Last Login</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900 dark:text-white">{u.name}</p>
                      <p className="text-xs font-mono text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                          u.role === 'admin'
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30'
                            : 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-500/30'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-xs space-x-1">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold ${
                          u.isActive ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Suspended'}
                      </span>
                      {u.isLocked && (
                        <span className="px-2 py-0.5 rounded-full font-bold bg-amber-500/15 text-amber-500">
                          Locked ({u.failedLoginAttempts})
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4 font-mono text-xs">{u.scanCount}</td>
                    <td className="px-4 py-4 text-xs text-slate-500">
                      {u.lastLoginAt ? String(u.lastLoginAt).slice(0, 16).replace('T', ' ') : 'Never'}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1.5">
                        {(u.isLocked || u.failedLoginAttempts > 0) && (
                          <button
                            onClick={() => unlockUser(u)}
                            className="p-2 rounded-lg bg-amber-500/15 text-amber-500 hover:bg-amber-500/25 cursor-pointer"
                            title="Unlock & reset failed attempts"
                          >
                            <Unlock className="w-4 h-4" />
                          </button>
                        )}
                        {u.id !== user.id && (
                          <button
                            onClick={() => toggleUserActive(u)}
                            className={`p-2 rounded-lg cursor-pointer ${
                              u.isActive
                                ? 'bg-rose-500/15 text-rose-500 hover:bg-rose-500/25'
                                : 'bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25'
                            }`}
                            title={u.isActive ? 'Suspend account' : 'Reactivate account'}
                          >
                            {u.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REPORTS MODERATION TAB */}
      {activeTab === 'reports' && (
        <div className="space-y-3">
          {reports.map((rep) => (
            <div
              key={rep.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900 dark:text-white">{rep.company}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-500 uppercase">
                    {rep.severity}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {rep.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{rep.reason}</p>
                <p className="text-[11px] font-mono text-slate-500">
                  Domain: {rep.domain || '—'} • Email: {rep.email_domain || '—'} • By: {rep.reporter_name}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => moderateReport(rep.id, 'Verified')}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verify
                </button>
                <button
                  onClick={() => moderateReport(rep.id, 'Rejected')}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
                <button
                  onClick={() => deleteReport(rep.id)}
                  className="p-2 rounded-xl bg-rose-500/15 text-rose-500 cursor-pointer"
                  title="Delete report"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MANAGE INTERNSHIPS TAB */}
      {activeTab === 'internships' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateInternship}
            className="lg:col-span-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 space-y-3.5 h-fit"
          >
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
              <Plus className="w-5 h-5 text-emerald-500" /> Publish Verified Internship
            </h2>
            <input
              required
              placeholder="Internship Title"
              value={newIntern.title}
              onChange={(e) => setNewIntern({ ...newIntern, title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            />
            <input
              required
              placeholder="Company Name"
              value={newIntern.company}
              onChange={(e) => setNewIntern({ ...newIntern, company: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newIntern.roleCategory}
                onChange={(e) => setNewIntern({ ...newIntern, roleCategory: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              >
                {['Software Engineering', 'Data Science & AI', 'UI/UX Design', 'Cybersecurity', 'Product & Marketing', 'Electronics & Core Eng', 'Finance & Business', 'Content & Operations'].map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
              <select
                value={newIntern.educationLevel}
                onChange={(e) => setNewIntern({ ...newIntern, educationLevel: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              >
                {["High School / Diploma", "Bachelor's (B.Tech / B.Sc / BCA)", "Bachelor's (B.Com / BBA / BA)", "Master's (M.Tech / M.Sc / MCA)", "MBA / Postgraduate Business", "PhD / Research Scholar", "Any / Self-Taught"].map((ed) => (
                  <option key={ed} value={ed}>{ed}</option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={newIntern.isStipend}
                onChange={(e) => setNewIntern({ ...newIntern, isStipend: e.target.checked })}
                className="accent-amber-500"
              />
              Paid Stipend Internship
            </label>
            {newIntern.isStipend && (
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  placeholder="Monthly Stipend"
                  value={newIntern.stipendMonthly}
                  onChange={(e) => setNewIntern({ ...newIntern, stipendMonthly: e.target.value })}
                  className="col-span-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                />
                <select
                  value={newIntern.stipendCurrency}
                  onChange={(e) => setNewIntern({ ...newIntern, stipendCurrency: e.target.value })}
                  className="px-2 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                >
                  {['INR', 'USD', 'EUR', 'GBP'].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            )}
            <input
              required
              type="url"
              placeholder="Official HTTPS URL"
              value={newIntern.officialUrl}
              onChange={(e) => setNewIntern({ ...newIntern, officialUrl: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
            />
            <textarea
              required
              minLength={15}
              rows={3}
              placeholder="Description & selection steps..."
              value={newIntern.description}
              onChange={(e) => setNewIntern({ ...newIntern, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            />
            <button
              type="submit"
              disabled={creatingIntern}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              {creatingIntern && <Loader2 className="w-4 h-4 animate-spin" />}
              Publish to Catalog
            </button>
          </form>

          <div className="lg:col-span-7 space-y-2.5 max-h-[650px] overflow-y-auto pr-1">
            {internships.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                    {item.title} — <span className="text-emerald-500">{item.company}</span>
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {item.roleCategory} • {item.educationLevel} • {item.isStipend ? `${item.stipendMonthly} ${item.stipendCurrency}/mo` : 'Academic / Unpaid'}
                  </p>
                </div>
                <button
                  onClick={() => deleteInternship(item.id)}
                  className="p-2 rounded-xl bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 cursor-pointer shrink-0"
                  title="Delete listing"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AUDIT LOGS TAB */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          <div className="flex gap-2">
            {['All', 'success', 'failed', 'denied'].map((st) => (
              <button
                key={st}
                onClick={() => setLogFilter(st)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase border cursor-pointer ${
                  logFilter === st
                    ? 'bg-amber-500 text-slate-950 border-amber-500'
                    : 'bg-white dark:bg-[#0D1424] border-slate-200 dark:border-slate-800 text-slate-500'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-50 dark:bg-slate-900/70 text-[10px] uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Time</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Actor / Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{String(l.created_at).slice(0, 19)}</td>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">{l.action}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {l.email || 'anonymous'} <span className="text-slate-400">({l.role})</span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                            l.status === 'success'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : l.status === 'denied'
                              ? 'bg-amber-500/15 text-amber-500'
                              : 'bg-rose-500/15 text-rose-500'
                          }`}
                        >
                          {l.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-sans text-slate-500 dark:text-slate-400">{l.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
