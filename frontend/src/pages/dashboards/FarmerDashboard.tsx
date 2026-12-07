import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  MapPin,
  Sprout,
  FileCheck,
  AlertTriangle,
  CloudSun,
  FlaskConical,
  ShoppingBag,
  Upload,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const FarmerDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get('/farmer/dashboard');
        setData(res.data);
      } catch (err) {
        console.error('Error fetching farmer dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="py-12 flex justify-center items-center">
        <div className="w-8 h-8 border-4 border-agri-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const farmer = data?.farmer;
  const stats = data?.stats;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${farmer?.farmer_id || 'Farmer'}`}
        description={`Village: ${farmer?.village || 'Shivalli'}, District: ${farmer?.district || 'Mandya'}`}
        action={
          <div className="flex items-center space-x-2">
            <span className="text-xs text-agri-muted font-medium">Verification Status:</span>
            <StatusBadge status={data?.verification_status || 'pending'} />
          </div>
        }
      />

      {/* Verification Notice banner if pending */}
      {data?.verification_status !== 'approved' && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center space-x-3">
            <FileCheck className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <p className="text-sm font-semibold">Verification In Progress</p>
              <p className="text-xs text-amber-700">Please ensure all required land RTC documents are submitted for review.</p>
            </div>
          </div>
          <Link
            to="/farmer/fields"
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-amber-600 text-white rounded-lg text-xs font-semibold hover:bg-amber-700 self-start sm:self-auto shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Documents</span>
          </Link>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Registered Fields"
          value={stats?.fields_count || 0}
          subtitle="Total land parcels registered"
          icon={MapPin}
          color="primary"
        />
        <StatCard
          title="Active Crop Cycles"
          value={stats?.active_crops || 0}
          subtitle="Under current cultivation"
          icon={Sprout}
          color="primary"
        />
        <StatCard
          title="Upcoming Applications"
          value={data?.upcoming_plans?.length || 0}
          subtitle="Scheduled treatments"
          icon={ShoppingBag}
          color="info"
        />
        <StatCard
          title="Active Lab Cases"
          value={data?.lab_requests?.length || 0}
          subtitle="Residue & health testing"
          icon={FlaskConical}
          color="warning"
        />
      </div>

      {/* Weather Advisory Card */}
      <div className="bg-white rounded-xl border border-agri-border p-5 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <CloudSun className="w-5 h-5 text-amber-500" />
            <h3 className="text-base font-bold text-agri-dark">Weather-Aware Application Guidance</h3>
          </div>
          <span className="text-[11px] bg-emerald-50 text-agri-primary border border-emerald-200 px-2 py-0.5 rounded-full font-medium">
            Live Field Advisory
          </span>
        </div>
        <div className="p-3.5 bg-agri-surface rounded-lg border border-agri-border text-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="font-semibold text-agri-text">Mandya District: 28.5&deg;C, Humidity 65%, Wind 12 km/h</p>
            <p className="text-xs text-agri-muted mt-0.5">
              Conditions are favorable for early morning foliar application. No high wind or heavy rain forecast in next 24 hours.
            </p>
          </div>
          <Link
            to="/farmer/applications"
            className="text-xs font-semibold text-agri-primary hover:underline shrink-0"
          >
            View Treatment Calendar &rarr;
          </Link>
        </div>
      </div>

      {/* Grid: Recent Purchases & Lab Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Purchases */}
        <div className="bg-white rounded-xl border border-agri-border p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-agri-dark text-base">Recent Product Purchases</h3>
            <Link to="/farmer/purchases" className="text-xs font-semibold text-agri-primary hover:underline">
              View All
            </Link>
          </div>

          {!data?.recent_purchases || data.recent_purchases.length === 0 ? (
            <EmptyState
              title="No recent purchases"
              description="Purchases recorded by authorized shops will appear here."
            />
          ) : (
            <div className="space-y-3">
              {data.recent_purchases.map((p: any) => (
                <div key={p.id} className="p-3 rounded-lg border border-agri-border bg-agri-surface/50 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-agri-text">{p.product_id}</p>
                    <p className="text-xs text-agri-muted">{p.quantity} {p.unit} &bull; Purchased {p.purchase_date}</p>
                  </div>
                  <StatusBadge status={p.validation_status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Laboratory Status */}
        <div className="bg-white rounded-xl border border-agri-border p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-agri-dark text-base">Laboratory Testing Status</h3>
            <Link to="/farmer/lab-requests" className="text-xs font-semibold text-agri-primary hover:underline">
              New Test Request
            </Link>
          </div>

          {!data?.lab_requests || data.lab_requests.length === 0 ? (
            <EmptyState
              title="No active lab requests"
              description="Request pesticide residue, soil or disease tests with certified laboratories."
            />
          ) : (
            <div className="space-y-3">
              {data.lab_requests.map((r: any) => (
                <div key={r.id} className="p-3 rounded-lg border border-agri-border bg-agri-surface/50 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-agri-text">{r.request_id}</p>
                    <p className="text-xs text-agri-muted capitalize">{r.request_type.replace(/_/g, ' ')}</p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

