import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { AlertTriangle, Check, X } from 'lucide-react';

export const AdminAreaApprovalsView: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReq, setSelectedReq] = useState<any>(null);
  const [decision, setDecision] = useState<'approve' | 'reject'>('approve');
  const [reason, setReason] = useState('Ground observations confirm flood damage across claimed 2 acres.');

  const fetchRequests = async () => {
    try {
      const res = await api.get('/area-change-requests');
      setRequests(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReq) return;
    try {
      if (decision === 'approve') {
        await api.post(`/area-change-requests/${selectedReq.request_id}/approve`, {
          decision: 'approved',
          reason,
        });
        alert('Area change approved! Active cultivated area recalculated.');
      } else {
        await api.post(`/area-change-requests/${selectedReq.request_id}/reject`, {
          decision: 'rejected',
          reason,
        });
        alert('Area change rejected.');
      }
      setSelectedReq(null);
      fetchRequests();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error processing request');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Crop Failure Claims & Area Change Approvals"
        description="Authorized administrative approval queue for crop loss and cultivated acreage adjustments. Recomputes label calculation limits."
      />

      <div className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs">
        {loading ? (
          <div className="py-8 text-center text-agri-muted">Loading pending claims...</div>
        ) : requests.length === 0 ? (
          <EmptyState title="No area change requests" description="Crop failure claims requiring acreage adjustments will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-agri-surface text-agri-muted uppercase text-[11px] font-semibold border-b border-agri-border">
                <tr>
                  <th className="py-3 px-4">Request ID</th>
                  <th className="py-3 px-4">Farmer</th>
                  <th className="py-3 px-4">Cycle</th>
                  <th className="py-3 px-4">Loss Claimed</th>
                  <th className="py-3 px-4">Remaining Proposed</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-agri-border">
                {requests.map((r) => (
                  <tr key={r.id} className="hover:bg-agri-surface/40">
                    <td className="py-3 px-4 font-bold text-agri-dark">{r.request_id}</td>
                    <td className="py-3 px-4">{r.farmer_id}</td>
                    <td className="py-3 px-4">{r.crop_cycle_id}</td>
                    <td className="py-3 px-4 font-semibold text-red-700">{r.reported_failed_area} {r.area_unit}</td>
                    <td className="py-3 px-4 font-semibold text-agri-primary">{r.proposed_active_area} {r.area_unit}</td>
                    <td className="py-3 px-4"><StatusBadge status={r.status} /></td>
                    <td className="py-3 px-4 text-right">
                      {r.status === 'pending' ? (
                        <button
                          onClick={() => {
                            setSelectedReq(r);
                            setDecision('approve');
                          }}
                          className="px-3 py-1 bg-amber-50 text-amber-800 border border-amber-300 rounded text-xs font-semibold hover:bg-amber-100"
                        >
                          Adjudicate Claim
                        </button>
                      ) : (
                        <span className="text-xs text-agri-muted">Reviewed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {selectedReq && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-agri-border shadow-xl">
            <h3 className="text-base font-bold text-agri-dark mb-2">Adjudicate Loss Claim: {selectedReq.request_id}</h3>
            <p className="text-xs text-agri-muted mb-4">
              Farmer: {selectedReq.farmer_id} &bull; Claimed loss: {selectedReq.reported_failed_area} {selectedReq.area_unit} &bull; Reason: {selectedReq.reason}
            </p>

            <form onSubmit={handleAction} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-agri-text mb-1">Decision Action *</label>
                <div className="flex space-x-3">
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="decision"
                      checked={decision === 'approve'}
                      onChange={() => setDecision('approve')}
                    />
                    <span className="font-semibold text-emerald-800">Approve Reduction</span>
                  </label>
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="decision"
                      checked={decision === 'reject'}
                      onChange={() => setDecision('reject')}
                    />
                    <span className="font-semibold text-red-800">Reject Claim</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Audit Findings & Reason *</label>
                <textarea
                  required
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                ></textarea>
              </div>

              <div className="flex space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setSelectedReq(null)}
                  className="flex-1 py-2 border border-agri-border rounded-lg text-agri-muted hover:bg-agri-surface font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`flex-1 py-2 text-white rounded-lg font-semibold ${
                    decision === 'approve' ? 'bg-agri-primary hover:bg-agri-dark' : 'bg-agri-error hover:bg-red-800'
                  }`}
                >
                  Confirm {decision === 'approve' ? 'Approval' : 'Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

