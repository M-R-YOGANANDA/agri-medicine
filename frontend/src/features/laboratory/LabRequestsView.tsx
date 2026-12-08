import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { FlaskConical, Search, X } from 'lucide-react';

const LAB_WORKFLOW_STEPS = [
  { key: 'received', label: 'Received' },
  { key: 'under_review', label: 'Under Review' },
  { key: 'sample_required', label: 'Sample Required' },
  { key: 'sample_received', label: 'Sample In' },
  { key: 'under_testing', label: 'Testing' },
  { key: 'expert_review_required', label: 'Expert Review' },
  { key: 'report_ready', label: 'Report Ready' },
];

const ALL_STATUSES = [
  'under_review',
  'additional_info_required',
  'sample_required',
  'sample_received',
  'under_testing',
  'expert_review_required',
  'report_ready',
  'closed',
  'rejected',
];

export const LabRequestsView: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReq, setSelectedReq] = useState<any>(null);
  const [newStatus, setNewStatus] = useState('under_review');
  const [reason, setReason] = useState('');
  const [updating, setUpdating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await api.get('/lab-requests');
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setRequests(list);
    } catch (err) {
      console.error('Failed to load lab requests', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const openStatusModal = (req: any) => {
    setSelectedReq(req);
    setNewStatus(req.status === 'received' ? 'under_review' : req.status);
    setReason('');
    setErrorMsg('');
  };

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReq) return;
    setErrorMsg('');
    setUpdating(true);
    try {
      const reqId = selectedReq.request_id || selectedReq._id;
      await api.patch(`/lab-requests/${reqId}/status`, {
        new_status: newStatus,
        reason,
      });
      setSelectedReq(null);
      await fetchRequests();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Failed to update lab request status.');
    } finally {
      setUpdating(false);
    }
  };

  const filtered = requests.filter((req) => {
    const matchStatus = statusFilter === 'all' || req.status === statusFilter;
    if (!matchStatus) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      String(req.request_id || '').toLowerCase().includes(q) ||
      String(req.request_type || '').toLowerCase().includes(q) ||
      String(req.description || '').toLowerCase().includes(q) ||
      String(req.farmer_id || '').toLowerCase().includes(q)
    );
  });

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Laboratory Portal', to: '/laboratory/dashboard' },
          { label: 'Lab Requests' },
        ]}
        title="Diagnostic & Residue Requests"
        description="Manage intake triage, track workflow milestones, and advance laboratory testing stages."
      />

      {/* Filter Toolbar */}
      <div className="saas-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'received', label: 'Received' },
            { id: 'under_review', label: 'Under Review' },
            { id: 'sample_required', label: 'Sample Required' },
            { id: 'sample_received', label: 'Sample In' },
            { id: 'under_testing', label: 'Testing' },
            { id: 'report_ready', label: 'Report Ready' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                statusFilter === tab.id
                  ? 'bg-emerald-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search request ID, type, description..."
            className="saas-input pl-10"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FlaskConical}
          title="No lab requests found"
          description="No diagnostic requests match your current stage filter or search criteria."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((req) => {
            const currentStageIdx = LAB_WORKFLOW_STEPS.findIndex((s) => s.key === req.status);
            return (
              <div key={req.request_id || req._id} className="saas-card p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700">
                        {req.request_id || String(req._id || '').slice(-8)}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 capitalize">
                        {String(req.request_type || 'lab testing').replace(/_/g, ' ')}
                      </h3>
                      <StatusBadge status={req.priority || 'normal'} />
                    </div>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed max-w-3xl">
                      {req.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-400 mt-2">
                      <span>Farmer: {req.farmer_id}</span>
                      <span>Field: {req.field_id}</span>
                      <span>Cycle: {req.crop_cycle_id}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <StatusBadge status={req.status || 'received'} />
                    <button
                      type="button"
                      onClick={() => openStatusModal(req)}
                      className="saas-btn-secondary py-1.5 px-3 text-xs"
                    >
                      Update Stage
                    </button>
                  </div>
                </div>

                {/* Workflow Timeline Strip */}
                <div className="pt-3 border-t border-slate-100 overflow-x-auto">
                  <div className="flex items-center gap-1.5 min-w-max">
                    {LAB_WORKFLOW_STEPS.map((step, idx) => {
                      const isDone = currentStageIdx >= idx && currentStageIdx !== -1;
                      return (
                        <React.Fragment key={step.key}>
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                              isDone
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : 'bg-slate-50 border-slate-200 text-slate-400'
                            }`}
                          >
                            {step.label}
                          </span>
                          {idx < LAB_WORKFLOW_STEPS.length - 1 && (
                            <span className="w-3 h-px bg-slate-200 shrink-0" />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Update Stage Modal */}
      {selectedReq && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Update Request Status</h2>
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

            <form onSubmit={handleStatusUpdate} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Workflow Status Stage
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="saas-input"
                >
                  {ALL_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Note / Justification for Farmer
                </label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Provide sample collection directions or review notes..."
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
                <button type="submit" disabled={updating} className="saas-btn-primary">
                  {updating ? 'Updating...' : 'Save Status Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
