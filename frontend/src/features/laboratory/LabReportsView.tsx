import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FileCheck2, Plus, Send, Trash2, X } from 'lucide-react';

interface AnalyteRow {
  analyte: string;
  value: string;
}

export const LabReportsView: React.FC = () => {
  const [reports, setReports] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');

  // ConfirmDialog state (replaces native browser confirm)
  const [publishTargetId, setPublishTargetId] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);

  const [reportForm, setReportForm] = useState({
    request_id: '',
    test_name: '',
    test_date: new Date().toISOString().split('T')[0],
    units: 'mg/kg (ppm)',
    method: 'LC-MS/MS Multi-Residue Screening',
    interpretation: '',
    limitations: '',
  });
  const [analytes, setAnalytes] = useState<AnalyteRow[]>([{ analyte: '', value: '' }]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [rptRes, reqRes] = await Promise.all([
        api.get('/lab-reports'),
        api.get('/lab-requests'),
      ]);
      const rptList = Array.isArray(rptRes.data) ? rptRes.data : rptRes.data?.data || [];
      const reqList = Array.isArray(reqRes.data) ? reqRes.data : reqRes.data?.data || [];
      setReports(rptList);
      setRequests(reqList);
    } catch (err) {
      console.error('Failed to load laboratory reports', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const addAnalyteRow = () => {
    setAnalytes((prev) => [...prev, { analyte: '', value: '' }]);
  };

  const removeAnalyteRow = (idx: number) => {
    setAnalytes((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateAnalyteRow = (idx: number, field: keyof AnalyteRow, val: string) => {
    setAnalytes((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row))
    );
  };

  const handleCreateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const resultsDict: Record<string, number> = {};
    for (const row of analytes) {
      const name = row.analyte.trim();
      if (!name) continue;
      const numeric = Number(row.value);
      if (Number.isNaN(numeric)) {
        setFormError(`Measured reading for "${name}" must be a valid number.`);
        return;
      }
      resultsDict[name] = numeric;
    }

    if (Object.keys(resultsDict).length === 0) {
      setFormError('Please add at least one tested parameter / analyte measurement.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/lab-reports', {
        ...reportForm,
        results: resultsDict,
      });
      setShowModal(false);
      setReportForm({
        request_id: '',
        test_name: '',
        test_date: new Date().toISOString().split('T')[0],
        units: 'mg/kg (ppm)',
        method: 'LC-MS/MS Multi-Residue Screening',
        interpretation: '',
        limitations: '',
      });
      setAnalytes([{ analyte: '', value: '' }]);
      await fetchData();
    } catch (err: any) {
      setFormError(err.response?.data?.detail || 'Failed to draft laboratory report.');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmPublishReport = async () => {
    if (!publishTargetId) return;
    setPublishing(true);
    setActionError('');
    try {
      await api.post(`/lab-reports/${publishTargetId}/publish`);
      setPublishTargetId(null);
      await fetchData();
    } catch (err: any) {
      setActionError(err.response?.data?.detail || 'Failed to publish laboratory report.');
      setPublishTargetId(null);
    } finally {
      setPublishing(false);
    }
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Laboratory Portal', to: '/laboratory/dashboard' },
          { label: 'Residue & Lab Reports' },
        ]}
        title="Analytical Test Reports"
        description="Draft structured pesticide residue assays and publish official reports to notify farmers and crop buyers."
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
            Draft Lab Report
          </button>
        }
      />

      {actionError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm font-medium text-red-700">
          {actionError}
        </div>
      )}

      {reports.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title="No analytical reports drafted"
          description="Create a structured residue or soil assay report linked to an active farmer laboratory request."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {reports.map((rpt) => {
            const reportId = rpt.report_id || rpt._id;
            const status = rpt.report_status || rpt.status || 'draft';
            const canPublish = status === 'draft' || status === 'under_review';
            const resultEntries =
              rpt.results && typeof rpt.results === 'object'
                ? Object.entries(rpt.results)
                : [];

            return (
              <div key={reportId} className="saas-card p-5 flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {reportId}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          Req: {rpt.request_id}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 mt-1.5">{rpt.test_name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Test Date: {rpt.test_date} {rpt.method ? `• Method: ${rpt.method}` : ''}
                      </p>
                    </div>
                    <StatusBadge status={status} />
                  </div>

                  {/* Clean Structured Result Readings */}
                  <div className="rounded-xl border border-slate-200/80 overflow-hidden">
                    <div className="bg-slate-50 px-3.5 py-2 border-b border-slate-200/80 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <span>Measured Parameter</span>
                      <span>Reading ({rpt.units || 'units'})</span>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {resultEntries.length === 0 ? (
                        <div className="px-3.5 py-2.5 text-xs text-slate-400">
                          No measured parameters attached.
                        </div>
                      ) : (
                        resultEntries.map(([analyte, val]) => (
                          <div
                            key={analyte}
                            className="px-3.5 py-2 flex items-center justify-between text-xs"
                          >
                            <span className="font-medium text-slate-800">{analyte}</span>
                            <span className="font-mono font-bold text-slate-900">
                              {String(val)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 block mb-1">
                      Laboratory Interpretation
                    </span>
                    <p className="text-xs text-emerald-950 leading-relaxed">{rpt.interpretation}</p>
                    {rpt.limitations && (
                      <p className="text-[11px] text-emerald-800/80 mt-1.5">
                        Note: {rpt.limitations}
                      </p>
                    )}
                  </div>
                </div>

                {canPublish && (
                  <div className="pt-3 border-t border-slate-100 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setPublishTargetId(reportId)}
                      className="saas-btn-primary py-2 px-4 text-xs"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Publish Official Report
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Draft New Report Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Draft Analytical Report</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Reports are saved in draft mode until published to the farmer and marketplace.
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

            {formError && (
              <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateReport} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Target Lab Request
                </label>
                <select
                  required
                  value={reportForm.request_id}
                  onChange={(e) =>
                    setReportForm((prev) => ({ ...prev, request_id: e.target.value }))
                  }
                  className="saas-input"
                >
                  <option value="">Select active request...</option>
                  {requests.map((req) => {
                    const rid = req.request_id || req._id;
                    return (
                      <option key={rid} value={rid}>
                        {rid} — {String(req.request_type || '').replace(/_/g, ' ')} ({req.status})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Test Panel Name
                  </label>
                  <input
                    type="text"
                    required
                    value={reportForm.test_name}
                    onChange={(e) =>
                      setReportForm((prev) => ({ ...prev, test_name: e.target.value }))
                    }
                    placeholder="e.g., FSSAI MRL Multi-Residue Screen"
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Test Completion Date
                  </label>
                  <input
                    type="date"
                    required
                    value={reportForm.test_date}
                    onChange={(e) =>
                      setReportForm((prev) => ({ ...prev, test_date: e.target.value }))
                    }
                    className="saas-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Analytical Method
                  </label>
                  <input
                    type="text"
                    value={reportForm.method}
                    onChange={(e) =>
                      setReportForm((prev) => ({ ...prev, method: e.target.value }))
                    }
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Measurement Units
                  </label>
                  <input
                    type="text"
                    value={reportForm.units}
                    onChange={(e) =>
                      setReportForm((prev) => ({ ...prev, units: e.target.value }))
                    }
                    className="saas-input"
                  />
                </div>
              </div>

              {/* Structured Analyte Measurements Builder */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">
                    Measured Analyte Readings
                  </span>
                  <button
                    type="button"
                    onClick={addAnalyteRow}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-900"
                  >
                    + Add Analyte
                  </button>
                </div>

                {analytes.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Analyte (e.g., Chlorpyrifos)"
                      value={row.analyte}
                      onChange={(e) => updateAnalyteRow(idx, 'analyte', e.target.value)}
                      className="saas-input py-2"
                    />
                    <input
                      type="number"
                      step="any"
                      placeholder="Value"
                      value={row.value}
                      onChange={(e) => updateAnalyteRow(idx, 'value', e.target.value)}
                      className="saas-input py-2 w-28 font-mono"
                    />
                    {analytes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeAnalyteRow(idx)}
                        className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                        aria-label="Remove analyte"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Official Result Interpretation
                </label>
                <textarea
                  required
                  rows={3}
                  value={reportForm.interpretation}
                  onChange={(e) =>
                    setReportForm((prev) => ({ ...prev, interpretation: e.target.value }))
                  }
                  placeholder="Summarize FSSAI MRL compliance or phytotoxicity clearance..."
                  className="saas-input"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Testing Scope &amp; Limitations (optional)
                </label>
                <input
                  type="text"
                  value={reportForm.limitations}
                  onChange={(e) =>
                    setReportForm((prev) => ({ ...prev, limitations: e.target.value }))
                  }
                  placeholder="e.g., Valid for submitted composite lot batch only"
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
                  {submitting ? 'Saving Draft...' : 'Save Report Draft'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(publishTargetId)}
        title="Publish Official Laboratory Report"
        description={`Publishing report ${publishTargetId || ''} will mark the associated farmer request as ready and make verified residue metrics visible across harvest traceability listings.`}
        confirmLabel={publishing ? 'Publishing...' : 'Publish Report'}
        variant="primary"
        loading={publishing}
        onConfirm={confirmPublishReport}
        onCancel={() => setPublishTargetId(null)}
      />
    </div>
  );
};
