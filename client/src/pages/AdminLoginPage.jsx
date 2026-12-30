import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShieldAlert,
  Lock,
  Mail,
  Eye,
  EyeOff,
  KeyRound,
  Sparkles,
  Loader2,
  AlertCircle,
  ArrowLeft,
  ShieldCheck,
  Database,
  Activity,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function AdminLoginPage({ onNotify }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { loginAdmin } = useAuth();
  const navigate = useNavigate();

  const fillDemoAdmin = () => {
    setEmail('admin@internshield.app');
    setPassword('Admin@1234');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const admin = await loginAdmin(email, password);
      onNotify?.(`Authenticated as ${admin.name} (Admin Session: 8h).`, 'success');
      navigate('/admin');
    } catch (err) {
      setError(err.message || 'Admin authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[84vh] flex items-center justify-center px-4 py-12 bg-gradient-to-br from-slate-950 via-[#140E0B] to-slate-950 text-slate-100 relative overflow-hidden">
      <div className="pointer-events-none absolute top-10 left-1/3 w-80 h-80 rounded-full bg-amber-500/15 blur-[130px]" />
      <div className="pointer-events-none absolute bottom-0 right-1/4 w-72 h-72 rounded-full bg-rose-500/10 blur-[120px]" />

      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="text-center space-y-2.5">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500 to-rose-500 flex items-center justify-center mx-auto shadow-xl shadow-amber-500/20">
            <ShieldAlert className="w-8 h-8 text-slate-950" />
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-bold uppercase tracking-widest">
            Restricted Access • RBAC Enforced
          </span>
          <h1 className="font-display text-3xl font-extrabold text-white">
            Admin Security Portal
          </h1>
          <p className="text-xs text-slate-400">
            Dedicated administrator sign-in to manage users, moderate scam reports, publish verified internships, and inspect audit logs.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-amber-500/30 bg-[#0B101B]/95 backdrop-blur-xl p-7 shadow-2xl space-y-4"
        >
          <button
            type="button"
            onClick={fillDemoAdmin}
            className="w-full py-2.5 px-3 rounded-xl border border-dashed border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/15 text-amber-300 text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Sparkles className="w-4 h-4" /> Fill Demo Admin (admin@internshield.app / Admin@1234)
          </button>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Administrator Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@internshield.app"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Admin Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                <input
                  type={showPwd ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter administrator password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-200 cursor-pointer"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-extrabold text-sm hover:opacity-95 transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-amber-500/20 disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              Verify & Enter Admin Console
            </button>
          </form>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-800 text-[10px] text-slate-400 text-center">
            <div className="flex flex-col items-center gap-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>8h JWT Session</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <Activity className="w-4 h-4 text-amber-400" />
              <span>Audit Logged</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <Database className="w-4 h-4 text-cyan-400" />
              <span>SQLite RBAC</span>
            </div>
          </div>
        </motion.div>

        <div className="text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-emerald-400 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Student / User Login
          </Link>
        </div>
      </div>
    </div>
  );
}
