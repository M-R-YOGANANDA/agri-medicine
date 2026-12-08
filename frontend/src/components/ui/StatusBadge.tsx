import React from 'react';

interface StatusBadgeProps {
  status: string;
}

const POSITIVE_STATUSES = new Set([
  'approved',
  'verified',
  'active',
  'report ready',
  'report available',
  'allowed',
  'completed',
  'calculated',
  'residue test compliant',
  'organic certification verified',
  'low pesticide use',
  'auto approved',
]);

const PENDING_STATUSES = new Set([
  'pending',
  'submitted',
  'under review',
  'under testing',
  'review required',
  'testing in progress',
  'residue testing pending',
  'medium',
  'planned',
  'not checked',
]);

const WARNING_STATUSES = new Set([
  'additional info required',
  'warning',
  'sample required',
  'high',
  'pending review',
  'low stock',
  'residue testing not available',
]);

const CRITICAL_STATUSES = new Set([
  'rejected',
  'failed',
  'blocked',
  'suspended',
  'deactivated',
  'critical',
  'inactive',
  'withdrawn',
]);

const INFO_STATUSES = new Set([
  'published',
  'sold',
  'harvested',
  'low',
  'records available',
  'conventional records available',
  'closed',
  'sample received',
]);

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const s = (status || 'unknown').toLowerCase().replace(/_/g, ' ').trim();

  let badgeClasses = 'bg-slate-100 text-slate-700 border-slate-200';
  let dotColor = 'bg-slate-400';

  if (POSITIVE_STATUSES.has(s)) {
    badgeClasses = 'bg-emerald-50 text-emerald-800 border-emerald-200/80';
    dotColor = 'bg-emerald-600';
  } else if (CRITICAL_STATUSES.has(s)) {
    badgeClasses = 'bg-red-50 text-red-700 border-red-200/80';
    dotColor = 'bg-red-600';
  } else if (WARNING_STATUSES.has(s)) {
    badgeClasses = 'bg-orange-50 text-orange-800 border-orange-200/80';
    dotColor = 'bg-orange-500';
  } else if (PENDING_STATUSES.has(s)) {
    badgeClasses = 'bg-amber-50 text-amber-800 border-amber-200/80';
    dotColor = 'bg-amber-500';
  } else if (INFO_STATUSES.has(s)) {
    badgeClasses = 'bg-sky-50 text-sky-800 border-sky-200/80';
    dotColor = 'bg-sky-600';
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold border whitespace-nowrap capitalize ${badgeClasses}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`} />
      <span>{s}</span>
    </span>
  );
};
