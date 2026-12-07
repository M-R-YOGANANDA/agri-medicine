import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { BookOpen, Plus, ShieldAlert } from 'lucide-react';

export const AdminStandardsView: React.FC = () => {
  const [standards, setStandards] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    authority: 'FSSAI',
    title: 'Maximum Residue Limit for Chlorantraniliprole in Rice',
    official_source: 'Food Safety and Standards (Contaminants, Toxins and Residues) Regulations',
    version: '2023 Amendment',
    effective_date: '2023-04-01',
    applicable_crop_or_commodity: 'Paddy',
    applicable_product_or_analyte: 'Chlorantraniliprole',
    rule_type: 'mrl',
    value: '0.5',
    unit: 'mg/kg (ppm)',
  });

  const fetchStandards = async () => {
    try {
      const res = await api.get('/standards');
      setStandards(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStandards();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/standards', {
        ...form,
        value: parseFloat(form.value),
      });
      alert('Agricultural regulatory standard recorded!');
      setShowModal(false);
      fetchStandards();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error creating standard');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Official Agricultural Standards & MRL Regulations"
        description="FSSAI Maximum Residue Limits, Pre-Harvest Intervals, and Organic Certification benchmarks. Never invented; grounded strictly in official gazette sources."
        action={
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-slate-800 text-white text-xs font-semibold rounded-lg hover:bg-slate-900 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Official Standard</span>
          </button>
        }
      />

      <div className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs">
        {loading ? (
          <div className="py-8 text-center text-agri-muted">Loading standard benchmarks...</div>
        ) : standards.length === 0 ? (
          <EmptyState title="No standards recorded" description="Add FSSAI MRL or CIB&RC PHI limits." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-agri-surface text-agri-muted uppercase text-[11px] font-semibold border-b border-agri-border">
                <tr>
                  <th className="py-3 px-4">Standard ID</th>
                  <th className="py-3 px-4">Authority</th>
                  <th className="py-3 px-4">Commodity / Crop</th>
                  <th className="py-3 px-4">Chemical Analyte</th>
                  <th className="py-3 px-4">Rule Type</th>
                  <th className="py-3 px-4">Threshold Value</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-agri-border">
                {standards.map((s) => (
                  <tr key={s.id} className="hover:bg-agri-surface/40">
                    <td className="py-3 px-4 font-bold text-agri-dark">{s.standard_id}</td>
                    <td className="py-3 px-4">{s.authority}</td>
                    <td className="py-3 px-4 font-semibold text-agri-text">{s.applicable_crop_or_commodity}</td>
                    <td className="py-3 px-4 font-mono text-xs">{s.applicable_product_or_analyte}</td>
                    <td className="py-3 px-4 uppercase text-xs font-bold text-agri-muted">{s.rule_type}</td>
                    <td className="py-3 px-4 font-bold text-agri-primary">{s.value} {s.unit}</td>
                    <td className="py-3 px-4"><StatusBadge status={s.verification_status} /></td>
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
            <h3 className="text-base font-bold text-agri-dark mb-4">Add Official Standard Specification</h3>
            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Authority *</label>
                  <input
                    type="text"
                    required
                    value={form.authority}
                    onChange={(e) => setForm({ ...form, authority: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Rule Type</label>
                  <select
                    value={form.rule_type}
                    onChange={(e) => setForm({ ...form, rule_type: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm uppercase font-semibold"
                  >
                    <option value="mrl">Maximum Residue Limit (MRL)</option>
                    <option value="phi">Pre-Harvest Interval (PHI)</option>
                    <option value="organic_requirement">Organic Compliance Rule</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Standard Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Crop / Commodity *</label>
                  <input
                    type="text"
                    required
                    value={form.applicable_crop_or_commodity}
                    onChange={(e) => setForm({ ...form, applicable_crop_or_commodity: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Chemical Analyte *</label>
                  <input
                    type="text"
                    required
                    value={form.applicable_product_or_analyte}
                    onChange={(e) => setForm({ ...form, applicable_product_or_analyte: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Limit Threshold Value *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={form.value}
                    onChange={(e) => setForm({ ...form, value: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Measurement Unit</label>
                  <input
                    type="text"
                    required
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Official Publication Gazette Source</label>
                <input
                  type="text"
                  required
                  value={form.official_source}
                  onChange={(e) => setForm({ ...form, official_source: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                />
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
                  Save Standard
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

