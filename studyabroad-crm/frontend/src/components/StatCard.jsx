import React from 'react';

const TONE_CLASSES = {
  blue: 'bg-m3-primaryContainer text-m3-primary',
  green: 'bg-m3-successContainer text-m3-success',
  amber: 'bg-m3-warningContainer text-m3-warning',
  red: 'bg-m3-dangerContainer text-m3-danger',
  purple: 'bg-m3-purpleContainer text-m3-purple',
  gray: 'bg-m3-surfaceContainer text-m3-textSecondary',
};

export default function StatCard({ title, value, subtitle, icon: Icon, tone = 'blue' }) {
  return (
    <div className="m3-card p-5 flex items-start justify-between gap-4 hover:shadow-m3-2 hover:border-m3-primary/35 transition-all">
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-m3-textSecondary">{title}</p>
        <p className="mt-2 text-2xl font-bold text-m3-text tracking-tight">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-m3-textMuted">{subtitle}</p>}
      </div>
      {Icon && (
        <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${TONE_CLASSES[tone] || TONE_CLASSES.blue}`}>
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  );
}

