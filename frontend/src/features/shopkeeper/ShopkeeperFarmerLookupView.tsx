import React, { useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Search, UserCheck, MapPin, Sprout, ShieldAlert } from 'lucide-react';

export const ShopkeeperFarmerLookupView: React.FC = () => {
  const [farmerId, setFarmerId] = useState('FMR-DEMO-001');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!farmerId) return;
    setLoading(true);
    setError('');
    setData(null);
    try {
      const res = await api.get(`/shopkeeper/farmer-lookup/${farmerId.trim()}`);
      setData(res.data);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Farmer not found in verified registry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Authorized Farmer Verification & Parcel Lookup"
        description="Verify farmer registration, approved active cultivated acreage, and target crops before dispensing agrochemicals."
      />

      {/* Search Input Box */}
      <div className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs max-w-xl">
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-agri-muted absolute left-3 top-3" />
            <input
              type="text"
              required
              value={farmerId}
              onChange={(e) => setFarmerId(e.target.value)}
              placeholder="Enter Farmer ID (e.g. FMR-DEMO-001)"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-agri-border focus:outline-none focus:border-agri-primary"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2 bg-green-700 hover:bg-green-800 text-white font-semibold text-xs rounded-lg transition-colors disabled:opacity-50"
          >
            {loading ? 'Searching...' : 'Lookup'}
          </button>
        </form>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-agri-error flex items-start space-x-2 max-w-xl">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Farmer Lookup Details Result */}
      {data && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs max-w-3xl">
            <div className="flex justify-between items-center pb-4 mb-4 border-b border-agri-border">
              <div>
                <span className="font-bold text-lg text-agri-dark">{data.farmer_id}</span>
                <p className="text-xs text-agri-muted">Location: {data.village}, {data.district}</p>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-xs text-agri-muted">Verification:</span>
                <StatusBadge status={data.verification_status} />
              </div>
            </div>

            {/* Approved Fields */}
            <div className="mb-6">
              <h4 className="font-bold text-sm text-agri-dark mb-3 flex items-center space-x-1.5">
                <MapPin className="w-4 h-4 text-agri-primary" />
                <span>Verified Field Parcels & Approved Active Cultivated Area</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {data.fields?.map((f: any) => (
                  <div key={f.field_id} className="p-3 rounded-xl border border-agri-border bg-agri-surface/50 text-xs space-y-1">
                    <p className="font-bold text-agri-dark text-sm">{f.field_name}</p>
                    <p className="text-agri-primary font-semibold">
                      Approved Active Area: {f.approved_active_area} {f.area_unit}
                    </p>
                    <p className="text-[11px] text-agri-muted font-mono">Field Ref: {f.field_id}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Active Crop Cycles */}
            <div>
              <h4 className="font-bold text-sm text-agri-dark mb-3 flex items-center space-x-1.5">
                <Sprout className="w-4 h-4 text-agri-primary" />
                <span>Active Registered Crop Cycles</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {data.crop_cycles?.map((c: any) => (
                  <div key={c.crop_cycle_id} className="p-3 rounded-xl border border-agri-border bg-agri-surface/50 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="font-bold text-agri-dark text-sm">{c.crop_name}</span>
                      <StatusBadge status={c.crop_status} />
                    </div>
                    <p className="text-agri-muted">Variety: {c.crop_variety || 'Standard'}</p>
                    <p className="font-semibold text-agri-text">
                      Active Area: {c.current_active_area} {c.area_unit}
                    </p>
                    <p className="text-[11px] text-agri-muted font-mono">Cycle ID: {c.crop_cycle_id}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

