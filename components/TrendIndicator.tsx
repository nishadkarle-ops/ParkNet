import { motion } from 'framer-motion';

interface TrendIndicatorProps {
  trend: 'increasing' | 'decreasing' | 'stable';
  label: string;
}

export default function TrendIndicator({ trend, label }: TrendIndicatorProps) {
  const getIcon = () => {
    switch (trend) {
      case 'increasing':
        return (
          <motion.svg 
            initial={{ y: 2 }}
            animate={{ y: -2 }}
            transition={{ repeat: Infinity, duration: 1, repeatType: 'reverse' }}
            className="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 10l7-7m0 0l7 7m-7-7v18" />
          </motion.svg>
        );
      case 'decreasing':
        return (
          <motion.svg 
            initial={{ y: -2 }}
            animate={{ y: 2 }}
            transition={{ repeat: Infinity, duration: 1, repeatType: 'reverse' }}
            className="w-4 h-4 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </motion.svg>
        );
      default:
        return (
          <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 12h14" />
          </svg>
        );
    }
  };

  const getBadgeColor = () => {
    switch (label) {
      case 'Filling Fast': return 'bg-rose-50 text-rose-600 border-rose-100';
      case 'Likely Available Soon': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'Usually Full': return 'bg-slate-50 text-slate-600 border-slate-100';
      default: return 'bg-blue-50 text-blue-600 border-blue-100';
    }
  };

  return (
    <div className="flex items-center gap-2">
      <div className={`px-2 py-0.5 rounded-lg border text-[9px] font-black uppercase tracking-widest ${getBadgeColor()}`}>
        {label}
      </div>
      {getIcon()}
    </div>
  );
}
