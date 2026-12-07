import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { ShoppingBag, AlertTriangle, ShieldCheck } from 'lucide-react';

export const FarmerPurchasesView: React.FC = () => {
  const [purchases, setPurchases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPurchases = async () => {
      try {
        const res = await api.get('/purchases');
        setPurchases(res.data.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchPurchases();
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Chemical & Fertilizer Purchase Records"
        description="Dispensed inputs logged by authorized dealers. Purchases are strictly distinguished from actual field applications."
      />

      {loading ? (
        <div className="py-12 text-center text-agri-muted">Loading purchase registry...</div>
      ) : purchases.length === 0 ? (
        <EmptyState
          title="No purchases recorded"
          description="Transactions processed at authorized agro centers will appear here."
        />
      ) : (
        <div className="space-y-4">
          {purchases.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-agri-border gap-2">
                <div>
                  <span className="font-bold text-agri-dark text-base">{p.purchase_id}</span>
                  <span className="text-xs text-agri-muted ml-2">Invoice: {p.invoice_reference || 'N/A'}</span>
                </div>
                <StatusBadge status={p.validation_status} />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 text-xs text-agri-text">
                <div>
                  <span className="text-agri-muted block">Product</span>
                  <span className="font-bold">{p.product_id}</span>
                </div>
                <div>
                  <span className="text-agri-muted block">Quantity Purchased</span>
                  <span className="font-bold">{p.quantity} {p.unit}</span>
                </div>
                <div>
                  <span className="text-agri-muted block">Category</span>
                  <span className="capitalize font-semibold">{p.product_category?.replace(/_/g, ' ')}</span>
                </div>
                <div>
                  <span className="text-agri-muted block">Purchase Date</span>
                  <span>{p.purchase_date}</span>
                </div>
              </div>

              {p.warnings && p.warnings.length > 0 && (
                <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-xs text-amber-900 flex items-start space-x-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                  <div>
                    <span className="font-bold">Important Product Warnings: </span>
                    <span>{p.warnings.join('; ')}</span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

