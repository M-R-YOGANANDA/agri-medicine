import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { TrendingUp, Plus, ShieldCheck } from 'lucide-react';

export const FarmerListingsView: React.FC = () => {
  const [listings, setListings] = useState<any[]>([]);
  const [crops, setCrops] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    crop_cycle_id: '',
    crop_name: '',
    quantity_available: '',
    unit: 'quintals',
    general_location: 'Mandya, Karnataka',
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
    try {
      await api.post('/crop-listings', {
        ...form,
        quantity_available: parseFloat(form.quantity_available),
      });
      setShowModal(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error creating listing');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Crop Sale Listings & Traceability Registry"
        description="Publish harvested produce for buyers with automated standards-based classification and laboratory test verification."
        action={
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-agri-primary text-white text-xs font-semibold rounded-lg hover:bg-agri-dark shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Create Produce Listing</span>
          </button>
        }
      />

      {loading ? (
        <div className="py-12 text-center text-agri-muted">Loading produce listings...</div>
      ) : listings.length === 0 ? (
        <EmptyState title="No active listings" description="Publish your produce to allow buyers to view verified traceability summaries." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {listings.map((l) => (
            <div key={l.id} className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-bold text-sm text-agri-primary">{l.listing_id}</span>
                  <StatusBadge status={l.classification || 'conventional'} />
                </div>

                <h3 className="text-xl font-bold text-agri-dark mb-1">{l.crop_name}</h3>
                <p className="text-xs text-agri-muted mb-4">Location: {l.general_location}</p>

                <div className="space-y-2 text-xs py-3 border-y border-agri-border">
                  <div className="flex justify-between">
                    <span className="text-agri-muted">Quantity:</span>
                    <span className="font-bold">{l.quantity_available} {l.unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-agri-muted">Harvest Date:</span>
                    <span>{l.harvest_date || 'Pending'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-agri-muted">Lab Testing:</span>
                    <span className="capitalize font-bold text-agri-primary">{l.laboratory_status?.replace(/_/g, ' ')}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-2 text-[11px] text-agri-muted flex items-center space-x-1">
                <ShieldCheck className="w-3.5 h-3.5 text-agri-primary" />
                <span>Verified buyer summary accessible</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-agri-border shadow-xl">
            <h3 className="text-base font-bold text-agri-dark mb-4">Create Verified Crop Sale Listing</h3>
            <form onSubmit={handleCreateListing} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-agri-text mb-1">Select Harvested / Active Crop *</label>
                <select
                  required
                  value={form.crop_cycle_id}
                  onChange={(e) => handleSelectCrop(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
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
                  <label className="block font-semibold text-agri-text mb-1">Quantity Available *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={form.quantity_available}
                    onChange={(e) => setForm({ ...form, quantity_available: e.target.value })}
                    placeholder="100"
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Unit</label>
                  <select
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  >
                    <option value="quintals">Quintals</option>
                    <option value="kg">Kilograms (kg)</option>
                    <option value="tonnes">Tonnes</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">General District / Region</label>
                <input
                  type="text"
                  required
                  value={form.general_location}
                  onChange={(e) => setForm({ ...form, general_location: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                />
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
                  className="flex-1 py-2 bg-agri-primary text-white rounded-lg hover:bg-agri-dark font-semibold"
                >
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

