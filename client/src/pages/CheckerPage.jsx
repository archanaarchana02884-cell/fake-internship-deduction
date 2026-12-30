import { useEffect, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Radar,
  Sparkles,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Globe,
  Mail,
  Building2,
  Briefcase,
  DollarSign,
  Clock,
  FileText,
} from 'lucide-react';
import { api } from '../lib/api.js';
import ScanResultView from '../components/ScanResultView.jsx';

const initialForm = {
  title: '',
  company: '',
  url: '',
  email: '',
  stipendMonthly: '',
  currency: 'USD',
  durationMonths: 3,
  workMode: 'Remote',
  paymentRequested: false,
  description: '',
};

const scanSteps = [
  'Parsing offer URL & inspecting TLD heuristics...',
  'Verifying recruiter email & live DNS MX records...',
  'Cross-checking community scam threat database...',
  'Scoring payment, urgency & stipend anomalies...',
];

export default function CheckerPage({ onNotify }) {
  const location = useLocation();
  const [form, setForm] = useState(initialForm);
  const [samples, setSamples] = useState([]);
  const [scanning, setScanning] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [savedToHistory, setSavedToHistory] = useState(false);
  const resultRef = useRef(null);

  useEffect(() => {
    api.samples().then((d) => setSamples(d.samples || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (location.state?.prefill) {
      setForm({ ...initialForm, ...location.state.prefill });
      setResult(null);
      setError('');
      onNotify?.(`Loaded "${location.state.prefill.company}" into the scanner!`, 'info');
    }
  }, [location.state]);

  const updateField = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const applySample = (sample) => {
    setForm({
      ...sample.data,
      stipendMonthly: sample.data.stipendMonthly ?? '',
    });
    setError('');
    setResult(null);
    onNotify?.(`Loaded preset: ${sample.label}`, 'info');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setScanning(true);
    setStepIdx(0);

    const timer = setInterval(() => {
      setStepIdx((prev) => Math.min(scanSteps.length - 1, prev + 1));
    }, 380);

    try {
      const payload = {
        ...form,
        stipendMonthly: Number(form.stipendMonthly) || 0,
        durationMonths: Number(form.durationMonths) || 3,
      };
      // Short visual pacing so the animated scanner steps read smoothly
      const [res] = await Promise.all([
        api.analyze(payload),
        new Promise((r) => setTimeout(r, 1450)),
      ]);
      setResult(res.scan);
      setSavedToHistory(res.savedToHistory);
      onNotify?.(
        res.savedToHistory ? 'Scan complete & saved to your history!' : 'Scan complete!',
        'success'
      );
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } catch (err) {
      setError(err.message || 'Could not analyze posting.');
    } finally {
      clearInterval(timer);
      setScanning(false);
    }
  };

  const handleReportScam = async (scan) => {
    try {
      await api.createReport({
        company: scan.company,
        domain: scan.domainInfo?.websiteDomain || '',
        emailDomain: scan.domainInfo?.emailDomain || '',
        reason: scan.flags?.[0]?.title
          ? `${scan.flags[0].title} — Risk Score ${scan.riskScore}/100`
          : `Flagged suspicious offer for ${scan.title}`,
        severity: scan.verdict === 'High Risk' ? 'Critical' : 'High Risk',
        reporterName: 'InternShield User',
      });
      onNotify?.('Reported to the community scam alert feed!', 'success');
    } catch (err) {
      onNotify?.(err.message || 'Could not submit report.', 'error');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-300 text-xs font-semibold">
          <Radar className="w-3.5 h-3.5" /> Interactive Verification Scanner
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
          Check an Internship Offer
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Fill in the details from the email, LinkedIn DM, or portal listing. Or load a one-click sample below to test the engine immediately.
        </p>
      </div>

      {/* Demo Presets */}
      {samples.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-emerald-500" /> Quick Demo Presets:
          </span>
          {samples.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => applySample(s)}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1424] hover:border-emerald-500/60 text-xs font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer flex items-center gap-1.5"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  s.tag.includes('Safe')
                    ? 'bg-emerald-500'
                    : s.tag.includes('High Risk')
                    ? 'bg-rose-500'
                    : 'bg-amber-500'
                }`}
              />
              {s.label}
            </button>
          ))}
        </div>
      )}

      {/* Main Form Card */}
      <form
        onSubmit={handleSubmit}
        className="relative rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 sm:p-8 shadow-xl shadow-slate-900/5 dark:shadow-black/30 space-y-6 overflow-hidden"
      >
        {/* Live Scan Overlay */}
        <AnimatePresence>
          {scanning && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-20 bg-white/90 dark:bg-[#070B14]/92 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center space-y-5"
            >
              <div className="relative">
                <div className="w-20 h-20 rounded-full border-4 border-emerald-500/20 border-t-emerald-500 animate-spin" />
                <Radar className="w-8 h-8 text-emerald-500 absolute inset-0 m-auto" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                  Analyzing Internship Posting...
                </h3>
                <p className="text-sm font-mono text-emerald-600 dark:text-emerald-400">
                  {scanSteps[stepIdx]}
                </p>
              </div>
              <div className="w-full max-w-sm space-y-2 text-left">
                {scanSteps.map((s, idx) => (
                  <div key={s} className="flex items-center gap-2 text-xs">
                    {idx < stepIdx ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : idx === stepIdx ? (
                      <Loader2 className="w-4 h-4 text-cyan-500 animate-spin shrink-0" />
                    ) : (
                      <span className="h-4 w-4 rounded-full border border-slate-300 dark:border-slate-700 shrink-0" />
                    )}
                    <span className={idx <= stepIdx ? 'text-slate-800 dark:text-slate-200 font-medium' : 'text-slate-400'}>
                      {s}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              Internship Role / Title *
            </label>
            <div className="relative">
              <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="e.g. Frontend Developer Intern"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              Company / Organization Name *
            </label>
            <div className="relative">
              <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                required
                value={form.company}
                onChange={(e) => updateField('company', e.target.value)}
                placeholder="e.g. Stripe, Google, Acme Labs"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              Application / Offer Website URL
            </label>
            <div className="relative">
              <Globe className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={form.url}
                onChange={(e) => updateField('url', e.target.value)}
                placeholder="https://company.com/careers/intern"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              Recruiter Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="recruiter@company.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
            </div>
          </div>

          {/* Stipend + Currency */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Monthly Stipend
              </label>
              <div className="relative">
                <DollarSign className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="number"
                  min="0"
                  value={form.stipendMonthly}
                  onChange={(e) => updateField('stipendMonthly', e.target.value)}
                  placeholder="0 if unpaid"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Currency
              </label>
              <select
                value={form.currency}
                onChange={(e) => updateField('currency', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              >
                {['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Duration + Work Mode */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Duration (Months)
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="number"
                  min="1"
                  max="24"
                  value={form.durationMonths}
                  onChange={(e) => updateField('durationMonths', e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Work Mode
              </label>
              <select
                value={form.workMode}
                onChange={(e) => updateField('workMode', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              >
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="On-site">On-site</option>
              </select>
            </div>
          </div>
        </div>

        {/* Payment Toggle */}
        <label
          className={`flex items-start sm:items-center justify-between gap-4 p-4 rounded-2xl border transition cursor-pointer ${
            form.paymentRequested
              ? 'border-rose-500/50 bg-rose-500/10'
              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60'
          }`}
        >
          <div className="space-y-0.5">
            <p className={`text-sm font-bold ${form.paymentRequested ? 'text-rose-600 dark:text-rose-300' : 'text-slate-800 dark:text-slate-200'}`}>
              Did they ask for any upfront fee, registration payment, or security deposit?
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Includes training kit charges, refundable confirmation deposits, or laptop purchase requests.
            </p>
          </div>
          <input
            type="checkbox"
            checked={form.paymentRequested}
            onChange={(e) => updateField('paymentRequested', e.target.checked)}
            className="w-5 h-5 accent-rose-500 shrink-0 cursor-pointer"
          />
        </label>

        {/* Description */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" /> Paste Offer Email / Job Description
          </label>
          <textarea
            rows={5}
            value={form.description}
            onChange={(e) => updateField('description', e.target.value)}
            placeholder="Paste the full text from the internship offer email, WhatsApp message, or job listing so we can scan for hidden scam phrases, urgency tactics, and KYC requests..."
            className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 resize-y"
          />
        </div>

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <button
            type="submit"
            disabled={scanning}
            className="flex-1 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-bold text-sm hover:opacity-95 active:scale-[0.99] transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-500/20"
          >
            <Radar className="w-4 h-4" /> Analyze Internship Offer
          </button>
          <button
            type="button"
            onClick={() => {
              setForm(initialForm);
              setResult(null);
              setError('');
            }}
            className="py-3.5 px-5 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-slate-400 text-slate-600 dark:text-slate-300 font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Reset Form
          </button>
        </div>
      </form>

      {/* Results Section */}
      <div ref={resultRef} className="scroll-mt-24">
        <ScanResultView
          scan={result}
          savedToHistory={savedToHistory}
          onReportScam={handleReportScam}
        />
      </div>
    </div>
  );
}
