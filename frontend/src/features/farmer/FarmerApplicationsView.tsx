import React, { useEffect, useState, useMemo } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import {
  Plus,
  Calendar,
  Sprout,
  Clock,
  ShieldAlert,
  CloudSun,
  CheckCircle2,
  AlertTriangle,
  FileText,
  X,
} from 'lucide-react';

export const FarmerApplicationsView: React.FC = () => {
  const [plans, setPlans] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [crops, setCrops] = useState<any[]>([]);
  const [fields, setFields] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [productDetail, setProductDetail] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [selectedCycleId, setSelectedCycleId] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');

  const [loading, setLoading] = useState(true);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [formError, setFormError] = useState('');

  const [planForm, setPlanForm] = useState({
    crop_cycle_id: '',
    field_id: '',
    product_id: '',
    planned_area: '',
    area_unit: 'acres',
    planned_quantity: '',
    quantity_unit: 'litres',
    planned_date: new Date().toISOString().split('T')[0],
  });

  const [appForm, setAppForm] = useState({
    crop_cycle_id: '',
    field_id: '',
    product_id: '',
    actual_application_date: new Date().toISOString().split('T')[0],
    actual_treated_area: '',
    area_unit: 'acres',
    actual_quantity: '',
    quantity_unit: 'litres',
    application_method: 'Foliar Spray',
  });

  const fetchData = async () => {
    try {
      const [plansRes, appsRes, cropsRes, fieldsRes, prodsRes] = await Promise.all([
        api.get('/application-plans'),
        api.get('/applications'),
        api.get('/crop-cycles'),
        api.get('/fields'),
        api.get('/products?page_size=50'),
      ]);
      setPlans(plansRes.data.data || []);
      setApplications(appsRes.data.data || []);
      const c = cropsRes.data.data || [];
      const f = fieldsRes.data.data || [];
      const p = prodsRes.data.data || [];
      setCrops(c);
      setFields(f);
      setProducts(p);

      const firstCropId = c[0]?.crop_cycle_id || '';
      const firstProdId = p[0]?.product_id || '';
      setSelectedCycleId((prev) => prev || firstCropId);
      setSelectedProductId((prev) => prev || firstProdId);

      if (c.length > 0 && p.length > 0) {
        setPlanForm((prev) => ({
          ...prev,
          crop_cycle_id: prev.crop_cycle_id || c[0].crop_cycle_id,
          field_id: prev.field_id || c[0].field_id,
          area_unit: c[0].area_unit || 'acres',
          product_id: prev.product_id || p[0].product_id,
          planned_area: prev.planned_area || String(c[0].current_active_area ?? ''),
        }));
        setAppForm((prev) => ({
          ...prev,
          crop_cycle_id: prev.crop_cycle_id || c[0].crop_cycle_id,
          field_id: prev.field_id || c[0].field_id,
          area_unit: c[0].area_unit || 'acres',
          product_id: prev.product_id || p[0].product_id,
          actual_treated_area: prev.actual_treated_area || String(c[0].current_active_area ?? ''),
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

  useEffect(() => {
    if (!selectedProductId) {
      setProductDetail(null);
      return;
    }
    let cancelled = false;
    const loadProductLabel = async () => {
      setDetailLoading(true);
      try {
        const res = await api.get(`/products/${selectedProductId}`);
        if (!cancelled) setProductDetail(res.data);
      } catch (err) {
        if (!cancelled) setProductDetail(null);
      } finally {
        if (!cancelled) setDetailLoading(false);
      }
    };
    loadProductLabel();
    return () => {
      cancelled = true;
    };
  }, [selectedProductId]);

  const selectedCrop = useMemo(
    () => crops.find((c) => c.crop_cycle_id === selectedCycleId) || null,
    [crops, selectedCycleId]
  );

  const selectedField = useMemo(
    () => fields.find((f) => f.id === selectedCrop?.field_id) || null,
    [fields, selectedCrop]
  );

  const cyclePreviousApps = useMemo(
    () => applications.filter((a) => a.crop_cycle_id === selectedCycleId),
    [applications, selectedCycleId]
  );

  const daysSinceSowing = useMemo(() => {
    const refDate = selectedCrop?.actual_sowing_date || selectedCrop?.intended_planting_date;
    if (!refDate) return null;
    const parsed = new Date(refDate);
    if (Number.isNaN(parsed.getTime())) return null;
    const diff = Math.floor((Date.now() - parsed.getTime()) / (1000 * 60 * 60 * 24));
    return diff >= 0 ? diff : 0;
  }, [selectedCrop]);

  const label = productDetail?.label || null;
  const productInfo = productDetail?.product || products.find((p) => p.product_id === selectedProductId) || null;

  const isCropApprovedOnLabel = useMemo(() => {
    if (!label || !selectedCrop?.crop_name) return null;
    const cropLower = selectedCrop.crop_name.toLowerCase();
    const approved: string[] = label.approved_crops || [];
    return approved.some((c) => c.toLowerCase().includes(cropLower) || cropLower.includes(c.toLowerCase()));
  }, [label, selectedCrop]);

  const earliestSafeHarvestFromLatest = useMemo(() => {
    if (!label?.pre_harvest_interval || cyclePreviousApps.length === 0) return null;
    const latestForProduct = cyclePreviousApps.find((a) => a.product_id === selectedProductId) || cyclePreviousApps[0];
    if (!latestForProduct?.actual_application_date) return null;
    const appDate = new Date(latestForProduct.actual_application_date);
    if (Number.isNaN(appDate.getTime())) return null;
    const safeDate = new Date(appDate);
    safeDate.setDate(safeDate.getDate() + Number(label.pre_harvest_interval));
    return safeDate.toISOString().split('T')[0];
  }, [label, cyclePreviousApps, selectedProductId]);

  const handlePlanCropChange = (cycleId: string) => {
    const c = crops.find((item) => item.crop_cycle_id === cycleId);
    if (c) {
      setPlanForm((prev) => ({
        ...prev,
        crop_cycle_id: c.crop_cycle_id,
        field_id: c.field_id,
        area_unit: c.area_unit || prev.area_unit,
        planned_area: String(c.current_active_area ?? prev.planned_area),
      }));
    }
  };

  const handleAppCropChange = (cycleId: string) => {
    const c = crops.find((item) => item.crop_cycle_id === cycleId);
    if (c) {
      setAppForm((prev) => ({
        ...prev,
        crop_cycle_id: c.crop_cycle_id,
        field_id: c.field_id,
        area_unit: c.area_unit || prev.area_unit,
        actual_treated_area: String(c.current_active_area ?? prev.actual_treated_area),
      }));
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      await api.post('/application-plans', {
        ...planForm,
        planned_area: parseFloat(planForm.planned_area),
        planned_quantity: parseFloat(planForm.planned_quantity),
      });
      setShowPlanModal(false);
      fetchData();
    } catch (err: any) {
      setFormError(err.response?.data?.error?.message || 'Unable to schedule application.');
    }
  };

  const handleRecordApp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      await api.post('/applications', {
        ...appForm,
        actual_treated_area: parseFloat(appForm.actual_treated_area),
        actual_quantity: parseFloat(appForm.actual_quantity),
      });
      setShowRecordModal(false);
      fetchData();
    } catch (err: any) {
      setFormError(err.response?.data?.error?.message || 'Unable to save application record.');
    }
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Overview', to: '/farmer/dashboard' },
          { label: 'Application Timing' },
        ]}
        title="Application Timing"
        description="Evaluate crop growth stage, weather considerations, label restrictions, and PHI safety intervals before applying products."
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setFormError('');
                if (selectedCycleId) handlePlanCropChange(selectedCycleId);
                if (selectedProductId) setPlanForm((prev) => ({ ...prev, product_id: selectedProductId }));
                setShowPlanModal(true);
              }}
              className="saas-btn-secondary"
            >
              <Calendar className="w-4 h-4 text-emerald-700" />
              <span>Schedule Application</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFormError('');
                if (selectedCycleId) handleAppCropChange(selectedCycleId);
                if (selectedProductId) setAppForm((prev) => ({ ...prev, product_id: selectedProductId }));
                setShowRecordModal(true);
              }}
              className="saas-btn-primary"
            >
              <Plus className="w-4 h-4" />
              <span>Log Actual Spray</span>
            </button>
          </div>
        }
      />

      {/* Interactive Application Timing & Label Advisory Workbench */}
      <div className="saas-card p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900">Timing &amp; Label Assessment</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select an active crop cycle and product to review timing readiness and official label instructions.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full md:w-auto md:min-w-[420px]">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Crop Cycle
              </label>
              <select
                value={selectedCycleId}
                onChange={(e) => setSelectedCycleId(e.target.value)}
                className="saas-input py-2"
              >
                {crops.length === 0 && <option value="">No crops registered</option>}
                {crops.map((c) => (
                  <option key={c.crop_cycle_id} value={c.crop_cycle_id}>
                    {c.crop_name} ({c.current_active_area} {c.area_unit})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Product
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="saas-input py-2"
              >
                {products.length === 0 && <option value="">No products available</option>}
                {products.map((p) => (
                  <option key={p.product_id} value={p.product_id}>
                    {p.product_name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 3-Column Structured Timing Context */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Column 1: Crop, Stage & Field Details */}
          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sprout className="w-4 h-4 text-emerald-700" />
                <h3 className="text-sm font-bold text-slate-900">Crop &amp; Field Context</h3>
              </div>
              {selectedCrop && <StatusBadge status={selectedCrop.crop_status} />}
            </div>

            {selectedCrop ? (
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Crop &amp; Variety</span>
                  <span className="font-semibold text-slate-900">
                    {selectedCrop.crop_name}{selectedCrop.crop_variety ? ` (${selectedCrop.crop_variety})` : ''}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Field Location</span>
                  <span className="font-medium text-slate-800">
                    {selectedField ? `${selectedField.field_name}, ${selectedField.district}` : selectedCrop.field_id}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Active Cultivated Area</span>
                  <span className="font-bold text-emerald-800">
                    {selectedCrop.current_active_area} {selectedCrop.area_unit}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Growth Stage / Age</span>
                  <span className="font-semibold text-slate-800">
                    {selectedCrop.actual_sowing_date
                      ? `${daysSinceSowing ?? 0} days after sowing`
                      : `Planned sowing (${selectedCrop.intended_planting_date})`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Target Harvest Date</span>
                  <span className="font-semibold text-slate-800">
                    {selectedCrop.current_estimated_harvest_date || 'Not set'}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Register a crop cycle to inspect timing suitability.</p>
            )}
          </div>

          {/* Column 2: Product Label Instructions & Safety Intervals */}
          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-700" />
                <h3 className="text-sm font-bold text-slate-900">Label Rules &amp; PHI</h3>
              </div>
              {label && isCropApprovedOnLabel !== null && (
                <StatusBadge status={isCropApprovedOnLabel ? 'allowed' : 'blocked'} />
              )}
            </div>

            {detailLoading ? (
              <p className="text-xs text-slate-500">Loading verified label...</p>
            ) : label ? (
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Dosage Rate</span>
                  <span className="font-bold text-emerald-800">
                    {label.application_rate ? `${label.application_rate} ${label.rate_unit}` : 'Refer label'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Method</span>
                  <span className="font-medium text-slate-800">{label.application_method || 'Standard label'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Pre-Harvest Interval</span>
                  <span className="font-bold text-slate-900">
                    {label.pre_harvest_interval ? `${label.pre_harvest_interval} days` : 'Not specified'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Re-Entry Interval</span>
                  <span className="font-semibold text-slate-800">
                    {label.re_entry_interval ? `${label.re_entry_interval} hrs` : 'Standard'}
                  </span>
                </div>
                {label.mixing_instructions && (
                  <div className="pt-2 border-t border-slate-200/70">
                    <span className="text-slate-500 block font-semibold">Mixing Instructions</span>
                    <p className="text-slate-700 mt-0.5 leading-relaxed">{label.mixing_instructions}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                No verified CIB&amp;RC product label is linked for {productInfo?.product_name || 'this product'}. Verify instructions with an Agricultural Officer before applying.
              </div>
            )}
          </div>

          {/* Column 3: Weather, Previous Spray & Warnings */}
          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3">
            <div className="flex items-center gap-2">
              <CloudSun className="w-4 h-4 text-amber-600" />
              <h3 className="text-sm font-bold text-slate-900">Timing &amp; Safety Checks</h3>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-white border border-slate-200/80">
                <p className="font-semibold text-slate-800">Previous Applications ({cyclePreviousApps.length})</p>
                {cyclePreviousApps.length === 0 ? (
                  <p className="text-slate-500 mt-0.5">No previous applications recorded for this crop cycle.</p>
                ) : (
                  <p className="text-slate-600 mt-0.5">
                    Last spray: <span className="font-semibold text-slate-900">{cyclePreviousApps[0].actual_application_date}</span> ({cyclePreviousApps[0].product_id})
                  </p>
                )}
                {earliestSafeHarvestFromLatest && (
                  <p className="text-amber-800 font-semibold mt-1">
                    Earliest PHI-safe harvest: {earliestSafeHarvestFromLatest}
                  </p>
                )}
              </div>

              {label?.restrictions && label.restrictions.length > 0 ? (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold block">Label Restrictions</span>
                    <ul className="list-disc pl-4 mt-0.5 space-y-0.5">
                      {label.restrictions.map((r: string, i: number) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-emerald-900 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>
                    Apply early morning or late afternoon during calm weather without imminent rainfall.
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Scheduled vs Recorded Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="saas-card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900 text-sm">Planned Application Schedule</h2>
              <p className="text-xs text-slate-500">Upcoming sprays awaiting field completion</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
              {plans.length}
            </span>
          </div>

          {plans.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No scheduled plans"
                description="Schedule an upcoming application to validate label compatibility in advance."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="saas-table-head">
                  <tr>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Planned Date</th>
                    <th className="py-3 px-4">Area &amp; Qty</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {plans.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-semibold text-slate-900">{p.product_id}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-600">{p.planned_date}</td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {p.planned_quantity} {p.quantity_unit} &bull; {p.planned_area} {p.area_unit}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={p.validation_status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="saas-card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900 text-sm">Recorded Field Applications</h2>
              <p className="text-xs text-slate-500">Actual chemical and fertilizer sprays applied to fields</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800">
              {applications.length}
            </span>
          </div>

          {applications.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No recorded sprays"
                description="Actual applications are logged separately from chemical purchases."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="saas-table-head">
                  <tr>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Treated &amp; Qty</th>
                    <th className="py-3 px-4">Method</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {applications.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        <div>{app.product_id}</div>
                        <div className="text-[11px] font-normal text-slate-500">{app.crop_cycle_id}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-600">{app.actual_application_date}</td>
                      <td className="py-3.5 px-4 font-medium text-slate-800">
                        {app.actual_quantity} {app.quantity_unit} / {app.actual_treated_area} {app.area_unit}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{app.application_method || 'Standard'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Schedule Plan Modal */}
      {showPlanModal && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Schedule Application</h3>
              <button
                type="button"
                onClick={() => setShowPlanModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {formError && (
              <div className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            <form onSubmit={handleCreatePlan} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Crop Cycle *</label>
                <select
                  required
                  value={planForm.crop_cycle_id}
                  onChange={(e) => handlePlanCropChange(e.target.value)}
                  className="saas-input"
                >
                  {crops.map((c) => (
                    <option key={c.crop_cycle_id} value={c.crop_cycle_id}>
                      {c.crop_name} ({c.crop_cycle_id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Product *</label>
                <select
                  required
                  value={planForm.product_id}
                  onChange={(e) => setPlanForm({ ...planForm, product_id: e.target.value })}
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
                  <label className="block font-semibold text-slate-700 mb-1">Planned Area *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={planForm.planned_area}
                    onChange={(e) => setPlanForm({ ...planForm, planned_area: e.target.value })}
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Planned Quantity *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={planForm.planned_quantity}
                    onChange={(e) => setPlanForm({ ...planForm, planned_quantity: e.target.value })}
                    className="saas-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit</label>
                  <select
                    value={planForm.quantity_unit}
                    onChange={(e) => setPlanForm({ ...planForm, quantity_unit: e.target.value })}
                    className="saas-input"
                  >
                    <option value="litres">Litres</option>
                    <option value="ml">Millilitres (ml)</option>
                    <option value="kg">Kilograms (kg)</option>
                    <option value="grams">Grams</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Scheduled Date *</label>
                  <input
                    type="date"
                    required
                    value={planForm.planned_date}
                    onChange={(e) => setPlanForm({ ...planForm, planned_date: e.target.value })}
                    className="saas-input"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-3">
                <button type="button" onClick={() => setShowPlanModal(false)} className="saas-btn-secondary flex-1">
                  Cancel
                </button>
                <button type="submit" className="saas-btn-primary flex-1">
                  Save Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Actual Spray Modal */}
      {showRecordModal && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Log Actual Spray Application</h3>
              <button
                type="button"
                onClick={() => setShowRecordModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {formError && (
              <div className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            <form onSubmit={handleRecordApp} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Crop Cycle *</label>
                <select
                  required
                  value={appForm.crop_cycle_id}
                  onChange={(e) => handleAppCropChange(e.target.value)}
                  className="saas-input"
                >
                  {crops.map((c) => (
                    <option key={c.crop_cycle_id} value={c.crop_cycle_id}>
                      {c.crop_name} ({c.crop_cycle_id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Product Applied *</label>
                <select
                  required
                  value={appForm.product_id}
                  onChange={(e) => setAppForm({ ...appForm, product_id: e.target.value })}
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
                  <label className="block font-semibold text-slate-700 mb-1">Treated Area *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={appForm.actual_treated_area}
                    onChange={(e) => setAppForm({ ...appForm, actual_treated_area: e.target.value })}
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quantity Applied *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={appForm.actual_quantity}
                    onChange={(e) => setAppForm({ ...appForm, actual_quantity: e.target.value })}
                    className="saas-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quantity Unit</label>
                  <select
                    value={appForm.quantity_unit}
                    onChange={(e) => setAppForm({ ...appForm, quantity_unit: e.target.value })}
                    className="saas-input"
                  >
                    <option value="litres">Litres</option>
                    <option value="ml">Millilitres (ml)</option>
                    <option value="kg">Kilograms (kg)</option>
                    <option value="grams">Grams</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Application Date *</label>
                  <input
                    type="date"
                    required
                    value={appForm.actual_application_date}
                    onChange={(e) => setAppForm({ ...appForm, actual_application_date: e.target.value })}
                    className="saas-input"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Method *</label>
                <input
                  type="text"
                  required
                  value={appForm.application_method}
                  onChange={(e) => setAppForm({ ...appForm, application_method: e.target.value })}
                  className="saas-input"
                />
              </div>

              <div className="flex gap-2.5 pt-3">
                <button type="button" onClick={() => setShowRecordModal(false)} className="saas-btn-secondary flex-1">
                  Cancel
                </button>
                <button type="submit" className="saas-btn-primary flex-1">
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
