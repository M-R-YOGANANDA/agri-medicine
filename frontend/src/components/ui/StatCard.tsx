import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  color?: 'primary' | 'warning' | 'info' | 'error';
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  color = 'primary',
}) => {
  const colorMap = {
    primary: 'bg-emerald-50 text-agri-primary border-emerald-200',
    warning: 'bg-amber-50 text-amber-600 border-amber-200',
    info: 'bg-blue-50 text-agri-info border-blue-200',
    error: 'bg-red-50 text-agri-error border-red-200',
  };

  return (
    <div className="bg-white rounded-xl border border-agri-border p-5 shadow-sm hover:shadow transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-agri-muted">{title}</p>
          <p className="text-2xl font-bold text-agri-text mt-1">{value}</p>
          {subtitle && <p className="text-xs text-agri-muted mt-1">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-lg border ${colorMap[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
};

