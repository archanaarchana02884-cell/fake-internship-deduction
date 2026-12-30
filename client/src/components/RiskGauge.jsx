import { motion } from 'framer-motion';

export default function RiskGauge({ trustScore = 0, riskScore = 0, verdict = 'Safe' }) {
  const size = 196;
  const strokeWidth = 16;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(100, trustScore)) / 100);

  const palette =
    verdict === 'Safe'
      ? { stroke: '#10b981', glow: 'rgba(16,185,129,0.28)', text: 'text-emerald-500', badge: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30' }
      : verdict === 'Suspicious'
      ? { stroke: '#f59e0b', glow: 'rgba(245,158,11,0.28)', text: 'text-amber-500', badge: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30' }
      : { stroke: '#ef4444', glow: 'rgba(239,68,68,0.32)', text: 'text-rose-500', badge: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30' };

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90 drop-shadow-sm">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-800"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={palette.stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
            style={{ filter: `drop-shadow(0 0 8px ${palette.glow})` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
            Trust Score
          </span>
          <motion.span
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            className={`font-display text-5xl font-extrabold leading-none my-1 ${palette.text}`}
          >
            {trustScore}
          </motion.span>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Risk: <strong className="text-slate-800 dark:text-slate-200">{riskScore}/100</strong>
          </span>
        </div>
      </div>
      <span className={`mt-3 px-3.5 py-1 rounded-full text-xs font-bold border uppercase tracking-wider ${palette.badge}`}>
        {verdict}
      </span>
    </div>
  );
}
