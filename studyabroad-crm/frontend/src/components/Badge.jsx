import React from 'react';

const VARIANT_CLASSES = {
  paid: 'bg-m3-successContainer text-m3-success',
  present: 'bg-m3-successContainer text-m3-success',
  approved: 'bg-m3-successContainer text-m3-success',
  graduated: 'bg-m3-successContainer text-m3-success',
  active: 'bg-m3-successContainer text-m3-success',
  pending: 'bg-m3-warningContainer text-m3-warning',
  waitlisted: 'bg-[#3B2606] text-[#FCD34D] border border-[#FBBF24]/25',
  late: 'bg-m3-warningContainer text-m3-warning',
  in_progress: 'bg-m3-primaryContainer text-m3-onPrimaryContainer',
  contacted: 'bg-m3-primaryContainer text-m3-onPrimaryContainer',
  started: 'bg-m3-purpleContainer text-m3-purple',
  GKS: 'bg-m3-purpleContainer text-m3-purple',
  IELTS: 'bg-m3-primaryContainer text-m3-onPrimaryContainer',
  TOPIK: 'bg-m3-successContainer text-m3-success',
  German: 'bg-[#FEF3C7] text-[#B45309]',
  Turkish: 'bg-[#FCE8E6] text-[#C5221F]',
  Chinese: 'bg-[#FEE2E2] text-[#991B1B]',
  English: 'bg-m3-primaryContainer text-m3-onPrimaryContainer',
  Korean: 'bg-m3-successContainer text-m3-success',
  Local: 'bg-m3-surfaceContainer text-m3-textSecondary',
  unpaid: 'bg-m3-surfaceContainer text-m3-textSecondary',
  overdue: 'bg-m3-dangerContainer text-m3-danger',
  absent: 'bg-m3-dangerContainer text-m3-danger',
  rejected: 'bg-m3-dangerContainer text-m3-danger',
  inactive: 'bg-m3-surfaceContainer text-m3-textMuted',
  website: 'bg-m3-primaryContainer text-m3-onPrimaryContainer',
  telegram: 'bg-[#E3F2FD] text-[#0277BD]',
};

const LABELS = {
  in_progress: 'In Progress',
  started: 'Started',
  graduated: 'Graduated',
};

export default function Badge({ status, children, className = '' }) {
  const key = status || children;
  const styles = VARIANT_CLASSES[key] || 'bg-m3-surfaceContainer text-m3-textSecondary';
  const label = children || LABELS[key] || String(key || '').replace(/_/g, ' ');

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize whitespace-nowrap ${styles} ${className}`}
    >
      {label}
    </span>
  );
}

