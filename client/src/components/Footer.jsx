import { Link } from 'react-router-dom';
import { ShieldCheck, ExternalLink, Lock, Database, Cpu } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800/80 bg-white/60 dark:bg-[#060911] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-white" />
              </div>
              <span className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
                Intern<span className="text-emerald-500">Shield</span>
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md leading-relaxed">
              Full-stack internship fraud & scam detection portal powered by multi-signal domain forensics,
              live DNS MX verification, community threat intelligence, and downloadable PDF/CSV audit reports.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300">
                <Lock className="w-3 h-3 text-emerald-500" /> scrypt + JWT Auth
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300">
                <Database className="w-3 h-3 text-cyan-500" /> SQLite Persistence
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300">
                <Cpu className="w-3 h-3 text-indigo-400" /> Express + React 18
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
              Platform
            </h4>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/" className="hover:text-emerald-500 transition-colors">Overview</Link></li>
              <li><Link to="/checker" className="hover:text-emerald-500 transition-colors">Internship Checker</Link></li>
              <li><Link to="/genuine-internships" className="hover:text-emerald-500 transition-colors">Genuine Internships</Link></li>
              <li><Link to="/stipend-internships" className="hover:text-emerald-500 transition-colors">Stipend Internships</Link></li>
              <li><Link to="/history" className="hover:text-emerald-500 transition-colors">Scan History & Analytics</Link></li>
              <li><Link to="/alerts" className="hover:text-emerald-500 transition-colors">Community Scam Alerts</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
              Documentation
            </h4>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/architecture" className="hover:text-emerald-500 transition-colors inline-flex items-center gap-1">
                  Tech Stack & APIs <ExternalLink className="w-3 h-3" />
                </Link>
              </li>
              <li>
                <span className="text-xs text-slate-500 dark:text-slate-500 block pt-1">
                  User Login: <code className="font-mono text-emerald-500">demo@internshield.app</code> / <code className="font-mono text-emerald-500">Demo@1234</code>
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-500 block pt-1">
                  Admin Login: <code className="font-mono text-amber-500">admin@internshield.app</code> / <code className="font-mono text-amber-500">Admin@1234</code>
                </span>
              </li>
              <li>
                <div className="flex gap-3 pt-1 text-xs font-semibold">
                  <Link to="/login" className="text-emerald-500 hover:underline">Student Portal</Link>
                  <Link to="/admin/login" className="text-amber-500 hover:underline">Admin Portal</Link>
                </div>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800/70 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-slate-500 dark:text-slate-500">
          <p>© {new Date().getFullYear()} InternShield. Automated risk scoring supports student due diligence — always verify offers independently.</p>
          <p className="font-mono">REST API v1.0 • React + Express + SQLite</p>
        </div>
      </div>
    </footer>
  );
}
