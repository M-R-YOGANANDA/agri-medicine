import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { Store, Plus, Sliders } from 'lucide-react';

export const ShopkeeperInventoryView: React.FC = () => {
  const [inventory, setInventory] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustReason, setAdjustReason] = useState('Stock delivery restock');

  const [addForm, setAddForm] = useState({
    product_id: '',
    batch_id: '',
    available_quantity: '',
    unit: 'litres',
    expiry_date: '2026-12-31',
  });

  const fetchData = async () => {
    try {
      const [invRes, prodsRes] = await Promise.all([
        api.get('/shopkeeper/inventory'),
        api.get('/products'),
      ]);
      setInventory(invRes.data.data || []);
      const p = prodsRes.data.data || [];
      setProducts(p);
      if (p.length > 0) {
        setAddForm((prev) => ({ ...prev, product_id: p[0].product_id }));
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
    try {
      await api.post('/shopkeeper/inventory', {
        ...addForm,
        available_quantity: parseFloat(addForm.available_quantity),
      });
      alert('Stock batch added to inventory!');
      setShowAddModal(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error adding inventory');
    }
  };

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    try {
      await api.patch(`/shopkeeper/inventory/${selectedItem.id}/adjust`, {
        adjustment_quantity: parseFloat(adjustQty),
        reason: adjustReason,
      });
      alert('Stock quantity adjusted successfully!');
      setSelectedItem(null);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error adjusting stock');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Retail Store Inventory & Batch Management"
        description="Maintain traceable batch numbers, expiration dates, and physical chemical stock balances."
        action={
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-green-700 text-white text-xs font-semibold rounded-lg hover:bg-green-800 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Stock Batch</span>
          </button>
        }
      />

      <div className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs">
        {loading ? (
          <div className="py-8 text-center text-agri-muted">Loading retail stock...</div>
        ) : inventory.length === 0 ? (
          <EmptyState title="Inventory is empty" description="Add chemical product batches to begin recording retail sales." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-agri-surface text-agri-muted uppercase text-[11px] font-semibold border-b border-agri-border">
                <tr>
                  <th className="py-3 px-4">Product Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Batch Number</th>
                  <th className="py-3 px-4">Available Quantity</th>
                  <th className="py-3 px-4">Expiry Date</th>
                  <th className="py-3 px-4 text-right">Adjustment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-agri-border">
                {inventory.map((item) => (
                  <tr key={item.id} className="hover:bg-agri-surface/40">
                    <td className="py-3 px-4 font-bold text-agri-dark">{item.product_name || item.product_id}</td>
                    <td className="py-3 px-4 capitalize text-xs">{item.product_category?.replace(/_/g, ' ')}</td>
                    <td className="py-3 px-4 text-xs font-mono">{item.batch_id}</td>
                    <td className="py-3 px-4 font-bold text-agri-primary">
                      {item.available_quantity} {item.unit}
                    </td>
                    <td className="py-3 px-4 text-xs text-agri-muted">{item.expiry_date || 'N/A'}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedItem(item);
                          setAdjustQty('10');
                        }}
                        className="text-xs text-green-700 font-semibold hover:underline"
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

      {/* Adjust Modal */}
      {selectedItem && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-agri-border shadow-xl">
            <h3 className="text-base font-bold text-agri-dark mb-1">Adjust Stock Balance</h3>
            <p className="text-xs text-agri-muted mb-4">
              {selectedItem.product_name} &bull; Batch: {selectedItem.batch_id} &bull; Current: {selectedItem.available_quantity} {selectedItem.unit}
            </p>

            <form onSubmit={handleAdjust} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-agri-text mb-1">Quantity Adjustment (+ to add, - to subtract) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  placeholder="e.g. 10 or -5"
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Audit Justification *</label>
                <input
                  type="text"
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="e.g. Delivery replenishment from distributor"
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                />
              </div>

              <div className="flex space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="flex-1 py-2 border border-agri-border rounded-lg text-agri-muted hover:bg-agri-surface font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-green-700 text-white rounded-lg hover:bg-green-800 font-semibold"
                >
                  Save Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Stock Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-agri-border shadow-xl">
            <h3 className="text-base font-bold text-agri-dark mb-4">Receive New Product Batch</h3>
            <form onSubmit={handleAddStock} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-agri-text mb-1">Select Master Product *</label>
                <select
                  required
                  value={addForm.product_id}
                  onChange={(e) => setAddForm({ ...addForm, product_id: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                >
                  {products.map((p) => (
                    <option key={p.product_id} value={p.product_id}>
                      {p.product_name} ({p.product_category})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Batch / Lot Number *</label>
                  <input
                    type="text"
                    required
                    value={addForm.batch_id}
                    onChange={(e) => setAddForm({ ...addForm, batch_id: e.target.value })}
                    placeholder="e.g. BATCH-2024-01"
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Expiration Date</label>
                  <input
                    type="date"
                    value={addForm.expiry_date}
                    onChange={(e) => setAddForm({ ...addForm, expiry_date: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Received Quantity *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={addForm.available_quantity}
                    onChange={(e) => setAddForm({ ...addForm, available_quantity: e.target.value })}
                    placeholder="50"
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Unit</label>
                  <select
                    value={addForm.unit}
                    onChange={(e) => setAddForm({ ...addForm, unit: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  >
                    <option value="litres">Litres</option>
                    <option value="ml">Millilitres (ml)</option>
                    <option value="kg">Kilograms (kg)</option>
                    <option value="grams">Grams</option>
                  </select>
                </div>
              </div>

              <div className="flex space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2 border border-agri-border rounded-lg text-agri-muted hover:bg-agri-surface font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-green-700 text-white rounded-lg hover:bg-green-800 font-semibold"
                >
                  Receive Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

