import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Store, Plus, ShieldCheck } from 'lucide-react';

export const AdminProductsView: React.FC = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    product_name: '',
    product_category: 'pesticide',
    manufacturer: '',
    active_ingredients: 'Chlorantraniliprole 18.5% SC',
    registration_reference: 'CIBRC-REG-2024',
    formulation: 'Suspension Concentrate',
  });

  const fetchProducts = async () => {
    try {
      const res = await api.get('/products');
      setProducts(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/products', {
        ...form,
        active_ingredients: form.active_ingredients.split(',').map((s) => s.trim()),
      });
      alert('Product created in master registry!');
      setShowModal(false);
      fetchProducts();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error creating product');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Master Agricultural Chemical & Fertilizer Catalogue"
        description="Maintain verified chemical formulations, CIB&RC registrations, and approved crop use labels."
        action={
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-slate-800 text-white text-xs font-semibold rounded-lg hover:bg-slate-900 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Master Product</span>
          </button>
        }
      />

      <div className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs">
        {loading ? (
          <div className="py-8 text-center text-agri-muted">Loading catalogue...</div>
        ) : products.length === 0 ? (
          <EmptyState title="No products in catalogue" description="Add verified pesticides, fertilizers, or biopesticides." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-agri-surface text-agri-muted uppercase text-[11px] font-semibold border-b border-agri-border">
                <tr>
                  <th className="py-3 px-4">Product Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Manufacturer</th>
                  <th className="py-3 px-4">Active Ingredients</th>
                  <th className="py-3 px-4">CIB&RC Reference</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-agri-border">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-agri-surface/40">
                    <td className="py-3 px-4 font-bold text-agri-dark">{p.product_name}</td>
                    <td className="py-3 px-4 capitalize">{p.product_category?.replace(/_/g, ' ')}</td>
                    <td className="py-3 px-4 text-xs text-agri-muted">{p.manufacturer}</td>
                    <td className="py-3 px-4 text-xs font-mono">{p.active_ingredients?.join(', ')}</td>
                    <td className="py-3 px-4 text-xs font-mono">{p.registration_reference}</td>
                    <td className="py-3 px-4"><StatusBadge status={p.verification_status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-agri-border shadow-xl">
            <h3 className="text-base font-bold text-agri-dark mb-4">Add Master Product</h3>
            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-agri-text mb-1">Commercial Product Name *</label>
                <input
                  type="text"
                  required
                  value={form.product_name}
                  onChange={(e) => setForm({ ...form, product_name: e.target.value })}
                  placeholder="e.g. Coragen 18.5% SC"
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Product Category</label>
                  <select
                    value={form.product_category}
                    onChange={(e) => setForm({ ...form, product_category: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm capitalize"
                  >
                    <option value="pesticide">Pesticide</option>
                    <option value="bio_pesticide">Bio-Pesticide</option>
                    <option value="fertilizer">Fertilizer</option>
                    <option value="micronutrient">Micronutrient</option>
                    <option value="seed">Certified Seed</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Manufacturer *</label>
                  <input
                    type="text"
                    required
                    value={form.manufacturer}
                    onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
                    placeholder="e.g. FMC India"
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Active Ingredient(s) (comma separated)</label>
                <input
                  type="text"
                  value={form.active_ingredients}
                  onChange={(e) => setForm({ ...form, active_ingredients: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-agri-text mb-1">CIB&RC / FCO Ref</label>
                  <input
                    type="text"
                    value={form.registration_reference}
                    onChange={(e) => setForm({ ...form, registration_reference: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Formulation</label>
                  <input
                    type="text"
                    value={form.formulation}
                    onChange={(e) => setForm({ ...form, formulation: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
              </div>

              <div className="flex space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2 border border-agri-border rounded-lg text-agri-muted hover:bg-agri-surface font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-900 font-semibold"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

