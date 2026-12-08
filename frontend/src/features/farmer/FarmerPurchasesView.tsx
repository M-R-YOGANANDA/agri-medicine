import React, { useEffect, useState, useMemo } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import {
  AlertTriangle,
  ShieldCheck,
  Calculator,
  PackageCheck,
  ShoppingBag,
  CheckCircle2,
} from 'lucide-react';

export const FarmerPurchasesView: React.FC = () => {
  const [purchases, setPurchases] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [crops, setCrops] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Interactive Purchase Verification state
  const [selectedCycleId, setSelectedCycleId] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [requestedQty, setRequestedQty] = useState('');
  const [calcResult, setCalcResult] = useState<any>(null);
  const [intendedResult, setIntendedResult] = useState<any>(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [purchRes, appsRes, cropsRes, prodsRes] = await Promise.all([
          api.get('/purchases?page_size=50'),
          api.get('/applications?page_size=50'),
          api.get('/crop-cycles'),
          api.get('/products?page_size=50'),
        ]);
        setPurchases(purchRes.data.data || []);
        setApplications(appsRes.data.data || []);
        const c = cropsRes.data.data || [];
        const p = prodsRes.data.data || [];
        setCrops(c);
        setProducts(p);
        if (c.length > 0) setSelectedCycleId(c[0].crop_cycle_id);
        if (p.length > 0) setSelectedProductId(p[0].product_id);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const selectedCrop = useMemo(
    () => crops.find((c) => c.crop_cycle_id === selectedCycleId) || null,
    [crops, selectedCycleId]
  );

  const selectedProduct = useMemo(
    () => products.find((p) => p.product_id === selectedProductId) || null,
    [products, selectedProductId]
  );

  const stockStats = useMemo(() => {
    const matchingPurchases = purchases.filter(
      (p) =>
        p.product_id === selectedProductId &&
        (!selectedCycleId || !p.crop_cycle_id || p.crop_cycle_id === selectedCycleId)
    );
    const matchingApps = applications.filter(
      (a) =>
        a.product_id === selectedProductId &&
        (!selectedCycleId || a.crop_cycle_id === selectedCycleId)
    );
    const units = Array.from(
      new Set([
        ...matchingPurchases.map((p) => (p.unit || '').toLowerCase()),
        ...matchingApps.map((a) => (a.quantity_unit || '').toLowerCase()),
      ].filter(Boolean))
    );
    const totalPurchased = matchingPurchases.reduce((s, p) => s + (Number(p.quantity) || 0), 0);
    const totalApplied = matchingApps.reduce((s, a) => s + (Number(a.actual_quantity) || 0), 0);
    return {
      purchaseCount: matchingPurchases.length,
      appCount: matchingApps.length,
      totalPurchased,
      totalApplied,
      remaining: Math.max(0, totalPurchased - totalApplied),
      unit: units[0] || '',
      mixedUnits: units.length > 1,
    };
  }, [purchases, applications, selectedProductId, selectedCycleId]);

  const runVerification = async () => {
    if (!selectedCycleId || !selectedProductId || !selectedCrop) return;
    setVerifying(true);
    setCalcResult(null);
    setIntendedResult(null);
    try {
      const [calcRes, valRes] = await Promise.all([
        api.get(
          `/purchases/calculate-quantity?product_id=${encodeURIComponent(selectedProductId)}&crop_cycle_id=${encodeURIComponent(selectedCycleId)}`
        ),
        api.post(
          `/products/validate-intended-use?product_id=${encodeURIComponent(selectedProductId)}&crop_name=${encodeURIComponent(selectedCrop.crop_name)}`
        ),
      ]);
      setCalcResult(calcRes.data);
      setIntendedResult(valRes.data);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Unable to verify product requirement.');
    } finally {
      setVerifying(false);
    }
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  const recommendedQtyNum = calcResult?.calculation?.calculated_quantity ?? null;
  const parsedRequested = requestedQty ? parseFloat(requestedQty) : null;
  const qtyComparison =
    recommendedQtyNum != null && parsedRequested != null && Number.isFinite(parsedRequested)
      ? parsedRequested + (!stockStats.mixedUnits ? stockStats.remaining : 0) > recommendedQtyNum * 1.05
        ? 'exceeds'
        : 'within'
      : null;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Overview', to: '/farmer/dashboard' },
          { label: 'Purchase Verification' },
        ]}
        title="Purchase Verification"
        description="Check authorized crop eligibility, calculate dosage from actual cultivated area, and review known remaining product stock before purchasing."
      />

      {/* Pre-Purchase Verification Calculator */}
      <div className="saas-card p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900">Check Purchase Requirement</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compares actual cultivated acreage against CIB&amp;RC label rates and recorded stock.
            </p>
          </div>
          <button
            type="button"
            disabled={verifying || !selectedCycleId || !selectedProductId}
            onClick={runVerification}
            className="saas-btn-primary shrink-0"
          >
            <Calculator className="w-4 h-4" />
            <span>{verifying ? 'Verifying...' : 'Run Purchase Check'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">Target Crop Cycle</label>
            <select
              value={selectedCycleId}
              onChange={(e) => {
                setSelectedCycleId(e.target.value);
                setCalcResult(null);
                setIntendedResult(null);
              }}
              className="saas-input py-2"
            >
              {crops.length === 0 && <option value="">No crops available</option>}
              {crops.map((c) => (
                <option key={c.crop_cycle_id} value={c.crop_cycle_id}>
                  {c.crop_name} ({c.current_active_area} {c.area_unit})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">Product to Purchase</label>
            <select
              value={selectedProductId}
              onChange={(e) => {
                setSelectedProductId(e.target.value);
                setCalcResult(null);
                setIntendedResult(null);
              }}
              className="saas-input py-2"
            >
              {products.length === 0 && <option value="">No products available</option>}
              {products.map((p) => (
                <option key={p.product_id} value={p.product_id}>
                  {p.product_name} ({p.product_category?.replace(/_/g, ' ')})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">
              Requested Quantity (Optional)
            </label>
            <input
              type="number"
              step="0.01"
              value={requestedQty}
              onChange={(e) => setRequestedQty(e.target.value)}
              placeholder="Compare quantity against label limit"
              className="saas-input py-2"
            />
          </div>
        </div>

        {/* Summary Cards from Real Records */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
              Actual Cultivated Area
            </span>
            <p className="text-xl font-bold text-slate-900 mt-1">
              {selectedCrop ? `${selectedCrop.current_active_area} ${selectedCrop.area_unit}` : '—'}
            </p>
            {selectedCrop && selectedCrop.failed_area > 0 && (
              <p className="text-[11px] text-amber-700 mt-1 font-medium">
                Reduced by {selectedCrop.failed_area} {selectedCrop.area_unit} crop loss
              </p>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
              Previous Purchases
            </span>
            <p className="text-xl font-bold text-slate-900 mt-1">
              {stockStats.mixedUnits
                ? `${stockStats.purchaseCount} orders`
                : `${stockStats.totalPurchased} ${stockStats.unit}`}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              For {selectedProduct?.product_name || 'selected product'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
              Recorded Applications
            </span>
            <p className="text-xl font-bold text-slate-900 mt-1">
              {stockStats.mixedUnits
                ? `${stockStats.appCount} logs`
                : `${stockStats.totalApplied} ${stockStats.unit}`}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Field sprays logged</p>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800 block">
              Known Remaining Stock
            </span>
            <p className="text-xl font-bold text-emerald-900 mt-1 flex items-center gap-1.5">
              <PackageCheck className="w-5 h-5 text-emerald-700 shrink-0" />
              <span>
                {stockStats.mixedUnits
                  ? 'Mixed units'
                  : `${stockStats.remaining.toFixed(2).replace(/\.00$/, '')} ${stockStats.unit}`}
              </span>
            </p>
            <p className="text-[11px] text-emerald-800/80 mt-1">Purchases minus applications</p>
          </div>
        </div>

        {/* Backend Verification Output */}
        {(intendedResult || calcResult) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
            {intendedResult && (
              <div
                className={`p-4 rounded-2xl border text-xs space-y-2 ${
                  intendedResult.result === 'allowed'
                    ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                    : intendedResult.result === 'warning'
                    ? 'bg-amber-50 border-amber-200 text-amber-950'
                    : 'bg-red-50 border-red-200 text-red-950'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Intended Use Check</span>
                  </span>
                  <StatusBadge status={intendedResult.result} />
                </div>
                <p className="leading-relaxed">{intendedResult.reason}</p>
              </div>
            )}

            {calcResult && (
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-900">Recommended Dosage Calculation</span>
                  <StatusBadge status={calcResult.result} />
                </div>
                {calcResult.calculation ? (
                  <div className="space-y-1">
                    <p className="text-lg font-bold text-emerald-800">
                      {calcResult.calculation.calculated_quantity} {calcResult.calculation.rate_unit}
                    </p>
                    <p className="text-slate-600">
                      Area ({calcResult.calculation.area_used} {calcResult.calculation.area_unit}) &times; Label Rate ({calcResult.calculation.label_rate} {calcResult.calculation.rate_unit})
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Source: {calcResult.calculation.source}
                    </p>
                    {qtyComparison === 'exceeds' && (
                      <div className="mt-2 p-2 rounded-lg bg-amber-100/80 border border-amber-300 text-amber-900 font-semibold flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>
                          Requested quantity plus existing remaining stock exceeds the estimated area requirement.
                        </span>
                      </div>
                    )}
                    {qtyComparison === 'within' && (
                      <div className="mt-2 p-2 rounded-lg bg-emerald-100/80 border border-emerald-300 text-emerald-900 font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Requested quantity is within the estimated crop area requirement.</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-slate-600">{calcResult.reason}</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Purchase Ledger Table */}
      <div className="saas-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-slate-900 text-sm">Recorded Purchase Ledger</h2>
            <p className="text-xs text-slate-500">Shopkeeper-recorded input purchases with verification statuses</p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
            {purchases.length}
          </span>
        </div>

        {purchases.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No purchases recorded"
              description="Verified input transactions logged by shopkeepers will appear here."
              icon={ShoppingBag}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="saas-table-head">
                <tr>
                  <th className="py-3.5 px-4">Purchase ID</th>
                  <th className="py-3.5 px-4">Product</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Quantity</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Verification</th>
                  <th className="py-3.5 px-4">Warnings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {purchases.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                      <div>{p.purchase_id}</div>
                      {p.invoice_reference && (
                        <div className="text-[11px] font-normal text-slate-500">Inv: {p.invoice_reference}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">{p.product_id}</td>
                    <td className="py-3.5 px-4 capitalize text-slate-600">{p.product_category?.replace(/_/g, ' ')}</td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">{p.quantity} {p.unit}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-600 whitespace-nowrap">{p.purchase_date}</td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={p.validation_status} />
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      {p.warnings && p.warnings.length > 0 ? (
                        <span className="inline-flex items-start gap-1 text-amber-800 font-medium">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                          <span>{p.warnings.join('; ')}</span>
                        </span>
                      ) : (
                        <span className="text-slate-400">None</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
