import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Sprout, Plus, Calendar, CheckCircle } from 'lucide-react';

export const FarmerCropsView: React.FC = () => {
  const [crops, setCrops] = useState<any[]>([]);
  const [fields, setFields] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  const [newCrop, setNewCrop] = useState({
    field_id: '',
    crop_name: '',
    crop_variety: '',
    intended_planting_date: new Date().toISOString().split('T')[0],
    original_planted_area: '',
    area_unit: 'acres',
    original_estimated_harvest_date: '',
  });

  const fetchData = async () => {
    try {
      const [cropsRes, fieldsRes] = await Promise.all([
        api.get('/crop-cycles'),
        api.get('/fields'),
      ]);
      setCrops(cropsRes.data.data || []);
      setFields(fieldsRes.data.data || []);
      if (fieldsRes.data.data?.length > 0) {
        setNewCrop((prev) => ({ ...prev, field_id: fieldsRes.data.data[0].id }));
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

  const handleCreateCrop = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/crop-cycles', {
        ...newCrop,
        original_planted_area: parseFloat(newCrop.original_planted_area),
      });
      setShowAddModal(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error registering crop cycle');
    }
  };

  const confirmSowing = async (cropCycleId: string) => {
    const today = new Date().toISOString().split('T')[0];
    try {
      await api.patch(`/crop-cycles/${cropCycleId}`, {
        actual_sowing_date: today,
        crop_status: 'active',
      });
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to confirm sowing');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Crop Cycles & Cultivation Management"
        description="Track each distinct crop cycle from seed sowing to harvest. Application histories are strictly segregated per cycle."
        action={
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-agri-primary text-white text-xs font-semibold rounded-lg hover:bg-agri-dark shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>New Crop Cycle</span>
          </button>
        }
      />

      {loading ? (
        <div className="py-12 text-center text-agri-muted">Loading crop cycles...</div>
      ) : crops.length === 0 ? (
        <EmptyState
          title="No crop cycles active"
          description="Register your crop planting season for an approved field parcel."
          action={
            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 bg-agri-primary text-white rounded-lg text-xs font-semibold"
            >
              Start New Crop Cycle
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {crops.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <Sprout className="w-4 h-4 text-agri-primary" />
                    <span className="font-bold text-agri-dark text-base">{c.crop_name}</span>
                  </div>
                  <StatusBadge status={c.crop_status} />
                </div>

                <div className="space-y-2 text-xs py-3 border-y border-agri-border text-agri-text">
                  <div className="flex justify-between">
                    <span className="text-agri-muted">Variety:</span>
                    <span className="font-medium">{c.crop_variety || 'Standard'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-agri-muted">Active Cultivated Area:</span>
                    <span className="font-bold text-agri-primary">{c.current_active_area} {c.area_unit}</span>
                  </div>
                  {c.failed_area > 0 && (
                    <div className="flex justify-between text-red-700">
                      <span>Reported Failed Area:</span>
                      <span className="font-bold">{c.failed_area} {c.area_unit}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-agri-muted">Sowing Date:</span>
                    <span>{c.actual_sowing_date || 'Planned: ' + c.intended_planting_date}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-agri-muted">Estimated Harvest:</span>
                    <span className="font-semibold">{c.current_estimated_harvest_date || 'Not set'}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-2 flex items-center justify-between text-xs">
                <span className="text-agri-muted font-mono">{c.crop_cycle_id}</span>
                {c.crop_status === 'planned' && (
                  <button
                    onClick={() => confirmSowing(c.crop_cycle_id)}
                    className="inline-flex items-center space-x-1 px-2.5 py-1 bg-emerald-100 text-agri-primary rounded font-semibold hover:bg-emerald-200"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>Confirm Sowing</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-agri-border shadow-xl">
            <h3 className="text-base font-bold text-agri-dark mb-4">Register New Crop Growing Cycle</h3>
            <form onSubmit={handleCreateCrop} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-agri-text mb-1">Target Field *</label>
                <select
                  required
                  value={newCrop.field_id}
                  onChange={(e) => setNewCrop({ ...newCrop, field_id: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                >
                  {fields.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.field_name} ({f.approved_active_area} {f.area_unit} active)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Crop Name *</label>
                  <input
                    type="text"
                    required
                    value={newCrop.crop_name}
                    onChange={(e) => setNewCrop({ ...newCrop, crop_name: e.target.value })}
                    placeholder="e.g. Paddy, Tomato"
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Variety</label>
                  <input
                    type="text"
                    value={newCrop.crop_variety}
                    onChange={(e) => setNewCrop({ ...newCrop, crop_variety: e.target.value })}
                    placeholder="e.g. Basmati B-370"
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Planted Area *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newCrop.original_planted_area}
                    onChange={(e) => setNewCrop({ ...newCrop, original_planted_area: e.target.value })}
                    placeholder="5.0"
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Area Unit</label>
                  <select
                    value={newCrop.area_unit}
                    onChange={(e) => setNewCrop({ ...newCrop, area_unit: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  >
                    <option value="acres">Acres</option>
                    <option value="hectares">Hectares</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Intended Planting Date</label>
                  <input
                    type="date"
                    required
                    value={newCrop.intended_planting_date}
                    onChange={(e) => setNewCrop({ ...newCrop, intended_planting_date: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Est. Harvest Date</label>
                  <input
                    type="date"
                    value={newCrop.original_estimated_harvest_date}
                    onChange={(e) => setNewCrop({ ...newCrop, original_estimated_harvest_date: e.target.value })}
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
                  Register Cycle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

