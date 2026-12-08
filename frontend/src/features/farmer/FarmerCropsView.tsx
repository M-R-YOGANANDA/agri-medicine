import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { Sprout, Plus, CheckCircle, X, ShieldAlert } from 'lucide-react';

export const FarmerCropsView: React.FC = () => {
  const [crops, setCrops] = useState<any[]>([]);
  const [fields, setFields] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formError, setFormError] = useState('');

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
      const f = fieldsRes.data.data || [];
      setFields(f);
      if (f.length > 0) {
        setNewCrop((prev) => ({ ...prev, field_id: f[0].id }));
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
    setFormError('');
    try {
      await api.post('/crop-cycles', {
        ...newCrop,
        original_planted_area: parseFloat(newCrop.original_planted_area),
      });
      setShowAddModal(false);
      fetchData();
    } catch (err: any) {
      setFormError(err.response?.data?.error?.message || 'Error registering crop cycle');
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

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Overview', to: '/farmer/dashboard' },
          { label: 'Crop Details' },
        ]}
        title="Crop Details"
        description="Track each crop cycle from sowing confirmation through harvest."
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
            <span>Add Crop Cycle</span>
          </button>
        }
      />

      {crops.length === 0 ? (
        <EmptyState
          title="No crop cycles added"
          description="Register a crop cycle against an approved field parcel."
          icon={Sprout}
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
              <span>Add Crop Cycle</span>
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {crops.map((c) => (
            <div key={c.id} className="saas-card p-5 flex flex-col justify-between hover:shadow-card-hover transition-shadow">
              <div>
                <div className="flex items-center justify-between mb-4 gap-2">
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/70 flex items-center justify-center text-emerald-700 shrink-0">
                      <Sprout className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-slate-900 text-base truncate">{c.crop_name}</span>
                  </div>
                  <StatusBadge status={c.crop_status} />
                </div>

                <div className="space-y-2.5 text-xs py-3.5 border-y border-slate-100">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Variety</span>
                    <span className="font-medium text-slate-800">{c.crop_variety || 'Standard'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Active Area</span>
                    <span className="font-bold text-emerald-800">{c.current_active_area} {c.area_unit}</span>
                  </div>
                  {c.failed_area > 0 && (
                    <div className="flex justify-between text-red-700">
                      <span>Crop Loss Area</span>
                      <span className="font-bold">{c.failed_area} {c.area_unit}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-500">Sowing Date</span>
                    <span className="text-slate-700">{c.actual_sowing_date || `Planned: ${c.intended_planting_date}`}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Est. Harvest</span>
                    <span className="font-semibold text-slate-800">{c.current_estimated_harvest_date || 'Not set'}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between text-xs gap-2">
                <span className="text-slate-400 font-mono truncate">{c.crop_cycle_id}</span>
                {c.crop_status === 'planned' && (
                  <button
                    type="button"
                    onClick={() => confirmSowing(c.crop_cycle_id)}
                    className="inline-flex items-center space-x-1 px-2.5 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg font-semibold hover:bg-emerald-100 shrink-0"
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

      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Add Crop Cycle</h3>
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
            <form onSubmit={handleCreateCrop} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Field *</label>
                <select
                  required
                  value={newCrop.field_id}
                  onChange={(e) => setNewCrop({ ...newCrop, field_id: e.target.value })}
                  className="saas-input"
                >
                  {fields.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.field_name} ({f.approved_active_area} {f.area_unit})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Crop Name *</label>
                  <input
                    type="text"
                    required
                    value={newCrop.crop_name}
                    onChange={(e) => setNewCrop({ ...newCrop, crop_name: e.target.value })}
                    placeholder="e.g. Paddy, Maize"
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Variety</label>
                  <input
                    type="text"
                    value={newCrop.crop_variety}
                    onChange={(e) => setNewCrop({ ...newCrop, crop_variety: e.target.value })}
                    placeholder="Optional"
                    className="saas-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Planted Area *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newCrop.original_planted_area}
                    onChange={(e) => setNewCrop({ ...newCrop, original_planted_area: e.target.value })}
                    placeholder="5.0"
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit</label>
                  <select
                    value={newCrop.area_unit}
                    onChange={(e) => setNewCrop({ ...newCrop, area_unit: e.target.value })}
                    className="saas-input"
                  >
                    <option value="acres">Acres</option>
                    <option value="hectares">Hectares</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Planting Date</label>
                  <input
                    type="date"
                    required
                    value={newCrop.intended_planting_date}
                    onChange={(e) => setNewCrop({ ...newCrop, intended_planting_date: e.target.value })}
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Est. Harvest Date</label>
                  <input
                    type="date"
                    value={newCrop.original_estimated_harvest_date}
                    onChange={(e) => setNewCrop({ ...newCrop, original_estimated_harvest_date: e.target.value })}
                    className="saas-input"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-3">
                <button type="button" onClick={() => setShowAddModal(false)} className="saas-btn-secondary flex-1">
                  Cancel
                </button>
                <button type="submit" className="saas-btn-primary flex-1">
                  Save Crop Cycle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
