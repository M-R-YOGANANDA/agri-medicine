import React from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, description, action }) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 mb-6 border-b border-agri-border">
      <div>
        <h1 className="text-2xl font-bold text-agri-dark tracking-tight">{title}</h1>
        {description && <p className="text-sm text-agri-muted mt-1">{description}</p>}
      </div>
      {action && <div className="mt-4 sm:mt-0 flex items-center space-x-3">{action}</div>}
    </div>
  );
};

