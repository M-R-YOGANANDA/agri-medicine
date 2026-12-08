import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import {
  MapPin,
  Sprout,
  FileCheck,
  CloudSun,
  FlaskConical,
  ClipboardList,
  Upload,
  ShoppingBag,
  Clock,
  ShieldCheck,
  Bell,
  ArrowRight,
  PackageCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface StockSummaryItem {
  productId: string;
  unit: string;
  purchased: number;
  applied: number;
  remaining: number;
  mixedUnits: boolean;
}

export const FarmerDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [cropCycles, setCropCycles] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [dashRes, cropsRes, purchRes, appsRes, notifRes] = await Promise.allSettled([
          api.get('/farmer/dashboard'),
          api.get('/crop-cycles'),
          api.get('/purchases?page_size=50'),
          api.get('/applications?page_size=50'),
          api.get('/notifications?page_size=4'),
        ]);
        if (dashRes.status === 'fulfilled') setData(dashRes.value.data);
        if (cropsRes.status === 'fulfilled') setCropCycles(cropsRes.value.data.data || []);
        if (purchRes.status === 'fulfilled') setPurchases(purchRes.value.data.data || []);
        if (appsRes.status === 'fulfilled') setApplications(appsRes.value.data.data || []);
        if (notifRes.status === 'fulfilled') setNotifications(notifRes.value.data.data || []);
      } catch (err) {
        console.error('Error loading farmer overview:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }

  const farmer = data?.farmer;
  const stats = data?.stats;
  const locationParts = [farmer?.village, farmer?.district, farmer?.state].filter(Boolean);

  // Derive known purchased vs applied balance strictly from logged records
  const productIds = Array.from(
    new Set([
      ...purchases.map((p) => p.product_id),
      ...applications.map((a) => a.product_id),
    ].filter(Boolean))
  );

  const stockBalances: StockSummaryItem[] = productIds.map((pid) => {
    const prodPurch = purchases.filter((p) => p.product_id === pid);
    const prodApps = applications.filter((a) => a.product_id === pid);
    const units = Array.from(
      new Set([
        ...prodPurch.map((p) => (p.unit || '').toLowerCase()),
        ...prodApps.map((a) => (a.quantity_unit || '').toLowerCase()),
      ].filter(Boolean))
    );
    const purchased = prodPurch.reduce((sum, p) => sum + (Number(p.quantity) || 0), 0);
    const applied = prodApps.reduce((sum, a) => sum + (Number(a.actual_quantity) || 0), 0);
    return {
      productId: pid,
      unit: units[0] || '',
      purchased,
      applied,
      remaining: Math.max(0, purchased - applied),
      mixedUnits: units.length > 1,
    };
  });

  const activeCrops = cropCycles.filter((c) => c.crop_status === 'active');

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'AgriSafe', to: '/' }, { label: 'Farmer Overview' }]}
        title={`Farmer Overview${farmer?.farmer_id ? ` · ${farmer.farmer_id}` : ''}`}
        description={
          locationParts.length > 0
            ? `${locationParts.join(', ')} — Crop safety, timing & verified inputs`
            : 'Manage fields, application timing, purchase checks, and harvest safety'
        }
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusBadge status={data?.verification_status || 'pending'} />
            <Link to="/farmer/applications" className="saas-btn-secondary">
              <Clock className="w-4 h-4 text-emerald-700" />
              <span>Application Timing</span>
            </Link>
            <Link to="/farmer/purchases" className="saas-btn-primary">
              <ShieldCheck className="w-4 h-4" />
              <span>Purchase Check</span>
            </Link>
          </div>
        }
      />

      {data?.verification_status !== 'approved' && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
          <div className="flex items-start space-x-3">
            <FileCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold">Land Verification Required</p>
              <p className="text-xs text-amber-800 mt-0.5">
                Upload your RTC / Pahani documents so officers can approve active cultivated field areas.
              </p>
            </div>
          </div>
          <Link
            to="/farmer/fields"
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold shrink-0 self-start sm:self-auto"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Land Document</span>
          </Link>
        </div>
      )}

      {/* Primary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Registered Fields"
          value={stats?.fields_count || 0}
          subtitle="Verified & pending parcels"
          icon={MapPin}
          color="primary"
        />
        <StatCard
          title="Active Crops"
          value={stats?.active_crops || 0}
          subtitle="Ongoing growing cycles"
          icon={Sprout}
          color="primary"
        />
        <StatCard
          title="Planned Treatments"
          value={data?.upcoming_plans?.length || 0}
          subtitle="Upcoming schedule items"
          icon={ClipboardList}
          color="info"
        />
        <StatCard
          title="Active Lab Cases"
          value={data?.lab_requests?.length || 0}
          subtitle={`${stats?.unread_notifications || 0} unread alerts`}
          icon={FlaskConical}
          color="warning"
        />
      </div>

      {/* Flagship Priority Modules: Application Timing & Remaining Input Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Application Timing & Weather Panel */}
        <div className="lg:col-span-7 saas-card p-6 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-800">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Application Timing &amp; Field Guidance</h2>
                  <p className="text-xs text-slate-500">
                    Schedule based on crop stage, product label rules, and pre-harvest waiting periods
                  </p>
                </div>
              </div>
              <Link
                to="/farmer/applications"
                className="text-xs font-semibold text-emerald-800 hover:underline inline-flex items-center gap-1 shrink-0"
              >
                <span>Open Timing</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 flex items-start gap-3 mb-4">
              <CloudSun className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-semibold text-slate-900">
                  {farmer?.district ? `Spray Window Checklist — ${farmer.district}` : 'Weather & Spray Guidance'}
                </p>
                <p className="text-slate-600 mt-0.5 leading-relaxed">
                  Spray during calm morning hours without rain forecast or strong wind. Confirm product label restrictions and Pre-Harvest Interval (PHI) before scheduling applications or harvest.
                </p>
              </div>
            </div>

            {data?.upcoming_plans && data.upcoming_plans.length > 0 ? (
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Next Scheduled Treatments
                </p>
                {data.upcoming_plans.slice(0, 3).map((plan: any) => (
                  <div
                    key={plan.id}
                    className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{plan.product_id}</p>
                      <p className="text-xs text-slate-500">
                        Planned {plan.planned_date} &bull; {plan.planned_quantity} {plan.quantity_unit} across {plan.planned_area} {plan.area_unit}
                      </p>
                    </div>
                    <StatusBadge status={plan.validation_status} />
                  </div>
                ))}
              </div>
            ) : activeCrops.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Active Crop Cycles Ready for Timing Review
                </p>
                {activeCrops.slice(0, 2).map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-900 text-sm">{c.crop_name}</span>
                      <span className="text-slate-500 ml-2">
                        Active Area: {c.current_active_area} {c.area_unit}
                      </span>
                    </div>
                    <StatusBadge status={c.crop_status} />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No scheduled applications"
                description="Review crop cycles and schedule compliant spray timings."
                action={
                  <Link to="/farmer/applications" className="saas-btn-secondary">
                    Review Application Timing
                  </Link>
                }
              />
            )}
          </div>
        </div>

        {/* Recorded Purchases vs Applications / Remaining Stock */}
        <div className="lg:col-span-5 saas-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-800">
                  <PackageCheck className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Recorded Input Balance</h2>
                  <p className="text-xs text-slate-500">Purchases vs logged field applications</p>
                </div>
              </div>
              <Link
                to="/farmer/purchases"
                className="text-xs font-semibold text-emerald-800 hover:underline inline-flex items-center gap-1 shrink-0"
              >
                <span>Verify</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {stockBalances.length === 0 ? (
              <EmptyState
                title="No product stock logs yet"
                description="Purchased inputs and recorded field applications will summarize known balance here."
                icon={ShoppingBag}
              />
            ) : (
              <div className="space-y-2.5">
                {stockBalances.slice(0, 4).map((item) => (
                  <div
                    key={item.productId}
                    className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 truncate">{item.productId}</span>
                      <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        {item.mixedUnits
                          ? 'Mixed units'
                          : `${item.remaining.toFixed(2).replace(/\.00$/, '')} ${item.unit} left`}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Purchased: {item.purchased} {item.mixedUnits ? '' : item.unit}</span>
                      <span>Applied: {item.applied} {item.mixedUnits ? '' : item.unit}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Purchases, Lab Reports & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="saas-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-900 text-sm">Recent Purchases</h2>
            <Link to="/farmer/purchases" className="text-xs font-semibold text-emerald-800 hover:underline">
              View All
            </Link>
          </div>
          {!data?.recent_purchases || data.recent_purchases.length === 0 ? (
            <EmptyState
              title="No purchases recorded"
              description="Shopkeeper-verified purchases appear here."
            />
          ) : (
            <div className="space-y-2.5">
              {data.recent_purchases.map((p: any) => (
                <div
                  key={p.id}
                  className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{p.product_id}</p>
                    <p className="text-xs text-slate-500">
                      {p.quantity} {p.unit} &bull; {p.purchase_date}
                    </p>
                  </div>
                  <StatusBadge status={p.validation_status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="saas-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-900 text-sm">Laboratory Status</h2>
            <Link to="/farmer/lab-requests" className="text-xs font-semibold text-emerald-800 hover:underline">
              Request Test
            </Link>
          </div>
          {!data?.lab_requests || data.lab_requests.length === 0 ? (
            <EmptyState
              title="No active lab requests"
              description="Residue, soil, or crop disease requests appear here."
            />
          ) : (
            <div className="space-y-2.5">
              {data.lab_requests.map((r: any) => (
                <div
                  key={r.id}
                  className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{r.request_id}</p>
                    <p className="text-xs text-slate-500 capitalize">{r.request_type.replace(/_/g, ' ')}</p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="saas-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-emerald-700" />
              <h2 className="font-bold text-slate-900 text-sm">Alerts &amp; Advisories</h2>
            </div>
            <Link to="/farmer/harvest" className="text-xs font-semibold text-emerald-800 hover:underline">
              Harvest Safety
            </Link>
          </div>
          {notifications.length === 0 ? (
            <EmptyState
              title="No recent notifications"
              description="Officer guidance, verification updates, and purchase warnings appear here."
            />
          ) : (
            <div className="space-y-2.5">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-3 rounded-xl border text-xs ${
                    n.read_at
                      ? 'border-slate-200/70 bg-white'
                      : 'border-emerald-200 bg-emerald-50/60'
                  }`}
                >
                  <p className="font-semibold text-slate-900">{n.title}</p>
                  <p className="text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
