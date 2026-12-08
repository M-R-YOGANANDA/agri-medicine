import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { AlertTriangle, X, ShieldAlert } from 'lucide-react';

export const FarmerAreaChangeView: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [cropCycles, setCropCycles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formError, setFormError] = useState('');

  const [form, setForm] = useState({
    crop_cycle_id: '',
    field_id: '',
    previous_area: 0,
    proposed_active_area: '',
    reported_failed_area: '',
    area_unit: 'acres',
    reason: '',
    gps_lat: '',
    gps_lon: '',
  });

  const fetchData = async () => {
    try {
      const [acrRes, cropsRes] = await Promise.all([
        api.get('/area-change-requests'),
        api.get('/crop-cycles'),
      ]);
      setRequests(acrRes.data.data || []);
      const activeCrops = (cropsRes.data.data || []).filter((c: any) => c.crop_status === 'active');
      setCropCycles(activeCrops);
      if (activeCrops.length > 0) {
        setForm((prev) => ({
          ...prev,
          crop_cycle_id: activeCrops[0].crop_cycle_id,
          field_id: activeCrops[0].field_id,
          previous_area: activeCrops[0].current_active_area,
          area_unit: activeCrops[0].area_unit,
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

  const handleSelectCrop = (cycleId: string) => {
    const selected = cropCycles.find((c) => c.crop_cycle_id === cycleId);
    if (selected) {
      setForm((prev) => ({
        ...prev,
        crop_cycle_id: selected.crop_cycle_id,
        field_id: selected.field_id,
        previous_area: selected.current_active_area,
        area_unit: selected.area_unit,
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const prop = parseFloat(form.proposed_active_area);
    const fail = parseFloat(form.reported_failed_area);

    if (Math.abs(prop + fail - form.previous_area) > 0.01) {
      setFormError(`Remaining area (${prop}) + loss area (${fail}) must equal current active area (${form.previous_area}).`);
      return;
    }

    const lat = form.gps_lat ? parseFloat(form.gps_lat) : 0;
    const lon = form.gps_lon ? parseFloat(form.gps_lon) : 0;

    try {
      await api.post('/area-change-requests', {
        crop_cycle_id: form.crop_cycle_id,
        field_id: form.field_id,
        previous_area: form.previous_area,
        proposed_active_area: prop,
        reported_failed_area: fail,
        area_unit: form.area_unit,
        reason: form.reason,
        gps_observations: [
          { lat: Number.isFinite(lat) ? lat : 0, lon: Number.isFinite(lon) ? lon : 0, time: new Date().toISOString() },
        ],
      });
      setShowModal(false);
      fetchData();
    } catch (err: any) {
      setFormError(err.response?.data?.error?.message || 'Error submitting crop loss report');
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
          { label: 'Crop Loss & Active Area' },
        ]}
        title="Crop Loss"
        description="Report partial or total crop loss so chemical dosage calculations adjust accurately."
        action={
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setShowModal(true);
            }}
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-sm"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Report Crop Loss</span>
          </button>
        }
      />

      {requests.length === 0 ? (
        <EmptyState
          title="No crop loss reports"
          description="Submit a report if weather, pests, or disease damages part of an active crop."
          icon={AlertTriangle}
        />
      ) : (
        <div className="space-y-4">
          {requests.map((r) => (
            <div key={r.id} className="saas-card p-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-slate-100 gap-2">
                <div>
                  <span className="font-bold text-slate-900 text-sm">{r.request_id}</span>
                  <span className="text-xs text-slate-500 ml-2">&bull; {r.crop_cycle_id}</span>
                </div>
                <StatusBadge status={r.status} />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-3.5 text-xs">
                <div>
                  <span className="text-slate-500 block">Previous Area</span>
                  <span className="font-bold text-slate-900">{r.previous_area} {r.area_unit}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Loss Area</span>
                  <span className="font-bold text-red-700">{r.reported_failed_area} {r.area_unit}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Remaining Active Area</span>
                  <span className="font-bold text-emerald-800">{r.proposed_active_area} {r.area_unit}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Submitted</span>
                  <span className="text-slate-700">{new Date(r.created_at).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl text-xs border border-slate-200/70">
                <span className="font-semibold text-slate-800">Reason: </span>
                <span className="text-slate-600">{r.reason}</span>
                {r.review_reason && (
                  <div className="mt-2 pt-2 border-t border-slate-200/70 font-semibold text-emerald-800">
                    Review Decision: {r.review_reason}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Report Crop Loss</h3>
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
            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Crop Cycle *</label>
                <select
                  required
                  value={form.crop_cycle_id}
                  onChange={(e) => handleSelectCrop(e.target.value)}
                  className="saas-input"
                >
                  {cropCycles.map((c) => (
                    <option key={c.crop_cycle_id} value={c.crop_cycle_id}>
                      {c.crop_name} ({c.crop_cycle_id}) &bull; {c.current_active_area} {c.area_unit}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                Current Active Area: <strong>{form.previous_area} {form.area_unit}</strong>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Failed Area *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={form.reported_failed_area}
                    onChange={(e) => setForm({ ...form, reported_failed_area: e.target.value })}
                    placeholder="e.g. 2.0"
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Remaining Active Area *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={form.proposed_active_area}
                    onChange={(e) => setForm({ ...form, proposed_active_area: e.target.value })}
                    placeholder="e.g. 3.0"
                    className="saas-input"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Cause &amp; Details *</label>
                <textarea
                  required
                  rows={3}
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  placeholder="Describe the crop damage details"
                  className="saas-input"
                ></textarea>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Latitude (Optional)</label>
                  <input
                    type="number"
                    step="any"
                    value={form.gps_lat}
                    onChange={(e) => setForm({ ...form, gps_lat: e.target.value })}
                    placeholder="12.5218"
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Longitude (Optional)</label>
                  <input
                    type="number"
                    step="any"
                    value={form.gps_lon}
                    onChange={(e) => setForm({ ...form, gps_lon: e.target.value })}
                    placeholder="76.8951"
                    className="saas-input"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-3">
                <button type="button" onClick={() => setShowModal(false)} className="saas-btn-secondary flex-1">
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
