import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { Microscope, Plus, Search, X } from 'lucide-react';

export const LabSamplesView: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [sampleForm, setSampleForm] = useState({
    request_id: '',
    sample_type: 'Crop Leaf Tissue / Harvest Produce',
    collection_date: new Date().toISOString().split('T')[0],
    collection_details: '',
  });

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await api.get('/lab-requests');
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setRequests(list);
    } catch (err) {
      console.error('Failed to fetch lab requests for sample tracking', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const openSampleModalFor = (reqId = '') => {
    setErrorMsg('');
    setSampleForm({
      request_id: reqId,
      sample_type: 'Crop Leaf Tissue / Harvest Produce',
      collection_date: new Date().toISOString().split('T')[0],
      collection_details: '',
    });
    setShowModal(true);
  };

  const handleSubmitSample = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      const fd = new FormData();
      fd.append('sample_type', sampleForm.sample_type);
      fd.append('collection_date', sampleForm.collection_date);
      fd.append('collection_details', sampleForm.collection_details);

      await api.post(`/lab-requests/${sampleForm.request_id}/samples`, fd);
      setShowModal(false);
      await fetchRequests();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Failed to record sample custody intake.');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = requests.filter((req) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      String(req.request_id || '').toLowerCase().includes(q) ||
      String(req.request_type || '').toLowerCase().includes(q) ||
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
          { label: 'Sample Custody' },
        ]}
        title="Sample Intake & Chain of Custody"
        description="Log physical specimen receipt, verify specimen type, and transition requests into laboratory assay."
        action={
          <button
            type="button"
            onClick={() => openSampleModalFor('')}
            className="saas-btn-primary"
          >
            <Plus className="w-4 h-4" />
            Log Sample Intake
          </button>
        }
      />

      <div className="saas-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by request ID, test type, or farmer ID..."
            className="saas-input pl-10"
          />
        </div>
        <span className="text-xs font-semibold text-slate-500">
          {filtered.length} tracked case{filtered.length === 1 ? '' : 's'}
        </span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Microscope}
          title="No lab cases waiting for samples"
          description="Requests needing specimen intake or custody logging will appear here."
        />
      ) : (
        <div className="saas-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="saas-table-head">
                  <th className="py-3.5 px-5">Request ID</th>
                  <th className="py-3.5 px-5">Test Category</th>
                  <th className="py-3.5 px-5">Farmer ID</th>
                  <th className="py-3.5 px-5">Priority</th>
                  <th className="py-3.5 px-5">Custody Status</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((req) => {
                  const reqId = req.request_id || req._id;
                  return (
                    <tr key={reqId} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5 font-mono text-xs font-bold text-slate-900">
                        {reqId}
                      </td>
                      <td className="py-3.5 px-5 font-medium text-slate-800 capitalize">
                        {String(req.request_type || '').replace(/_/g, ' ')}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-xs text-slate-600">
                        {req.farmer_id}
                      </td>
                      <td className="py-3.5 px-5">
                        <StatusBadge status={req.priority || 'normal'} />
                      </td>
                      <td className="py-3.5 px-5">
                        <StatusBadge status={req.status || 'received'} />
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => openSampleModalFor(reqId)}
                          className="saas-btn-secondary py-1.5 px-3 text-xs"
                        >
                          Record Sample
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Log Sample Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Log Physical Sample Receipt</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Records chain-of-custody entry and transitions request to sample received.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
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

            <form onSubmit={handleSubmitSample} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Linked Lab Request
                </label>
                <select
                  required
                  value={sampleForm.request_id}
                  onChange={(e) =>
                    setSampleForm((prev) => ({ ...prev, request_id: e.target.value }))
                  }
                  className="saas-input"
                >
                  <option value="">Select lab request...</option>
                  {requests.map((r) => {
                    const rid = r.request_id || r._id;
                    return (
                      <option key={rid} value={rid}>
                        {rid} — {String(r.request_type || '').replace(/_/g, ' ')} ({r.status})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Specimen Matrix / Sample Type
                </label>
                <input
                  type="text"
                  required
                  value={sampleForm.sample_type}
                  onChange={(e) =>
                    setSampleForm((prev) => ({ ...prev, sample_type: e.target.value }))
                  }
                  className="saas-input"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Field Collection Date
                </label>
                <input
                  type="date"
                  required
                  value={sampleForm.collection_date}
                  onChange={(e) =>
                    setSampleForm((prev) => ({ ...prev, collection_date: e.target.value }))
                  }
                  className="saas-input"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Packaging Condition &amp; Custody Notes
                </label>
                <textarea
                  rows={3}
                  value={sampleForm.collection_details}
                  onChange={(e) =>
                    setSampleForm((prev) => ({ ...prev, collection_details: e.target.value }))
                  }
                  placeholder="Describe cold-chain seal integrity, specimen weight, or plot sample tag..."
                  className="saas-input"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="saas-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="saas-btn-primary">
                  {submitting ? 'Logging Sample...' : 'Confirm Sample Intake'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
