import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { BookOpen, Plus, Search, X } from 'lucide-react';

export const AdminStandardsView: React.FC = () => {
  const [standards, setStandards] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [ruleFilter, setRuleFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [formData, setFormData] = useState({
    authority: 'FSSAI',
    title: '',
    official_source: 'FSSAI MRL Notification 2026',
    version: '2026.1',
    effective_date: new Date().toISOString().split('T')[0],
    applicable_crop_or_commodity: '',
    applicable_product_or_analyte: '',
    rule_type: 'mrl',
    value: '',
    unit: 'mg/kg',
  });

  const fetchStandards = async () => {
    setLoading(true);
    try {
      const res = await api.get('/standards?page_size=100');
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setStandards(list);
    } catch (err) {
      console.error('Failed to fetch agricultural standards', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStandards();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const numValue = Number(formData.value);
    if (Number.isNaN(numValue)) {
      setFormError('Standard threshold value must be numeric.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/standards', {
        ...formData,
        value: numValue,
      });
      setShowModal(false);
      setFormData({
        authority: 'FSSAI',
        title: '',
        official_source: 'FSSAI MRL Notification 2026',
        version: '2026.1',
        effective_date: new Date().toISOString().split('T')[0],
        applicable_crop_or_commodity: '',
        applicable_product_or_analyte: '',
        rule_type: 'mrl',
        value: '',
        unit: 'mg/kg',
      });
      await fetchStandards();
    } catch (err: any) {
      setFormError(err.response?.data?.detail || 'Failed to publish standard rule.');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = standards.filter((s) => {
    const matchRule = ruleFilter === 'all' || s.rule_type === ruleFilter;
    if (!matchRule) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      String(s.title || '').toLowerCase().includes(q) ||
      String(s.authority || '').toLowerCase().includes(q) ||
      String(s.applicable_crop_or_commodity || '').toLowerCase().includes(q) ||
      String(s.applicable_product_or_analyte || '').toLowerCase().includes(q)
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
          { label: 'FSSAI & MRL Standards' },
        ]}
        title="Regulatory Limits & Residue Standards"
        description="Maintain official FSSAI Maximum Residue Limits (MRLs), CIB&RC pre-harvest wait windows, and safety benchmarks."
        action={
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setShowModal(true);
            }}
            className="saas-btn-primary"
          >
            <Plus className="w-4 h-4" />
            Add Standard Rule
          </button>
        }
      />

      <div className="saas-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'All Rules' },
            { id: 'mrl', label: 'MRL Limits' },
            { id: 'phi', label: 'Pre-Harvest (PHI)' },
            { id: 'organic_requirement', label: 'Organic Spec' },
            { id: 'fertilizer_spec', label: 'Fertilizer Spec' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRuleFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                ruleFilter === tab.id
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
            placeholder="Search crop, analyte, or authority..."
            className="saas-input pl-10"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No regulatory standards match"
          description="Publish official MRL thresholds or PHI compliance rules for automated lab verification."
        />
      ) : (
        <div className="saas-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="saas-table-head">
                  <th className="py-3.5 px-5">Authority &amp; Rule</th>
                  <th className="py-3.5 px-5">Rule Type</th>
                  <th className="py-3.5 px-5">Crop / Commodity</th>
                  <th className="py-3.5 px-5">Analyte / Active</th>
                  <th className="py-3.5 px-5">Permitted Threshold</th>
                  <th className="py-3.5 px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((std) => (
                  <tr key={std.standard_id || std._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <div className="font-semibold text-slate-900">{std.title}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {std.authority} • v{std.version} ({std.effective_date})
                      </div>
                    </td>
                    <td className="py-3.5 px-5">
                      <span className="inline-flex px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-mono font-semibold uppercase">
                        {std.rule_type}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 font-medium text-slate-800">
                      {std.applicable_crop_or_commodity}
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-600">
                      {std.applicable_product_or_analyte}
                    </td>
                    <td className="py-3.5 px-5 font-mono font-bold text-emerald-800 whitespace-nowrap">
                      {std.value} {std.unit}
                    </td>
                    <td className="py-3.5 px-5">
                      <StatusBadge status={std.verification_status || 'verified'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Standard Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Publish Standard Rule</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Defines benchmark MRL, PHI, or purity tolerances.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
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

            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Regulatory Authority
                  </label>
                  <select
                    value={formData.authority}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, authority: e.target.value }))
                    }
                    className="saas-input"
                  >
                    <option value="FSSAI">FSSAI</option>
                    <option value="CIB&RC">CIB&amp;RC</option>
                    <option value="Codex">Codex Alimentarius</option>
                    <option value="FCO">Fertilizer Control Order (FCO)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Rule Category
                  </label>
                  <select
                    value={formData.rule_type}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, rule_type: e.target.value }))
                    }
                    className="saas-input"
                  >
                    <option value="mrl">Maximum Residue Limit (MRL)</option>
                    <option value="phi">Pre-Harvest Interval (PHI)</option>
                    <option value="organic_requirement">Organic Requirement</option>
                    <option value="fertilizer_spec">Fertilizer Spec</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Rule Title
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g., Chlorpyrifos Maximum Residue Limit in Tomato"
                  className="saas-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Crop / Commodity
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.applicable_crop_or_commodity}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        applicable_crop_or_commodity: e.target.value,
                      }))
                    }
                    placeholder="e.g., Tomato"
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Active Ingredient / Analyte
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.applicable_product_or_analyte}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        applicable_product_or_analyte: e.target.value,
                      }))
                    }
                    placeholder="e.g., Chlorpyrifos"
                    className="saas-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Limit Value
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={formData.value}
                    onChange={(e) => setFormData((prev) => ({ ...prev, value: e.target.value }))}
                    placeholder="0.5"
                    className="saas-input font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Unit
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.unit}
                    onChange={(e) => setFormData((prev) => ({ ...prev, unit: e.target.value }))}
                    placeholder="mg/kg or days"
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Effective Date
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.effective_date}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, effective_date: e.target.value }))
                    }
                    className="saas-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Official Source Document
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.official_source}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, official_source: e.target.value }))
                    }
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Standard Version
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.version}
                    onChange={(e) => setFormData((prev) => ({ ...prev, version: e.target.value }))}
                    className="saas-input"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="saas-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="saas-btn-primary">
                  {submitting ? 'Publishing...' : 'Publish Standard'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
