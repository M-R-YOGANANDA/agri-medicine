import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { MapPin, Users, AlertTriangle, BookOpen, PlusCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export const StaffDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStaffData = async () => {
      try {
        const res = await api.get('/staff/dashboard');
        setData(res.data);
      } catch (err) {
        console.error('Error fetching staff dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStaffData();
  }, []);

  if (loading) {
    return <div className="py-12 text-center text-agri-muted">Loading field agronomist dashboard...</div>;
  }

  const stats = data?.stats;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agricultural Staff & Field Operations"
        description="Ground-truthing, GPS field verification, failure review & expert guidance"
        action={
          <Link
            to="/staff/inspections"
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-agri-primary text-white rounded-lg text-xs font-semibold hover:bg-agri-dark shadow-xs"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Record Field Inspection</span>
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Assigned Farmers" value={stats?.total_farmers || 0} subtitle="Growers in district" icon={Users} color="primary" />
        <StatCard title="Monitored Fields" value={stats?.total_fields || 0} subtitle="Active cultivation plots" icon={MapPin} color="info" />
        <StatCard title="Crop Failure Claims" value={stats?.pending_area_requests || 0} subtitle="Awaiting field verification" icon={AlertTriangle} color="warning" />
        <StatCard title="Completed Inspections" value={data?.recent_inspections?.length || 0} subtitle="Logged in registry" icon={BookOpen} color="primary" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Crop Failure Claims */}
        <div className="bg-white rounded-xl border border-agri-border p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-agri-dark text-base">Crop Failure Claims Awaiting Review</h3>
            <Link to="/staff/failure-reviews" className="text-xs font-semibold text-agri-primary hover:underline">
              Review Queue
            </Link>
          </div>

          {!data?.pending_area_changes || data.pending_area_changes.length === 0 ? (
            <EmptyState title="No pending failure claims" description="Reported partial or full crop losses will appear here." />
          ) : (
            <div className="space-y-3">
              {data.pending_area_changes.map((c: any) => (
                <div key={c.id} className="p-3 rounded-lg border border-agri-border bg-agri-surface/50 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-agri-text">{c.request_id} &bull; Farmer {c.farmer_id}</p>
                    <p className="text-xs text-agri-muted">
                      Claimed Loss: {c.reported_failed_area} {c.area_unit} &bull; Reason: {c.reason}
                    </p>
                  </div>
                  <StatusBadge status={c.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Inspections */}
        <div className="bg-white rounded-xl border border-agri-border p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-agri-dark text-base">Recent Field Inspections</h3>
            <Link to="/staff/inspections" className="text-xs font-semibold text-agri-primary hover:underline">
              All Inspections
            </Link>
          </div>

          {!data?.recent_inspections || data.recent_inspections.length === 0 ? (
            <EmptyState title="No inspection logs" description="Record observations, boundary checks and recommendations." />
          ) : (
            <div className="space-y-3">
              {data.recent_inspections.map((i: any) => (
                <div key={i.id} className="p-3 rounded-lg border border-agri-border bg-agri-surface/50 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-agri-text">{i.inspection_id} &bull; {i.inspection_date}</p>
                    <p className="text-xs text-agri-muted">{i.observations.slice(0, 70)}...</p>
                  </div>
                  <StatusBadge status={i.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

