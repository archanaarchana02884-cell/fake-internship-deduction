import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Cpu,
  Layers,
  Server,
  Database,
  Shield,
  ArrowRight,
  Play,
  CheckCircle2,
  Loader2,
  Code2,
  Globe,
} from 'lucide-react';
import { api } from '../lib/api.js';

const methodColors = {
  GET: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
  POST: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-500/30',
  DELETE: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30',
};

const applications = [
  { name: 'Visual Studio Code / Antigravity IDE', role: 'Development Environment & Code Editing' },
  { name: 'Node.js v24 Runtime', role: 'JavaScript Backend Execution & Built-in SQLite + DNS APIs' },
  { name: 'npm (Node Package Manager)', role: 'Frontend, Backend & Root Dependency Management' },
  { name: 'Vite Dev Server & Bundler', role: 'Hot Module Replacement (HMR) & Optimized Production Builds' },
  { name: 'SQLite Database Engine', role: 'Zero-config Persistent Relational Data Store (WAL Mode)' },
  { name: 'Modern Web Browser', role: 'React SPA Rendering, PDF Generation & Print Engine' },
];

export default function ArchitecturePage() {
  const [stack, setStack] = useState(null);
  const [liveResponse, setLiveResponse] = useState(null);
  const [testing, setTesting] = useState('');

  useEffect(() => {
    api.stack().then(setStack).catch(() => {});
  }, []);

  const testEndpoint = async (endpoint) => {
    setTesting(endpoint);
    try {
      const data = endpoint === '/api/health' ? await api.health() : await api.stats();
      setLiveResponse({ endpoint, data });
    } catch (err) {
      setLiveResponse({ endpoint, error: err.message });
    } finally {
      setTesting('');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-2.5">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-500 dark:text-indigo-300 text-xs font-semibold">
          <Cpu className="w-3.5 h-3.5" /> Full System Transparency
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
          Architecture, Libraries & REST APIs
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Everything powering InternShield — applications, frontend & backend libraries, database schema, security controls, and live testable API endpoints.
        </p>
      </div>

      {/* Visual System Flow */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 sm:p-8">
        <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white mb-6 flex items-center gap-2">
          <Layers className="w-5 h-5 text-emerald-500" /> End-to-End Request Flow
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          {[
            { icon: Globe, title: 'React 18 + Vite UI', sub: 'Tailwind, Framer Motion, Recharts, jsPDF', color: 'border-cyan-500/30 bg-cyan-500/5 text-cyan-500' },
            { icon: Shield, title: 'Security Middleware', sub: 'Helmet Headers, CORS, Rate Limiter, Zod, JWT', color: 'border-amber-500/30 bg-amber-500/5 text-amber-500' },
            { icon: Server, title: 'Express 4 API + Engine', sub: '6-Signal Fraud Scorer & node:dns MX Lookup', color: 'border-emerald-500/30 bg-emerald-500/5 text-emerald-500' },
            { icon: Database, title: 'SQLite Database', sub: 'users, scans, reported_scams (WAL Mode)', color: 'border-indigo-500/30 bg-indigo-500/5 text-indigo-400' },
          ].map((node, i) => {
            const Icon = node.icon;
            return (
              <div key={node.title} className="relative flex flex-col items-center">
                <div className={`w-full rounded-2xl border p-5 text-center space-y-2 ${node.color}`}>
                  <Icon className="w-7 h-7 mx-auto" />
                  <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">{node.title}</h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">{node.sub}</p>
                </div>
                {i < 3 && (
                  <ArrowRight className="hidden md:block w-5 h-5 text-slate-400 absolute -right-3.5 top-1/2 -translate-y-1/2 z-10" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Applications Used */}
      <div className="space-y-4">
        <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white flex items-center gap-2">
          <Code2 className="w-5 h-5 text-cyan-500" /> Applications & Tools Used
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {applications.map((app) => (
            <div
              key={app.name}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-4 space-y-1"
            >
              <p className="font-semibold text-sm text-slate-900 dark:text-white">{app.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{app.role}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Frontend & Backend Libraries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Frontend Libraries & Frameworks
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-cyan-500/15 text-cyan-500">
              client/
            </span>
          </div>
          <div className="space-y-2.5">
            {(stack?.frontend || []).map((lib) => (
              <motion.div
                key={lib.name}
                initial={{ opacity: 0, x: -8 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800"
              >
                <CheckCircle2 className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{lib.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{lib.purpose}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Backend Libraries & Node APIs
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-emerald-500/15 text-emerald-500">
              server/
            </span>
          </div>
          <div className="space-y-2.5">
            {(stack?.backend || []).map((lib) => (
              <motion.div
                key={lib.name}
                initial={{ opacity: 0, x: 8 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{lib.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{lib.purpose}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Live API Tester */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Live REST API Tester
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ping the real running Express backend directly from this page.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {['/api/health', '/api/stats'].map((ep) => (
              <button
                key={ep}
                onClick={() => testEndpoint(ep)}
                disabled={testing === ep}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 font-mono text-xs font-semibold cursor-pointer"
              >
                {testing === ep ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                GET {ep}
              </button>
            ))}
          </div>
        </div>

        {liveResponse && (
          <pre className="p-4 rounded-2xl bg-slate-950 text-emerald-300 font-mono text-xs overflow-x-auto max-h-72 border border-slate-800">
            {`// Response from GET ${liveResponse.endpoint}\n`}
            {JSON.stringify(liveResponse.data || { error: liveResponse.error }, null, 2)}
          </pre>
        )}
      </div>

      {/* Full API Reference Table */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] overflow-hidden">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
            Complete REST API Endpoints ({stack?.apis?.length || 14})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/70 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Method</th>
                <th className="px-4 py-3">Endpoint</th>
                <th className="px-4 py-3">Auth</th>
                <th className="px-5 py-3">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
              {(stack?.apis || []).map((ep) => (
                <tr key={`${ep.method}-${ep.path}`} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40">
                  <td className="px-5 py-3">
                    <span className={`px-2 py-0.5 rounded-md font-mono text-[11px] font-bold border ${methodColors[ep.method] || methodColors.GET}`}>
                      {ep.method}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-800 dark:text-slate-200">{ep.path}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{ep.auth}</td>
                  <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-400">{ep.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Database Schema Card */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 space-y-4">
        <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
          <Database className="w-5 h-5 text-indigo-400" /> SQLite Database Schema (`server/data/internshield.db` — 6 Tables)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-mono">
          {[
            {
              table: 'users',
              cols: ['id (PK)', 'name, email UNIQUE', 'password_hash (scrypt+salt)', 'role (user | admin)', 'is_active, failed_login_attempts', 'locked_until, last_login_at'],
            },
            {
              table: 'scans',
              cols: ['id (PK)', 'user_id (FK -> users)', 'title, company, url, email', 'stipend_monthly, currency', 'risk_score, trust_score, verdict', 'breakdown_json, flags_json, positives_json'],
            },
            {
              table: 'reported_scams',
              cols: ['id (PK)', 'company TEXT', 'domain, email_domain', 'reason TEXT', 'severity, reporter_name', 'status (Verified|Review|Rejected)'],
            },
            {
              table: 'internships',
              cols: ['id (PK)', 'title, company', 'role_category, education_level', 'is_verified_genuine, is_stipend', 'stipend_monthly, currency, usd_equiv', 'skills_json, official_url, deadline'],
            },
            {
              table: 'audit_logs',
              cols: ['id (PK)', 'user_id, email, role', 'action (LOGIN_FAILED, etc.)', 'target, ip_address', 'status (success|failed|denied)', 'details, created_at'],
            },
            {
              table: 'revoked_tokens',
              cols: ['jti TEXT (PK)', 'expires_at INTEGER', 'revoked_at TEXT', 'Invalidates JWTs on logout'],
            },
          ].map((t) => (
            <div key={t.table} className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 space-y-2">
              <p className="text-emerald-600 dark:text-emerald-400 font-bold text-sm">TABLE {t.table}</p>
              <ul className="space-y-1 text-slate-600 dark:text-slate-400">
                {t.cols.map((c) => (
                  <li key={c}>• {c}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
