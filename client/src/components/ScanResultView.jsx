import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Download,
  FileSpreadsheet,
  Printer,
  Globe,
  Mail,
  Flag,
  Lightbulb,
  Database,
  Server,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  CartesianGrid,
} from 'recharts';
import RiskGauge from './RiskGauge.jsx';
import { exportScanToPdf, exportScanToCsv } from '../lib/export.js';

const severityBadge = {
  critical: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30',
  high: 'bg-orange-500/15 text-orange-600 dark:text-orange-300 border-orange-500/30',
  medium: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
  low: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30',
};

export default function ScanResultView({ scan, savedToHistory, onReportScam }) {
  if (!scan) return null;

  const isSafe = scan.verdict === 'Safe';
  const isSuspicious = scan.verdict === 'Suspicious';

  const bannerColors = isSafe
    ? 'from-emerald-500/15 via-cyan-500/10 to-transparent border-emerald-500/30'
    : isSuspicious
    ? 'from-amber-500/15 via-orange-500/10 to-transparent border-amber-500/30'
    : 'from-rose-500/15 via-red-500/10 to-transparent border-rose-500/30';

  const barColor = (pct) => {
    if (pct >= 65) return '#ef4444';
    if (pct >= 30) return '#f59e0b';
    return '#10b981';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      {/* Top Verdict Card */}
      <div className={`rounded-3xl border bg-gradient-to-br ${bannerColors} bg-white dark:bg-[#0D1424] p-6 sm:p-8 shadow-xl shadow-slate-900/5 dark:shadow-black/30`}>
        <div className="flex flex-col lg:flex-row items-center gap-8">
          <RiskGauge trustScore={scan.trustScore} riskScore={scan.riskScore} verdict={scan.verdict} />

          <div className="flex-1 text-center lg:text-left space-y-3">
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-900/5 dark:bg-white/10 text-slate-700 dark:text-slate-200 font-mono">
                Scan #{scan.id || 'LIVE'}
              </span>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-cyan-500/15 text-cyan-700 dark:text-cyan-300">
                Confidence: {scan.confidence}%
              </span>
              {savedToHistory !== undefined && (
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${savedToHistory ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'}`}>
                  {savedToHistory ? 'Saved to Your History' : 'Guest Scan (Sign in to save history)'}
                </span>
              )}
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {scan.verdictLabel}
            </h2>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {scan.title} — <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{scan.company}</span>
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
              {scan.verdictSummary}
            </p>

            {/* Quick Forensics Pills */}
            <div className="flex flex-wrap justify-center lg:justify-start gap-2 pt-1 text-xs">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                <Globe className="w-3.5 h-3.5 text-cyan-500" />
                {scan.domainInfo?.websiteDomain || 'No domain'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                <Mail className="w-3.5 h-3.5 text-emerald-500" />
                {scan.domainInfo?.emailDomain || 'No email'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                <Server className="w-3.5 h-3.5 text-indigo-400" />
                DNS MX: {scan.domainInfo?.dns?.status || 'skipped'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                <Database className="w-3.5 h-3.5 text-rose-400" />
                Threat DB Matches: {scan.domainInfo?.communityMatches || 0}
              </span>
            </div>

            {/* Export & Action Buttons */}
            <div className="no-print flex flex-wrap justify-center lg:justify-start gap-2.5 pt-3">
              <button
                onClick={() => exportScanToPdf(scan)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition cursor-pointer shadow-lg shadow-emerald-500/20"
              >
                <Download className="w-4 h-4" /> Download PDF
              </button>
              <button
                onClick={() => exportScanToCsv(scan)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-emerald-500/50 font-semibold text-sm transition cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-cyan-500" /> Export CSV
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-emerald-500/50 font-semibold text-sm transition cursor-pointer"
              >
                <Printer className="w-4 h-4 text-slate-500" /> Print
              </button>
              {onReportScam && !isSafe && (
                <button
                  onClick={() => onReportScam(scan)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-600 dark:text-rose-300 font-semibold text-sm transition cursor-pointer"
                >
                  <Flag className="w-4 h-4" /> Report to Community DB
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Category Breakdown Chart */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Multi-Signal Risk Breakdown
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Percentage of maximum risk weight triggered in each forensic category (lower is safer).
            </p>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={scan.breakdown} layout="vertical" margin={{ left: 12, right: 24, top: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: '#94a3b8' }} />
              <YAxis type="category" dataKey="category" width={145} tick={{ fontSize: 12, fill: '#94a3b8' }} />
              <Tooltip
                cursor={{ fill: 'rgba(148,163,184,0.08)' }}
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '12px',
                  color: '#f8fafc',
                  fontSize: '12px',
                }}
                formatter={(value, _name, item) => [
                  `${value}% (${item.payload.riskPoints}/${item.payload.maxPoints} pts)`,
                  'Category Risk',
                ]}
              />
              <Bar dataKey="riskPercent" radius={[0, 8, 8, 0]} barSize={22}>
                {(scan.breakdown || []).map((entry) => (
                  <Cell key={entry.key} fill={barColor(entry.riskPercent)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Flags & Positives Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Red Flags */}
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="p-2 rounded-xl bg-rose-500/15 text-rose-500">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                Red Flags Detected ({scan.flags?.length || 0})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Weighted anomalies identified during scan</p>
            </div>
          </div>

          {scan.flags?.length > 0 ? (
            <div className="space-y-3">
              {scan.flags.map((flag, idx) => (
                <motion.div
                  key={`${flag.title}-${idx}`}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                      {flag.title}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border shrink-0 ${severityBadge[flag.severity] || severityBadge.medium}`}>
                      {flag.severity} +{flag.impact}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pl-5">
                    {flag.detail}
                  </p>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 text-center space-y-1">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">No scam red flags triggered!</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Still double-check offer details directly on the employer portal.</p>
            </div>
          )}
        </div>

        {/* Positive Signals + Recommendations */}
        <div className="space-y-6">
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-500">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  Trust Signals ({scan.positives?.length || 0})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Indicators consistent with legitimate employers</p>
              </div>
            </div>

            {scan.positives?.length > 0 ? (
              <div className="space-y-2.5">
                {scan.positives.map((p, idx) => (
                  <div
                    key={`${p.title}-${idx}`}
                    className="p-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 space-y-1"
                  >
                    <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" /> {p.title}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 pl-5">{p.detail}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
                No strong legitimacy verification signals could be confirmed from the provided details.
              </p>
            )}
          </div>

          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-500">
                <Lightbulb className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                Actionable Safety Checklist
              </h3>
            </div>
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              {(scan.recommendations || []).map((rec, i) => (
                <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                  <span className="h-5 w-5 rounded-full bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
