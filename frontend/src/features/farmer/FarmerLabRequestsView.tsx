import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { FlaskConical, Plus, FileText, X, ShieldAlert } from 'lucide-react';

export const FarmerLabRequestsView: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [crops, setCrops] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [formError, setFormError] = useState('');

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

  const handleCropChange = (cycleId: string) => {
    const c = crops.find((item) => item.crop_cycle_id === cycleId);
    if (c) {
      setForm((prev) => ({
        ...prev,
        crop_cycle_id: c.crop_cycle_id,
        field_id: c.field_id,
      }));
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      await api.post('/lab-requests', form);
      setShowModal(false);
      fetchData();
    } catch (err: any) {
      setFormError(err.response?.data?.error?.message || 'Error submitting lab request');
    }
  };

  const viewReport = async (requestId: string) => {
    try {
      const res = await api.get('/lab-reports');
      const found = (res.data.data || []).find((r: any) => r.request_id === requestId);
      if (found) {
        setSelectedReport(found);
      } else {
        alert('Report is not published yet.');
      }
    } catch (err) {
      alert('Error fetching report');
    }
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Overview', to: '/farmer/dashboard' },
          { label: 'Lab Reports' },
        ]}
        title="Lab Reports"
        description="Submit crop, soil, or residue test requests and review certified lab findings."
        action={
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setShowModal(true);
            }}
            className="saas-btn-primary"
          >
            <Plus className="w-4 h-4" />
            <span>Request Lab Test</span>
          </button>
        }
      />

      {requests.length === 0 ? (
        <EmptyState
          title="No lab requests"
          description="Submit a residue, soil health, or disease testing request for an active crop."
          icon={FlaskConical}
        />
      ) : (
        <div className="space-y-4">
          {requests.map((r) => (
            <div key={r.id} className="saas-card p-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-slate-100 gap-2">
                <div className="flex items-center space-x-2.5">
                  <FlaskConical className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span className="font-bold text-slate-900 text-sm">{r.request_id}</span>
                  <span className="text-xs text-slate-500">&bull; {r.crop_cycle_id}</span>
                </div>
                <StatusBadge status={r.status} />
              </div>

              <div className="py-3 text-xs space-y-1">
                <p className="capitalize">
                  <span className="text-slate-500">Test Type: </span>
                  <span className="font-semibold text-slate-800">{r.request_type.replace(/_/g, ' ')}</span>
                </p>
                <p>
                  <span className="text-slate-500">Notes: </span>
                  <span className="text-slate-700">{r.description}</span>
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">Submitted {new Date(r.created_at).toLocaleDateString()}</span>
                {r.status === 'report_ready' && (
                  <button
                    type="button"
                    onClick={() => viewReport(r.request_id)}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold rounded-xl hover:bg-emerald-100"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>View Report</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedReport && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex justify-between items-center pb-3 mb-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Laboratory Report</h3>
              <button type="button" onClick={() => setSelectedReport(null)} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                <p className="font-bold text-slate-900 text-sm">{selectedReport.test_name}</p>
                <p className="text-slate-500 mt-0.5">Report {selectedReport.report_id} &bull; {selectedReport.method}</p>
              </div>

              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
                {Object.entries(selectedReport.results || {}).map(([analyte, val]) => (
                  <div key={analyte} className="flex justify-between px-3.5 py-2.5 bg-white">
                    <span className="font-medium text-slate-800">{analyte}</span>
                    <span className="font-mono font-bold text-emerald-800">
                      {String(val)} {selectedReport.units || ''}
                    </span>
                  </div>
                ))}
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950">
                <p className="font-semibold mb-0.5">Interpretation</p>
                <p>{selectedReport.interpretation}</p>
              </div>

              {selectedReport.limitations && (
                <p className="text-[11px] text-slate-500">Limitations: {selectedReport.limitations}</p>
              )}

              <button type="button" onClick={() => setSelectedReport(null)} className="saas-btn-primary w-full">
                Close Report
              </button>
            </div>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Request Laboratory Test</h3>
              <button type="button" onClick={() => setShowModal(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            {formError && (
              <div className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            <form onSubmit={handleCreate} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Crop Cycle *</label>
                <select
                  required
                  value={form.crop_cycle_id}
                  onChange={(e) => handleCropChange(e.target.value)}
                  className="saas-input"
                >
                  {crops.map((c) => (
                    <option key={c.crop_cycle_id} value={c.crop_cycle_id}>
                      {c.crop_name} ({c.crop_cycle_id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Test Category *</label>
                <select
                  value={form.request_type}
                  onChange={(e) => setForm({ ...form, request_type: e.target.value })}
                  className="saas-input"
                >
                  <option value="pesticide_residue_testing">Pesticide Residue Analysis</option>
                  <option value="pest_identification">Pest Identification</option>
                  <option value="disease_investigation">Disease Investigation</option>
                  <option value="soil_testing">Soil Testing</option>
                  <option value="water_testing">Water Quality Testing</option>
                  <option value="nutrient_analysis">Leaf Nutrient Analysis</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description *</label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe symptoms or testing purpose"
                  className="saas-input"
                ></textarea>
              </div>

              <div className="flex gap-2.5 pt-3">
                <button type="button" onClick={() => setShowModal(false)} className="saas-btn-secondary flex-1">
                  Cancel
                </button>
                <button type="submit" className="saas-btn-primary flex-1">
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
