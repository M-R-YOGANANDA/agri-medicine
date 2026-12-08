import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { MapPin, Plus, Upload, CheckCircle2, X, ShieldAlert } from 'lucide-react';

export const FarmerFieldsView: React.FC = () => {
  const [fields, setFields] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [formError, setFormError] = useState('');

  const [newField, setNewField] = useState({
    field_name: '',
    original_registered_area: '',
    area_unit: 'acres',
    district: '',
    village: '',
    location_lat: '',
    location_lon: '',
  });

  const [docType, setDocType] = useState('RTC_Pahani');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadMessage, setUploadMessage] = useState('');

  const fetchFields = async () => {
    try {
      const res = await api.get('/fields');
      setFields(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFields();
  }, []);

  const handleCreateField = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      const lat = newField.location_lat ? parseFloat(newField.location_lat) : undefined;
      const lon = newField.location_lon ? parseFloat(newField.location_lon) : undefined;
      await api.post('/fields', {
        field_name: newField.field_name,
        original_registered_area: parseFloat(newField.original_registered_area),
        area_unit: newField.area_unit,
        district: newField.district,
        village: newField.village,
        ...(Number.isFinite(lat) ? { location_lat: lat } : {}),
        ...(Number.isFinite(lon) ? { location_lon: lon } : {}),
      });
      setShowAddModal(false);
      setNewField({
        field_name: '',
        original_registered_area: '',
        area_unit: 'acres',
        district: '',
        village: '',
        location_lat: '',
        location_lon: '',
      });
      fetchFields();
    } catch (err: any) {
      setFormError(err.response?.data?.error?.message || 'Error adding field parcel');
    }
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;
    setFormError('');
    const formData = new FormData();
    formData.append('document_type', docType);
    formData.append('file', selectedFile);

    try {
      await api.post('/farmer/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUploadMessage('Land document uploaded and submitted for officer review.');
      setTimeout(() => {
        setShowUploadModal(false);
        setUploadMessage('');
        setSelectedFile(null);
      }, 2000);
    } catch (err: any) {
      setFormError(err.response?.data?.error?.message || 'Document upload failed');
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
          { label: 'Land Details' },
        ]}
        title="Land Details"
        description="Registered field parcels, ownership documents, and approved active acreage."
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setShowUploadModal(true);
              }}
              className="saas-btn-secondary"
            >
              <Upload className="w-4 h-4 text-emerald-700" />
              <span>Upload Land RTC</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setShowAddModal(true);
              }}
              className="saas-btn-primary"
            >
              <Plus className="w-4 h-4" />
              <span>Add Field</span>
            </button>
          </div>
        }
      />

      {fields.length === 0 ? (
        <EmptyState
          title="No fields registered"
          description="Register land parcels and upload RTC / Patta documents for officer approval."
          icon={MapPin}
          action={
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setShowAddModal(true);
              }}
              className="saas-btn-primary"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Field</span>
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {fields.map((f) => (
            <div key={f.id} className="saas-card p-5 flex flex-col justify-between hover:shadow-card-hover transition-shadow">
              <div>
                <div className="flex items-center justify-between mb-4 gap-2">
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/70 flex items-center justify-center text-emerald-700 shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-slate-900 text-base truncate">{f.field_name}</span>
                  </div>
                  <StatusBadge status={f.status} />
                </div>

                <div className="space-y-2.5 text-xs py-3.5 border-y border-slate-100">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Registered Area</span>
                    <span className="font-semibold text-slate-800">{f.original_registered_area} {f.area_unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Active Cultivated Area</span>
                    <span className="font-bold text-emerald-800">{f.approved_active_area} {f.area_unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Location</span>
                    <span className="text-slate-700 font-medium">{f.village}, {f.district}</span>
                  </div>
                  {f.location_metadata?.lat && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Coordinates</span>
                      <span className="font-mono text-[11px] text-slate-600">{f.location_metadata.lat}, {f.location_metadata.lon}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-3 text-[11px] text-slate-400 font-mono truncate">
                ID: {f.id}
              </div>
            </div>
          ))}
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Add Field Parcel</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            {formError && (
              <div className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            <form onSubmit={handleCreateField} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Field Name *</label>
                <input
                  type="text"
                  required
                  value={newField.field_name}
                  onChange={(e) => setNewField({ ...newField, field_name: e.target.value })}
                  placeholder="e.g. North Plot"
                  className="saas-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Registered Area *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newField.original_registered_area}
                    onChange={(e) => setNewField({ ...newField, original_registered_area: e.target.value })}
                    placeholder="5.0"
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit</label>
                  <select
                    value={newField.area_unit}
                    onChange={(e) => setNewField({ ...newField, area_unit: e.target.value })}
                    className="saas-input"
                  >
                    <option value="acres">Acres</option>
                    <option value="hectares">Hectares</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Village *</label>
                  <input
                    type="text"
                    required
                    value={newField.village}
                    onChange={(e) => setNewField({ ...newField, village: e.target.value })}
                    placeholder="Village name"
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">District *</label>
                  <input
                    type="text"
                    required
                    value={newField.district}
                    onChange={(e) => setNewField({ ...newField, district: e.target.value })}
                    placeholder="District name"
                    className="saas-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Latitude (Optional)</label>
                  <input
                    type="number"
                    step="any"
                    value={newField.location_lat}
                    onChange={(e) => setNewField({ ...newField, location_lat: e.target.value })}
                    placeholder="12.5218"
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Longitude (Optional)</label>
                  <input
                    type="number"
                    step="any"
                    value={newField.location_lon}
                    onChange={(e) => setNewField({ ...newField, location_lon: e.target.value })}
                    placeholder="76.8951"
                    className="saas-input"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-3">
                <button type="button" onClick={() => setShowAddModal(false)} className="saas-btn-secondary flex-1">
                  Cancel
                </button>
                <button type="submit" className="saas-btn-primary flex-1">
                  Save Field
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showUploadModal && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Upload Land Document</h3>
              <button type="button" onClick={() => setShowUploadModal(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            {formError && (
              <div className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            {uploadMessage && (
              <div className="mb-3 p-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{uploadMessage}</span>
              </div>
            )}
            <form onSubmit={handleUploadDocument} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Document Type</label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="saas-input"
                >
                  <option value="RTC_Pahani">RTC / Pahani Land Record</option>
                  <option value="Title_Deed">Title Deed / Patta</option>
                  <option value="Lease_Agreement">Agricultural Lease Agreement</option>
                  <option value="Survey_Map">Survey Map</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select File (PDF, JPG, PNG)</label>
                <input
                  type="file"
                  required
                  accept=".pdf,image/jpeg,image/png"
                  onChange={(e) => setSelectedFile(e.target.files ? e.target.files[0] : null)}
                  className="w-full p-3 border border-dashed rounded-xl border-slate-300 bg-slate-50 text-xs"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button type="button" onClick={() => setShowUploadModal(false)} className="saas-btn-secondary flex-1">
                  Close
                </button>
                <button type="submit" className="saas-btn-primary flex-1">
                  Upload Document
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
