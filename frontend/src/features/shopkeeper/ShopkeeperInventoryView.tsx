import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { Plus, Store, X, ShieldAlert } from 'lucide-react';

export const ShopkeeperInventoryView: React.FC = () => {
  const [inventory, setInventory] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [formError, setFormError] = useState('');

  const [addForm, setAddForm] = useState({
    product_id: '',
    batch_id: '',
    available_quantity: '',
    unit: 'litres',
    expiry_date: '',
  });

  const fetchData = async () => {
    try {
      const [invRes, prodsRes] = await Promise.all([
        api.get('/shopkeeper/inventory'),
        api.get('/products?page_size=50'),
      ]);
      setInventory(invRes.data.data || []);
      const p = prodsRes.data.data || [];
      setProducts(p);
      if (p.length > 0) {
        setAddForm((prev) => ({ ...prev, product_id: prev.product_id || p[0].product_id }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddStock = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      await api.post('/shopkeeper/inventory', {
        ...addForm,
        available_quantity: parseFloat(addForm.available_quantity),
        expiry_date: addForm.expiry_date || undefined,
      });
      setShowAddModal(false);
      fetchData();
    } catch (err: any) {
      setFormError(err.response?.data?.error?.message || 'Error adding stock');
    }
  };

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    setFormError('');
    try {
      await api.patch(`/shopkeeper/inventory/${selectedItem.id}/adjust`, {
        adjustment_quantity: parseFloat(adjustQty),
        reason: adjustReason,
      });
      setSelectedItem(null);
      setAdjustQty('');
      setAdjustReason('');
      fetchData();
    } catch (err: any) {
      setFormError(err.response?.data?.error?.message || 'Error adjusting stock');
    }
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Dashboard', to: '/shopkeeper/dashboard' },
          { label: 'Inventory & Stock' },
        ]}
        title="Inventory & Stock"
        description="Track store product batches, expiry dates, and current quantities."
        action={
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setShowAddModal(true);
            }}
            className="saas-btn-primary"
          >
            <Plus className="w-4 h-4" />
            <span>Add Stock Batch</span>
          </button>
        }
      />

      <div className="saas-card overflow-hidden">
        {inventory.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No stock batches recorded"
              description="Add chemical or fertilizer product batches to track inventory."
              icon={Store}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="saas-table-head">
                <tr>
                  <th className="py-3.5 px-4">Product</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Batch ID</th>
                  <th className="py-3.5 px-4">Available</th>
                  <th className="py-3.5 px-4">Expiry</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inventory.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-bold text-slate-900">{item.product_name || item.product_id}</td>
                    <td className="py-3.5 px-4 capitalize text-xs text-slate-600">{item.product_category?.replace(/_/g, ' ')}</td>
                    <td className="py-3.5 px-4 text-xs font-mono text-slate-600">{item.batch_id}</td>
                    <td className="py-3.5 px-4 font-bold text-emerald-800">
                      {item.available_quantity} {item.unit}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">{item.expiry_date || 'N/A'}</td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setFormError('');
                          setSelectedItem(item);
                          setAdjustQty('');
                          setAdjustReason('');
                        }}
                        className="text-xs text-emerald-800 font-semibold hover:underline"
                      >
                        Adjust Stock
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedItem && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-base font-bold text-slate-900">Adjust Stock</h3>
              <button type="button" onClick={() => setSelectedItem(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              {selectedItem.product_name || selectedItem.product_id} &bull; Batch {selectedItem.batch_id} &bull; Current: {selectedItem.available_quantity} {selectedItem.unit}
            </p>
            {formError && (
              <div className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            <form onSubmit={handleAdjust} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Adjustment (+ to add, - to subtract) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  placeholder="e.g. 10 or -5"
                  className="saas-input"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reason *</label>
                <input
                  type="text"
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="e.g. Supplier delivery restock"
                  className="saas-input"
                />
              </div>

              <div className="flex gap-2.5 pt-3">
                <button type="button" onClick={() => setSelectedItem(null)} className="saas-btn-secondary flex-1">
                  Cancel
                </button>
                <button type="submit" className="saas-btn-primary flex-1">
                  Save Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Add Stock Batch</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            {formError && (
              <div className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            <form onSubmit={handleAddStock} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Product *</label>
                <select
                  required
                  value={addForm.product_id}
                  onChange={(e) => setAddForm({ ...addForm, product_id: e.target.value })}
                  className="saas-input"
                >
                  {products.map((p) => (
                    <option key={p.product_id} value={p.product_id}>
                      {p.product_name} ({p.product_category?.replace(/_/g, ' ')})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Batch Number *</label>
                  <input
                    type="text"
                    required
                    value={addForm.batch_id}
                    onChange={(e) => setAddForm({ ...addForm, batch_id: e.target.value })}
                    placeholder="BATCH-01"
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={addForm.expiry_date}
                    onChange={(e) => setAddForm({ ...addForm, expiry_date: e.target.value })}
                    className="saas-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quantity *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={addForm.available_quantity}
                    onChange={(e) => setAddForm({ ...addForm, available_quantity: e.target.value })}
                    placeholder="50"
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit</label>
                  <select
                    value={addForm.unit}
                    onChange={(e) => setAddForm({ ...addForm, unit: e.target.value })}
                    className="saas-input"
                  >
                    <option value="litres">Litres</option>
                    <option value="ml">Millilitres (ml)</option>
                    <option value="kg">Kilograms (kg)</option>
                    <option value="grams">Grams</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2.5 pt-3">
                <button type="button" onClick={() => setShowAddModal(false)} className="saas-btn-secondary flex-1">
                  Cancel
                </button>
                <button type="submit" className="saas-btn-primary flex-1">
                  Save Batch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
