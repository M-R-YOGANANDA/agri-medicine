import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { Store, ShoppingBag, AlertTriangle, Users, PlusCircle, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export const ShopkeeperDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchShopData = async () => {
      try {
        const res = await api.get('/shopkeeper/dashboard');
        setData(res.data);
      } catch (err) {
        console.error('Error fetching shopkeeper dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchShopData();
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }

  const shop = data?.shop;
  const stats = data?.stats;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'AgriSafe', to: '/' }, { label: 'Shopkeeper Dashboard' }]}
        title={shop?.shop_name || 'Shopkeeper Overview'}
        description={`${shop?.registration_reference || 'Licensed Agricultural Retail'}${shop?.address ? ` · ${shop.address}` : ''}`}
        action={
          <div className="flex flex-wrap gap-2">
            <Link to="/shopkeeper/farmer-lookup" className="saas-btn-secondary">
              <Users className="w-4 h-4 text-emerald-700" />
              <span>Farmer Lookup</span>
            </Link>
            <Link to="/shopkeeper/sales" className="saas-btn-primary">
              <PlusCircle className="w-4 h-4" />
              <span>Verify &amp; Record Sale</span>
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Stock Items"
          value={stats?.total_inventory_items || 0}
          subtitle="Tracked chemical & fertilizer batches"
          icon={Store}
          color="primary"
        />
        <StatCard
          title="Recent Sales"
          value={stats?.recent_sales_count || 0}
          subtitle="Verified transactions"
          icon={ShoppingBag}
          color="info"
        />
        <StatCard
          title="Low Stock Alerts"
          value={stats?.low_stock_count || 0}
          subtitle="Batches at or below 10 units"
          icon={AlertTriangle}
          color="warning"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="saas-card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-sm">Recent Sales</h2>
            <Link to="/shopkeeper/sales" className="text-xs font-semibold text-emerald-800 hover:underline">
              New Verification &rarr;
            </Link>
          </div>

          {!data?.recent_sales || data.recent_sales.length === 0 ? (
            <div className="p-5">
              <EmptyState title="No sales recorded" description="Verified product sales appear here." />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recent_sales.map((s: any) => (
                <div key={s.id} className="px-6 py-3.5 flex items-center justify-between gap-2 hover:bg-slate-50/70">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {s.purchase_id} &bull; Farmer {s.farmer_id}
                    </p>
                    <p className="text-xs text-slate-500">
                      {s.product_id} &bull; {s.quantity} {s.unit} &bull; {s.purchase_date}
                    </p>
                  </div>
                  <StatusBadge status={s.validation_status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="saas-card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-sm">Inventory &amp; Stock Alerts</h2>
            <Link to="/shopkeeper/inventory" className="text-xs font-semibold text-emerald-800 hover:underline">
              Manage Stock &rarr;
            </Link>
          </div>

          {!data?.low_stock_items || data.low_stock_items.length === 0 ? (
            <div className="p-8 text-center flex flex-col items-center">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 mb-3">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <p className="font-semibold text-sm text-slate-900">Stock Levels Adequate</p>
              <p className="text-xs text-slate-500 mt-1">All tracked product batches are sufficiently stocked.</p>
            </div>
          ) : (
            <div className="p-5 space-y-2.5">
              {data.low_stock_items.map((item: any) => (
                <div key={item.id} className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/70 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{item.product_id}</p>
                    <p className="text-xs text-amber-800">
                      Batch {item.batch_id} &bull; {item.available_quantity} {item.unit} left
                    </p>
                  </div>
                  <StatusBadge status="low stock" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
