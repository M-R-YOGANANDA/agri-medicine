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
  MapPin,
  AlertTriangle,
  ClipboardCheck,
  HeartPulse,
  MessageSquare,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';

export const StaffDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/staff/dashboard');
      setData(res.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to load agricultural officer dashboard.');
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
  const recentInspections: any[] = data?.recent_inspections || [];
  const pendingAreaChanges: any[] = data?.pending_area_changes || [];
  const recentHealthReports: any[] = data?.recent_health_reports || [];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Officer Portal' }, { label: 'Dashboard' }]}
        title="Agricultural Officer Command"
        description="Monitor regional farmer activity, track field inspections, review area change petitions, and inspect crop health flags."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/staff/advice" className="saas-btn-secondary">
              <MessageSquare className="w-4 h-4 text-emerald-700" />
              Issue Advisory
            </Link>
            <Link to="/staff/inspections" className="saas-btn-primary">
              <ClipboardCheck className="w-4 h-4" />
              Record Inspection
            </Link>
          </div>
        }
      />

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-4">
          <p className="text-sm text-red-700 font-medium">{error}</p>
          <button type="button" onClick={fetchDashboard} className="saas-btn-secondary py-1.5 px-3 text-xs">
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Real Backend KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Registered Farmers"
          value={stats.total_farmers ?? 0}
          subtitle="Active farmer profiles in region"
          icon={Users}
          color="primary"
        />
        <StatCard
          title="Monitored Fields"
          value={stats.total_fields ?? 0}
          subtitle="GPS-mapped farm plots"
          icon={MapPin}
          color="info"
        />
        <StatCard
          title="Pending Area Reviews"
          value={stats.pending_area_requests ?? 0}
          subtitle="Cultivation adjustments awaiting review"
          icon={AlertTriangle}
          color={Number(stats.pending_area_requests || 0) > 0 ? 'warning' : 'neutral'}
        />
        <StatCard
          title="Pending Inspections"
          value={stats.pending_inspections ?? recentInspections.length}
          subtitle="Scheduled or queued field visits"
          icon={ClipboardCheck}
          color="neutral"
        />
      </div>

      {/* Main Split Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Area Change Requests */}
        <section className="saas-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Area Change & Failure Reviews</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Farmer submissions requiring field verification
              </p>
            </div>
            <Link
              to="/staff/failure-reviews"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="p-5">
            {pendingAreaChanges.length === 0 ? (
              <EmptyState
                icon={AlertTriangle}
                title="No pending area requests"
                description="All farmer crop-area modification petitions have been processed."
              />
            ) : (
              <div className="space-y-3">
                {pendingAreaChanges.slice(0, 5).map((req: any) => (
                  <div
                    key={req._id || req.id}
                    className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/60 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {req.proposed_active_area ?? req.requested_area} {req.area_unit || 'ha'} active
                        </span>
                        {req.previous_area !== undefined && (
                          <span className="text-xs text-slate-500">
                            (from {req.previous_area} {req.area_unit || 'ha'})
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                        {req.reason || 'Field crop area adjustment petition'}
                      </p>
                      <p className="text-[11px] font-mono text-slate-400 mt-1">
                        Farmer ID: {String(req.farmer_id || '').slice(0, 10)}
                      </p>
                    </div>
                    <StatusBadge status={req.status || 'pending'} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Recent Inspections */}
        <section className="saas-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Recent Field Inspections</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Latest officer site assessments and recommendations
              </p>
            </div>
            <Link
              to="/staff/inspections"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900"
            >
              Inspect logs <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="p-5">
            {recentInspections.length === 0 ? (
              <EmptyState
                icon={ClipboardCheck}
                title="No inspections logged yet"
                description="Log an on-site crop inspection to establish compliance history."
              />
            ) : (
              <div className="space-y-3">
                {recentInspections.slice(0, 5).map((insp: any) => (
                  <div
                    key={insp._id || insp.id}
                    className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        Field {String(insp.field_id || '').slice(0, 10)}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500">{insp.inspection_date || '—'}</span>
                        <StatusBadge status={insp.status || 'completed'} />
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">
                      {insp.observations || insp.recommendation || 'Inspection completed'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Crop Health Alerts Section */}
      <section className="saas-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200/70 flex items-center justify-center text-amber-700">
              <HeartPulse className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Recent Crop Health & Failure Reports</h2>
              <p className="text-xs text-slate-500">
                Observations flagged across active cultivation cycles
              </p>
            </div>
          </div>
          <Link
            to="/staff/advice"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900"
          >
            Send advisory <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="p-5">
          {recentHealthReports.length === 0 ? (
            <EmptyState
              icon={HeartPulse}
              title="No crop health incidents reported"
              description="No disease outbreaks or crop failure health logs have been filed recently."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="saas-table-head">
                    <th className="py-2.5 px-3">Date / Cycle</th>
                    <th className="py-2.5 px-3">Condition / Issue</th>
                    <th className="py-2.5 px-3">Severity</th>
                    <th className="py-2.5 px-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {recentHealthReports.slice(0, 6).map((report: any, idx: number) => (
                    <tr key={report._id || report.id || idx} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 font-medium text-slate-900 whitespace-nowrap">
                        <div>{report.report_date || report.created_at?.slice(0, 10) || '—'}</div>
                        <div className="text-[11px] font-mono text-slate-400">
                          Cycle {String(report.crop_cycle_id || '').slice(0, 8)}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-800 font-medium">
                        {report.issue_type || report.condition || report.health_status || 'Health Log'}
                      </td>
                      <td className="py-3 px-3">
                        <StatusBadge status={report.severity || report.health_status || 'medium'} />
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 max-w-md">
                        {report.observations || report.description || report.symptoms || '—'}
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
  );
};
