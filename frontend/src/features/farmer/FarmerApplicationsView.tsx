import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { ClipboardList, Plus, Calendar, ShieldAlert } from 'lucide-react';

export const FarmerApplicationsView: React.FC = () => {
  const [plans, setPlans] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [showRecordModal, setShowRecordModal] = useState(false);

  const [crops, setCrops] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);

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
    application_method: 'Foliar Spray with Flat Fan Nozzle',
  });

  const fetchData = async () => {
    try {
      const [plansRes, appsRes, cropsRes, prodsRes] = await Promise.all([
        api.get('/application-plans'),
        api.get('/applications'),
        api.get('/crop-cycles'),
        api.get('/products'),
      ]);
      setPlans(plansRes.data.data || []);
      setApplications(appsRes.data.data || []);
      const c = cropsRes.data.data || [];
      const p = prodsRes.data.data || [];
      setCrops(c);
      setProducts(p);

      if (c.length > 0 && p.length > 0) {
        setPlanForm((prev) => ({
          ...prev,
          crop_cycle_id: c[0].crop_cycle_id,
          field_id: c[0].field_id,
          product_id: p[0].product_id,
          planned_area: c[0].current_active_area.toString(),
        }));
        setAppForm((prev) => ({
          ...prev,
          crop_cycle_id: c[0].crop_cycle_id,
          field_id: c[0].field_id,
          product_id: p[0].product_id,
          actual_treated_area: c[0].current_active_area.toString(),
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

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/application-plans', {
        ...planForm,
        planned_area: parseFloat(planForm.planned_area),
        planned_quantity: parseFloat(planForm.planned_quantity),
      });
      setShowPlanModal(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error creating application plan');
    }
  };

  const handleRecordApp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/applications', {
        ...appForm,
        actual_treated_area: parseFloat(appForm.actual_treated_area),
        actual_quantity: parseFloat(appForm.actual_quantity),
      });
      setShowRecordModal(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error recording actual application');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Application Planning & Treatment Logs"
        description="Distinguish planned applications from actual product applications. Track label rates, treated acreage, and application methods."
        action={
          <div className="flex space-x-2">
            <button
              onClick={() => setShowPlanModal(true)}
              className="inline-flex items-center space-x-1.5 px-3 py-2 bg-white border border-agri-border text-agri-dark text-xs font-semibold rounded-lg hover:bg-agri-surface"
            >
              <Calendar className="w-3.5 h-3.5 text-agri-primary" />
              <span>Create Plan</span>
            </button>
            <button
              onClick={() => setShowRecordModal(true)}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-agri-primary text-white text-xs font-semibold rounded-lg hover:bg-agri-dark shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Log Actual Treatment</span>
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Actual Applications Table */}
        <div className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs">
          <h3 className="font-bold text-agri-dark text-base mb-4">Actual Chemical & Fertilizer Applications</h3>
          {applications.length === 0 ? (
            <EmptyState title="No treatments recorded" description="Actual pesticide/fertilizer applications will appear here." />
          ) : (
            <div className="space-y-3">
              {applications.map((app) => (
                <div key={app.id} className="p-3.5 rounded-xl border border-agri-border bg-agri-surface/40">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-sm text-agri-dark">{app.product_id}</span>
                    <span className="text-xs text-agri-muted font-mono">{app.actual_application_date}</span>
                  </div>
                  <div className="text-xs text-agri-muted space-y-0.5">
                    <p>Crop: {app.crop_cycle_id} &bull; Method: {app.application_method}</p>
                    <p className="font-semibold text-agri-text">
                      Quantity Applied: {app.actual_quantity} {app.quantity_unit} over {app.actual_treated_area} {app.area_unit}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Planned Applications */}
        <div className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs">
          <h3 className="font-bold text-agri-dark text-base mb-4">Upcoming Application Plans</h3>
          {plans.length === 0 ? (
            <EmptyState title="No upcoming plans" description="Schedule upcoming sprays or fertilizer top-dressings." />
          ) : (
            <div className="space-y-3">
              {plans.map((p) => (
                <div key={p.id} className="p-3.5 rounded-xl border border-agri-border bg-agri-surface/40 flex justify-between items-center">
                  <div>
                    <p className="font-bold text-sm text-agri-dark">{p.product_id}</p>
                    <p className="text-xs text-agri-muted">
                      Scheduled for {p.planned_date} &bull; {p.planned_quantity} {p.quantity_unit}
                    </p>
                  </div>
                  <StatusBadge status={p.validation_status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Record App Modal */}
      {showRecordModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-agri-border shadow-xl">
            <h3 className="text-base font-bold text-agri-dark mb-4">Record Actual Product Application</h3>
            <form onSubmit={handleRecordApp} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-agri-text mb-1">Crop Cycle *</label>
                <select
                  required
                  value={appForm.crop_cycle_id}
                  onChange={(e) => setAppForm({ ...appForm, crop_cycle_id: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                >
                  {crops.map((c) => (
                    <option key={c.crop_cycle_id} value={c.crop_cycle_id}>
                      {c.crop_name} ({c.crop_cycle_id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Product Applied *</label>
                <select
                  required
                  value={appForm.product_id}
                  onChange={(e) => setAppForm({ ...appForm, product_id: e.target.value })}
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
                  <label className="block font-semibold text-agri-text mb-1">Treated Area *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={appForm.actual_treated_area}
                    onChange={(e) => setAppForm({ ...appForm, actual_treated_area: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-agri-text mb-1">Quantity Applied *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={appForm.actual_quantity}
                    onChange={(e) => setAppForm({ ...appForm, actual_quantity: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-agri-text mb-1">Application Method *</label>
                <input
                  type="text"
                  required
                  value={appForm.application_method}
                  onChange={(e) => setAppForm({ ...appForm, application_method: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
                />
              </div>

              <div className="flex space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowRecordModal(false)}
                  className="flex-1 py-2 border border-agri-border rounded-lg text-agri-muted hover:bg-agri-surface font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-agri-primary text-white rounded-lg hover:bg-agri-dark font-semibold"
                >
                  Save Treatment Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

