import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { AlertTriangle, CheckCircle, FileSearch } from 'lucide-react';

export const StaffFailureReviewsView: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRequests = async () => {
    try {
      const res = await api.get('/area-change-requests');
      setRequests(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Crop Failure Verification Queue"
        description="Review farmer claims of crop loss against registered plot boundaries, rainfall records, and on-site observations."
      />

      <div className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs">
        {loading ? (
          <div className="py-8 text-center text-agri-muted">Loading failure claims...</div>
        ) : requests.length === 0 ? (
          <EmptyState title="No crop failure claims awaiting review" description="Farmer claims will appear here for agronomist assessment." />
        ) : (
          <div className="space-y-4">
            {requests.map((r) => (
              <div key={r.id} className="p-4 rounded-xl border border-agri-border bg-agri-surface/30">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-sm text-agri-dark">{r.request_id} &bull; Farmer {r.farmer_id}</span>
                  <StatusBadge status={r.status} />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs py-2">
                  <div>
                    <span className="text-agri-muted">Claimed Failed Area: </span>
                    <span className="font-bold text-red-700">{r.reported_failed_area} {r.area_unit}</span>
                  </div>
                  <div>
                    <span className="text-agri-muted">Remaining Cultivated: </span>
                    <span className="font-bold text-agri-primary">{r.proposed_active_area} {r.area_unit}</span>
                  </div>
                  <div>
                    <span className="text-agri-muted">Previous Area: </span>
                    <span className="font-semibold">{r.previous_area} {r.area_unit}</span>
                  </div>
                </div>
                <p className="text-xs text-agri-muted mt-1">
                  <span className="font-semibold text-agri-text">Farmer Justification: </span>
                  {r.reason}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

