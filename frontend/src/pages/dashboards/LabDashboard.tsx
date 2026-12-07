import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { FlaskConical, Clock, CheckCircle, AlertTriangle, PlusCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export const LabDashboard: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const res = await api.get('/lab-requests?page_size=10');
        setRequests(res.data.data || []);
      } catch (err) {
        console.error('Error fetching lab requests:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchRequests();
  }, []);

  const total = requests.length;
  const underTesting = requests.filter((r) => r.status === 'under_testing').length;
  const sampleRequired = requests.filter((r) => r.status === 'sample_required' || r.status === 'received').length;
  const completed = requests.filter((r) => r.status === 'report_ready' || r.status === 'closed').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laboratory Operations Dashboard"
        description="Pesticide Residue Analysis & Quality Testing Laboratory Portal"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Active Requests" value={total} subtitle="In lab workflow" icon={FlaskConical} color="primary" />
        <StatCard title="Awaiting Samples" value={sampleRequired} subtitle="Physical samples expected" icon={Clock} color="warning" />
        <StatCard title="Testing In Progress" value={underTesting} subtitle="LC-MS/MS & chemical tests" icon={AlertTriangle} color="info" />
        <StatCard title="Certified Reports" value={completed} subtitle="Published to growers" icon={CheckCircle} color="primary" />
      </div>

      <div className="bg-white rounded-xl border border-agri-border p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-agri-dark text-base">Assigned Laboratory Testing Queue</h3>
        </div>

        {loading ? (
          <div className="py-8 text-center text-agri-muted">Loading queue...</div>
        ) : requests.length === 0 ? (
          <EmptyState title="No testing cases in queue" description="New testing requests will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-agri-surface text-agri-muted uppercase text-[11px] font-semibold border-b border-agri-border">
                <tr>
                  <th className="py-3 px-4">Request ID</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Farmer Reference</th>
                  <th className="py-3 px-4">Crop Cycle</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-agri-border">
                {requests.map((r) => (
                  <tr key={r.id} className="hover:bg-agri-surface/40 transition-colors">
                    <td className="py-3 px-4 font-semibold text-agri-dark">{r.request_id}</td>
                    <td className="py-3 px-4 capitalize">{r.request_type.replace(/_/g, ' ')}</td>
                    <td className="py-3 px-4">{r.farmer_id}</td>
                    <td className="py-3 px-4">{r.crop_cycle_id}</td>
                    <td className="py-3 px-4"><StatusBadge status={r.status} /></td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/laboratory/requests`}
                        className="text-xs font-semibold text-agri-primary hover:underline"
                      >
                        Manage &rarr;
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

