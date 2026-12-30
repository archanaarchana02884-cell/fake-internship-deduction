import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  History,
  Search,
  Download,
  Trash2,
  Eye,
  X,
  Lock,
  Sparkles,
  FileSpreadsheet,
  Loader2,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { exportScanToPdf } from '../lib/export.js';
import ScanResultView from '../components/ScanResultView.jsx';

export default function HistoryPage({ onOpenAuth, onNotify }) {
  const { user, loading: authLoading } = useAuth();
  const [scans, setScans] = useState([]);
  const [stats, setStats] = useState(null);
  const [trend, setTrend] = useState([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [verdictFilter, setVerdictFilter] = useState('All');
  const [selectedScan, setSelectedScan] = useState(null);

  const loadData = async (q = query, verdict = verdictFilter) => {
    if (!user) return;
    setLoading(true);
    try {
      const [listRes, statsRes] = await Promise.all([
        api.listScans({ q, verdict }),
        api.stats(),
      ]);
      setScans(listRes.scans || []);
      setStats(statsRes.user);
      setTrend(statsRes.recentTrend || []);
    } catch (err) {
      onNotify?.(err.message || 'Could not load scan history', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) loadData();
  }, [user, verdictFilter]);

  const handleDelete = async (id) => {
    try {
      await api.deleteScan(id);
      onNotify?.('Scan report removed from history.', 'success');
      if (selectedScan?.id === id) setSelectedScan(null);
      loadData();
    } catch (err) {
      onNotify?.(err.message || 'Failed to delete scan', 'error');
    }
  };

  const handleCsvExport = async () => {
    try {
      await api.downloadHistoryCsv();
      onNotify?.('Downloaded scan history CSV!', 'success');
    } catch (err) {
      onNotify?.(err.message || 'Export failed', 'error');
    }
  };

  if (authLoading) {
    return (
      <div className="py-28 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-8 sm:p-10 text-center space-y-5 shadow-xl"
        >
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Sign In to Access Scan History
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Your saved internship verification reports, interactive analytics charts, and CSV exports are securely tied to your account.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link
              to="/login"
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-bold text-sm hover:opacity-95 transition flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" /> User Login / Demo Account
            </Link>
            <Link
              to="/admin/login"
              className="px-6 py-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-300 font-semibold text-sm hover:bg-amber-500/20 transition"
            >
              Admin Portal
            </Link>
          </div>
          <p className="text-[11px] font-mono text-slate-500 pt-1">
            Demo: demo@internshield.app / Demo@1234 (includes 3 sample scans!)
          </p>
        </motion.div>
      </div>
    );
  }

  const pieData = [
    { name: 'Safe', value: stats?.safeCount || 0, color: '#10b981' },
    { name: 'Suspicious', value: stats?.suspiciousCount || 0, color: '#f59e0b' },
    { name: 'High Risk', value: stats?.highRiskCount || 0, color: '#ef4444' },
  ].filter((d) => d.value > 0);

  const badgeCls = (verdict) =>
    verdict === 'Safe'
      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30'
      : verdict === 'Suspicious'
      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30'
      : 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/25 text-cyan-600 dark:text-cyan-300 text-xs font-semibold">
            <History className="w-3.5 h-3.5" /> Personal Verification Dashboard
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Scan History & Analytics
          </h1>
        </div>
        <button
          onClick={handleCsvExport}
          disabled={scans.length === 0}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-sm transition cursor-pointer shadow-lg shadow-emerald-500/20"
        >
          <FileSpreadsheet className="w-4 h-4" /> Export Full History CSV
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Saved Scans', val: stats?.totalScans ?? 0, color: 'text-slate-900 dark:text-white' },
          { label: 'Safe Offers', val: stats?.safeCount ?? 0, color: 'text-emerald-500' },
          { label: 'Suspicious / Caution', val: stats?.suspiciousCount ?? 0, color: 'text-amber-500' },
          { label: 'High Risk Scams', val: stats?.highRiskCount ?? 0, color: 'text-rose-500' },
        ].map((k) => (
          <div
            key={k.label}
            className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-5"
          >
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{k.label}</p>
            <p className={`font-display text-3xl font-extrabold mt-1 ${k.color}`}>{k.val}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      {trend.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white mb-4">
              Verdict Distribution
            </h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={80} paddingAngle={4}>
                    {pieData.map((d) => (
                      <Cell key={d.name} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 12, color: '#f8fafc', fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-4 text-xs mt-2">
              {pieData.map((d) => (
                <span key={d.name} className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                  {d.name} ({d.value})
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-500" /> Recent Trust Score Trend
              </h3>
              <span className="text-xs text-slate-500">Avg Trust: {stats?.avgTrustScore ?? 0}/100</span>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="trustGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                  <XAxis dataKey="company" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 12, color: '#f8fafc', fontSize: 12 }}
                  />
                  <Area type="monotone" dataKey="trustScore" name="Trust Score" stroke="#10b981" strokeWidth={2.5} fill="url(#trustGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadData(query, verdictFilter);
          }}
          className="relative flex-1 flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search role, company, email, or URL..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-2xl bg-slate-900 dark:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
          >
            Filter
          </button>
        </form>

        <div className="flex gap-1.5 flex-wrap">
          {['All', 'Safe', 'Suspicious', 'High Risk'].map((v) => (
            <button
              key={v}
              onClick={() => setVerdictFilter(v)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                verdictFilter === v
                  ? 'bg-emerald-500 text-slate-950 border-emerald-500'
                  : 'bg-white dark:bg-[#0D1424] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-emerald-500" />
          </div>
        ) : scans.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <p className="font-semibold text-slate-800 dark:text-slate-200">No scans match your filters</p>
            <p className="text-xs text-slate-500">Run a scan on the Checker page to save reports here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/70 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Internship & Company</th>
                  <th className="px-4 py-3.5 font-semibold">Verdict</th>
                  <th className="px-4 py-3.5 font-semibold">Trust / Risk</th>
                  <th className="px-4 py-3.5 font-semibold">Flags</th>
                  <th className="px-4 py-3.5 font-semibold">Date</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                {scans.map((scan) => (
                  <tr key={scan.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900 dark:text-white">{scan.title}</p>
                      <p className="text-xs text-slate-500">{scan.company}</p>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${badgeCls(scan.verdict)}`}>
                        {scan.verdict}
                      </span>
                    </td>
                    <td className="px-4 py-4 font-mono text-xs">
                      <span className="font-bold text-slate-900 dark:text-white">{scan.trustScore}</span>
                      <span className="text-slate-400"> / {scan.riskScore} risk</span>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-600 dark:text-slate-300">
                      {scan.flags?.length || 0} warning(s)
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-500">
                      {String(scan.createdAt || '').slice(0, 10)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSelectedScan(scan)}
                          title="Inspect full report"
                          className="p-2 rounded-lg hover:bg-emerald-500/15 text-slate-500 hover:text-emerald-500 transition cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => exportScanToPdf(scan)}
                          title="Download PDF report"
                          className="p-2 rounded-lg hover:bg-cyan-500/15 text-slate-500 hover:text-cyan-500 transition cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(scan.id)}
                          title="Delete scan"
                          className="p-2 rounded-lg hover:bg-rose-500/15 text-slate-500 hover:text-rose-500 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inspect Modal */}
      <AnimatePresence>
        {selectedScan && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedScan(null)}
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm overflow-y-auto p-4 sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-5xl mx-auto rounded-3xl bg-slate-50 dark:bg-[#070B14] border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-2xl"
            >
              <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-200 dark:border-slate-800">
                <span className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  Saved Audit Report #{selectedScan.id}
                </span>
                <button
                  onClick={() => setSelectedScan(null)}
                  className="p-2 rounded-xl bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ScanResultView scan={selectedScan} savedToHistory />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
