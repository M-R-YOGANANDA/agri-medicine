import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { ShieldCheck, Check, X, AlertCircle } from 'lucide-react';

export const AdminVerificationsView: React.FC = () => {
  const [farmers, setFarmers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFarmer, setSelectedFarmer] = useState<any>(null);
  const [decision, setDecision] = useState('approved');
  const [reason, setReason] = useState('Land documents and RTC records verified against state land registry.');

  const fetchFarmers = async () => {
    try {
      const res = await api.get('/farmers');
      setFarmers(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFarmers();
  }, []);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFarmer) return;
    try {
      await api.post(`/farmers/${selectedFarmer.farmer_id}/verify?decision=${decision}&reason=${encodeURIComponent(reason)}`);
      alert(`Farmer ${selectedFarmer.farmer_id} verification updated to ${decision}!`);
      setSelectedFarmer(null);
      fetchFarmers();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error processing verification');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Farmer Document & Land Record Verifications"
        description="Verify uploaded land records (RTC/Pahani). Only approved farmers are authorized to register active field parcels and purchase controlled chemicals."
      />

      <div className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs">
        {loading ? (
          <div className="py-8 text-center text-agri-muted">Loading verification submissions...</div>
        ) : farmers.length === 0 ? (
          <EmptyState title="No verification cases" description="Farmer registrations awaiting approval will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-agri-surface text-agri-muted uppercase text-[11px] font-semibold border-b border-agri-border">
                <tr>
                  <th className="py-3 px-4">Farmer ID</th>
                  <th className="py-3 px-4">Village</th>
                  <th className="py-3 px-4">District</th>
                  <th className="py-3 px-4">State</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-agri-border">
                {farmers.map((f) => (
                  <tr key={f.id} className="hover:bg-agri-surface/40">
                    <td className="py-3 px-4 font-bold text-agri-dark">{f.farmer_id}</td>
                    <td className="py-3 px-4">{f.village}</td>
                    <td className="py-3 px-4">{f.district}</td>
                    <td className="py-3 px-4">{f.state}</td>
                    <td className="py-3 px-4"><StatusBadge status={f.verification_status} /></td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setSelectedFarmer(f)}
                        className="px-3 py-1 bg-emerald-50 text-agri-primary border border-emerald-300 rounded text-xs font-semibold hover:bg-emerald-100"
                      >
                        Examine & Verify
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Verification Modal */}
      {selectedFarmer && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-agri-border shadow-xl">
            <h3 className="text-base font-bold text-agri-dark mb-2">Examine Farmer: {selectedFarmer.farmer_id}</h3>
            <p className="text-xs text-agri-muted mb-4">
              Address: {selectedFarmer.address}, {selectedFarmer.village}, {selectedFarmer.district}, {selectedFarmer.state}
            </p>

            <form onSubmit={handleVerify} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-agri-text mb-1">Verification Decision *</label>
                <select
                  value={decision}
                  onChange={(e) => setDecision(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                >
                  <option value="approved">Approve Farmer Verification</option>
                  <option value="rejected">Reject (Invalid/Mismatched Documents)</option>
                  <option value="additional_info_required">Request Additional Information</option>
                  <option value="suspended">Suspend Account</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Official Decision Reason *</label>
                <textarea
                  required
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                ></textarea>
              </div>

              <div className="flex space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setSelectedFarmer(null)}
                  className="flex-1 py-2 border border-agri-border rounded-lg text-agri-muted hover:bg-agri-surface font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-agri-primary text-white rounded-lg hover:bg-agri-dark font-semibold"
                >
                  Confirm Decision
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

