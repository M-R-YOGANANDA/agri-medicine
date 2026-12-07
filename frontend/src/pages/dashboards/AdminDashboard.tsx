import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Users, ShieldCheck, AlertTriangle, Store, Sprout, History } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AdminDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        const res = await api.get('/admin/dashboard');
        setData(res.data);
      } catch (err) {
        console.error('Error fetching admin dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAdminData();
  }, []);

  if (loading) {
    return <div className="py-12 text-center text-agri-muted">Loading administrative console...</div>;
  }

  const stats = data?.stats;

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Administration & Regulatory Governance"
        description="Pesticide standard enforcement, user authorization & comprehensive audit trail"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Farmers" value={stats?.total_farmers || 0} subtitle="Registered producers" icon={Users} color="primary" />
        <StatCard title="Pending Verifications" value={stats?.pending_verifications || 0} subtitle="Document reviews" icon={ShieldCheck} color="warning" />
        <StatCard title="Pending Area Changes" value={stats?.pending_area_changes || 0} subtitle="Crop failure claims" icon={AlertTriangle} color="error" />
        <StatCard title="Registered Input Shops" value={stats?.registered_shops || 0} subtitle="Authorized retailers" icon={Store} color="info" />
      </div>

      {/* Grid: Pending Action Links and Audit Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Verification Action Panel */}
        <div className="bg-white rounded-xl border border-agri-border p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-agri-dark text-base mb-2">Priority Administrative Queues</h3>
            <p className="text-xs text-agri-muted mb-4">Immediate reviewer authorization required for critical domain changes.</p>

            <div className="space-y-2.5">
              <Link
                to="/admin/verifications"
                className="flex items-center justify-between p-3 rounded-lg border border-agri-border bg-agri-surface/60 hover:bg-agri-surface transition-colors"
              >
                <div className="flex items-center space-x-2.5">
                  <ShieldCheck className="w-4 h-4 text-agri-primary" />
                  <span className="text-sm font-semibold text-agri-text">Land & RTC Document Verifications</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                  {stats?.pending_verifications || 0} Pending
                </span>
              </Link>

              <Link
                to="/admin/area-approvals"
                className="flex items-center justify-between p-3 rounded-lg border border-agri-border bg-agri-surface/60 hover:bg-agri-surface transition-colors"
              >
                <div className="flex items-center space-x-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span className="text-sm font-semibold text-agri-text">Crop Failure & Active Area Changes</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-800 text-xs font-bold">
                  {stats?.pending_area_changes || 0} Pending
                </span>
              </Link>

              <Link
                to="/admin/standards"
                className="flex items-center justify-between p-3 rounded-lg border border-agri-border bg-agri-surface/60 hover:bg-agri-surface transition-colors"
              >
                <div className="flex items-center space-x-2.5">
                  <Sprout className="w-4 h-4 text-agri-secondary" />
                  <span className="text-sm font-semibold text-agri-text">FSSAI MRLs & Official Agricultural Standards</span>
                </div>
                <span className="text-xs text-agri-primary font-semibold">Manage &rarr;</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Recent Audit Logs */}
        <div className="bg-white rounded-xl border border-agri-border p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <History className="w-4 h-4 text-agri-muted" />
              <h3 className="font-bold text-agri-dark text-base">Immutable Audit Trail</h3>
            </div>
            <Link to="/admin/audit-logs" className="text-xs font-semibold text-agri-primary hover:underline">
              Full Logs
            </Link>
          </div>

          {!data?.recent_audits || data.recent_audits.length === 0 ? (
            <EmptyState title="No audit events yet" description="All domain actions generate immutable audit records." />
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {data.recent_audits.map((a: any) => (
                <div key={a.id} className="p-2.5 rounded-lg border border-agri-border text-xs bg-agri-surface/30">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-agri-dark capitalize">{a.action.replace(/_/g, ' ')}</span>
                    <span className="text-[10px] text-agri-muted font-mono">{new Date(a.created_at).toLocaleTimeString()}</span>
                  </div>
                  <p className="text-agri-muted mt-0.5">
                    Actor: <span className="font-semibold">{a.actor_role}</span> &bull; Target: {a.entity_type} ({a.entity_id})
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

