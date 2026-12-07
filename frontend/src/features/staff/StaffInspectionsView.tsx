import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { MapPin, Plus } from 'lucide-react';

export const StaffInspectionsView: React.FC = () => {
  const [inspections, setInspections] = useState<any[]>([]);
  const [fields, setFields] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    field_id: '',
    farmer_id: 'FMR-DEMO-001',
    inspection_date: new Date().toISOString().split('T')[0],
    observations: 'Field inspected. Crop vegetative stage healthy. No signs of fungal leaf spot. Irrigation drainage functional.',
    recommendation: 'Maintain recommended biopesticide schedule; re-inspect in 14 days.',
    lat: '12.5218',
    lon: '76.8951',
  });

  const fetchData = async () => {
    try {
      const [inspRes, fieldsRes] = await Promise.all([
        api.get('/staff/inspections'),
        api.get('/fields'),
      ]);
      setInspections(inspRes.data.data || []);
      const f = fieldsRes.data.data || [];
      setFields(f);
      if (f.length > 0) {
        setForm((prev) => ({
          ...prev,
          field_id: f[0].id,
          farmer_id: f[0].farmer_id,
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

  const handleSelectField = (fieldId: string) => {
    const f = fields.find((item) => item.id === fieldId);
    if (f) {
      setForm((prev) => ({
        ...prev,
        field_id: f.id,
        farmer_id: f.farmer_id,
      }));
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/staff/inspections', {
        field_id: form.field_id,
        farmer_id: form.farmer_id,
        inspection_date: form.inspection_date,
        observations: form.observations,
        recommendation: form.recommendation,
        observed_location: { lat: parseFloat(form.lat), lon: parseFloat(form.lon) },
        status: 'completed',
      });
      alert('Field inspection successfully recorded!');
      setShowModal(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error recording inspection');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Field Inspection & Agronomic Ground-Truthing"
        description="Record on-site field visits, physical crop observations, and official agronomist recommendations."
        action={
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-emerald-800 text-white text-xs font-semibold rounded-lg hover:bg-emerald-900 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Record New Field Inspection</span>
          </button>
        }
      />

      <div className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs">
        {loading ? (
          <div className="py-8 text-center text-agri-muted">Loading inspections...</div>
        ) : inspections.length === 0 ? (
          <EmptyState title="No inspections recorded" description="Field officers can log GPS inspection reports here." />
        ) : (
          <div className="space-y-4">
            {inspections.map((insp) => (
              <div key={insp.id} className="p-4 rounded-xl border border-agri-border bg-agri-surface/30">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-sm text-agri-dark">{insp.inspection_id} &bull; Farmer {insp.farmer_id}</span>
                  <StatusBadge status={insp.status} />
                </div>
                <div className="text-xs space-y-1.5">
                  <p><span className="text-agri-muted font-semibold">Observations: </span>{insp.observations}</p>
                  <p><span className="text-agri-primary font-semibold">Official Recommendation: </span>{insp.recommendation}</p>
                  <p className="text-[11px] text-agri-muted font-mono">Date: {insp.inspection_date}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-agri-border shadow-xl">
            <h3 className="text-base font-bold text-agri-dark mb-4">Record Ground Inspection</h3>
            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-agri-text mb-1">Target Field Parcel *</label>
                <select
                  required
                  value={form.field_id}
                  onChange={(e) => handleSelectField(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                >
                  {fields.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.field_name} (Farmer {f.farmer_id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Inspection Date *</label>
                <input
                  type="date"
                  required
                  value={form.inspection_date}
                  onChange={(e) => setForm({ ...form, inspection_date: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Observed Field Condition *</label>
                <textarea
                  required
                  rows={2}
                  value={form.observations}
                  onChange={(e) => setForm({ ...form, observations: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                ></textarea>
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Agronomist Recommendation *</label>
                <textarea
                  required
                  rows={2}
                  value={form.recommendation}
                  onChange={(e) => setForm({ ...form, recommendation: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                ></textarea>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Latitude</label>
                  <input
                    type="text"
                    value={form.lat}
                    onChange={(e) => setForm({ ...form, lat: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Longitude</label>
                  <input
                    type="text"
                    value={form.lon}
                    onChange={(e) => setForm({ ...form, lon: e.target.value })}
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
                  className="flex-1 py-2 bg-emerald-800 text-white rounded-lg hover:bg-emerald-900 font-semibold"
                >
                  Save Inspection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

