import React from 'react';

interface StatusBadgeProps {
  status: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const s = (status || '').toLowerCase().replace(/_/g, ' ');

  let colorClasses = 'bg-gray-100 text-gray-800 border-gray-300';

  if (['approved', 'verified', 'active', 'report ready', 'allowed', 'completed'].includes(s)) {
    colorClasses = 'bg-emerald-50 text-emerald-800 border-emerald-300';
  } else if (['pending', 'submitted', 'under review', 'under testing', 'review required'].includes(s)) {
    colorClasses = 'bg-amber-50 text-amber-800 border-amber-300';
  } else if (['rejected', 'failed', 'blocked', 'suspended', 'deactivated'].includes(s)) {
    colorClasses = 'bg-red-50 text-red-800 border-red-300';
  } else if (['additional info required', 'warning', 'sample required'].includes(s)) {
    colorClasses = 'bg-orange-50 text-orange-800 border-orange-300';
  } else if (['published', 'sold', 'harvested'].includes(s)) {
    colorClasses = 'bg-blue-50 text-blue-800 border-blue-300';
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${colorClasses} capitalize`}>
      {s}
    </span>
  );
};

