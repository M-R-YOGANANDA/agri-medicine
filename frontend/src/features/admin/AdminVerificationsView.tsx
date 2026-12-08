import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { UserCheck, Search, X } from 'lucide-react';

export const AdminVerificationsView: React.FC = () => {
  const [farmers, setFarmers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedFarmer, setSelectedFarmer] = useState<any>(null);
  const [decision, setDecision] = useState('approved');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchFarmers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/farmers?page_size=100');
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setFarmers(list);
    } catch (err) {
      console.error('Failed to load farmer directory', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFarmers();
  }, []);

  const openReviewModal = (farmer: any) => {
    setSelectedFarmer(farmer);
    setDecision('approved');
    setReason('');
    setErrorMsg('');
  };

  const handleSubmitDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFarmer) return;
    setErrorMsg('');
    setSubmitting(true);
    try {
      const farmerId = selectedFarmer.farmer_id || selectedFarmer._id;
      await api.post(`/farmers/${farmerId}/verify`, null, {
        params: { decision, reason: reason || undefined },
      });
      setSelectedFarmer(null);
      await fetchFarmers();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Failed to record verification decision.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredFarmers = farmers.filter((f) => {
    if (statusFilter === 'needs_review') {
      if (!['pending', 'submitted', 'additional_info_required'].includes(f.verification_status)) {
        return false;
      }
    } else if (statusFilter !== 'all' && f.verification_status !== statusFilter) {
      return false;
    }

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      String(f.name || '').toLowerCase().includes(q) ||
      String(f.farmer_id || '').toLowerCase().includes(q) ||
      String(f.village || '').toLowerCase().includes(q) ||
      String(f.district || '').toLowerCase().includes(q) ||
      String(f.phone || '').toLowerCase().includes(q)
    );
  });

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Administration', to: '/admin/dashboard' },
          { label: 'Farmer Verifications' },
        ]}
        title="Farmer KYC & Eligibility Verification"
        description="Approve, request clarification, or suspend farmer registrations prior to regulated input purchases."
      />

      {/* Filter & Search Bar */}
      <div className="saas-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'All Farmers' },
            { id: 'needs_review', label: 'Needs Review' },
            { id: 'approved', label: 'Approved' },
            { id: 'rejected', label: 'Rejected' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                statusFilter === tab.id
                  ? 'bg-emerald-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, ID, district..."
            className="saas-input pl-10"
          />
        </div>
      </div>

      {filteredFarmers.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="No farmer applications found"
          description="No registered farmer accounts match your verification status filter."
        />
      ) : (
        <div className="saas-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="saas-table-head">
                  <th className="py-3.5 px-5">Farmer Name &amp; ID</th>
                  <th className="py-3.5 px-5">Village / District</th>
                  <th className="py-3.5 px-5">Phone</th>
                  <th className="py-3.5 px-5">Language</th>
                  <th className="py-3.5 px-5">Verification</th>
                  <th className="py-3.5 px-5 text-right">Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredFarmers.map((f) => (
                  <tr key={f.farmer_id || f._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <div className="font-semibold text-slate-900">{f.name}</div>
                      <div className="text-[11px] font-mono text-slate-400">{f.farmer_id}</div>
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-600">
                      {[f.village, f.district, f.state].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="py-3.5 px-5 text-xs font-mono text-slate-600">
                      {f.phone || '—'}
                    </td>
                    <td className="py-3.5 px-5 text-xs uppercase text-slate-600 font-semibold">
                      {f.preferred_language || 'en'}
                    </td>
                    <td className="py-3.5 px-5">
                      <StatusBadge status={f.verification_status || 'pending'} />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => openReviewModal(f)}
                        className="saas-btn-secondary py-1.5 px-3 text-xs"
                      >
                        Review KYC
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* KYC Decision Modal */}
      {selectedFarmer && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Farmer Verification Decision</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selectedFarmer.name} ({selectedFarmer.farmer_id})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFarmer(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmitDecision} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Verification Decision
                </label>
                <select
                  value={decision}
                  onChange={(e) => setDecision(e.target.value)}
                  className="saas-input"
                >
                  <option value="approved">Approve Farmer Account</option>
                  <option value="additional_info_required">Request Additional Documents</option>
                  <option value="rejected">Reject Registration</option>
                  <option value="suspended">Suspend Farmer Account</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Audit Note / Reason sent to Farmer
                </label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Optional note explaining approval or missing land documents..."
                  className="saas-input"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedFarmer(null)}
                  className="saas-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="saas-btn-primary">
                  {submitting ? 'Recording...' : 'Confirm Decision'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
