import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { MapPin, Plus, Upload, CheckCircle2, AlertCircle } from 'lucide-react';

export const FarmerFieldsView: React.FC = () => {
  const [fields, setFields] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);

  // New field form
  const [newField, setNewField] = useState({
    field_name: '',
    original_registered_area: '',
    area_unit: 'acres',
    district: 'Mandya',
    village: 'Shivalli',
    location_lat: '12.5218',
    location_lon: '76.8951',
  });

  // Document upload form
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
    try {
      await api.post('/fields', {
        ...newField,
        original_registered_area: parseFloat(newField.original_registered_area),
        location_lat: parseFloat(newField.location_lat),
        location_lon: parseFloat(newField.location_lon),
      });
      setShowAddModal(false);
      fetchFields();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error creating field');
    }
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;
    const formData = new FormData();
    formData.append('document_type', docType);
    formData.append('file', selectedFile);

    try {
      await api.post('/farmer/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUploadMessage('Land document uploaded successfully! Status set to Submitted.');
      setTimeout(() => {
        setShowUploadModal(false);
        setUploadMessage('');
      }, 2000);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Upload failed');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Land & Registered Field Parcels"
        description="Maintain authenticated land ownership records, RTC documents, and active cultivated acreage."
        action={
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowUploadModal(true)}
              className="inline-flex items-center space-x-1.5 px-3 py-2 bg-white border border-agri-border text-agri-dark text-xs font-semibold rounded-lg hover:bg-agri-surface"
            >
              <Upload className="w-3.5 h-3.5 text-agri-primary" />
              <span>Upload Land RTC</span>
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-agri-primary text-white text-xs font-semibold rounded-lg hover:bg-agri-dark shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Register Field</span>
            </button>
          </div>
        }
      />

      {loading ? (
        <div className="py-12 text-center text-agri-muted">Loading field registry...</div>
      ) : fields.length === 0 ? (
        <EmptyState
          title="No registered fields"
          description="Register your land parcels and submit supporting documents for verification."
          action={
            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 bg-agri-primary text-white rounded-lg text-xs font-semibold"
            >
              Register First Field
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {fields.map((f) => (
            <div key={f.id} className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <MapPin className="w-4 h-4 text-agri-primary" />
                    <span className="font-bold text-agri-dark text-base">{f.field_name}</span>
                  </div>
                  <StatusBadge status={f.status} />
                </div>

                <div className="space-y-2 text-xs py-3 border-y border-agri-border text-agri-text">
                  <div className="flex justify-between">
                    <span className="text-agri-muted">Original Registered Area:</span>
                    <span className="font-bold">{f.original_registered_area} {f.area_unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-agri-muted">Approved Active Area:</span>
                    <span className="font-bold text-agri-primary">{f.approved_active_area} {f.area_unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-agri-muted">Location:</span>
                    <span>{f.village}, {f.district}</span>
                  </div>
                  {f.location_metadata?.lat && (
                    <div className="flex justify-between">
                      <span className="text-agri-muted">GPS Anchor:</span>
                      <span className="font-mono text-[11px]">{f.location_metadata.lat}, {f.location_metadata.lon}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-2 text-[11px] text-agri-muted">
                Canonical ID: <span className="font-mono">{f.id}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Register Field Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-agri-border shadow-xl">
            <h3 className="text-base font-bold text-agri-dark mb-4">Register New Agricultural Field</h3>
            <form onSubmit={handleCreateField} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-agri-text mb-1">Field Name *</label>
                <input
                  type="text"
                  required
                  value={newField.field_name}
                  onChange={(e) => setNewField({ ...newField, field_name: e.target.value })}
                  placeholder="e.g. North Plot - Paddy"
                  className="w-full px-3 py-2 border rounded-lg border-agri-border focus:border-agri-primary text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Registered Area *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newField.original_registered_area}
                    onChange={(e) => setNewField({ ...newField, original_registered_area: e.target.value })}
                    placeholder="5.0"
                    className="w-full px-3 py-2 border rounded-lg border-agri-border focus:border-agri-primary text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Area Unit</label>
                  <select
                    value={newField.area_unit}
                    onChange={(e) => setNewField({ ...newField, area_unit: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  >
                    <option value="acres">Acres</option>
                    <option value="hectares">Hectares</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Village</label>
                  <input
                    type="text"
                    required
                    value={newField.village}
                    onChange={(e) => setNewField({ ...newField, village: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-agri-text mb-1">District</label>
                  <input
                    type="text"
                    required
                    value={newField.district}
                    onChange={(e) => setNewField({ ...newField, district: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Latitude</label>
                  <input
                    type="text"
                    value={newField.location_lat}
                    onChange={(e) => setNewField({ ...newField, location_lat: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Longitude</label>
                  <input
                    type="text"
                    value={newField.location_lon}
                    onChange={(e) => setNewField({ ...newField, location_lon: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
              </div>

              <div className="flex space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2 border border-agri-border rounded-lg text-agri-muted hover:bg-agri-surface font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-agri-primary text-white rounded-lg hover:bg-agri-dark font-semibold"
                >
                  Save Field
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upload Document Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-agri-border shadow-xl">
            <h3 className="text-base font-bold text-agri-dark mb-3">Upload Land RTC / Ownership Document</h3>
            {uploadMessage && (
              <div className="mb-3 p-2.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs flex items-center space-x-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{uploadMessage}</span>
              </div>
            )}
            <form onSubmit={handleUploadDocument} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-agri-text mb-1">Document Classification</label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                >
                  <option value="RTC_Pahani">RTC / Pahani Land Record</option>
                  <option value="Title_Deed">Title Deed / Patta</option>
                  <option value="Lease_Agreement">Agricultural Lease Agreement</option>
                  <option value="Survey_Map">Cadastral Survey Map</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Select Document (PDF, JPG, PNG)</label>
                <input
                  type="file"
                  required
                  accept=".pdf,image/jpeg,image/png"
                  onChange={(e) => setSelectedFile(e.target.files ? e.target.files[0] : null)}
                  className="w-full p-2 border border-dashed rounded-lg border-agri-border text-xs"
                />
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="flex-1 py-2 border border-agri-border rounded-lg text-agri-muted hover:bg-agri-surface font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-agri-primary text-white rounded-lg hover:bg-agri-dark font-semibold"
                >
                  Submit for Verification
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

