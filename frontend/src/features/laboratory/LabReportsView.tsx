import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { FileCheck, Plus, CheckCircle, ShieldCheck } from 'lucide-react';

export const LabReportsView: React.FC = () => {
  const [reports, setReports] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    request_id: '',
    test_name: 'Pesticide Residue Analysis by LC-MS/MS',
    test_date: new Date().toISOString().split('T')[0],
    results_analyte: 'Chlorantraniliprole',
    results_val: '0.08',
    units: 'mg/kg (ppm)',
    method: 'AOAC 2007.01 QuEChERS LC-MS/MS',
    interpretation: 'Measured residue concentration is within FSSAI MRL standards.',
    limitations: 'Measurement applies solely to tested specimen; does not certify entire batch uniformity.',
  });

  const fetchData = async () => {
    try {
      const [reportsRes, reqsRes] = await Promise.all([
        api.get('/lab-reports'),
        api.get('/lab-requests'),
      ]);
      setReports(reportsRes.data.data || []);
      const r = reqsRes.data.data || [];
      setRequests(r);
      if (r.length > 0) {
        setForm((prev) => ({ ...prev, request_id: r[0].request_id }));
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

  const handleCreateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const results: Record<string, number> = {};
      results[form.results_analyte] = parseFloat(form.results_val);

      await api.post('/lab-reports', {
        request_id: form.request_id,
        test_name: form.test_name,
        test_date: form.test_date,
        results,
        units: form.units,
        method: form.method,
        interpretation: form.interpretation,
        limitations: form.limitations,
      });
      alert('Draft report created successfully!');
      setShowModal(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error creating report');
    }
  };

  const publishReport = async (reportId: string) => {
    if (!confirm('Publish official report to grower and public traceability records?')) return;
    try {
      await api.post(`/lab-reports/${reportId}/publish`);
      alert('Report published successfully!');
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to publish report');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Certified Laboratory Testing Reports"
        description="Publish evidence-based residue reports, food safety certifications, and expert technical advice."
        action={
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-teal-700 text-white text-xs font-semibold rounded-lg hover:bg-teal-800 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Generate Lab Report</span>
          </button>
        }
      />

      {loading ? (
        <div className="py-12 text-center text-agri-muted">Loading laboratory reports...</div>
      ) : reports.length === 0 ? (
        <EmptyState title="No lab reports drafted" description="Create chemical testing and residue analysis reports here." />
      ) : (
        <div className="space-y-4">
          {reports.map((rep) => (
            <div key={rep.id} className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-agri-border gap-2">
                <div>
                  <span className="font-bold text-agri-dark text-base">{rep.report_id}</span>
                  <span className="text-xs text-agri-muted ml-2">&bull; Linked Request: {rep.request_id}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <StatusBadge status={rep.report_status} />
                  {rep.report_status !== 'published' && (
                    <button
                      onClick={() => publishReport(rep.report_id)}
                      className="px-3 py-1 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700"
                    >
                      Publish Certified Report
                    </button>
                  )}
                </div>
              </div>

              <div className="py-4 space-y-2 text-xs">
                <p className="font-bold text-agri-dark text-sm">{rep.test_name}</p>
                <p className="text-agri-muted">Testing Method: {rep.method} &bull; Tested on: {rep.test_date}</p>

                <div className="p-3 bg-agri-surface rounded-lg border border-agri-border">
                  <p className="font-bold text-agri-dark mb-1">Results:</p>
                  <pre className="font-mono text-xs text-agri-primary">
                    {JSON.stringify(rep.results, null, 2)}
                  </pre>
                </div>

                <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-emerald-900">
                  <span className="font-bold">Interpretation: </span>
                  <span>{rep.interpretation}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-agri-border shadow-xl">
            <h3 className="text-base font-bold text-agri-dark mb-4">Generate Certified Lab Report</h3>
            <form onSubmit={handleCreateReport} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-agri-text mb-1">Associated Testing Request *</label>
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Test Name *</label>
                  <input
                    type="text"
                    required
                    value={form.test_name}
                    onChange={(e) => setForm({ ...form, test_name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Test Date *</label>
                  <input
                    type="date"
                    required
                    value={form.test_date}
                    onChange={(e) => setForm({ ...form, test_date: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Target Analyte / Active Chemical *</label>
                  <input
                    type="text"
                    required
                    value={form.results_analyte}
                    onChange={(e) => setForm({ ...form, results_analyte: e.target.value })}
                    placeholder="e.g. Chlorantraniliprole"
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Measured Value ({form.units}) *</label>
                  <input
                    type="number"
                    step="0.001"
                    required
                    value={form.results_val}
                    onChange={(e) => setForm({ ...form, results_val: e.target.value })}
                    placeholder="0.08"
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Official Testing Procedure / Method *</label>
                <input
                  type="text"
                  required
                  value={form.method}
                  onChange={(e) => setForm({ ...form, method: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Interpretation & MRL Standard Comparison *</label>
                <textarea
                  required
                  rows={2}
                  value={form.interpretation}
                  onChange={(e) => setForm({ ...form, interpretation: e.target.value })}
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
                  className="flex-1 py-2 bg-teal-700 text-white rounded-lg hover:bg-teal-800 font-semibold"
                >
                  Save Draft Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

