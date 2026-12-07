import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { History, Shield } from 'lucide-react';

export const AdminAuditLogsView: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await api.get('/admin/audit-logs');
        setLogs(res.data.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Immutable Security & Domain Audit Trail"
        description="Append-only record of all administrative authorizations, verification decisions, area adjustments, and chemical product calibrations."
      />

      <div className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs">
        {loading ? (
          <div className="py-8 text-center text-agri-muted">Loading audit entries...</div>
        ) : logs.length === 0 ? (
          <EmptyState title="No audit entries recorded" description="Actions performed in the system will be recorded here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-agri-surface text-agri-muted uppercase text-[11px] font-semibold border-b border-agri-border">
                <tr>
                  <th className="py-3 px-4">Timestamp (UTC)</th>
                  <th className="py-3 px-4">Actor Role</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Entity Type</th>
                  <th className="py-3 px-4">Target ID</th>
                  <th className="py-3 px-4">Reason / Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-agri-border text-xs">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-agri-surface/40">
                    <td className="py-3 px-4 font-mono text-[11px] text-agri-muted">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <span className="capitalize px-2 py-0.5 rounded bg-emerald-50 text-agri-primary font-semibold border border-emerald-200">
                        {log.actor_role}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-agri-dark capitalize">
                      {log.action?.replace(/_/g, ' ')}
                    </td>
                    <td className="py-3 px-4 text-agri-muted font-mono">{log.entity_type}</td>
                    <td className="py-3 px-4 font-mono font-semibold">{log.entity_id}</td>
                    <td className="py-3 px-4 text-agri-muted max-w-xs truncate">{log.reason || 'None specified'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

