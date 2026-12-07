import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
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
    return <div className="py-12 text-center text-agri-muted">Loading agricultural retail portal...</div>;
  }

  const shop = data?.shop;
  const stats = data?.stats;

  return (
    <div className="space-y-6">
      <PageHeader
        title={shop?.shop_name || 'Agro Retail Center'}
        description={`Registration: ${shop?.registration_reference || 'Authorized Center'} &bull; ${shop?.address || 'Market Center'}`}
        action={
          <div className="flex items-center space-x-3">
            <Link
              to="/shopkeeper/farmer-lookup"
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-white border border-agri-border text-agri-dark rounded-lg text-xs font-semibold hover:bg-agri-surface"
            >
              <Users className="w-4 h-4 text-agri-primary" />
              <span>Lookup Farmer</span>
            </Link>
            <Link
              to="/shopkeeper/sales"
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-agri-primary text-white rounded-lg text-xs font-semibold hover:bg-agri-dark shadow-xs"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Register Product Sale</span>
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard title="Inventory Items" value={stats?.total_inventory_items || 0} subtitle="Tracked batches" icon={Store} color="primary" />
        <StatCard title="Recent Sales" value={stats?.recent_sales_count || 0} subtitle="Logged transactions" icon={ShoppingBag} color="info" />
        <StatCard title="Low Stock Alerts" value={stats?.low_stock_count || 0} subtitle="Reorder required" icon={AlertTriangle} color="warning" />
      </div>

      {/* Grid: Sales History and Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Transactions */}
        <div className="bg-white rounded-xl border border-agri-border p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-agri-dark text-base">Recent Dispensed Chemicals & Inputs</h3>
            <Link to="/shopkeeper/sales" className="text-xs font-semibold text-agri-primary hover:underline">
              New Sale
            </Link>
          </div>

          {!data?.recent_sales || data.recent_sales.length === 0 ? (
            <EmptyState title="No sales registered" description="Dispensed products will appear here with verification logs." />
          ) : (
            <div className="space-y-3">
              {data.recent_sales.map((s: any) => (
                <div key={s.id} className="p-3 rounded-lg border border-agri-border bg-agri-surface/50 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-agri-text">{s.purchase_id} &bull; Farmer {s.farmer_id}</p>
                    <p className="text-xs text-agri-muted">
                      Product: {s.product_id} &bull; {s.quantity} {s.unit} &bull; {s.purchase_date}
                    </p>
                  </div>
                  <StatusBadge status={s.validation_status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Low Stock Items */}
        <div className="bg-white rounded-xl border border-agri-border p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-agri-dark text-base">Inventory & Batch Status</h3>
            <Link to="/shopkeeper/inventory" className="text-xs font-semibold text-agri-primary hover:underline">
              Manage Inventory
            </Link>
          </div>

          {!data?.low_stock_items || data.low_stock_items.length === 0 ? (
            <div className="p-6 text-center text-sm text-agri-muted flex flex-col items-center">
              <CheckCircle2 className="w-8 h-8 text-agri-primary mb-2" />
              <p className="font-semibold text-agri-dark">Inventory Levels Healthy</p>
              <p className="text-xs text-agri-muted mt-1">All verified pesticides and fertilizers are adequately stocked.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {data.low_stock_items.map((item: any) => (
                <div key={item.id} className="p-3 rounded-lg border border-amber-200 bg-amber-50/50 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-agri-dark">{item.product_id}</p>
                    <p className="text-xs text-amber-700">Batch: {item.batch_id} &bull; Only {item.available_quantity} {item.unit} remaining</p>
                  </div>
                  <span className="text-xs font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded">Low Stock</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

