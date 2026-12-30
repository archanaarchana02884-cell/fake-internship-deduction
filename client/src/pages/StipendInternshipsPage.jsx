import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Wallet,
  Search,
  GraduationCap,
  Briefcase,
  RotateCcw,
  Loader2,
  TrendingUp,
  ArrowUpDown,
  ShieldCheck,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { api } from '../lib/api.js';
import InternshipCard from '../components/InternshipCard.jsx';

const SAVED_KEY = 'internshield_saved_internships';

export default function StipendInternshipsPage({ onNotify }) {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [filters, setFilters] = useState({ roles: [], educations: [], modes: [] });
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const [role, setRole] = useState('All');
  const [education, setEducation] = useState('All');
  const [mode, setMode] = useState('All');
  const [minStipendUsd, setMinStipendUsd] = useState(0);
  const [sort, setSort] = useState('stipend_desc');
  const [displayCurrency, setDisplayCurrency] = useState('NATIVE');
  const [search, setSearch] = useState('');

  const [savedIds, setSavedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const loadStipends = async () => {
    setLoading(true);
    try {
      const data = await api.listInternships({
        type: 'stipend',
        role,
        education,
        mode,
        minStipendUsd,
        q: search.trim(),
        sort,
      });
      setItems(data.internships || []);
      setFilters(data.filters || { roles: [], educations: [], modes: [] });
      setSummary(data.summary || null);
    } catch (err) {
      onNotify?.(err.message || 'Could not load stipend internships', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStipends();
  }, [role, education, mode, minStipendUsd, sort]);

  const toggleSave = (id) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleVerify = (item) => {
    navigate('/checker', {
      state: {
        prefill: {
          title: item.title,
          company: item.company,
          url: item.officialUrl,
          email: item.recruiterEmail,
          stipendMonthly: item.stipendMonthly,
          currency: item.stipendCurrency,
          durationMonths: item.durationMonths,
          workMode: item.workMode,
          paymentRequested: false,
          description: item.description,
        },
      },
    });
  };

  const resetFilters = () => {
    setRole('All');
    setEducation('All');
    setMode('All');
    setMinStipendUsd(0);
    setSort('stipend_desc');
    setSearch('');
  };

  const formatMetric = (usdVal, inrVal) => {
    if (displayCurrency === 'INR') return `₹${Number(inrVal || 0).toLocaleString('en-IN')}`;
    if (displayCurrency === 'EUR') return `€${Math.round((usdVal || 0) * 0.925).toLocaleString('en-US')}`;
    return `$${Number(usdVal || 0).toLocaleString('en-US')}`;
  };

  const chartData = (summary?.byRole || []).map((r) => ({
    role: r.role.length > 18 ? `${r.role.slice(0, 16)}…` : r.role,
    fullRole: r.role,
    value: displayCurrency === 'INR' ? r.avgInr : displayCurrency === 'EUR' ? Math.round(r.avgUsd * 0.925) : r.avgUsd,
    count: r.count,
  }));

  const barColors = ['#f59e0b', '#10b981', '#06b6d4', '#8b5cf6', '#ec4899', '#3b82f6', '#14b8a6'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-300 text-xs font-semibold">
            <Wallet className="w-3.5 h-3.5" /> Paid • Zero-Fee Stipend Catalog
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Stipend Internships by Role & Education
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Compare verified paid internship opportunities sorted by monthly stipend, filtered by your{' '}
            <strong>target role</strong> and <strong>education qualification</strong>. Prefer academic or volunteer programs? Check{' '}
            <button
              type="button"
              onClick={() => navigate('/genuine-internships')}
              className="text-emerald-500 font-semibold hover:underline cursor-pointer"
            >
              Genuine Internships →
            </button>
          </p>
        </div>

        {/* Display Currency Toggle */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] shrink-0 self-start">
          {[
            { id: 'NATIVE', label: 'Native' },
            { id: 'INR', label: '₹ INR' },
            { id: 'USD', label: '$ USD' },
            { id: 'EUR', label: '€ EUR' },
          ].map((c) => (
            <button
              key={c.id}
              onClick={() => setDisplayCurrency(c.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                displayCurrency === c.id
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Matching Paid Roles', val: summary?.total ?? 0, color: 'text-slate-900 dark:text-white' },
          { label: 'Avg Monthly Stipend', val: formatMetric(summary?.avgStipendUsd, summary?.avgStipendInr), color: 'text-amber-500' },
          { label: 'Highest Monthly Stipend', val: formatMetric(summary?.maxStipendUsd, summary?.maxStipendInr), color: 'text-emerald-500' },
          { label: 'Fees Required', val: '₹0 / $0', color: 'text-cyan-500' },
        ].map((k) => (
          <div
            key={k.label}
            className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-5"
          >
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{k.label}</p>
            <p className={`font-display text-2xl sm:text-3xl font-extrabold mt-1 ${k.color}`}>{k.val}</p>
          </div>
        ))}
      </div>

      {/* Stipend Chart by Role */}
      {chartData.length > 0 && (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-amber-500" /> Average Monthly Stipend by Role
            </h2>
            <span className="text-xs text-slate-500">
              Shown in {displayCurrency === 'INR' ? 'INR (₹)' : displayCurrency === 'EUR' ? 'EUR (€)' : 'USD ($) equiv.'}
            </span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 20, left: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" vertical={false} />
                <XAxis dataKey="role" tick={{ fontSize: 11, fill: '#94a3b8' }} interval={0} angle={-12} textAnchor="end" height={50} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip
                  cursor={{ fill: 'rgba(148,163,184,0.08)' }}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 12, color: '#f8fafc', fontSize: 12 }}
                  formatter={(v, _n, item) => [
                    `${displayCurrency === 'INR' ? '₹' : displayCurrency === 'EUR' ? '€' : '$'}${Number(v).toLocaleString()}/mo (${item.payload.count} role${item.payload.count > 1 ? 's' : ''})`,
                    item.payload.fullRole,
                  ]}
                />
                <Bar dataKey="value" radius={[8, 8, 0, 0]} barSize={36}>
                  {chartData.map((entry, idx) => (
                    <Cell key={entry.fullRole} fill={barColors[idx % barColors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadStipends();
            }}
            className="relative"
          >
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search role, company..."
              className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </form>

          <div className="relative">
            <Briefcase className="w-4 h-4 text-amber-500 absolute left-3.5 top-3 pointer-events-none" />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            >
              <option value="All">All Roles</option>
              {filters.roles.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div className="relative">
            <GraduationCap className="w-4 h-4 text-indigo-400 absolute left-3.5 top-3 pointer-events-none" />
            <select
              value={education}
              onChange={(e) => setEducation(e.target.value)}
              className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            >
              <option value="All">All Education Levels</option>
              {filters.educations.map((ed) => (
                <option key={ed} value={ed}>{ed}</option>
              ))}
            </select>
          </div>

          <select
            value={minStipendUsd}
            onChange={(e) => setMinStipendUsd(Number(e.target.value))}
            className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
          >
            <option value={0}>Any Stipend Amount</option>
            <option value={250}>≥ ₹20k / ~$250/mo</option>
            <option value={500}>≥ ₹42k / ~$500/mo</option>
            <option value={900}>≥ ₹75k / ~$900/mo</option>
            <option value={2000}>≥ $2,000/mo equiv.</option>
          </select>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3.5 pointer-events-none" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="w-full pl-8 pr-2 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
              >
                <option value="stipend_desc">Highest Stipend</option>
                <option value="stipend_asc">Lowest Stipend</option>
                <option value="deadline">Soonest Deadline</option>
              </select>
            </div>
            <button
              type="button"
              onClick={resetFilters}
              title="Reset filters"
              className="px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-amber-500/50 text-slate-500 hover:text-amber-500 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Role Quick Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-semibold text-slate-500 mr-1">Role:</span>
          {['All', ...filters.roles].map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                role === r
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Notice */}
      <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-700 dark:text-amber-300">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <p>
          <strong>Illustrative Stipend Benchmarks:</strong> Stipend figures reflect typical cohort ranges for verified employers; always confirm current compensation and application windows directly on the official portal.
        </p>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
        </div>
      ) : items.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-14 text-center space-y-3"
        >
          <ShieldCheck className="w-10 h-10 text-slate-400 mx-auto" />
          <p className="font-semibold text-slate-800 dark:text-slate-200">
            No stipend internships match your current filters.
          </p>
          <button
            onClick={resetFilters}
            className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs cursor-pointer"
          >
            Reset Filters
          </button>
        </motion.div>
      ) : (
        <>
          <p className="text-xs font-semibold text-slate-500">
            Showing <strong className="text-slate-900 dark:text-white">{items.length}</strong> paid stipend internship(s)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((item, idx) => (
              <InternshipCard
                key={item.id}
                item={item}
                index={idx}
                displayCurrency={displayCurrency}
                saved={savedIds.includes(item.id)}
                onToggleSave={toggleSave}
                onVerifyInScanner={handleVerify}
                accent="amber"
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
