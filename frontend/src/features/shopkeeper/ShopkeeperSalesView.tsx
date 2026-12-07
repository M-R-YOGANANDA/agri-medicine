import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ShoppingBag, Calculator, ShieldCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';

export const ShopkeeperSalesView: React.FC = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state
  const [form, setForm] = useState({
    farmer_id: 'FMR-DEMO-001',
    product_id: 'PRD-DEMO-001',
    product_category: 'bio_pesticide',
    crop_cycle_id: 'CRP-DEMO-001',
    field_id: '',
    quantity: '2.5',
    unit: 'litres',
    purchase_date: new Date().toISOString().split('T')[0],
    invoice_reference: 'INV-2026-001',
    batch_number: 'BATCH-NZ-2024-01',
  });

  // Validation & Calculation responses
  const [validation, setValidation] = useState<any>(null);
  const [calculation, setCalculation] = useState<any>(null);
  const [valLoading, setValLoading] = useState(false);
  const [calcLoading, setCalcLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const fetchData = async () => {
    try {
      const res = await api.get('/products');
      setProducts(res.data.data || []);
      if (res.data.data?.length > 0) {
        setForm((prev) => ({
          ...prev,
          product_id: res.data.data[0].product_id,
          product_category: res.data.data[0].product_category,
        }));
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

  const handleSelectProduct = (prodId: string) => {
    const p = products.find((item) => item.product_id === prodId);
    if (p) {
      setForm((prev) => ({
        ...prev,
        product_id: p.product_id,
        product_category: p.product_category,
      }));
    }
  };

  const validateIntendedUse = async () => {
    setValLoading(true);
    setValidation(null);
    try {
      const res = await api.post(`/products/validate-intended-use?product_id=${form.product_id}&crop_name=Paddy`);
      setValidation(res.data);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error validating intended use');
    } finally {
      setValLoading(false);
    }
  };

  const calculateRecommendedDosage = async () => {
    setCalcLoading(true);
    setCalculation(null);
    try {
      const res = await api.get(`/purchases/calculate-quantity?product_id=${form.product_id}&crop_cycle_id=${form.crop_cycle_id}`);
      setCalculation(res.data);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error calculating dosage');
    } finally {
      setCalcLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    try {
      const res = await api.post('/purchases', {
        ...form,
        quantity: parseFloat(form.quantity),
      });
      setSuccessMsg(`Sale logged successfully! Transaction ID: ${res.data.purchase_id}. Inventory updated.`);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error recording sale');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dispense Agrochemical & Intended Use Validation"
        description="Verify crop approvals on CIB&RC labels, calculate active area dosage guidance, and record dispensed inventory."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sale Form */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-agri-border p-6 shadow-xs">
          <h3 className="font-bold text-agri-dark text-base mb-4">Register Product Sale & Dispense</h3>

          {successMsg && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-agri-text mb-1">Target Farmer ID *</label>
                <input
                  type="text"
                  required
                  value={form.farmer_id}
                  onChange={(e) => setForm({ ...form, farmer_id: e.target.value })}
                  placeholder="e.g. FMR-DEMO-001"
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Target Crop Cycle ID *</label>
                <input
                  type="text"
                  required
                  value={form.crop_cycle_id}
                  onChange={(e) => setForm({ ...form, crop_cycle_id: e.target.value })}
                  placeholder="e.g. CRP-DEMO-001"
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-agri-text mb-1">Selected Product *</label>
              <select
                required
                value={form.product_id}
                onChange={(e) => handleSelectProduct(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
              >
                {products.map((p) => (
                  <option key={p.product_id} value={p.product_id}>
                    {p.product_name} ({p.product_category?.replace(/_/g, ' ')})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-agri-text mb-1">Quantity *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                />
              </div>
              <div>
                <label className="block font-semibold text-agri-text mb-1">Unit</label>
                <select
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                >
                  <option value="litres">Litres</option>
                  <option value="ml">Millilitres (ml)</option>
                  <option value="kg">Kilograms (kg)</option>
                  <option value="grams">Grams</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-agri-text mb-1">Batch / Lot Number</label>
                <input
                  type="text"
                  value={form.batch_number}
                  onChange={(e) => setForm({ ...form, batch_number: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-agri-text mb-1">Invoice / Receipt Ref</label>
                <input
                  type="text"
                  value={form.invoice_reference}
                  onChange={(e) => setForm({ ...form, invoice_reference: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                />
              </div>
              <div>
                <label className="block font-semibold text-agri-text mb-1">Transaction Date</label>
                <input
                  type="date"
                  required
                  value={form.purchase_date}
                  onChange={(e) => setForm({ ...form, purchase_date: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full py-2.5 bg-green-700 hover:bg-green-800 text-white font-semibold text-sm rounded-lg transition-colors shadow-xs"
              >
                Complete Sale & Deduct Inventory
              </button>
            </div>
          </form>
        </div>

        {/* Validation & Dosage Helper Tools */}
        <div className="space-y-4">
          {/* Label Validation Tool */}
          <div className="bg-white rounded-2xl border border-agri-border p-5 shadow-xs space-y-3">
            <h4 className="font-bold text-agri-dark text-sm flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4 text-agri-primary" />
              <span>CIB&RC Label Validation</span>
            </h4>
            <p className="text-xs text-agri-muted">
              Verify if the selected chemical is officially registered for the target crop.
            </p>
            <button
              type="button"
              onClick={validateIntendedUse}
              disabled={valLoading}
              className="w-full py-2 bg-agri-surface hover:bg-agri-bg border border-agri-border text-agri-primary font-semibold text-xs rounded-lg transition-colors"
            >
              {valLoading ? 'Validating...' : 'Validate Intended Use'}
            </button>

            {validation && (
              <div className={`p-3 rounded-xl border text-xs ${
                validation.result === 'allowed' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' :
                validation.result === 'warning' ? 'bg-amber-50 border-amber-200 text-amber-900' :
                'bg-red-50 border-red-200 text-red-900'
              }`}>
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold uppercase tracking-wider">{validation.result}</span>
                  <StatusBadge status={validation.result} />
                </div>
                <p>{validation.reason}</p>
              </div>
            )}
          </div>

          {/* Dosage Calculation Tool */}
          <div className="bg-white rounded-2xl border border-agri-border p-5 shadow-xs space-y-3">
            <h4 className="font-bold text-agri-dark text-sm flex items-center space-x-1.5">
              <Calculator className="w-4 h-4 text-agri-primary" />
              <span>Active Area Dosage Calculator</span>
            </h4>
            <p className="text-xs text-agri-muted">
              Calculates label dose guidance based on farmer's approved active cultivated area.
            </p>
            <button
              type="button"
              onClick={calculateRecommendedDosage}
              disabled={calcLoading}
              className="w-full py-2 bg-agri-surface hover:bg-agri-bg border border-agri-border text-agri-primary font-semibold text-xs rounded-lg transition-colors"
            >
              {calcLoading ? 'Calculating...' : 'Calculate Label Rate'}
            </button>

            {calculation && calculation.calculation && (
              <div className="p-3 rounded-xl bg-agri-surface border border-agri-border text-xs space-y-1 text-agri-text">
                <p className="font-bold text-agri-dark">Recommended Quantity:</p>
                <p className="text-base font-bold text-agri-primary">
                  {calculation.calculation.calculated_quantity} {calculation.calculation.rate_unit}
                </p>
                <p className="text-[11px] text-agri-muted">
                  Formula: {calculation.calculation.area_used} {calculation.calculation.area_unit} &times; {calculation.calculation.label_rate} {calculation.calculation.rate_unit}
                </p>
                <p className="text-[10px] text-agri-muted italic mt-1">Source: {calculation.calculation.source}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

