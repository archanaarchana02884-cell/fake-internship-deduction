import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BellRing,
  Search,
  Plus,
  X,
  AlertOctagon,
  Globe,
  Mail,
  Clock,
  ShieldAlert,
  Loader2,
} from 'lucide-react';
import { api } from '../lib/api.js';

export default function AlertsPage({ onNotify }) {
  const [reports, setReports] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    company: '',
    domain: '',
    emailDomain: '',
    reason: '',
    severity: 'High Risk',
    reporterName: '',
  });

  const loadReports = async (search = '') => {
    setLoading(true);
    try {
      const data = await api.listReports(search);
      setReports(data.reports || []);
    } catch (err) {
      onNotify?.(err.message || 'Failed to load alerts', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    loadReports(query);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.createReport(form);
      setModalOpen(false);
      setForm({ company: '', domain: '', emailDomain: '', reason: '', severity: 'High Risk', reporterName: '' });
      onNotify?.('Thank you! Alert added to the live threat feed.', 'success');
      loadReports(query);
    } catch (err) {
      onNotify?.(err.message || 'Failed to submit alert', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const severityStyle = (sev) => {
    if (sev === 'Critical') return 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30';
    if (sev === 'High Risk') return 'bg-orange-500/15 text-orange-600 dark:text-orange-300 border-orange-500/30';
    return 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30';
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-300 text-xs font-semibold">
            <BellRing className="w-3.5 h-3.5" /> Live Community Threat Feed
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Reported Scam Internships
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Every entry here is stored in SQLite and automatically checked whenever a student runs a new scan on InternShield.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-sm transition cursor-pointer shadow-lg shadow-rose-500/20 shrink-0"
        >
          <Plus className="w-4 h-4" /> Report a Scam Offer
        </button>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by company name, domain, or scam reason..."
            className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-3 rounded-2xl bg-slate-900 dark:bg-slate-800 text-white font-semibold text-sm hover:opacity-90 cursor-pointer"
        >
          Search
        </button>
      </form>

      {/* Cards */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-12 text-center space-y-2">
          <ShieldAlert className="w-10 h-10 text-slate-400 mx-auto" />
          <p className="font-semibold text-slate-800 dark:text-slate-200">No matching alerts found</p>
          <p className="text-xs text-slate-500">Try clearing the search query or submit a new scam report.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {reports.map((rep, idx) => (
            <motion.div
              key={rep.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 hover:border-rose-500/40 transition-colors space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-xl bg-rose-500/15 text-rose-500 shrink-0">
                    <AlertOctagon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                      {rep.company}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Reported by {rep.reporter_name || 'Anonymous'} • {rep.status}
                    </p>
                  </div>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border shrink-0 ${severityStyle(rep.severity)}`}>
                  {rep.severity}
                </span>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {rep.reason}
              </p>

              <div className="flex flex-wrap gap-2 pt-1 text-xs">
                {rep.domain && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 font-mono text-rose-600 dark:text-rose-400">
                    <Globe className="w-3 h-3" /> {rep.domain}
                  </span>
                )}
                {rep.email_domain && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 font-mono text-slate-600 dark:text-slate-300">
                    <Mail className="w-3 h-3" /> @{rep.email_domain}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 text-slate-500 ml-auto">
                  <Clock className="w-3 h-3" /> {String(rep.created_at || '').slice(0, 10)}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Submit Scam Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                  Report Suspicious Internship
                </h2>
                <button onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Company / Sender Name *</label>
                  <input
                    required
                    value={form.company}
                    onChange={(e) => setForm({ ...form, company: e.target.value })}
                    placeholder="e.g. Fake Tech Solutions"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Suspicious Domain</label>
                    <input
                      value={form.domain}
                      onChange={(e) => setForm({ ...form, domain: e.target.value })}
                      placeholder="fake-interns.xyz"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Recruiter Email Domain</label>
                    <input
                      value={form.emailDomain}
                      onChange={(e) => setForm({ ...form, emailDomain: e.target.value })}
                      placeholder="gmail.com or scam.top"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Severity Level</label>
                    <select
                      value={form.severity}
                      onChange={(e) => setForm({ ...form, severity: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none"
                    >
                      <option value="Critical">Critical</option>
                      <option value="High Risk">High Risk</option>
                      <option value="Suspicious">Suspicious</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Your Name (Optional)</label>
                    <input
                      value={form.reporterName}
                      onChange={(e) => setForm({ ...form, reporterName: e.target.value })}
                      placeholder="Anonymous Student"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">What happened? *</label>
                  <textarea
                    required
                    rows={3}
                    minLength={10}
                    value={form.reason}
                    onChange={(e) => setForm({ ...form, reason: e.target.value })}
                    placeholder="Describe the fee request, impersonation, or suspicious messaging..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Submit to Community Blacklist
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
