import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { ShieldCheck, Search, X } from 'lucide-react';

export const AdminAreaApprovalsView: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedReq, setSelectedReq] = useState<any>(null);
  const [decision, setDecision] = useState<'approved' | 'rejected'>('approved');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchRequests = async () => {
    setLoading(true);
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

  useEffect(() => {
    fetchRequests();
  }, []);

  const openReview = (req: any) => {
    setSelectedReq(req);
    setDecision('approved');
    setReason('');
    setErrorMsg('');
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReq) return;
    setErrorMsg('');
    setSubmitting(true);
    try {
      const id = selectedReq.request_id || selectedReq._id;
      const endpoint =
        decision === 'approved'
          ? `/area-change-requests/${id}/approve`
          : `/area-change-requests/${id}/reject`;
      await api.post(endpoint, { decision, reason });
      setSelectedReq(null);
      await fetchRequests();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Failed to save area approval decision.');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = requests.filter((req) => {
    const matchStatus = statusFilter === 'all' || req.status === statusFilter;
    if (!matchStatus) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      String(req.request_id || '').toLowerCase().includes(q) ||
      String(req.farmer_id || '').toLowerCase().includes(q) ||
      String(req.crop_cycle_id || '').toLowerCase().includes(q) ||
      String(req.reason || '').toLowerCase().includes(q)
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
          { label: 'Area & Loss Approvals' },
        ]}
        title="Cultivation Area & Crop Loss Approvals"
        description="Authorize or reject farmer crop-area reduction petitions used to recalibrate legal purchase quotas."
      />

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
            placeholder="Search request ID, farmer ID..."
            className="saas-input pl-10"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No area approval petitions"
          description="Submitted crop-area reduction requests will appear here for administrative authorization."
        />
      ) : (
        <div className="saas-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="saas-table-head">
                  <th className="py-3.5 px-5">Request &amp; Farmer</th>
                  <th className="py-3.5 px-5">Area Recalibration</th>
                  <th className="py-3.5 px-5">Justification</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((req) => {
                  const id = req.request_id || req._id;
                  const canReview = req.status === 'pending' || req.status === 'under_review';
                  return (
                    <tr key={id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <div className="font-mono text-xs font-bold text-slate-900">{id}</div>
                        <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                          Farmer: {req.farmer_id}
                        </div>
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <div className="font-bold text-slate-900">
                          {req.proposed_active_area ?? req.requested_area} {req.area_unit || 'ha'} active
                        </div>
                        <div className="text-xs text-slate-500">
                          From {req.previous_area ?? '—'} {req.area_unit || 'ha'}
                          {req.reported_failed_area ? ` (Failed: ${req.reported_failed_area})` : ''}
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-600 max-w-md">
                        <p className="leading-relaxed">{req.reason || '—'}</p>
                        {req.review_reason && (
                          <p className="text-[11px] text-slate-400 mt-1">
                            Decision Note: {req.review_reason}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-5">
                        <StatusBadge status={req.status || 'pending'} />
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {canReview ? (
                          <button
                            type="button"
                            onClick={() => openReview(req)}
                            className="saas-btn-primary py-1.5 px-3 text-xs"
                          >
                            Review Petition
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400 font-medium">Reviewed</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedReq && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Authorize Area Adjustment</h2>
                <p className="text-xs font-mono text-slate-500 mt-0.5">
                  {selectedReq.request_id || selectedReq._id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReq(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {errorMsg}
              </div>
            )}

            <div className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Previous Registered Area:</span>
                <span className="font-bold text-slate-900">
                  {selectedReq.previous_area} {selectedReq.area_unit || 'ha'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Proposed Active Area:</span>
                <span className="font-bold text-emerald-800">
                  {selectedReq.proposed_active_area ?? selectedReq.requested_area}{' '}
                  {selectedReq.area_unit || 'ha'}
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Administrative Decision
                </label>
                <select
                  value={decision}
                  onChange={(e) => setDecision(e.target.value as 'approved' | 'rejected')}
                  className="saas-input"
                >
                  <option value="approved">Approve Adjusted Cultivation Area</option>
                  <option value="rejected">Reject Adjustment Petition</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Official Review Justification
                </label>
                <textarea
                  required
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Document inspection confirmation or rejection grounds..."
                  className="saas-input"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedReq(null)}
                  className="saas-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="saas-btn-primary">
                  {submitting ? 'Submitting...' : 'Submit Decision'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
