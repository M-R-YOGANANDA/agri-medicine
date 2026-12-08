import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { AlertTriangle, Search, MessageSquare } from 'lucide-react';

export const StaffFailureReviewsView: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await api.get('/area-change-requests');
        const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
        setRequests(list);
      } catch (err) {
        console.error('Failed to fetch area change requests', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredRequests = requests.filter((req) => {
    const matchesStatus = statusFilter === 'all' || req.status === statusFilter;
    if (!matchesStatus) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      String(req.farmer_id || '').toLowerCase().includes(q) ||
      String(req.reason || '').toLowerCase().includes(q) ||
      String(req.crop_cycle_id || '').toLowerCase().includes(q)
    );
  });

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Officer Portal', to: '/staff/dashboard' },
          { label: 'Crop Failure & Area Reviews' },
        ]}
        title="Crop Failure & Area Reviews"
        description="Inspect farmer crop-loss petitions and cultivation area reduction justifications."
        action={
          <Link to="/staff/advice" className="saas-btn-primary">
            <MessageSquare className="w-4 h-4" />
            Issue Follow-Up Advice
          </Link>
        }
      />

      {/* Filter & Search Bar */}
      <div className="saas-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                statusFilter === tab
                  ? 'bg-emerald-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search farmer ID or reason..."
            className="saas-input pl-10"
          />
        </div>
      </div>

      {filteredRequests.length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title="No area change requests match"
          description="No cultivation adjustment petitions match your current status or search filter."
        />
      ) : (
        <div className="saas-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="saas-table-head">
                  <th className="py-3.5 px-5">Farmer & Cycle</th>
                  <th className="py-3.5 px-5">Area Adjustment</th>
                  <th className="py-3.5 px-5">Declared Cause & Reason</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5">Reviewer Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRequests.map((req) => (
                  <tr key={req._id || req.id} className="hover:bg-slate-50/70">
                    <td className="py-4 px-5 whitespace-nowrap">
                      <div className="font-semibold text-slate-900 font-mono text-xs">
                        Farmer: {String(req.farmer_id || '').slice(0, 12)}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 font-mono">
                        Cycle: {String(req.crop_cycle_id || 'N/A').slice(0, 10)}
                      </div>
                    </td>
                    <td className="py-4 px-5 whitespace-nowrap">
                      <span className="font-bold text-slate-900">
                        {req.proposed_active_area ?? req.requested_area} {req.area_unit || 'ha'}
                      </span>
                      {req.previous_area !== undefined && (
                        <span className="block text-xs text-slate-500">
                          Previous: {req.previous_area} {req.area_unit || 'ha'}
                        </span>
                      )}
                      {req.reported_failed_area !== undefined && Number(req.reported_failed_area) > 0 && (
                        <span className="block text-xs text-red-600 font-medium">
                          Failed: {req.reported_failed_area} {req.area_unit || 'ha'}
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-5 max-w-md">
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {req.reason || 'No reason text provided.'}
                      </p>
                      {req.failure_summary && (
                        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-2.5 py-1.5 mt-1.5">
                          {req.failure_summary}
                        </p>
                      )}
                    </td>
                    <td className="py-4 px-5 whitespace-nowrap">
                      <StatusBadge status={req.status || 'pending'} />
                    </td>
                    <td className="py-4 px-5 text-xs text-slate-600 max-w-xs">
                      {req.review_reason || req.admin_decision_reason || 'Pending administrative decision'}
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
