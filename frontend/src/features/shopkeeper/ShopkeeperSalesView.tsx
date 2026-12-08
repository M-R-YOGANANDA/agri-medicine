import React, { useEffect, useState, useMemo } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import {
  Calculator,
  ShieldCheck,
  CheckCircle2,
  Search,
  UserCheck,
  AlertTriangle,
  PackageCheck,
} from 'lucide-react';

export const ShopkeeperSalesView: React.FC = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [farmerProfile, setFarmerProfile] = useState<any>(null);
  const [farmerLookupError, setFarmerLookupError] = useState('');
  const [farmerLookupLoading, setFarmerLookupLoading] = useState(false);

  const [cropName, setCropName] = useState('Paddy');

  const [form, setForm] = useState({
    farmer_id: '',
    product_id: '',
    product_category: 'bio_pesticide',
    crop_cycle_id: '',
    field_id: '',
    quantity: '',
    unit: 'litres',
    purchase_date: new Date().toISOString().split('T')[0],
    invoice_reference: '',
    batch_number: '',
  });

  const [validation, setValidation] = useState<any>(null);
  const [calculation, setCalculation] = useState<any>(null);
  const [valLoading, setValLoading] = useState(false);
  const [calcLoading, setCalcLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prodRes, invRes] = await Promise.all([
          api.get('/products?page_size=50'),
          api.get('/shopkeeper/inventory'),
        ]);
        const list = prodRes.data.data || [];
        setProducts(list);
        setInventory(invRes.data.data || []);
        if (list.length > 0) {
          setForm((prev) => ({
            ...prev,
            product_id: list[0].product_id,
            product_category: list[0].product_category,
          }));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const lookupFarmer = async () => {
    const id = form.farmer_id.trim();
    if (!id) return;
    setFarmerLookupLoading(true);
    setFarmerLookupError('');
    setFarmerProfile(null);
    try {
      const res = await api.get(`/shopkeeper/farmer-lookup/${encodeURIComponent(id)}`);
      setFarmerProfile(res.data);
      const firstCycle = res.data.crop_cycles?.[0];
      if (firstCycle) {
        setForm((prev) => ({
          ...prev,
          crop_cycle_id: firstCycle.crop_cycle_id,
          field_id: firstCycle.field_id || '',
        }));
        setCropName(firstCycle.crop_name || 'Paddy');
      }
    } catch (err: any) {
      setFarmerLookupError(err.response?.data?.error?.message || 'Farmer ID not found.');
    } finally {
      setFarmerLookupLoading(false);
    }
  };

  const handleSelectCropCycle = (cycleId: string) => {
    const found = farmerProfile?.crop_cycles?.find((c: any) => c.crop_cycle_id === cycleId);
    setForm((prev) => ({
      ...prev,
      crop_cycle_id: cycleId,
      field_id: found?.field_id || '',
    }));
    if (found?.crop_name) {
      setCropName(found.crop_name);
    }
  };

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

  const matchingStock = useMemo(
    () => inventory.filter((item) => item.product_id === form.product_id),
    [inventory, form.product_id]
  );

  const selectedCropInfo = useMemo(
    () => farmerProfile?.crop_cycles?.find((c: any) => c.crop_cycle_id === form.crop_cycle_id) || null,
    [farmerProfile, form.crop_cycle_id]
  );

  const validateIntendedUse = async () => {
    if (!form.product_id || !cropName.trim()) {
      alert('Select a product and specify target crop first.');
      return;
    }
    setValLoading(true);
    setValidation(null);
    try {
      const res = await api.post(
        `/products/validate-intended-use?product_id=${encodeURIComponent(form.product_id)}&crop_name=${encodeURIComponent(cropName.trim())}`
      );
      setValidation(res.data);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error validating intended use');
    } finally {
      setValLoading(false);
    }
  };

  const calculateRecommendedDosage = async () => {
    if (!form.product_id || !form.crop_cycle_id.trim()) {
      alert('Enter or select a Crop Cycle ID first.');
      return;
    }
    setCalcLoading(true);
    setCalculation(null);
    try {
      const res = await api.get(
        `/purchases/calculate-quantity?product_id=${encodeURIComponent(form.product_id)}&crop_cycle_id=${encodeURIComponent(form.crop_cycle_id.trim())}`
      );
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
    setSubmitError('');
    try {
      const res = await api.post('/purchases', {
        ...form,
        quantity: parseFloat(form.quantity),
      });
      setSuccessMsg(`Purchase recorded (${res.data.purchase_id}) — status: ${res.data.validation_status}.`);
      const invRes = await api.get('/shopkeeper/inventory');
      setInventory(invRes.data.data || []);
    } catch (err: any) {
      setSubmitError(err.response?.data?.error?.message || 'Error recording sale');
    }
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  const calcQty = calculation?.calculation?.calculated_quantity;
  const reqQty = form.quantity ? parseFloat(form.quantity) : null;
  const exceedsRecommended = calcQty != null && reqQty != null && Number.isFinite(reqQty) && reqQty > calcQty * 1.05;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Dashboard', to: '/shopkeeper/dashboard' },
          { label: 'Purchase Verification' },
        ]}
        title="Purchase Verification & Dispatch"
        description="Verify farmer eligibility, crop label authorization, active cultivated area requirement, and store stock before completing a sale."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Sale & Farmer Verification Form */}
        <div className="lg:col-span-7 saas-card p-6 space-y-5">
          <div>
            <h2 className="font-bold text-slate-900 text-base">Transaction Details</h2>
            <p className="text-xs text-slate-500 mt-0.5">Look up a verified farmer ID to auto-load approved crop cycles.</p>
          </div>

          {successMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
              <span>{successMsg}</span>
            </div>
          )}

          {submitError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{submitError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* Farmer Lookup Bar */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
              <label className="block font-semibold text-slate-700">Farmer ID *</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={form.farmer_id}
                    onChange={(e) => setForm({ ...form, farmer_id: e.target.value })}
                    placeholder="Enter Farmer ID (e.g. FMR-...)"
                    className="saas-input pl-9"
                  />
                </div>
                <button
                  type="button"
                  disabled={farmerLookupLoading || !form.farmer_id.trim()}
                  onClick={lookupFarmer}
                  className="saas-btn-secondary shrink-0"
                >
                  <UserCheck className="w-4 h-4 text-emerald-700" />
                  <span>{farmerLookupLoading ? 'Checking...' : 'Verify Farmer'}</span>
                </button>
              </div>

              {farmerLookupError && (
                <p className="text-red-600 font-medium">{farmerLookupError}</p>
              )}

              {farmerProfile && (
                <div className="p-3 rounded-xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-900">{farmerProfile.farmer_id}</span>
                    <span className="text-slate-500 ml-2">
                      {farmerProfile.village}, {farmerProfile.district}
                    </span>
                  </div>
                  <StatusBadge status={farmerProfile.verification_status} />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Crop Cycle *</label>
                {farmerProfile?.crop_cycles?.length > 0 ? (
                  <select
                    required
                    value={form.crop_cycle_id}
                    onChange={(e) => handleSelectCropCycle(e.target.value)}
                    className="saas-input"
                  >
                    {farmerProfile.crop_cycles.map((c: any) => (
                      <option key={c.crop_cycle_id} value={c.crop_cycle_id}>
                        {c.crop_name} ({c.current_active_area} {c.area_unit}) — {c.crop_cycle_id}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    value={form.crop_cycle_id}
                    onChange={(e) => setForm({ ...form, crop_cycle_id: e.target.value })}
                    placeholder="Enter Crop Cycle ID"
                    className="saas-input"
                  />
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Selected Product *</label>
                <select
                  required
                  value={form.product_id}
                  onChange={(e) => handleSelectProduct(e.target.value)}
                  className="saas-input"
                >
                  {products.map((p) => (
                    <option key={p.product_id} value={p.product_id}>
                      {p.product_name} ({p.product_category?.replace(/_/g, ' ')})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Requested Quantity *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  placeholder="2.5"
                  className="saas-input"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Unit</label>
                <select
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="saas-input"
                >
                  <option value="litres">Litres</option>
                  <option value="ml">Millilitres (ml)</option>
                  <option value="kg">Kilograms (kg)</option>
                  <option value="grams">Grams</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Batch Number</label>
                <input
                  type="text"
                  value={form.batch_number}
                  onChange={(e) => setForm({ ...form, batch_number: e.target.value })}
                  placeholder="Batch code"
                  className="saas-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Invoice Number</label>
                <input
                  type="text"
                  value={form.invoice_reference}
                  onChange={(e) => setForm({ ...form, invoice_reference: e.target.value })}
                  placeholder="e.g. INV-001"
                  className="saas-input"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Transaction Date *</label>
                <input
                  type="date"
                  required
                  value={form.purchase_date}
                  onChange={(e) => setForm({ ...form, purchase_date: e.target.value })}
                  className="saas-input"
                />
              </div>
            </div>

            <button type="submit" className="saas-btn-primary w-full py-3">
              Complete Sale &amp; Deduct Stock
            </button>
          </form>
        </div>

        {/* Right: Verification Helpers & Known Store Stock */}
        <div className="lg:col-span-5 space-y-5">
          {/* Active Area & Store Stock Panel */}
          <div className="saas-card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-emerald-700" />
              <h2 className="font-bold text-slate-900 text-sm">Area &amp; Store Stock Overview</h2>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-slate-500 block">Actual Cultivated Area</span>
                <span className="font-bold text-slate-900 text-sm mt-0.5 block">
                  {selectedCropInfo
                    ? `${selectedCropInfo.current_active_area} ${selectedCropInfo.area_unit}`
                    : 'Verify farmer first'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-slate-500 block">Store Stock Batches</span>
                <span className="font-bold text-emerald-800 text-sm mt-0.5 block">
                  {matchingStock.length > 0
                    ? `${matchingStock.reduce((s, i) => s + (Number(i.available_quantity) || 0), 0)} ${matchingStock[0].unit}`
                    : 'Not in batch list'}
                </span>
              </div>
            </div>
          </div>

          {/* Label Validation Panel */}
          <div className="saas-card p-5 space-y-3">
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>CIB&amp;RC Label Authorization Check</span>
            </h2>
            <p className="text-xs text-slate-500">
              Confirm the selected product is approved for the target crop before dispensing.
            </p>
            <input
              type="text"
              value={cropName}
              onChange={(e) => setCropName(e.target.value)}
              placeholder="Target crop (e.g. Paddy, Maize)"
              className="saas-input py-2 text-xs"
            />
            <button
              type="button"
              onClick={validateIntendedUse}
              disabled={valLoading}
              className="saas-btn-secondary w-full"
            >
              {valLoading ? 'Checking...' : 'Check Intended Crop'}
            </button>

            {validation && (
              <div
                className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                  validation.result === 'allowed'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : validation.result === 'warning'
                    ? 'bg-amber-50 border-amber-200 text-amber-950'
                    : 'bg-red-50 border-red-200 text-red-950'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="font-bold">Verification Result</span>
                  <StatusBadge status={validation.result} />
                </div>
                <p className="leading-relaxed">{validation.reason}</p>
              </div>
            )}
          </div>

          {/* Dosage Calculator Panel */}
          <div className="saas-card p-5 space-y-3">
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-emerald-700" />
              <span>Active Area Dosage Calculator</span>
            </h2>
            <p className="text-xs text-slate-500">
              Calculates safe purchase quantity based on approved cultivated acreage.
            </p>
            <button
              type="button"
              onClick={calculateRecommendedDosage}
              disabled={calcLoading}
              className="saas-btn-secondary w-full"
            >
              {calcLoading ? 'Calculating...' : 'Calculate Requirement'}
            </button>

            {calculation && calculation.calculation && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">Estimated Requirement</span>
                  <StatusBadge status={calculation.result} />
                </div>
                <p className="text-lg font-bold text-emerald-800">
                  {calculation.calculation.calculated_quantity} {calculation.calculation.rate_unit}
                </p>
                <p className="text-[11px] text-slate-600">
                  {calculation.calculation.area_used} {calculation.calculation.area_unit} &times; {calculation.calculation.label_rate} {calculation.calculation.rate_unit}
                </p>
                {exceedsRecommended && (
                  <div className="p-2 rounded-lg bg-amber-100 border border-amber-300 text-amber-900 font-semibold">
                    Entered sale quantity ({form.quantity}) exceeds the estimated area dosage ({calcQty}).
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
