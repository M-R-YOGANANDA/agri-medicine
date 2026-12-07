import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { FlaskConical, Filter, CheckCircle2 } from 'lucide-react';

export const LabRequestsView: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReq, setSelectedReq] = useState<any>(null);
  const [newStatus, setNewStatus] = useState('under_review');
  const [statusReason, setStatusReason] = useState('');

  const fetchRequests = async () => {
    try {
      const res = await api.get('/lab-requests');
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

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReq) return;
    try {
      await api.patch(`/lab-requests/${selectedReq.request_id}/status`, {
        new_status: newStatus,
        reason: statusReason,
      });
      setSelectedReq(null);
      fetchRequests();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error updating status');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laboratory Testing Requests & Case Management"
        description="Advance testing workflows through sequential stages: sample requirement, intake custody, chemical analysis, and report generation."
      />

      {loading ? (
        <div className="py-12 text-center text-agri-muted">Loading cases...</div>
      ) : requests.length === 0 ? (
        <EmptyState title="No active lab requests" description="Incoming test requests will appear here." />
      ) : (
        <div className="space-y-4">
          {requests.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-agri-border gap-2">
                <div>
                  <span className="font-bold text-agri-dark text-base">{r.request_id}</span>
                  <span className="text-xs text-agri-muted ml-2">&bull; Farmer {r.farmer_id} &bull; Crop {r.crop_cycle_id}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <StatusBadge status={r.status} />
                  <button
                    onClick={() => {
                      setSelectedReq(r);
                      setNewStatus(r.status);
                    }}
                    className="px-3 py-1 bg-teal-50 border border-teal-300 text-teal-800 text-xs font-semibold rounded-lg hover:bg-teal-100"
                  >
                    Advance Status
                  </button>
                </div>
              </div>

              <div className="py-3 text-xs space-y-1">
                <p>
                  <span className="text-agri-muted">Category: </span>
                  <span className="capitalize font-semibold">{r.request_type?.replace(/_/g, ' ')}</span>
                </p>
                <p>
                  <span className="text-agri-muted">Description: </span>
                  <span>{r.description}</span>
                </p>
              </div>

              {/* Status History */}
              {r.status_history && r.status_history.length > 0 && (
                <div className="mt-3 pt-3 border-t border-agri-border">
                  <span className="text-[11px] font-semibold text-agri-muted uppercase">Workflow History:</span>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {r.status_history.map((h: any, i: number) => (
                      <span key={i} className="text-[11px] bg-agri-surface px-2 py-0.5 rounded border border-agri-border text-agri-text">
                        {h.status?.replace(/_/g, ' ')} ({new Date(h.timestamp).toLocaleDateString()})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Advance Status Modal */}
      {selectedReq && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-agri-border shadow-xl">
            <h3 className="text-base font-bold text-agri-dark mb-4">Advance Workflow Status: {selectedReq.request_id}</h3>
            <form onSubmit={handleUpdateStatus} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-agri-text mb-1">New Stage Status *</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                >
                  <option value="under_review">Under Initial Review</option>
                  <option value="sample_required">Sample Required from Field</option>
                  <option value="sample_received">Physical Sample Received at Lab</option>
                  <option value="under_testing">Under Chemical/Spectrometry Testing</option>
                  <option value="expert_review_required">Expert Senior Review Required</option>
                  <option value="report_ready">Report Ready & Certified</option>
                  <option value="closed">Closed</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Notes / Reason *</label>
                <input
                  type="text"
                  required
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                  placeholder="e.g. Sample intake passed seal inspection, queueing for extraction"
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                />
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
                  className="flex-1 py-2 bg-teal-700 text-white rounded-lg hover:bg-teal-800 font-semibold"
                >
                  Update Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

