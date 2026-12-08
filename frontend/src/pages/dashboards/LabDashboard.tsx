import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import {
  FlaskConical,
  Microscope,
  FileCheck2,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';

export const LabDashboard: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | 'intake' | 'testing' | 'completed'>('all');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [reqRes, rptRes] = await Promise.all([
        api.get('/lab-requests'),
        api.get('/lab-reports'),
      ]);
      const reqList = Array.isArray(reqRes.data) ? reqRes.data : reqRes.data?.data || [];
      const rptList = Array.isArray(rptRes.data) ? rptRes.data : rptRes.data?.data || [];
      setRequests(reqList);
      setReports(rptList);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to load laboratory dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }

  const activeTestingCount = requests.filter((r) =>
    ['sample_received', 'under_testing', 'expert_review_required'].includes(r.status)
  ).length;
  const urgentCount = requests.filter(
    (r) => r.priority === 'urgent' || r.priority === 'high'
  ).length;
  const publishedCount = reports.filter(
    (r) => r.report_status === 'published' || r.status === 'published'
  ).length;

  const filteredRequests = requests.filter((r) => {
    if (stageFilter === 'intake') {
      return ['received', 'under_review', 'additional_info_required', 'sample_required'].includes(
        r.status
      );
    }
    if (stageFilter === 'testing') {
      return ['sample_received', 'under_testing', 'expert_review_required'].includes(r.status);
    }
    if (stageFilter === 'completed') {
      return ['report_ready', 'closed'].includes(r.status);
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Laboratory Portal' }, { label: 'Dashboard' }]}
        title="Testing Laboratory Operations"
        description="Coordinate residue testing queues, sample custody intake, and certified laboratory analysis reports."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/laboratory/samples" className="saas-btn-secondary">
              <Microscope className="w-4 h-4 text-emerald-700" />
              Log Samples
            </Link>
            <Link to="/laboratory/reports" className="saas-btn-primary">
              <FileCheck2 className="w-4 h-4" />
              Manage Reports
            </Link>
          </div>
        }
      />

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-4">
          <p className="text-sm text-red-700 font-medium">{error}</p>
          <button
            type="button"
            onClick={fetchData}
            className="saas-btn-secondary py-1.5 px-3 text-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Lab Requests"
          value={requests.length}
          subtitle="All farmer diagnostic submissions"
          icon={FlaskConical}
          color="primary"
        />
        <StatCard
          title="Active Sample Testing"
          value={activeTestingCount}
          subtitle="Samples received or under assay"
          icon={Microscope}
          color="info"
        />
        <StatCard
          title="High / Urgent Priority"
          value={urgentCount}
          subtitle="Time-sensitive harvest checks"
          icon={AlertTriangle}
          color={urgentCount > 0 ? 'warning' : 'neutral'}
        />
        <StatCard
          title="Published Reports"
          value={publishedCount}
          subtitle={`${reports.length} total report${reports.length === 1 ? '' : 's'} drafted`}
          icon={FileCheck2}
          color="primary"
        />
      </div>

      {/* Testing Queue Table */}
      <section className="saas-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Active Testing Queue</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Filter submissions across intake, active assay, and published stages
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'All Requests' },
              { id: 'intake', label: 'Intake & Review' },
              { id: 'testing', label: 'Under Testing' },
              { id: 'completed', label: 'Completed' },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setStageFilter(chip.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  stageFilter === chip.id
                    ? 'bg-emerald-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {chip.label}
              </button>
            ))}
            <Link
              to="/laboratory/requests"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900 ml-2"
            >
              Full queue <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="p-5">
          {filteredRequests.length === 0 ? (
            <EmptyState
              icon={FlaskConical}
              title="No requests in this queue stage"
              description="Submitted soil, water, pest, or residue testing requests will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="saas-table-head">
                    <th className="py-3 px-4">Request ID</th>
                    <th className="py-3 px-4">Analysis Type</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Summary</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredRequests.slice(0, 8).map((req) => (
                    <tr key={req.request_id || req._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                        {req.request_id || String(req._id || '').slice(-8)}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-800 capitalize whitespace-nowrap">
                        {String(req.request_type || 'testing').replace(/_/g, ' ')}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={req.priority || 'normal'} />
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 max-w-md truncate">
                        {req.description || 'Laboratory testing request'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={req.status || 'received'} />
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
