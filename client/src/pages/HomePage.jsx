import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  ArrowRight,
  Radar,
  Globe,
  MailCheck,
  FileDown,
  AlertOctagon,
  Database,
  CheckCircle2,
  Sparkles,
  Lock,
  Cpu,
  BadgeCheck,
  Wallet,
} from 'lucide-react';
import { api } from '../lib/api.js';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] },
  }),
};

const features = [
  {
    icon: Globe,
    color: 'text-cyan-500 bg-cyan-500/10',
    title: 'Domain & URL Forensics',
    desc: 'Detects suspicious TLDs (.xyz, .top, .click), URL shorteners, raw IPs, free form hosts, and brand typosquatting.',
  },
  {
    icon: MailCheck,
    color: 'text-emerald-500 bg-emerald-500/10',
    title: 'Recruiter Email & Live DNS',
    desc: 'Flags free/disposable email domains, domain mismatches, and verifies active mail server (MX) records in real time.',
  },
  {
    icon: AlertOctagon,
    color: 'text-rose-500 bg-rose-500/10',
    title: 'Advance-Fee Scam Detection',
    desc: 'Catches registration fees, security deposits, UPI/crypto requests, no-interview guarantees, and WhatsApp-only hiring.',
  },
  {
    icon: Database,
    color: 'text-indigo-400 bg-indigo-500/10',
    title: 'Community Threat Database',
    desc: 'Cross-references every scan against student-reported scam domains stored persistently in SQLite.',
  },
  {
    icon: FileDown,
    color: 'text-amber-500 bg-amber-500/10',
    title: 'PDF & CSV Audit Reports',
    desc: 'Generate clean branded PDF reports and CSV spreadsheets for placement cells, advisors, or personal records.',
  },
  {
    icon: Lock,
    color: 'text-teal-500 bg-teal-500/10',
    title: 'Secure Account & History',
    desc: 'Salted scrypt password hashing and JWT sessions let you save, search, filter, and track every offer you inspect.',
  },
];

const steps = [
  { num: '01', title: 'Paste Internship Details', desc: 'Enter the role, company, offer link, recruiter email, stipend, and job description — or try a 1-click preset.' },
  { num: '02', title: '6-Signal Risk Inspection', desc: 'Our Express API runs payment, domain, DNS MX, email, stipend realism, and threat-feed analysis in milliseconds.' },
  { num: '03', title: 'Get Verdict & PDF Report', desc: 'View your animated Trust Score gauge, interactive risk breakdown chart, safety checklist, and exportable PDF/CSV.' },
];

export default function HomePage() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.stats().then((d) => setStats(d.platform)).catch(() => {});
  }, []);

  return (
    <div className="overflow-x-clip">
      {/* HERO */}
      <section className="relative bg-cyber-grid pt-16 pb-20 sm:pt-24 sm:pb-28">
        {/* Glow Orbs */}
        <div className="pointer-events-none absolute top-10 left-1/4 w-72 h-72 rounded-full bg-emerald-500/20 blur-[110px]" />
        <div className="pointer-events-none absolute bottom-0 right-1/4 w-80 h-80 rounded-full bg-cyan-500/15 blur-[120px]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <motion.div
                initial="hidden"
                animate="visible"
                variants={fadeUp}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-300 text-xs font-semibold"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Verify any internship offer before sharing documents or money
              </motion.div>

              <motion.h1
                initial="hidden"
                animate="visible"
                custom={1}
                variants={fadeUp}
                className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.08]"
              >
                Spot Fake Internships{' '}
                <span className="bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 bg-clip-text text-transparent">
                  Before You Apply.
                </span>
              </motion.h1>

              <motion.p
                initial="hidden"
                animate="visible"
                custom={2}
                variants={fadeUp}
                className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto lg:mx-0 leading-relaxed"
              >
                InternShield analyzes offer URLs, recruiter emails, stipend claims, DNS mail records,
                and community scam reports to give students an instant Trust Score and downloadable audit report.
              </motion.p>

              <motion.div
                initial="hidden"
                animate="visible"
                custom={3}
                variants={fadeUp}
                className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2"
              >
                <Link
                  to="/checker"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-bold text-sm hover:opacity-95 active:scale-[0.98] transition shadow-xl shadow-emerald-500/25"
                >
                  <Radar className="w-4 h-4" />
                  Scan an Internship Now
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/architecture"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-slate-800 dark:text-slate-200 font-semibold text-sm hover:border-emerald-500/50 transition"
                >
                  <Cpu className="w-4 h-4 text-cyan-500" />
                  Explore Tech Stack & APIs
                </Link>
              </motion.div>
            </div>

            {/* Animated Floating Scanner Card Preview */}
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-5"
            >
              <div className="relative animate-float-slow rounded-3xl border border-slate-200 dark:border-slate-700/80 bg-white/90 dark:bg-[#0D1424]/95 backdrop-blur-xl p-6 shadow-2xl shadow-slate-900/10 dark:shadow-black/50 overflow-hidden">
                {/* Animated scan beam */}
                <div className="pointer-events-none absolute inset-x-0 h-20 bg-gradient-to-b from-transparent via-emerald-500/15 to-transparent animate-scan-beam" />

                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  </div>
                  <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                    LIVE HEURISTIC ENGINE
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                    <p className="text-[11px] text-slate-500 uppercase font-semibold">Scanned Offer URL</p>
                    <p className="font-mono text-xs text-rose-500 mt-0.5 truncate">
                      https://google-careers-portal.xyz/intern
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/25">
                      <p className="text-[11px] text-rose-600 dark:text-rose-300 font-semibold">Risk Score</p>
                      <p className="font-display text-3xl font-extrabold text-rose-500">84<span className="text-sm font-medium">/100</span></p>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25">
                      <p className="text-[11px] text-emerald-600 dark:text-emerald-300 font-semibold">Checks Passed</p>
                      <p className="font-display text-3xl font-extrabold text-emerald-500">6<span className="text-sm font-medium">/6</span></p>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1 text-xs">
                    {[
                      { label: 'Brand impersonation (.xyz TLD)', status: 'CRITICAL', cls: 'text-rose-500 bg-rose-500/10' },
                      { label: 'Email domain mismatch detected', status: 'HIGH', cls: 'text-amber-500 bg-amber-500/10' },
                      { label: 'Direct no-interview claim', status: 'HIGH', cls: 'text-amber-500 bg-amber-500/10' },
                      { label: 'Community threat DB cross-check', status: 'MATCHED', cls: 'text-rose-500 bg-rose-500/10' },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800/80"
                      >
                        <span className="text-slate-700 dark:text-slate-300 truncate">{row.label}</span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${row.cls}`}>
                          {row.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Live Platform Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.5 }}
            className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4"
          >
            {[
              { label: 'Total Offers Scanned', value: stats ? stats.totalScans : '—', color: 'text-emerald-500' },
              { label: 'Scams Flagged', value: stats ? (stats.highRiskCount + stats.suspiciousCount) : '—', color: 'text-rose-500' },
              { label: 'Threat DB Entries', value: stats ? stats.totalReports : '—', color: 'text-amber-500' },
              { label: 'Detection Signals', value: '6 Categories', color: 'text-cyan-500' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-[#0D1424]/80 backdrop-blur p-5 text-center"
              >
                <p className={`font-display text-2xl sm:text-3xl font-extrabold ${item.color}`}>
                  {item.value}
                </p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
                  {item.label}
                </p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-14">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/12 via-cyan-500/5 to-transparent bg-white dark:bg-[#0D1424] p-7 sm:p-8 flex flex-col justify-between gap-5"
          >
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-xs font-bold">
                <BadgeCheck className="w-3.5 h-3.5" /> Separate Verified Catalog
              </span>
              <h3 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                Genuine Internships (Zero-Fee)
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Browse verified academic, research, open-source, and corporate internships separated by <strong>Role</strong> and <strong>Education Level</strong> (High School/Diploma, Bachelor's, Master's, MBA, PhD).
              </p>
            </div>
            <Link
              to="/genuine-internships"
              className="inline-flex items-center gap-2 self-start px-5 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition"
            >
              Browse Genuine Internships <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            custom={1}
            variants={fadeUp}
            className="rounded-3xl border border-amber-500/30 bg-gradient-to-br from-amber-500/12 via-orange-500/5 to-transparent bg-white dark:bg-[#0D1424] p-7 sm:p-8 flex flex-col justify-between gap-5"
          >
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 text-xs font-bold">
                <Wallet className="w-3.5 h-3.5" /> Separate Paid Catalog
              </span>
              <h3 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                Stipend Internships + Salary Insights
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Filter strictly paid internships with monthly stipend benchmarks in <strong>₹ INR / $ USD / € EUR</strong>, sorted highest-first, with average stipend charts by Role and Education.
              </p>
            </div>
            <Link
              to="/stipend-internships"
              className="inline-flex items-center gap-2 self-start px-5 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition"
            >
              Browse Stipend Internships <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>
        </div>

        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-500 mb-2">Simple 3-Step Process</p>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            How InternShield Protects You
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((step, i) => (
            <motion.div
              key={step.num}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
              custom={i}
              variants={fadeUp}
              className="relative rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-7 hover:border-emerald-500/40 transition-colors"
            >
              <span className="font-display text-5xl font-extrabold text-emerald-500/15 absolute top-5 right-6 select-none">
                {step.num}
              </span>
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-500 font-bold text-sm mb-4">
                {step.num}
              </div>
              <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white mb-2">
                {step.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{step.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* FEATURES GRID */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-bold uppercase tracking-widest text-cyan-500 mb-2">Security Capabilities</p>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Built for Accuracy & Transparency
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feat, i) => {
            const Icon = feat.icon;
            return (
              <motion.div
                key={feat.title}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.25 }}
                custom={i}
                variants={fadeUp}
                whileHover={{ y: -4 }}
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 shadow-sm hover:shadow-xl hover:border-emerald-500/30 transition-all"
              >
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-4 ${feat.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-base text-slate-900 dark:text-white mb-2">
                  {feat.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{feat.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-[#0C1D2E] to-emerald-950 border border-emerald-500/30 p-8 sm:p-12 text-center">
          <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-emerald-500/20 blur-3xl" />
          <div className="relative z-10 max-w-2xl mx-auto space-y-5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" /> Free for Students & Placement Cells
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
              Received a Suspicious Internship Email?
            </h2>
            <p className="text-slate-300 text-sm sm:text-base">
              Run a comprehensive verification in under 2 seconds and download a clear PDF audit report.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                to="/checker"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition"
              >
                <CheckCircle2 className="w-4 h-4" /> Start Free Scan
              </Link>
              <Link
                to="/alerts"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm transition"
              >
                View Scam Alerts
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
