import React, { useEffect, useState, useMemo } from 'react';
import { api } from '../../services/api';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { StatCard } from '../../components/ui/StatCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { Link } from 'react-router-dom';
import {
  Search,
  ShieldCheck,
  Sprout,
  ArrowLeft,
  CheckCircle2,
  X,
  Package,
  FlaskConical,
  LayoutGrid,
  List,
} from 'lucide-react';

export const TraceabilityMarketplacePage: React.FC = () => {
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [classificationFilter, setClassificationFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [selectedSummary, setSelectedSummary] = useState<any>(null);
  const [modalLoading, setModalLoading] = useState(false);

  useEffect(() => {
    const fetchListings = async () => {
      try {
        const res = await api.get('/crop-listings');
        setListings(res.data.data || []);
      } catch (err) {
        console.error('Error fetching crop listings:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchListings();
  }, []);

  const openSummary = async (listingId: string) => {
    setModalLoading(true);
    try {
      const res = await api.get(`/crop-listings/${listingId}/summary`);
      setSelectedSummary(res.data);
    } catch (err) {
      console.error('Error fetching summary:', err);
    } finally {
      setModalLoading(false);
    }
  };

  const classifications = useMemo(
    () => Array.from(new Set(listings.map((l) => l.classification).filter(Boolean))),
    [listings]
  );

  const filtered = useMemo(
    () =>
      listings.filter((l) => {
        const matchesSearch =
          !searchTerm.trim() ||
          l.crop_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          l.general_location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          l.listing_id?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesClass =
          classificationFilter === 'all' || l.classification === classificationFilter;
        return matchesSearch && matchesClass;
      }),
    [listings, searchTerm, classificationFilter]
  );

  const labReadyCount = listings.filter((l) => l.laboratory_status === 'report_available').length;
  const distinctCropsCount = new Set(listings.map((l) => (l.crop_name || '').toLowerCase()).filter(Boolean)).size;

  return (
    <div className="min-h-screen bg-[#F6F8F7] flex flex-col">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <Link to="/" className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#0F3D19] flex items-center justify-center text-white">
                <Sprout className="w-4 h-4 text-emerald-200" />
              </div>
              <span className="font-bold text-slate-900 text-base">AgriSafe</span>
            </Link>
            <span className="text-slate-300 hidden sm:inline">|</span>
            <Link
              to="/"
              className="hidden sm:inline-flex items-center space-x-1 text-xs font-semibold text-slate-500 hover:text-emerald-800"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Home</span>
            </Link>
          </div>

          <Link to="/login" className="saas-btn-primary">
            Portal Login
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        {/* Buyer Dashboard Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200/80">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
              Crop Buyer Portal
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-2.5">
              Verified Produce &amp; Traceability
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Review active harvest listings, production classifications, and residue test availability.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-xl border ${
                viewMode === 'grid'
                  ? 'bg-emerald-800 text-white border-emerald-800'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
              aria-label="Grid view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-2 rounded-xl border ${
                viewMode === 'table'
                  ? 'bg-emerald-800 text-white border-emerald-800'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
              aria-label="Table view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Real Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            title="Active Crop Listings"
            value={listings.length}
            subtitle="Published for buyer review"
            icon={Package}
            color="primary"
          />
          <StatCard
            title="Lab Reports Available"
            value={labReadyCount}
            subtitle="Listings with certified residue results"
            icon={FlaskConical}
            color="info"
          />
          <StatCard
            title="Crop Varieties"
            value={distinctCropsCount}
            subtitle="Distinct commodities available"
            icon={Sprout}
            color="neutral"
          />
        </div>

        {/* Filters */}
        <div className="saas-card p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search by crop name, district, or listing ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="saas-input pl-10"
            />
          </div>

          <select
            value={classificationFilter}
            onChange={(e) => setClassificationFilter(e.target.value)}
            className="saas-input sm:w-64"
          >
            <option value="all">All Traceability Classifications</option>
            {classifications.map((cls) => (
              <option key={cls} value={cls}>
                {cls.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <DashboardSkeleton />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No produce listings found"
            description="Published crop listings matching your filters will appear here."
            icon={Package}
          />
        ) : viewMode === 'table' ? (
          <div className="saas-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="saas-table-head">
                  <tr>
                    <th className="py-3.5 px-4">Listing ID</th>
                    <th className="py-3.5 px-4">Crop</th>
                    <th className="py-3.5 px-4">Region</th>
                    <th className="py-3.5 px-4">Quantity</th>
                    <th className="py-3.5 px-4">Harvest Date</th>
                    <th className="py-3.5 px-4">Classification</th>
                    <th className="py-3.5 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-mono font-semibold text-slate-700">{item.listing_id}</td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">{item.crop_name}</td>
                      <td className="py-3.5 px-4 text-slate-600">{item.general_location || '—'}</td>
                      <td className="py-3.5 px-4 font-semibold text-slate-800">{item.quantity_available} {item.unit}</td>
                      <td className="py-3.5 px-4 text-slate-600">{item.harvest_date || 'Pending'}</td>
                      <td className="py-3.5 px-4"><StatusBadge status={item.classification || 'records_available'} /></td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openSummary(item.listing_id)}
                          className="text-emerald-800 font-semibold hover:underline"
                        >
                          Summary &rarr;
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="saas-card p-5 flex flex-col justify-between hover:shadow-card-hover transition-shadow"
              >
                <div>
                  <div className="flex items-center justify-between mb-3 gap-2">
                    <span className="text-xs font-semibold text-slate-400 font-mono">
                      {item.listing_id}
                    </span>
                    <StatusBadge status={item.classification || 'records_available'} />
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">{item.crop_name}</h3>
                  <p className="text-xs text-slate-500 mb-4">{item.general_location || 'Regional Producer'}</p>

                  <div className="space-y-2 text-xs py-3.5 border-y border-slate-100">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Quantity Available</span>
                      <span className="font-bold text-slate-900">{item.quantity_available} {item.unit}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Harvest Date</span>
                      <span className="font-semibold text-slate-800">{item.harvest_date || 'Pending'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Laboratory Testing</span>
                      <span className="font-semibold text-emerald-800 capitalize">
                        {item.laboratory_status?.replace(/_/g, ' ') || 'Not Requested'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  <button
                    type="button"
                    disabled={modalLoading}
                    onClick={() => openSummary(item.listing_id)}
                    className="saas-btn-secondary w-full"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-700" />
                    <span>View Traceability Summary</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {selectedSummary && (
          <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                <div className="flex items-center space-x-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-700" />
                  <h3 className="text-base font-bold text-slate-900">Buyer Traceability Summary</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSummary(null)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                  aria-label="Close summary"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-4 text-sm">
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200/80">
                  <p className="font-bold text-slate-900 text-base">{selectedSummary.crop_name}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{selectedSummary.general_location || 'Verified Region'}</p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                    <span className="text-slate-500 block">Quantity</span>
                    <span className="font-bold text-slate-900 text-sm mt-0.5 block">
                      {selectedSummary.quantity_available} {selectedSummary.unit}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                    <span className="text-slate-500 block">Harvest Date</span>
                    <span className="font-bold text-slate-900 text-sm mt-0.5 block">
                      {selectedSummary.harvest_date || 'Pending'}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5 text-xs">
                  <div className="flex justify-between items-center gap-2">
                    <span className="font-semibold text-slate-700">Classification</span>
                    <StatusBadge status={selectedSummary.classification || 'records_available'} />
                  </div>
                  <div className="flex justify-between items-center gap-2">
                    <span className="font-semibold text-slate-700">Lab Testing Status</span>
                    <span className="capitalize font-semibold text-emerald-800">
                      {selectedSummary.laboratory_status?.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>

                {selectedSummary.note && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-start space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>{selectedSummary.note}</span>
                  </div>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100">
                <button type="button" onClick={() => setSelectedSummary(null)} className="saas-btn-primary w-full">
                  Close Summary
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
