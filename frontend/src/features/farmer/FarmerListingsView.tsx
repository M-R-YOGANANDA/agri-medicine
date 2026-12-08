import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { Plus, ShieldCheck, TrendingUp, X, ShieldAlert } from 'lucide-react';

export const FarmerListingsView: React.FC = () => {
  const [listings, setListings] = useState<any[]>([]);
  const [crops, setCrops] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formError, setFormError] = useState('');

  const [form, setForm] = useState({
    crop_cycle_id: '',
    crop_name: '',
    quantity_available: '',
    unit: 'quintals',
    general_location: '',
  });

  const fetchData = async () => {
    try {
      const [listRes, cropsRes] = await Promise.all([
        api.get('/crop-listings'),
        api.get('/crop-cycles'),
      ]);
      setListings(listRes.data.data || []);
      const eligible = cropsRes.data.data || [];
      setCrops(eligible);
      if (eligible.length > 0) {
        setForm((prev) => ({
          ...prev,
          crop_cycle_id: eligible[0].crop_cycle_id,
          crop_name: eligible[0].crop_name,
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
    const c = crops.find((item) => item.crop_cycle_id === cycleId);
    if (c) {
      setForm((prev) => ({
        ...prev,
        crop_cycle_id: c.crop_cycle_id,
        crop_name: c.crop_name,
      }));
    }
  };

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      await api.post('/crop-listings', {
        ...form,
        quantity_available: parseFloat(form.quantity_available),
      });
      setShowModal(false);
      fetchData();
    } catch (err: any) {
      setFormError(err.response?.data?.error?.message || 'Error creating listing');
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
          { label: 'Crop Listings' },
        ]}
        title="Crop Sale Listings"
        description="Publish harvested produce with verified traceability and residue test statuses for buyers."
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
            <span>Add Listing</span>
          </button>
        }
      />

      {listings.length === 0 ? (
        <EmptyState
          title="No crop listings"
          description="Create a produce listing to share verified harvest and lab traceability records with buyers."
          icon={TrendingUp}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {listings.map((l) => (
            <div key={l.id} className="saas-card p-5 flex flex-col justify-between hover:shadow-card-hover transition-shadow">
              <div>
                <div className="flex items-center justify-between mb-3 gap-2">
                  <span className="font-semibold text-xs text-slate-400 font-mono">{l.listing_id}</span>
                  <StatusBadge status={l.classification || 'records_available'} />
                </div>

                <h3 className="text-lg font-bold text-slate-900">{l.crop_name}</h3>
                <p className="text-xs text-slate-500 mb-4">{l.general_location}</p>

                <div className="space-y-2.5 text-xs py-3.5 border-y border-slate-100">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Quantity</span>
                    <span className="font-bold text-slate-900">{l.quantity_available} {l.unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Harvest Date</span>
                    <span className="text-slate-700">{l.harvest_date || 'Pending'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Lab Testing</span>
                    <span className="capitalize font-semibold text-emerald-800">{l.laboratory_status?.replace(/_/g, ' ')}</span>
                  </div>
                </div>
              </div>

              <div className="mt-3 text-[11px] text-slate-500 flex items-center space-x-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                <span>Public buyer summary active</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Create Crop Listing</h3>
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
            <form onSubmit={handleCreateListing} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Crop Cycle *</label>
                <select
                  required
                  value={form.crop_cycle_id}
                  onChange={(e) => handleSelectCrop(e.target.value)}
                  className="saas-input"
                >
                  {crops.map((c) => (
                    <option key={c.crop_cycle_id} value={c.crop_cycle_id}>
                      {c.crop_name} ({c.crop_cycle_id})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quantity Available *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={form.quantity_available}
                    onChange={(e) => setForm({ ...form, quantity_available: e.target.value })}
                    placeholder="100"
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit</label>
                  <select
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="saas-input"
                  >
                    <option value="quintals">Quintals</option>
                    <option value="kg">Kilograms (kg)</option>
                    <option value="tonnes">Tonnes</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">District / Region *</label>
                <input
                  type="text"
                  required
                  value={form.general_location}
                  onChange={(e) => setForm({ ...form, general_location: e.target.value })}
                  placeholder="e.g. Mandya, Karnataka"
                  className="saas-input"
                />
              </div>

              <div className="flex gap-2.5 pt-3">
                <button type="button" onClick={() => setShowModal(false)} className="saas-btn-secondary flex-1">
                  Cancel
                </button>
                <button type="submit" className="saas-btn-primary flex-1">
                  Publish Listing
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
