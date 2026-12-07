import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { AlertTriangle, Plus, MapPin, CheckCircle2 } from 'lucide-react';

export const FarmerAreaChangeView: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [cropCycles, setCropCycles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    crop_cycle_id: '',
    field_id: '',
    previous_area: 0,
    proposed_active_area: '',
    reported_failed_area: '',
    area_unit: 'acres',
    reason: '',
    gps_lat: '12.5218',
    gps_lon: '76.8951',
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
    const prop = parseFloat(form.proposed_active_area);
    const fail = parseFloat(form.reported_failed_area);

    if (Math.abs(prop + fail - form.previous_area) > 0.01) {
      alert(`Invalid areas: Proposed active (${prop}) + Failed area (${fail}) must exactly equal current active area (${form.previous_area})`);
      return;
    }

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
          { lat: parseFloat(form.gps_lat), lon: parseFloat(form.gps_lon), time: new Date().toISOString() },
        ],
      });
      setShowModal(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error submitting crop failure report');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Crop Failure & Area Change Registry"
        description="Report partial or total crop loss with verifiable GPS observations. Approved reductions update future dosage calculations while preserving historical records."
        action={
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-amber-600 text-white text-xs font-semibold rounded-lg hover:bg-amber-700 shadow-xs"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Report Crop Failure</span>
          </button>
        }
      />

      {loading ? (
        <div className="py-12 text-center text-agri-muted">Loading crop loss filings...</div>
      ) : requests.length === 0 ? (
        <EmptyState
          title="No crop failure claims recorded"
          description="If pest infestation, flood, or drought impacts part of your crop, submit a documented failure claim here."
        />
      ) : (
        <div className="space-y-4">
          {requests.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-agri-border gap-2">
                <div>
                  <span className="font-bold text-agri-dark text-base">{r.request_id}</span>
                  <span className="text-xs text-agri-muted ml-2">&bull; Crop Cycle: {r.crop_cycle_id}</span>
                </div>
                <StatusBadge status={r.status} />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 text-xs">
                <div>
                  <span className="text-agri-muted block">Previous Active Area</span>
                  <span className="font-bold text-agri-text">{r.previous_area} {r.area_unit}</span>
                </div>
                <div>
                  <span className="text-agri-muted block">Reported Failed Area</span>
                  <span className="font-bold text-red-700">{r.reported_failed_area} {r.area_unit}</span>
                </div>
                <div>
                  <span className="text-agri-muted block">Proposed Active Area</span>
                  <span className="font-bold text-agri-primary">{r.proposed_active_area} {r.area_unit}</span>
                </div>
                <div>
                  <span className="text-agri-muted block">Submission Date</span>
                  <span className="font-medium">{new Date(r.created_at).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="p-3 bg-agri-surface rounded-lg text-xs border border-agri-border">
                <span className="font-semibold text-agri-dark">Loss Justification: </span>
                <span className="text-agri-muted">{r.reason}</span>
                {r.review_reason && (
                  <div className="mt-2 pt-2 border-t border-agri-border font-semibold text-emerald-800">
                    Review Decision: {r.review_reason}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-agri-border shadow-xl">
            <h3 className="text-base font-bold text-agri-dark mb-4">Report Crop Loss & Propose Area Change</h3>
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-agri-text mb-1">Select Crop Cycle *</label>
                <select
                  required
                  value={form.crop_cycle_id}
                  onChange={(e) => handleSelectCrop(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                >
                  {cropCycles.map((c) => (
                    <option key={c.crop_cycle_id} value={c.crop_cycle_id}>
                      {c.crop_name} ({c.crop_cycle_id}) &bull; Current: {c.current_active_area} {c.area_unit}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                Current Registered Active Cultivated Area: <strong>{form.previous_area} {form.area_unit}</strong>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Reported Failed Area *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={form.reported_failed_area}
                    onChange={(e) => setForm({ ...form, reported_failed_area: e.target.value })}
                    placeholder="e.g. 2.0"
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Proposed Remaining Active Area *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={form.proposed_active_area}
                    onChange={(e) => setForm({ ...form, proposed_active_area: e.target.value })}
                    placeholder="e.g. 3.0"
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Cause of Damage & Description *</label>
                <textarea
                  required
                  rows={3}
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  placeholder="Describe damage source (e.g. Stem borer outbreak, flash waterlogging) and location within field"
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                ></textarea>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Observed Latitude</label>
                  <input
                    type="text"
                    value={form.gps_lat}
                    onChange={(e) => setForm({ ...form, gps_lat: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Observed Longitude</label>
                  <input
                    type="text"
                    value={form.gps_lon}
                    onChange={(e) => setForm({ ...form, gps_lon: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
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
                  className="flex-1 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 font-semibold"
                >
                  Submit for Staff Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

