import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  Search,
  GraduationCap,
  Briefcase,
  Bookmark,
  RotateCcw,
  Loader2,
  Info,
  Wallet,
  Sparkles,
} from 'lucide-react';
import { api } from '../lib/api.js';
import InternshipCard from '../components/InternshipCard.jsx';

const SAVED_KEY = 'internshield_saved_internships';

export default function GenuineInternshipsPage({ onNotify }) {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [filters, setFilters] = useState({ roles: [], educations: [], modes: [] });
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const [tab, setTab] = useState('non-stipend'); // Default focuses on academic/genuine non-stipend vs all genuine
  const [role, setRole] = useState('All');
  const [education, setEducation] = useState('All');
  const [mode, setMode] = useState('All');
  const [search, setSearch] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);

  const [savedIds, setSavedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const loadInternships = async () => {
    setLoading(true);
    try {
      const data = await api.listInternships({
        type: tab,
        role,
        education,
        mode,
        q: search.trim(),
        sort: 'deadline',
      });
      setItems(data.internships || []);
      setFilters(data.filters || { roles: [], educations: [], modes: [] });
      setSummary(data.summary || null);
    } catch (err) {
      onNotify?.(err.message || 'Could not load genuine internships', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInternships();
  }, [tab, role, education, mode]);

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
          stipendMonthly: item.stipendMonthly || '',
          currency: item.stipendCurrency || 'INR',
          durationMonths: item.durationMonths || 3,
          workMode: item.workMode || 'Remote',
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
    setSearch('');
    setSavedOnly(false);
  };

  const visibleItems = savedOnly ? items.filter((i) => savedIds.includes(i.id)) : items;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-300 text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" /> Zero-Fee Verified Programs
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Genuine Internships Catalog
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Explore curated genuine internships from official university, government, open-source, and corporate portals —
            separated cleanly by <strong>role</strong> and <strong>education level</strong>. Looking strictly for paid offers? Switch to{' '}
            <button
              type="button"
              onClick={() => navigate('/stipend-internships')}
              className="text-amber-500 font-semibold hover:underline cursor-pointer"
            >
              Stipend Internships →
            </button>
          </p>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-3 gap-3 shrink-0">
          {[
            { label: 'All Genuine', val: summary?.catalogTotal ?? '—', color: 'text-emerald-500' },
            { label: 'Academic / Free', val: summary?.catalogNonStipend ?? '—', color: 'text-cyan-500' },
            { label: 'Saved', val: savedIds.length, color: 'text-indigo-400' },
          ].map((k) => (
            <div
              key={k.label}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] px-4 py-3 text-center min-w-[96px]"
            >
              <p className={`font-display text-2xl font-extrabold ${k.color}`}>{k.val}</p>
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{k.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Category Switch Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'non-stipend', label: 'Academic & Learning (No Stipend)', icon: Sparkles },
          { id: 'all', label: 'All Genuine (Paid + Academic)', icon: ShieldCheck },
          { id: 'stipend', label: 'Only Stipend-Based', icon: Wallet },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 border transition cursor-pointer ${
              tab === id
                ? 'bg-emerald-500 text-slate-950 border-emerald-500 shadow-lg shadow-emerald-500/20'
                : 'bg-white dark:bg-[#0D1424] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500/40'
            }`}
          >
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}

        <button
          onClick={() => setSavedOnly((v) => !v)}
          className={`ml-auto px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
            savedOnly
              ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-500 dark:text-indigo-300'
              : 'bg-white dark:bg-[#0D1424] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          <Bookmark className={`w-3.5 h-3.5 ${savedOnly ? 'fill-indigo-500' : ''}`} /> Saved ({savedIds.length})
        </button>
      </div>

      {/* Filters Panel */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Search */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadInternships();
            }}
            className="relative"
          >
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search role, company, skill..."
              className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </form>

          {/* Role Filter */}
          <div className="relative">
            <Briefcase className="w-4 h-4 text-cyan-500 absolute left-3.5 top-3 pointer-events-none" />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            >
              <option value="All">All Roles</option>
              {filters.roles.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          {/* Education Filter */}
          <div className="relative">
            <GraduationCap className="w-4 h-4 text-indigo-400 absolute left-3.5 top-3 pointer-events-none" />
            <select
              value={education}
              onChange={(e) => setEducation(e.target.value)}
              className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            >
              <option value="All">All Education Levels</option>
              {filters.educations.map((ed) => (
                <option key={ed} value={ed}>{ed}</option>
              ))}
            </select>
          </div>

          {/* Mode + Reset */}
          <div className="flex gap-2">
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            >
              <option value="All">Any Mode</option>
              {filters.modes.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={resetFilters}
              title="Reset filters"
              className="px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-500/50 text-slate-500 hover:text-emerald-500 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Education Quick Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-semibold text-slate-500 mr-1">Education:</span>
          {['All', ...filters.educations].map((ed) => (
            <button
              key={ed}
              onClick={() => setEducation(ed)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                education === ed
                  ? 'bg-indigo-500 text-white'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {ed === 'All' ? 'All Levels' : ed.split(' (')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Info Notice */}
      <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/25 text-xs text-cyan-700 dark:text-cyan-300">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <p>
          <strong>Curated Sample Directory:</strong> These reference listings link directly to real official organization career portals so you can safely apply and verify open cohorts. Click <strong>Verify</strong> on any card to run it through the InternShield scam scanner.
        </p>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
        </div>
      ) : visibleItems.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-14 text-center space-y-3"
        >
          <ShieldCheck className="w-10 h-10 text-slate-400 mx-auto" />
          <p className="font-semibold text-slate-800 dark:text-slate-200">
            No internships match your selected Role & Education filters.
          </p>
          <button
            onClick={resetFilters}
            className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs cursor-pointer"
          >
            Reset Filters
          </button>
        </motion.div>
      ) : (
        <>
          <p className="text-xs font-semibold text-slate-500">
            Showing <strong className="text-slate-900 dark:text-white">{visibleItems.length}</strong> verified internship(s)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleItems.map((item, idx) => (
              <InternshipCard
                key={item.id}
                item={item}
                index={idx}
                saved={savedIds.includes(item.id)}
                onToggleSave={toggleSave}
                onVerifyInScanner={handleVerify}
                accent="emerald"
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
