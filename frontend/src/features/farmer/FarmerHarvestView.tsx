import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Calendar, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';

export const FarmerHarvestView: React.FC = () => {
  const [crops, setCrops] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCrop, setSelectedCrop] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [newDate, setNewDate] = useState('');
  const [reason, setReason] = useState('');
  const [phiNotice, setPhiNotice] = useState<any>(null);
  const [harvestQuantity, setHarvestQuantity] = useState('');

  const fetchCrops = async () => {
    try {
      const res = await api.get('/crop-cycles');
      const list = res.data.data || [];
      setCrops(list);
      if (list.length > 0 && !selectedCrop) {
        selectCrop(list[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const selectCrop = async (crop: any) => {
    setSelectedCrop(crop);
    setNewDate(crop.current_estimated_harvest_date || '');
    setPhiNotice(null);
    try {
      const res = await api.get(`/crop-cycles/${crop.crop_cycle_id}/harvest-history`);
      setHistory(res.data.history || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchCrops();
  }, []);

  const handleUpdateDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCrop) return;
    setPhiNotice(null);
    try {
      const res = await api.post(`/crop-cycles/${selectedCrop.crop_cycle_id}/harvest-date-change-requests`, {
        new_date: newDate,
        reason,
      });
      if (res.data.phi_violations && res.data.phi_violations.length > 0) {
        setPhiNotice(res.data.phi_violations);
      } else {
        alert('Harvest estimate updated successfully!');
      }
      selectCrop(selectedCrop);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error updating date');
    }
  };

  const handleConfirmHarvest = async () => {
    if (!selectedCrop) return;
    const today = new Date().toISOString().split('T')[0];
    try {
      const res = await api.post(`/crop-cycles/${selectedCrop.crop_cycle_id}/confirm-harvest`, {
        actual_harvest_date: today,
        harvested_quantity: parseFloat(harvestQuantity || '0'),
        quantity_unit: 'quintals',
      });
      if (res.data.confirmed) {
        alert('Harvest officially confirmed and recorded in crop history!');
        fetchCrops();
      } else {
        alert('Cannot harvest: Mandatory Pre-Harvest Interval (PHI) restriction is active!');
      }
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to confirm harvest');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Harvest Date Tracking & Pre-Harvest Intervals (PHI)"
        description="Verify mandatory pre-harvest chemical waiting periods before scheduling or confirming harvest."
      />

      {loading ? (
        <div className="py-12 text-center text-agri-muted">Loading harvest tracking...</div>
      ) : crops.length === 0 ? (
        <EmptyState title="No crops registered" description="Register a crop cycle to manage harvest dates and PHI checks." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Crop Selector List */}
          <div className="bg-white rounded-2xl border border-agri-border p-5 shadow-xs space-y-2">
            <h3 className="font-bold text-agri-dark text-sm mb-3">Active Crop Cycles</h3>
            {crops.map((c) => (
              <button
                key={c.id}
                onClick={() => selectCrop(c)}
                className={`w-full text-left p-3 rounded-xl border transition-all ${
                  selectedCrop?.crop_cycle_id === c.crop_cycle_id
                    ? 'border-agri-primary bg-agri-surface/80 font-semibold'
                    : 'border-agri-border hover:bg-agri-surface/30'
                }`}
              >
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm font-bold text-agri-dark">{c.crop_name}</span>
                  <StatusBadge status={c.crop_status} />
                </div>
                <p className="text-xs text-agri-muted">
                  ID: {c.crop_cycle_id} &bull; Est. Harvest: {c.current_estimated_harvest_date || 'N/A'}
                </p>
              </button>
            ))}
          </div>

          {/* Details & Update Form */}
          <div className="lg:col-span-2 space-y-6">
            {selectedCrop && (
              <>
                <div className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-agri-border">
                    <div>
                      <h3 className="font-bold text-agri-dark text-lg">{selectedCrop.crop_name}</h3>
                      <p className="text-xs text-agri-muted">Crop Cycle: {selectedCrop.crop_cycle_id}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Clock className="w-4 h-4 text-agri-primary" />
                      <span className="text-xs font-semibold text-agri-primary">
                        Sown on: {selectedCrop.actual_sowing_date || 'Pending'}
                      </span>
                    </div>
                  </div>

                  {/* PHI Notice Warning */}
                  {phiNotice && phiNotice.length > 0 && (
                    <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-xs text-red-900 space-y-2">
                      <div className="flex items-center space-x-2 font-bold text-red-700">
                        <AlertTriangle className="w-4 h-4" />
                        <span>Pre-Harvest Interval (PHI) Violation Detected!</span>
                      </div>
                      <p>
                        A proposed harvest on <strong>{newDate}</strong> violates verified chemical safety intervals:
                      </p>
                      {phiNotice.map((v: any, idx: number) => (
                        <div key={idx} className="p-2 bg-white rounded border border-red-200">
                          Product: <strong>{v.product_id}</strong> &bull; Applied: {v.application_date} &bull; Minimum Waiting Period: {v.phi_days} days.
                          Earliest permissible harvest date: <strong>{v.earliest_safe_harvest}</strong>.
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Date update form */}
                  <form onSubmit={handleUpdateDate} className="space-y-3 text-xs pt-2">
                    <h4 className="font-bold text-agri-dark text-sm">Update Estimated Harvest Date</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-agri-text mb-1">New Harvest Date *</label>
                        <input
                          type="date"
                          required
                          value={newDate}
                          onChange={(e) => setNewDate(e.target.value)}
                          className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-agri-text mb-1">Reason for Revision *</label>
                        <input
                          type="text"
                          required
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="e.g. Favorable monsoon, early grain maturity"
                          className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="px-4 py-2 bg-agri-primary text-white rounded-lg font-semibold hover:bg-agri-dark text-xs"
                    >
                      Verify PHI & Save Estimate
                    </button>
                  </form>

                  {/* Harvest Confirmation Section */}
                  {selectedCrop.crop_status === 'active' && (
                    <div className="mt-6 pt-4 border-t border-agri-border bg-agri-surface p-4 rounded-xl">
                      <h4 className="font-bold text-agri-dark text-sm mb-1">Official Harvest Confirmation</h4>
                      <p className="text-xs text-agri-muted mb-3">
                        When crops are physically harvested, confirm below to conclude this cycle and unlock market listing.
                      </p>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <input
                          type="number"
                          placeholder="Harvested Quantity (Quintals)"
                          value={harvestQuantity}
                          onChange={(e) => setHarvestQuantity(e.target.value)}
                          className="px-3 py-2 border rounded-lg border-agri-border text-xs bg-white w-full sm:w-64"
                        />
                        <button
                          onClick={handleConfirmHarvest}
                          className="px-4 py-2 bg-emerald-700 text-white rounded-lg text-xs font-semibold hover:bg-emerald-800 flex items-center justify-center space-x-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Confirm Actual Harvest</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Revision History */}
                <div className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs">
                  <h4 className="font-bold text-agri-dark text-sm mb-3">Harvest Estimate Audit Trail</h4>
                  {history.length === 0 ? (
                    <p className="text-xs text-agri-muted">No date revisions on record.</p>
                  ) : (
                    <div className="space-y-2">
                      {history.map((h, i) => (
                        <div key={i} className="p-2.5 rounded-lg border border-agri-border text-xs flex justify-between">
                          <div>
                            <span className="font-bold text-agri-dark">{h.new_estimate}</span>
                            <span className="text-agri-muted ml-2">Reason: {h.reason}</span>
                          </div>
                          <span className="text-[11px] text-agri-muted">{new Date(h.created_at).toLocaleDateString()}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

