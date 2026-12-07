import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { ClipboardList, Plus } from 'lucide-react';

export const LabSamplesView: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    request_id: '',
    sample_type: 'Plant Tissue & Foliage',
    collection_date: new Date().toISOString().split('T')[0],
    collection_details: 'Collected at 5 field points according to AOAC sampling protocol',
  });

  const fetchData = async () => {
    try {
      const res = await api.get('/lab-requests');
      const list = res.data.data || [];
      setRequests(list);
      if (list.length > 0) {
        setForm((prev) => ({ ...prev, request_id: list[0].request_id }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRecordSample = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('sample_type', form.sample_type);
      formData.append('collection_date', form.collection_date);
      formData.append('collection_details', form.collection_details);

      await api.post(`/lab-requests/${form.request_id}/samples`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      alert('Physical sample intake successfully logged into custody record!');
      setShowModal(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error recording sample');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Physical Sample Management & Chain of Custody"
        description="Physical samples cannot be substituted with digital photos. Maintain custody logging, intake conditions, and sample integrity."
        action={
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-teal-700 text-white text-xs font-semibold rounded-lg hover:bg-teal-800 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Record Sample Intake</span>
          </button>
        }
      />

      <div className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs">
        <h3 className="font-bold text-agri-dark text-base mb-4">Sample Tracking & Custody</h3>
        <p className="text-xs text-agri-muted mb-4">
          All test batches require traceable sample intake records prior to running mass spectrometry or biochemical assays.
        </p>

        {loading ? (
          <div className="py-8 text-center text-agri-muted">Loading sample logs...</div>
        ) : requests.length === 0 ? (
          <EmptyState title="No active requests" description="Submit intake records when physical farm samples arrive." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-agri-surface text-agri-muted uppercase text-[11px] font-semibold border-b border-agri-border">
                <tr>
                  <th className="py-3 px-4">Request ID</th>
                  <th className="py-3 px-4">Farmer</th>
                  <th className="py-3 px-4">Crop Cycle</th>
                  <th className="py-3 px-4">Test Category</th>
                  <th className="py-3 px-4">Current Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-agri-border">
                {requests.map((r) => (
                  <tr key={r.id} className="hover:bg-agri-surface/40">
                    <td className="py-3 px-4 font-bold text-agri-dark">{r.request_id}</td>
                    <td className="py-3 px-4">{r.farmer_id}</td>
                    <td className="py-3 px-4">{r.crop_cycle_id}</td>
                    <td className="py-3 px-4 capitalize">{r.request_type?.replace(/_/g, ' ')}</td>
                    <td className="py-3 px-4"><StatusBadge status={r.status} /></td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => {
                          setForm((prev) => ({ ...prev, request_id: r.request_id }));
                          setShowModal(true);
                        }}
                        className="text-xs text-teal-700 font-semibold hover:underline"
                      >
                        Log Sample &rarr;
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-agri-border shadow-xl">
            <h3 className="text-base font-bold text-agri-dark mb-4">Sample Intake & Custody Logging</h3>
            <form onSubmit={handleRecordSample} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-agri-text mb-1">Testing Request ID *</label>
                <select
                  required
                  value={form.request_id}
                  onChange={(e) => setForm({ ...form, request_id: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                >
                  {requests.map((r) => (
                    <option key={r.request_id} value={r.request_id}>
                      {r.request_id} &bull; {r.farmer_id} ({r.request_type})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Sample Specimen Type *</label>
                <select
                  value={form.sample_type}
                  onChange={(e) => setForm({ ...form, sample_type: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                >
                  <option value="Plant Tissue & Foliage">Plant Tissue & Foliage</option>
                  <option value="Grain / Seed Specimen">Grain / Seed Specimen</option>
                  <option value="Fruit / Produce Specimen">Fruit / Produce Specimen</option>
                  <option value="Topsoil Core (0-15cm)">Topsoil Core (0-15cm)</option>
                  <option value="Irrigation Well Water">Irrigation Well Water</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Physical Collection Date *</label>
                <input
                  type="date"
                  required
                  value={form.collection_date}
                  onChange={(e) => setForm({ ...form, collection_date: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Sampling Details & Intake Conditions *</label>
                <input
                  type="text"
                  required
                  value={form.collection_details}
                  onChange={(e) => setForm({ ...form, collection_details: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                />
              </div>

              <div className="flex space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2 border border-agri-border rounded-lg text-agri-muted hover:bg-agri-surface font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-teal-700 text-white rounded-lg hover:bg-teal-800 font-semibold"
                >
                  Confirm Intake
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

