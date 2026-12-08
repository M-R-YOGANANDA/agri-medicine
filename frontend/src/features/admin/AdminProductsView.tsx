import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { Package, Plus, Tag, Search, X } from 'lucide-react';

export const AdminProductsView: React.FC = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [showProductModal, setShowProductModal] = useState(false);
  const [showLabelModal, setShowLabelModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [productForm, setProductForm] = useState({
    product_name: '',
    product_category: 'pesticide',
    manufacturer: '',
    active_ingredients_text: '',
    formulation: '',
    registration_reference: '',
  });

  const [labelForm, setLabelForm] = useState({
    product_id: '',
    label_version: 'v1.0 (2026)',
    approved_crops_text: '',
    approved_pests_text: '',
    application_rate: '',
    rate_unit: 'ml/acre',
    application_method: 'Foliar Spray',
    mixing_instructions: '',
    pre_harvest_interval: '7',
    re_entry_interval: '24',
    restrictions_text: '',
    official_source: 'CIB&RC Approved Label',
    effective_date: new Date().toISOString().split('T')[0],
  });

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await api.get('/products?page_size=100');
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setProducts(list);
    } catch (err) {
      console.error('Failed to load products catalog', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const activeIngredients = productForm.active_ingredients_text
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await api.post('/products', {
        product_name: productForm.product_name,
        product_category: productForm.product_category,
        manufacturer: productForm.manufacturer,
        active_ingredients: activeIngredients,
        formulation: productForm.formulation || undefined,
        registration_reference: productForm.registration_reference || undefined,
      });

      setShowProductModal(false);
      setSuccessMsg(`Product "${productForm.product_name}" added to regulatory catalog.`);
      setProductForm({
        product_name: '',
        product_category: 'pesticide',
        manufacturer: '',
        active_ingredients_text: '',
        formulation: '',
        registration_reference: '',
      });
      await fetchProducts();
    } catch (err: any) {
      setFormError(err.response?.data?.detail || 'Failed to register agricultural product.');
    } finally {
      setSubmitting(false);
    }
  };

  const openLabelModalFor = (productId = '') => {
    setFormError('');
    setLabelForm((prev) => ({ ...prev, product_id: productId }));
    setShowLabelModal(true);
  };

  const handleCreateLabel = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const approvedCrops = labelForm.approved_crops_text
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (approvedCrops.length === 0) {
      setFormError('Enter at least one approved crop name.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/products/labels', {
        product_id: labelForm.product_id,
        label_version: labelForm.label_version,
        approved_crops: approvedCrops,
        approved_target_pests: labelForm.approved_pests_text
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        application_rate: labelForm.application_rate
          ? Number(labelForm.application_rate)
          : undefined,
        rate_unit: labelForm.rate_unit || undefined,
        application_method: labelForm.application_method || undefined,
        mixing_instructions: labelForm.mixing_instructions || undefined,
        pre_harvest_interval: labelForm.pre_harvest_interval
          ? Number(labelForm.pre_harvest_interval)
          : undefined,
        re_entry_interval: labelForm.re_entry_interval
          ? Number(labelForm.re_entry_interval)
          : undefined,
        restrictions: labelForm.restrictions_text
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        official_source: labelForm.official_source || undefined,
        effective_date: labelForm.effective_date || undefined,
      });

      setShowLabelModal(false);
      setSuccessMsg(`Official product label rules saved for ${labelForm.product_id}.`);
    } catch (err: any) {
      setFormError(err.response?.data?.detail || 'Failed to register CIB&RC product label.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchCat = categoryFilter === 'all' || p.product_category === categoryFilter;
    if (!matchCat) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      String(p.product_name || '').toLowerCase().includes(q) ||
      String(p.manufacturer || '').toLowerCase().includes(q) ||
      String(p.registration_reference || '').toLowerCase().includes(q) ||
      String(p.product_id || '').toLowerCase().includes(q)
    );
  });

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Administration', to: '/admin/dashboard' },
          { label: 'Products & CIB&RC Labels' },
        ]}
        title="Registered Chemicals & CIB&RC Labels"
        description="Maintain official pesticides, fertilizers, active ingredients, and approved crop-dosage labels."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => openLabelModalFor('')}
              className="saas-btn-secondary"
            >
              <Tag className="w-4 h-4 text-emerald-700" />
              Add Product Label
            </button>
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setShowProductModal(true);
              }}
              className="saas-btn-primary"
            >
              <Plus className="w-4 h-4" />
              Add Product
            </button>
          </div>
        }
      />

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm font-medium text-emerald-900">
          {successMsg}
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="saas-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'All Products' },
            { id: 'pesticide', label: 'Pesticide' },
            { id: 'fertilizer', label: 'Fertilizer' },
            { id: 'bio_pesticide', label: 'Bio-Pesticide' },
            { id: 'micronutrient', label: 'Micronutrient' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                categoryFilter === tab.id
                  ? 'bg-emerald-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search product, active, or CIB&RC ID..."
            className="saas-input pl-10"
          />
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products in catalog"
          description="Register approved pesticides, bio-pesticides, or fertilizers to attach dosage labels."
        />
      ) : (
        <div className="saas-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="saas-table-head">
                  <th className="py-3.5 px-5">Product &amp; ID</th>
                  <th className="py-3.5 px-5">Category &amp; Formulation</th>
                  <th className="py-3.5 px-5">Active Ingredients</th>
                  <th className="py-3.5 px-5">Manufacturer &amp; Reg Ref</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Label Rule</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredProducts.map((p) => {
                  const pid = p.product_id || p._id;
                  return (
                    <tr key={pid} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-slate-900">{p.product_name}</div>
                        <div className="text-[11px] font-mono text-slate-400">{pid}</div>
                      </td>
                      <td className="py-3.5 px-5 text-xs">
                        <span className="font-semibold text-slate-700 capitalize">
                          {String(p.product_category || '').replace(/_/g, ' ')}
                        </span>
                        {p.formulation && (
                          <div className="text-slate-500 mt-0.5">{p.formulation}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-600 max-w-xs">
                        {Array.isArray(p.active_ingredients) && p.active_ingredients.length > 0
                          ? p.active_ingredients.join(', ')
                          : '—'}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-600">
                        <div>{p.manufacturer}</div>
                        <div className="font-mono text-[11px] text-slate-400">
                          {p.registration_reference || 'Pending CIB&RC ref'}
                        </div>
                      </td>
                      <td className="py-3.5 px-5">
                        <StatusBadge status={p.verification_status || 'pending'} />
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => openLabelModalFor(pid)}
                          className="saas-btn-secondary py-1.5 px-3 text-xs"
                        >
                          <Tag className="w-3.5 h-3.5" />
                          Attach Label
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Product Modal */}
      {showProductModal && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Register Agricultural Input</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Add a formulated agrochemical or fertilizer to the approved database.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowProductModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateProduct} className="space-y-4 mt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Product Trade Name
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.product_name}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, product_name: e.target.value }))
                    }
                    placeholder="e.g., Chlorpyrifos 20% EC"
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Category
                  </label>
                  <select
                    value={productForm.product_category}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, product_category: e.target.value }))
                    }
                    className="saas-input"
                  >
                    <option value="pesticide">Pesticide</option>
                    <option value="fertilizer">Fertilizer</option>
                    <option value="bio_pesticide">Bio-Pesticide</option>
                    <option value="micronutrient">Micronutrient</option>
                    <option value="seed">Treated Seed</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Manufacturer
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.manufacturer}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, manufacturer: e.target.value }))
                    }
                    placeholder="e.g., Bharat Agro Chemicals"
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Formulation Type
                  </label>
                  <input
                    type="text"
                    value={productForm.formulation}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, formulation: e.target.value }))
                    }
                    placeholder="e.g., 20% EC / 50% WP"
                    className="saas-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Active Ingredients (comma-separated)
                </label>
                <input
                  type="text"
                  value={productForm.active_ingredients_text}
                  onChange={(e) =>
                    setProductForm((prev) => ({
                      ...prev,
                      active_ingredients_text: e.target.value,
                    }))
                  }
                  placeholder="e.g., Chlorpyrifos, Cypermethrin"
                  className="saas-input"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  CIB&amp;RC / FCO Registration Reference
                </label>
                <input
                  type="text"
                  value={productForm.registration_reference}
                  onChange={(e) =>
                    setProductForm((prev) => ({
                      ...prev,
                      registration_reference: e.target.value,
                    }))
                  }
                  placeholder="e.g., CIR-2145/2025(411)-CHL"
                  className="saas-input font-mono"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="saas-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="saas-btn-primary">
                  {submitting ? 'Saving Product...' : 'Register Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Attach Official Product Label Modal */}
      {showLabelModal && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Attach CIB&amp;RC Product Label</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Defines approved crops, legal dosage rate, pre-harvest interval, and mixing rules.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowLabelModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateLabel} className="space-y-4 mt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Target Product
                  </label>
                  <select
                    required
                    value={labelForm.product_id}
                    onChange={(e) =>
                      setLabelForm((prev) => ({ ...prev, product_id: e.target.value }))
                    }
                    className="saas-input"
                  >
                    <option value="">Select product...</option>
                    {products.map((p) => {
                      const pid = p.product_id || p._id;
                      return (
                        <option key={pid} value={pid}>
                          {p.product_name} ({pid})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Label Version
                  </label>
                  <input
                    type="text"
                    required
                    value={labelForm.label_version}
                    onChange={(e) =>
                      setLabelForm((prev) => ({ ...prev, label_version: e.target.value }))
                    }
                    className="saas-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Approved Crops (comma-separated)
                </label>
                <input
                  type="text"
                  required
                  value={labelForm.approved_crops_text}
                  onChange={(e) =>
                    setLabelForm((prev) => ({ ...prev, approved_crops_text: e.target.value }))
                  }
                  placeholder="e.g., Tomato, Cotton, Rice"
                  className="saas-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Application Rate
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={labelForm.application_rate}
                    onChange={(e) =>
                      setLabelForm((prev) => ({ ...prev, application_rate: e.target.value }))
                    }
                    placeholder="e.g., 400"
                    className="saas-input font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Rate Unit
                  </label>
                  <input
                    type="text"
                    value={labelForm.rate_unit}
                    onChange={(e) =>
                      setLabelForm((prev) => ({ ...prev, rate_unit: e.target.value }))
                    }
                    placeholder="ml/acre or g/ha"
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Method
                  </label>
                  <input
                    type="text"
                    value={labelForm.application_method}
                    onChange={(e) =>
                      setLabelForm((prev) => ({ ...prev, application_method: e.target.value }))
                    }
                    className="saas-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    PHI (Days)
                  </label>
                  <input
                    type="number"
                    value={labelForm.pre_harvest_interval}
                    onChange={(e) =>
                      setLabelForm((prev) => ({
                        ...prev,
                        pre_harvest_interval: e.target.value,
                      }))
                    }
                    className="saas-input font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    REI (Hours)
                  </label>
                  <input
                    type="number"
                    value={labelForm.re_entry_interval}
                    onChange={(e) =>
                      setLabelForm((prev) => ({
                        ...prev,
                        re_entry_interval: e.target.value,
                      }))
                    }
                    className="saas-input font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Effective Date
                  </label>
                  <input
                    type="date"
                    value={labelForm.effective_date}
                    onChange={(e) =>
                      setLabelForm((prev) => ({ ...prev, effective_date: e.target.value }))
                    }
                    className="saas-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Target Pests (comma-separated)
                </label>
                <input
                  type="text"
                  value={labelForm.approved_pests_text}
                  onChange={(e) =>
                    setLabelForm((prev) => ({ ...prev, approved_pests_text: e.target.value }))
                  }
                  placeholder="e.g., Bollworm, Aphids, Stem Borer"
                  className="saas-input"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Mixing &amp; Spray Instructions
                </label>
                <textarea
                  rows={2}
                  value={labelForm.mixing_instructions}
                  onChange={(e) =>
                    setLabelForm((prev) => ({ ...prev, mixing_instructions: e.target.value }))
                  }
                  placeholder="Dilution instructions, tank volume, wind guidance..."
                  className="saas-input"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowLabelModal(false)}
                  className="saas-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="saas-btn-primary">
                  {submitting ? 'Saving Label...' : 'Save Label Rules'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
