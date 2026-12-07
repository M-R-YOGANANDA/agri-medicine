import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { BookOpen, Send, CheckCircle2 } from 'lucide-react';

export const StaffAdviceView: React.FC = () => {
  const [farmers, setFarmers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sentSuccess, setSentSuccess] = useState(false);

  const [form, setForm] = useState({
    farmer_id: 'FMR-DEMO-001',
    advice_category: 'pest_management',
    explanation: 'Monitor stem borer larvae in paddy. Spray certified NeemAzal bio-pesticide early morning when ambient temperature is below 30°C.',
    official_reference: 'ICAR-National Rice Research Institute Integrated Pest Management Package',
    follow_up_required: true,
  });

  const fetchFarmers = async () => {
    try {
      const res = await api.get('/farmers');
      const list = res.data.data || [];
      setFarmers(list);
      if (list.length > 0) {
        setForm((prev) => ({ ...prev, farmer_id: list[0].farmer_id }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFarmers();
  }, []);

  const handleSendAdvice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/staff/advice', form);
      setSentSuccess(true);
      setTimeout(() => setSentSuccess(false), 3000);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error delivering guidance');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Official Agricultural Advisory & Guidance Portal"
        description="Issue verified agronomic guidance backed by ICAR, State Agricultural Universities, or CIB&RC approved labels."
      />

      <div className="bg-white rounded-2xl border border-agri-border p-6 shadow-xs max-w-2xl">
        <h3 className="font-bold text-agri-dark text-base mb-2">Issue Agronomic Advisory to Farmer</h3>
        <p className="text-xs text-agri-muted mb-4">
          Advice will be delivered directly to the farmer's portal notification center with official references cited.
        </p>

        {sentSuccess && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Advisory successfully delivered and audited!</span>
          </div>
        )}

        <form onSubmit={handleSendAdvice} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-agri-text mb-1">Target Farmer *</label>
            <select
              value={form.farmer_id}
              onChange={(e) => setForm({ ...form, farmer_id: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
            >
              {farmers.map((f) => (
                <option key={f.farmer_id} value={f.farmer_id}>
                  {f.farmer_id} &bull; {f.village}, {f.district}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-agri-text mb-1">Advisory Domain Category *</label>
            <select
              value={form.advice_category}
              onChange={(e) => setForm({ ...form, advice_category: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
            >
              <option value="pest_management">Integrated Pest Management (IPM)</option>
              <option value="nutrient_management">Fertilizer & Soil Nutrient Management</option>
              <option value="weather_safety">Weather Alert & Spray Timing</option>
              <option value="phi_safety">Pre-Harvest Interval & Chemical Safety</option>
              <option value="irrigation_drainage">Irrigation & Waterlogging Management</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-agri-text mb-1">Detailed Technical Guidance & Action Steps *</label>
            <textarea
              required
              rows={4}
              value={form.explanation}
              onChange={(e) => setForm({ ...form, explanation: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
            ></textarea>
          </div>

          <div>
            <label className="block font-semibold text-agri-text mb-1">Authoritative Scientific Source / Label Reference *</label>
            <input
              type="text"
              required
              value={form.official_reference}
              onChange={(e) => setForm({ ...form, official_reference: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg border-agri-border text-sm"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="inline-flex items-center space-x-1.5 px-5 py-2.5 bg-emerald-800 text-white rounded-lg text-xs font-semibold hover:bg-emerald-900 shadow-xs"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Deliver Official Advisory</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

