import React, { useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Search, MapPin, Sprout, ShieldAlert } from 'lucide-react';

export const ShopkeeperFarmerLookupView: React.FC = () => {
  const [farmerId, setFarmerId] = useState('');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!farmerId.trim()) return;
    setLoading(true);
    setError('');
    setData(null);
    try {
      const res = await api.get(`/shopkeeper/farmer-lookup/${farmerId.trim()}`);
      setData(res.data);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Farmer not found.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Dashboard', to: '/shopkeeper/dashboard' },
          { label: 'Farmer Lookup' },
        ]}
        title="Farmer Lookup"
        description="Verify farmer registration, approved active acreage, and active crops before dispensing inputs."
      />

      <div className="saas-card p-5 max-w-xl">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              required
              value={farmerId}
              onChange={(e) => setFarmerId(e.target.value)}
              placeholder="Enter Farmer ID"
              className="saas-input pl-10"
            />
          </div>
          <button type="submit" disabled={loading} className="saas-btn-primary">
            {loading ? 'Searching...' : 'Search Farmer'}
          </button>
        </form>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start space-x-2 max-w-xl">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      {data && (
        <div className="saas-card p-6 max-w-3xl space-y-6">
          <div className="flex flex-wrap justify-between items-center pb-4 border-b border-slate-100 gap-2">
            <div>
              <span className="font-bold text-lg text-slate-900">{data.farmer_id}</span>
              <p className="text-xs text-slate-500">{data.village}, {data.district}</p>
            </div>
            <StatusBadge status={data.verification_status} />
          </div>

          <div>
            <h2 className="font-bold text-sm text-slate-900 mb-3 flex items-center space-x-1.5">
              <MapPin className="w-4 h-4 text-emerald-700" />
              <span>Fields &amp; Active Cultivated Area</span>
            </h2>
            {!data.fields || data.fields.length === 0 ? (
              <p className="text-xs text-slate-500">No fields registered.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {data.fields.map((f: any) => (
                  <div key={f.field_id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs space-y-1">
                    <p className="font-bold text-slate-900 text-sm">{f.field_name}</p>
                    <p className="text-emerald-800 font-semibold">
                      Active Area: {f.approved_active_area} {f.area_unit}
                    </p>
                    <p className="text-[11px] text-slate-400 font-mono">{f.field_id}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="font-bold text-sm text-slate-900 mb-3 flex items-center space-x-1.5">
              <Sprout className="w-4 h-4 text-emerald-700" />
              <span>Active Crop Cycles</span>
            </h2>
            {!data.crop_cycles || data.crop_cycles.length === 0 ? (
              <p className="text-xs text-slate-500">No crop cycles found.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {data.crop_cycles.map((c: any) => (
                  <div key={c.crop_cycle_id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs space-y-1">
                    <div className="flex justify-between items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{c.crop_name}</span>
                      <StatusBadge status={c.crop_status} />
                    </div>
                    <p className="text-slate-500">Variety: {c.crop_variety || 'Standard'}</p>
                    <p className="font-semibold text-slate-800">
                      Active Area: {c.current_active_area} {c.area_unit}
                    </p>
                    <p className="text-[11px] text-slate-400 font-mono">{c.crop_cycle_id}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
