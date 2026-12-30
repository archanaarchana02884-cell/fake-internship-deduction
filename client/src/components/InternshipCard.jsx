import { motion } from 'framer-motion';
import {
  ShieldCheck,
  GraduationCap,
  Briefcase,
  MapPin,
  Clock,
  Calendar,
  ExternalLink,
  Radar,
  Bookmark,
  Wallet,
  Sparkles,
} from 'lucide-react';

const USD_TO_DISPLAY = {
  USD: { symbol: '$', rate: 1, locale: 'en-US' },
  INR: { symbol: '₹', rate: 83.33, locale: 'en-IN' },
  EUR: { symbol: '€', rate: 0.925, locale: 'de-DE' },
};

export function formatStipendDisplay(item, preferredCurrency = null) {
  if (!item.isStipend || !item.stipendMonthly) {
    return 'Unpaid / Credit';
  }
  if (preferredCurrency && preferredCurrency !== 'NATIVE' && USD_TO_DISPLAY[preferredCurrency]) {
    const cfg = USD_TO_DISPLAY[preferredCurrency];
    const converted = Math.round(item.stipendUsdEquiv * cfg.rate);
    return `${cfg.symbol}${converted.toLocaleString(cfg.locale)}/mo`;
  }
  const symbols = { USD: '$', INR: '₹', EUR: '€', GBP: '£', CAD: 'CA$', AUD: 'A$' };
  const sym = symbols[item.stipendCurrency] || `${item.stipendCurrency} `;
  const loc = item.stipendCurrency === 'INR' ? 'en-IN' : 'en-US';
  return `${sym}${Number(item.stipendMonthly).toLocaleString(loc)}/mo`;
}

export default function InternshipCard({
  item,
  index = 0,
  displayCurrency = 'NATIVE',
  saved = false,
  onToggleSave,
  onVerifyInScanner,
  accent = 'emerald',
}) {
  const accentRing =
    accent === 'amber'
      ? 'hover:border-amber-500/50'
      : 'hover:border-emerald-500/50';

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.35), ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -3 }}
      className={`group rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between gap-4 ${accentRing}`}
    >
      <div className="space-y-3.5">
        {/* Top badges + bookmark */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30">
              <ShieldCheck className="w-3 h-3" /> Verified Genuine
            </span>
            {item.isStipend ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30">
                <Wallet className="w-3 h-3" /> Paid Stipend
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border border-cyan-500/30">
                <Sparkles className="w-3 h-3" /> Learning / Academic
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onToggleSave?.(item.id)}
            title={saved ? 'Remove bookmark' : 'Save internship'}
            className={`p-2 rounded-xl border transition cursor-pointer shrink-0 ${
              saved
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-emerald-500'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${saved ? 'fill-emerald-500' : ''}`} />
          </button>
        </div>

        {/* Title & Company */}
        <div>
          <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white leading-snug group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
            {item.title}
          </h3>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
            {item.company}
          </p>
        </div>

        {/* Stipend Highlight Pill */}
        <div
          className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl border ${
            item.isStipend
              ? 'bg-gradient-to-r from-amber-500/10 to-emerald-500/5 border-amber-500/25'
              : 'bg-slate-50 dark:bg-slate-900/70 border-slate-200 dark:border-slate-800'
          }`}
        >
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {item.isStipend ? 'Monthly Stipend' : 'Compensation'}
            </p>
            <p
              className={`font-display font-extrabold text-base ${
                item.isStipend ? 'text-amber-600 dark:text-amber-300' : 'text-cyan-600 dark:text-cyan-300'
              }`}
            >
              {formatStipendDisplay(item, displayCurrency)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Mode
            </p>
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{item.workMode}</p>
          </div>
        </div>

        {/* Role & Education Metadata */}
        <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
          <p className="flex items-center gap-2">
            <Briefcase className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
            <span className="font-medium text-slate-800 dark:text-slate-200">{item.roleCategory}</span>
          </p>
          <p className="flex items-center gap-2">
            <GraduationCap className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span>{item.educationLevel}</span>
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400" /> {item.location}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" /> {item.durationMonths} mo
            </span>
            {item.deadline && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" /> Due {item.deadline}
              </span>
            )}
          </div>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
          {item.description}
        </p>

        {/* Skills */}
        {item.skills?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {item.skills.map((skill) => (
              <span
                key={skill}
                className="px-2.5 py-0.5 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300"
              >
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 space-y-2.5">
        <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 truncate">
          ✓ {item.verificationNote}
        </p>
        <div className="flex items-center gap-2">
          <a
            href={item.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 font-bold text-xs hover:opacity-90 transition"
          >
            Official Portal <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button
            type="button"
            onClick={() => onVerifyInScanner?.(item)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-cyan-500/60 text-slate-700 dark:text-slate-200 font-semibold text-xs transition cursor-pointer"
          >
            <Radar className="w-3.5 h-3.5 text-cyan-500" /> Verify
          </button>
        </div>
      </div>
    </motion.article>
  );
}
