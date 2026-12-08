import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { ClipboardCheck, Plus, Search, MapPin, Calendar, X } from 'lucide-react';

export const StaffInspectionsView: React.FC = () => {
  const [inspections, setInspections] = useState<any[]>([]);
  const [fields, setFields] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [formData, setFormData] = useState({
    field_id: '',
    farmer_id: '',
    inspection_date: new Date().toISOString().split('T')[0],
    lat: 12.9716,
    lon: 77.5946,
    observations: '',
    recommendation: '',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [inspRes, fieldsRes] = await Promise.all([
        api.get('/staff/inspections'),
        api.get('/fields'),
      ]);
      setInspections(inspRes.data || []);
      setFields(fieldsRes.data || []);
    } catch (err) {
      console.error('Failed to load inspections', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleFieldSelect = (fieldId: string) => {
    const selected = fields.find((f) => (f._id || f.id) === fieldId);
    setFormData((prev) => ({
      ...prev,
      field_id: fieldId,
      farmer_id: selected?.farmer_id || '',
      lat: selected?.gps_location?.lat ?? prev.lat,
      lon: selected?.gps_location?.lon ?? prev.lon,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      await api.post('/staff/inspections', {
        field_id: formData.field_id,
        farmer_id: formData.farmer_id,
        inspection_date: formData.inspection_date,
        observed_location: {
          lat: Number(formData.lat),
          lon: Number(formData.lon),
        },
        observations: formData.observations,
        recommendation: formData.recommendation,
        status: 'completed',
      });
      setShowModal(false);
      setFormData({
        field_id: '',
        farmer_id: '',
        inspection_date: new Date().toISOString().split('T')[0],
        lat: 12.9716,
        lon: 77.5946,
        observations: '',
        recommendation: '',
      });
      await fetchData();
    } catch (err: any) {
      setFormError(err.response?.data?.detail || 'Failed to record field inspection.');
    } finally {
      setSubmitting(false);
    }
  };

  const fieldMap = React.useMemo(() => {
    const map: Record<string, any> = {};
    fields.forEach((f) => {
      map[f._id || f.id] = f;
    });
    return map;
  }, [fields]);

  const filteredInspections = inspections.filter((insp) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const fieldName = (fieldMap[insp.field_id]?.name || '').toLowerCase();
    return (
      fieldName.includes(q) ||
      String(insp.field_id || '').toLowerCase().includes(q) ||
      String(insp.observations || '').toLowerCase().includes(q) ||
      String(insp.recommendation || '').toLowerCase().includes(q)
    );
  });

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Officer Portal', to: '/staff/dashboard' },
          { label: 'Field Inspections' },
        ]}
        title="Field Inspections"
        description="Log GPS-verified officer visits, field observations, and agronomy action items."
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
            Record Inspection
          </button>
        }
      />

      {/* Search Bar */}
      <div className="saas-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by field name, observation, or recommendation..."
            className="saas-input pl-10"
          />
        </div>
        <p className="text-xs font-semibold text-slate-500">
          {filteredInspections.length} inspection record{filteredInspections.length === 1 ? '' : 's'}
        </p>
      </div>

      {filteredInspections.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No inspection logs found"
          description={
            searchQuery
              ? 'Try clearing your search filter to view all field inspection logs.'
              : 'Record your first on-site agricultural field inspection.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredInspections.map((insp) => {
            const matchedField = fieldMap[insp.field_id];
            return (
              <div key={insp._id || insp.id} className="saas-card p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        {matchedField?.name || `Field ${String(insp.field_id || '').slice(0, 10)}`}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {insp.inspection_date || '—'}
                        </span>
                        {insp.observed_location && (
                          <span className="inline-flex items-center gap-1 font-mono">
                            <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                            {Number(insp.observed_location.lat).toFixed(4)},{' '}
                            {Number(insp.observed_location.lon).toFixed(4)}
                          </span>
                        )}
                      </div>
                    </div>
                    <StatusBadge status={insp.status || 'completed'} />
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="font-semibold uppercase tracking-wider text-slate-400 block mb-1">
                        Field Observations
                      </span>
                      <p className="text-slate-700 leading-relaxed">{insp.observations}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
                      <span className="font-semibold uppercase tracking-wider text-emerald-800 block mb-1">
                        Officer Recommendation
                      </span>
                      <p className="text-emerald-950 leading-relaxed">{insp.recommendation}</p>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                  <span>Farmer: {String(insp.farmer_id || '').slice(0, 12)}</span>
                  <span>ID: {String(insp._id || insp.id || '').slice(-8)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Record Field Inspection</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Log official site coordinates, findings, and farmer guidance.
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

            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Target Farm Field
                </label>
                <select
                  required
                  value={formData.field_id}
                  onChange={(e) => handleFieldSelect(e.target.value)}
                  className="saas-input"
                >
                  <option value="">Select field to inspect...</option>
                  {fields.map((f) => (
                    <option key={f._id || f.id} value={f._id || f.id}>
                      {f.name} — {f.village || f.district || 'Plot'} ({f.total_area} {f.unit || 'ha'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Inspection Date
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.inspection_date}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, inspection_date: e.target.value }))
                    }
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Observed Latitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={formData.lat}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, lat: Number(e.target.value) }))
                    }
                    className="saas-input font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Observed Longitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={formData.lon}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, lon: Number(e.target.value) }))
                    }
                    className="saas-input font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Site Observations
                </label>
                <textarea
                  required
                  rows={3}
                  value={formData.observations}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, observations: e.target.value }))
                  }
                  placeholder="Describe pest pressure, foliar health, irrigation condition, and label compliance..."
                  className="saas-input"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Agronomist Recommendation
                </label>
                <textarea
                  required
                  rows={2}
                  value={formData.recommendation}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, recommendation: e.target.value }))
                  }
                  placeholder="Recommended follow-up action, dosage adjustment, or waiting period..."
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
                  {submitting ? 'Saving Inspection...' : 'Save Inspection Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
