import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import {
  Users,
  UserCheck,
  AlertTriangle,
  Sprout,
  Store,
  FlaskConical,
  ShoppingBag,
  ShieldCheck,
  History,
  BookOpen,
  Package,
  RefreshCw,
  ArrowRight,
  Server,
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/dashboard');
      setData(res.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to load system governance metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }

  const stats = data?.stats || {};
  const recentAudits: any[] = data?.recent_audits || [];
  const systemStatus = data?.system_status || {};

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Administration' }, { label: 'Governance Overview' }]}
        title="Platform Governance & Compliance"
        description="Oversee registered farmers, regulatory CIB&RC labels, residue standards, and system-wide audit logs."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200/80 text-xs font-semibold text-emerald-800">
              <Server className="w-3.5 h-3.5" />
              System: {systemStatus.environment || 'active'} • DB:{' '}
              {systemStatus.database || 'connected'}
            </span>
            <Link to="/admin/verifications" className="saas-btn-primary">
              <UserCheck className="w-4 h-4" />
              Verification Queue
            </Link>
          </div>
        }
      />

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-4">
          <p className="text-sm text-red-700 font-medium">{error}</p>
          <button
            type="button"
            onClick={fetchDashboard}
            className="saas-btn-secondary py-1.5 px-3 text-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Registered Farmers"
          value={stats.total_farmers ?? 0}
          subtitle={`${stats.approved_farmers ?? 0} approved accounts`}
          icon={Users}
          color="primary"
        />
        <StatCard
          title="Pending Verifications"
          value={stats.pending_verifications ?? 0}
          subtitle="Farmer KYC submissions"
          icon={UserCheck}
          color={Number(stats.pending_verifications || 0) > 0 ? 'warning' : 'neutral'}
        />
        <StatCard
          title="Area Change Petitions"
          value={stats.pending_area_changes ?? 0}
          subtitle="Crop loss adjustments pending"
          icon={AlertTriangle}
          color={Number(stats.pending_area_changes || 0) > 0 ? 'warning' : 'neutral'}
        />
        <StatCard
          title="Active Crop Cycles"
          value={stats.active_crop_cycles ?? 0}
          subtitle="Live cultivation seasons tracked"
          icon={Sprout}
          color="info"
        />
      </div>

      {/* Secondary Operations Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="saas-card p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Licensed Agri Shops
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {stats.registered_shops ?? 0}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
            <Store className="w-5 h-5" />
          </div>
        </div>

        <div className="saas-card p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Laboratory Cases
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {stats.total_lab_requests ?? 0}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
            <FlaskConical className="w-5 h-5" />
          </div>
        </div>

        <div className="saas-card p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Verified Harvest Lots
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {stats.active_listings ?? 0}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <ShoppingBag className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Governance Workspaces + Live Audit Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Governance Shortcuts */}
        <section className="saas-card p-5 space-y-3">
          <div className="pb-2 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900">Administrative Modules</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Direct access to compliance &amp; registry controls
            </p>
          </div>

          {[
            {
              to: '/admin/verifications',
              title: 'Farmer Verifications',
              desc: `${stats.pending_verifications ?? 0} submitted for approval`,
              icon: UserCheck,
            },
            {
              to: '/admin/area-approvals',
              title: 'Area & Loss Approvals',
              desc: `${stats.pending_area_changes ?? 0} adjustment petitions pending`,
              icon: ShieldCheck,
            },
            {
              to: '/admin/products',
              title: 'Products & CIB&RC Labels',
              desc: 'Manage approved formulations & rates',
              icon: Package,
            },
            {
              to: '/admin/standards',
              title: 'FSSAI & MRL Standards',
              desc: 'Configure crop residue limits & PHIs',
              icon: BookOpen,
            },
            {
              to: '/admin/users',
              title: 'Account & Role Directory',
              desc: 'Provision staff, lab & shop accounts',
              icon: Users,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200/80 hover:border-emerald-300 hover:bg-emerald-50/40 transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 group-hover:bg-emerald-100 group-hover:text-emerald-800 flex items-center justify-center shrink-0 transition-colors">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{item.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">{item.desc}</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 shrink-0" />
              </Link>
            );
          })}
        </section>

        {/* Recent Audit Trail */}
        <section className="lg:col-span-2 saas-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-emerald-700" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">Recent Audit Events</h2>
                <p className="text-xs text-slate-500">
                  Immutable log of governance &amp; registry actions
                </p>
              </div>
            </div>
            <Link
              to="/admin/audit-logs"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900"
            >
              Full audit log <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="p-5">
            {recentAudits.length === 0 ? (
              <EmptyState
                icon={History}
                title="No audit events logged yet"
                description="Administrative decisions, verifications, and label updates appear here."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="saas-table-head">
                      <th className="py-2.5 px-3">Action</th>
                      <th className="py-2.5 px-3">Actor Role</th>
                      <th className="py-2.5 px-3">Target Entity</th>
                      <th className="py-2.5 px-3">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {recentAudits.slice(0, 8).map((log, idx) => (
                      <tr key={log._id || log.id || idx} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3 font-semibold text-slate-900 capitalize whitespace-nowrap">
                          {String(log.action || 'event').replace(/_/g, ' ')}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <StatusBadge status={log.actor_role || 'system'} />
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-600 whitespace-nowrap">
                          {log.entity_type} • {String(log.entity_id || '').slice(0, 12)}
                        </td>
                        <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                          {log.created_at
                            ? new Date(log.created_at).toLocaleString()
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
