import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { History, Search } from 'lucide-react';

export const AdminAuditLogsView: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [entityFilter, setEntityFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await api.get('/admin/audit-logs?page_size=100');
        const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
        setLogs(list);
      } catch (err) {
        console.error('Failed to fetch audit logs', err);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter((log) => {
    const matchEntity = entityFilter === 'all' || log.entity_type === entityFilter;
    if (!matchEntity) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      String(log.action || '').toLowerCase().includes(q) ||
      String(log.entity_type || '').toLowerCase().includes(q) ||
      String(log.entity_id || '').toLowerCase().includes(q) ||
      String(log.actor_role || '').toLowerCase().includes(q) ||
      String(log.reason || '').toLowerCase().includes(q)
    );
  });

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Administration', to: '/admin/dashboard' },
          { label: 'System Audit Logs' },
        ]}
        title="Compliance & Security Audit Trail"
        description="Chronological record of user actions, farmer verifications, report publications, and registry mutations."
      />

      <div className="saas-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search action, entity ID, actor role, reason..."
            className="saas-input pl-10"
          />
        </div>

        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="saas-input w-auto py-2"
          aria-label="Filter by entity type"
        >
          <option value="all">All Entities</option>
          <option value="farmer">Farmer Verification</option>
          <option value="user">User Access</option>
          <option value="product">Products</option>
          <option value="product_label">Product Labels</option>
          <option value="lab_report">Lab Reports</option>
          <option value="area_change_request">Area Changes</option>
          <option value="standard">Standards</option>
        </select>
      </div>

      {filteredLogs.length === 0 ? (
        <EmptyState
          icon={History}
          title="No matching audit events"
          description="No compliance or administrative events match your filter selection."
        />
      ) : (
        <div className="saas-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="saas-table-head">
                  <th className="py-3.5 px-5">Timestamp</th>
                  <th className="py-3.5 px-5">Event Action</th>
                  <th className="py-3.5 px-5">Actor Role</th>
                  <th className="py-3.5 px-5">Entity Type &amp; ID</th>
                  <th className="py-3.5 px-5">Audit Details / Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredLogs.map((log, idx) => (
                  <tr key={log._id || log.id || idx} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 text-slate-500 whitespace-nowrap">
                      {log.created_at ? new Date(log.created_at).toLocaleString() : '—'}
                    </td>
                    <td className="py-3.5 px-5 font-semibold text-slate-900 capitalize whitespace-nowrap">
                      {String(log.action || 'event').replace(/_/g, ' ')}
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <StatusBadge status={log.actor_role || 'system'} />
                    </td>
                    <td className="py-3.5 px-5 font-mono text-slate-700 whitespace-nowrap">
                      <span className="text-slate-500">{log.entity_type}</span> • {log.entity_id}
                    </td>
                    <td className="py-3.5 px-5 text-slate-600 max-w-md">
                      {log.reason ||
                        (log.new_values ? JSON.stringify(log.new_values) : 'Action committed')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
