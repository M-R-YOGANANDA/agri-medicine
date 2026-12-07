import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { FlaskConical, Plus, FileText, CheckCircle2 } from 'lucide-react';

export const FarmerLabRequestsView: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [crops, setCrops] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedReport, setSelectedReport] = useState<any>(null);

  const [form, setForm] = useState({
    crop_cycle_id: '',
    field_id: '',
    request_type: 'pesticide_residue_testing',
    description: '',
    priority: 'normal',
  });

  const fetchData = async () => {
    try {
      const [reqRes, cropsRes] = await Promise.all([
        api.get('/lab-requests'),
        api.get('/crop-cycles'),
      ]);
      setRequests(reqRes.data.data || []);
      const c = cropsRes.data.data || [];
      setCrops(c);
      if (c.length > 0) {
        setForm((prev) => ({
          ...prev,
          crop_cycle_id: c[0].crop_cycle_id,
          field_id: c[0].field_id,
        }));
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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/lab-requests', form);
      setShowModal(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error submitting lab request');
    }
  };

  const viewReport = async (requestId: string) => {
    try {
      const res = await api.get('/lab-reports');
      const found = (res.data.data || []).find((r: any) => r.request_id === requestId);
      if (found) {
        setSelectedReport(found);
      } else {
        alert('Report is still being drafted or reviewed by accredited laboratory.');
      }
    } catch (err) {
      alert('Error fetching report');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accredited Laboratory Requests & Residue Reports"
        description="Submit samples for pesticide residue analysis (LC-MS/MS), disease diagnostic, and soil fertility verification."
        action={
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-agri-primary text-white text-xs font-semibold rounded-lg hover:bg-agri-dark shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Request Lab Testing</span>
          </button>
        }
      />

      {loading ? (
        <div className="py-12 text-center text-agri-muted">Loading laboratory cases...</div>
      ) : requests.length === 0 ? (
        <EmptyState
          title="No laboratory requests active"
          description="Request official residue or plant health testing to obtain verified compliance certificates."
        />
      ) : (
        <div className="space-y-4">
          {requests.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-agri-border gap-2">
                <div className="flex items-center space-x-2">
                  <FlaskConical className="w-5 h-5 text-agri-primary" />
                  <span className="font-bold text-agri-dark text-base">{r.request_id}</span>
                  <span className="text-xs text-agri-muted">&bull; Crop: {r.crop_cycle_id}</span>
                </div>
                <StatusBadge status={r.status} />
              </div>

              <div className="py-3 text-xs space-y-1">
                <p className="capitalize">
                  <span className="text-agri-muted">Category: </span>
                  <span className="font-semibold">{r.request_type.replace(/_/g, ' ')}</span>
                </p>
                <p>
                  <span className="text-agri-muted">Case Description: </span>
                  <span>{r.description}</span>
                </p>
              </div>

              <div className="pt-3 border-t border-agri-border flex items-center justify-between text-xs">
                <span className="text-agri-muted">Submitted on: {new Date(r.created_at).toLocaleDateString()}</span>
                {r.status === 'report_ready' && (
                  <button
                    onClick={() => viewReport(r.request_id)}
                    className="inline-flex items-center space-x-1.5 px-3 py-1 bg-emerald-50 text-agri-primary border border-emerald-300 font-semibold rounded-lg hover:bg-emerald-100"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>View Certified Lab Report</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Report Modal */}
      {selectedReport && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-agri-border shadow-xl">
            <div className="flex justify-between items-center pb-3 mb-4 border-b border-agri-border">
              <h3 className="font-bold text-agri-dark text-base">Certified Laboratory Test Report</h3>
              <button onClick={() => setSelectedReport(null)} className="text-xs font-bold text-agri-muted">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-agri-surface rounded-lg border border-agri-border">
                <p className="font-bold text-agri-dark text-sm">{selectedReport.test_name}</p>
                <p className="text-agri-muted">Report ID: {selectedReport.report_id} &bull; Method: {selectedReport.method}</p>
              </div>

              <div>
                <p className="font-bold text-agri-dark mb-1">Measured Residue Concentrations:</p>
                <pre className="bg-agri-bg p-3 rounded-lg text-xs font-mono border border-agri-border">
                  {JSON.stringify(selectedReport.results, null, 2)}
                </pre>
              </div>

              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900">
                <p className="font-bold mb-0.5">Accredited Interpretation:</p>
                <p>{selectedReport.interpretation}</p>
              </div>

              <div className="text-[11px] text-agri-muted">
                <p className="italic">Limitations: {selectedReport.limitations}</p>
              </div>

              <button
                onClick={() => setSelectedReport(null)}
                className="w-full mt-4 py-2 bg-agri-dark text-white rounded-lg font-semibold hover:bg-slate-900"
              >
                Close Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Request Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-agri-border shadow-xl">
            <h3 className="text-base font-bold text-agri-dark mb-4">Submit Testing Request</h3>
            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-agri-text mb-1">Select Crop Cycle *</label>
                <select
                  required
                  value={form.crop_cycle_id}
                  onChange={(e) => setForm({ ...form, crop_cycle_id: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                >
                  {crops.map((c) => (
                    <option key={c.crop_cycle_id} value={c.crop_cycle_id}>
                      {c.crop_name} ({c.crop_cycle_id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Testing Category *</label>
                <select
                  value={form.request_type}
                  onChange={(e) => setForm({ ...form, request_type: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                >
                  <option value="pesticide_residue_testing">Pesticide Residue Analysis (LC-MS/MS)</option>
                  <option value="pest_identification">Pest & Insect Identification</option>
                  <option value="disease_investigation">Disease & Fungal Investigation</option>
                  <option value="soil_testing">Soil Chemistry & Fertility</option>
                  <option value="water_testing">Irrigation Water Quality</option>
                  <option value="nutrient_analysis">Leaf Tissue Nutrient Analysis</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Description / Observations *</label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Detail symptoms, recent spray history, or pre-harvest compliance requirements"
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                ></textarea>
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
                  className="flex-1 py-2 bg-agri-primary text-white rounded-lg hover:bg-agri-dark font-semibold"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

