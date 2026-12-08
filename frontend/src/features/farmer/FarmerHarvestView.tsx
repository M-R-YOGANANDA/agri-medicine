import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { AlertTriangle, CheckCircle2, Clock, Calendar } from 'lucide-react';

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
        alert('Harvest estimate updated.');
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
        alert('Harvest confirmed and recorded.');
        fetchCrops();
      } else {
        alert('Cannot confirm harvest while a Pre-Harvest Interval (PHI) waiting period is active.');
      }
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to confirm harvest');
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
          { label: 'Harvest Safety' },
        ]}
        title="Harvest Safety & PHI Verification"
        description="Check mandatory Pre-Harvest Interval (PHI) waiting periods before updating or confirming harvest."
      />

      {crops.length === 0 ? (
        <EmptyState
          title="No crops registered"
          description="Register a crop cycle to manage harvest timing and PHI safety."
          icon={Calendar}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="saas-card p-4 space-y-2 h-fit">
            <h2 className="font-bold text-slate-900 text-sm px-1 mb-2">Crop Cycles</h2>
            {crops.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => selectCrop(c)}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                  selectedCrop?.crop_cycle_id === c.crop_cycle_id
                    ? 'border-emerald-700 bg-emerald-50/70'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex justify-between items-center mb-1 gap-2">
                  <span className="text-sm font-bold text-slate-900 truncate">{c.crop_name}</span>
                  <StatusBadge status={c.crop_status} />
                </div>
                <p className="text-xs text-slate-500">
                  {c.crop_cycle_id} &bull; Est: {c.current_estimated_harvest_date || 'Not set'}
                </p>
              </button>
            ))}
          </div>

          <div className="lg:col-span-2 space-y-5">
            {selectedCrop && (
              <>
                <div className="saas-card p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between pb-4 border-b border-slate-100 gap-2">
                    <div>
                      <h2 className="font-bold text-slate-900 text-lg">{selectedCrop.crop_name}</h2>
                      <p className="text-xs text-slate-500 font-mono">{selectedCrop.crop_cycle_id}</p>
                    </div>
                    <div className="flex items-center space-x-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200/70">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Sown: {selectedCrop.actual_sowing_date || 'Pending'}</span>
                    </div>
                  </div>

                  {phiNotice && phiNotice.length > 0 && (
                    <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 space-y-2">
                      <div className="flex items-center space-x-2 font-bold text-red-700">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>Pre-Harvest Interval (PHI) Restriction Active</span>
                      </div>
                      <p>
                        Harvesting on <strong>{newDate}</strong> falls within active chemical waiting periods:
                      </p>
                      {phiNotice.map((v: any, idx: number) => (
                        <div key={idx} className="p-2.5 bg-white rounded-lg border border-red-200">
                          {v.product_id} &bull; Applied {v.application_date} &bull; Wait {v.phi_days} days.
                          Earliest safe harvest: <strong>{v.earliest_safe_harvest}</strong>.
                        </div>
                      ))}
                    </div>
                  )}

                  <form onSubmit={handleUpdateDate} className="space-y-3.5 text-xs">
                    <h3 className="font-bold text-slate-900 text-sm">Update Estimated Harvest Date</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Harvest Date *</label>
                        <input
                          type="date"
                          required
                          value={newDate}
                          onChange={(e) => setNewDate(e.target.value)}
                          className="saas-input"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Reason *</label>
                        <input
                          type="text"
                          required
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="e.g. Crop maturity inspection"
                          className="saas-input"
                        />
                      </div>
                    </div>

                    <button type="submit" className="saas-btn-primary">
                      Check PHI &amp; Save Date
                    </button>
                  </form>

                  {selectedCrop.crop_status === 'active' && (
                    <div className="pt-4 border-t border-slate-100 bg-slate-50/80 p-4 rounded-xl border border-slate-200/70">
                      <h3 className="font-bold text-slate-900 text-sm mb-1">Confirm Harvest Completion</h3>
                      <p className="text-xs text-slate-500 mb-3">
                        Confirm harvest once all chemical waiting intervals have elapsed.
                      </p>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <input
                          type="number"
                          placeholder="Harvested Quantity (Quintals)"
                          value={harvestQuantity}
                          onChange={(e) => setHarvestQuantity(e.target.value)}
                          className="saas-input sm:w-60"
                        />
                        <button type="button" onClick={handleConfirmHarvest} className="saas-btn-primary shrink-0">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Confirm Harvest</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="saas-card p-5">
                  <h3 className="font-bold text-slate-900 text-sm mb-3">Date Revision History</h3>
                  {history.length === 0 ? (
                    <p className="text-xs text-slate-500">No harvest date updates recorded.</p>
                  ) : (
                    <div className="space-y-2">
                      {history.map((h, i) => (
                        <div key={i} className="p-3 rounded-xl border border-slate-200/80 text-xs flex justify-between gap-2 bg-slate-50/50">
                          <div>
                            <span className="font-bold text-slate-900">{h.new_estimate}</span>
                            <span className="text-slate-600 ml-2">{h.reason}</span>
                          </div>
                          <span className="text-[11px] text-slate-400 shrink-0">{new Date(h.created_at).toLocaleDateString()}</span>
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
