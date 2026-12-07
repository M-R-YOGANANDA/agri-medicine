import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Link } from 'react-router-dom';
import { Search, ShieldCheck, Sprout, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';

export const TraceabilityMarketplacePage: React.FC = () => {
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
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

  const filtered = listings.filter((l) =>
    l.crop_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    l.general_location?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-agri-bg p-6 sm:p-12">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Link to="/" className="inline-flex items-center space-x-1.5 text-xs font-semibold text-agri-muted hover:text-agri-primary mb-2">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Role Selection</span>
            </Link>
            <h1 className="text-3xl font-extrabold text-agri-dark tracking-tight">
              Verified Agricultural Produce Traceability
            </h1>
            <p className="text-sm text-agri-muted mt-1">
              Buyer-facing portal displaying verified harvest dates, certified residue testing, and production classifications.
            </p>
          </div>

          <div className="w-full sm:w-72">
            <div className="relative">
              <Search className="w-4 h-4 text-agri-muted absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search crop or district..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-agri-border bg-white focus:outline-none focus:border-agri-primary"
              />
            </div>
          </div>
        </div>

        {/* Listings Grid */}
        {loading ? (
          <div className="py-16 text-center text-agri-muted">Loading verified listings...</div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No produce listings found"
            description="Active farmer listings with verified traceability will appear here."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-agri-primary uppercase tracking-wide">
                      {item.listing_id}
                    </span>
                    <StatusBadge status={item.classification || 'records_available'} />
                  </div>

                  <h3 className="text-xl font-bold text-agri-dark mb-1">{item.crop_name}</h3>
                  <p className="text-xs text-agri-muted mb-4">Location: {item.general_location}</p>

                  <div className="space-y-2 text-xs py-3 border-y border-agri-border">
                    <div className="flex justify-between">
                      <span className="text-agri-muted">Quantity Available:</span>
                      <span className="font-semibold text-agri-text">{item.quantity_available} {item.unit}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-agri-muted">Harvest Date:</span>
                      <span className="font-semibold text-agri-text">{item.harvest_date || 'Estimated'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-agri-muted">Residue Test Status:</span>
                      <span className="font-semibold text-agri-primary capitalize">
                        {item.laboratory_status?.replace(/_/g, ' ') || 'Not Requested'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3">
                  <button
                    onClick={() => openSummary(item.listing_id)}
                    className="w-full py-2 bg-agri-surface hover:bg-agri-bg border border-agri-border text-agri-primary font-semibold text-xs rounded-lg transition-colors flex items-center justify-center space-x-1.5"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>View Buyer Traceability Summary</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modal for Buyer Summary */}
        {selectedSummary && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-agri-border shadow-xl">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-agri-border">
                <div className="flex items-center space-x-2">
                  <ShieldCheck className="w-5 h-5 text-agri-primary" />
                  <h3 className="text-base font-bold text-agri-dark">Verified Produce Summary</h3>
                </div>
                <button
                  onClick={() => setSelectedSummary(null)}
                  className="text-xs text-agri-muted hover:text-agri-dark font-bold p-1"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3 text-sm">
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                  <p className="font-bold text-agri-dark text-base">{selectedSummary.crop_name}</p>
                  <p className="text-xs text-agri-muted">General Region: {selectedSummary.general_location}</p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg border border-agri-border">
                    <span className="text-agri-muted block">Quantity</span>
                    <span className="font-bold text-agri-text">{selectedSummary.quantity_available} {selectedSummary.unit}</span>
                  </div>
                  <div className="p-2.5 rounded-lg border border-agri-border">
                    <span className="text-agri-muted block">Harvest Date</span>
                    <span className="font-bold text-agri-text">{selectedSummary.harvest_date || 'Pending'}</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg border border-agri-border bg-agri-surface/40 space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-agri-text">Traceability Classification:</span>
                    <StatusBadge status={selectedSummary.classification || 'records_available'} />
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-agri-text">Laboratory Status:</span>
                    <span className="capitalize font-bold text-agri-primary">
                      {selectedSummary.laboratory_status?.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-agri-bg border border-agri-border text-[11px] text-agri-muted flex items-start space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-agri-primary shrink-0 mt-0.5" />
                  <span>{selectedSummary.note}</span>
                </div>
              </div>

              <div className="mt-6 pt-3 border-t border-agri-border">
                <button
                  onClick={() => setSelectedSummary(null)}
                  className="w-full py-2 bg-agri-dark text-white rounded-lg text-xs font-semibold hover:bg-slate-900"
                >
                  Close Summary
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

