import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { Send, CheckCircle2, User, Phone, MapPin } from 'lucide-react';

export const StaffAdviceView: React.FC = () => {
  const [farmers, setFarmers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [formData, setFormData] = useState({
    farmer_id: '',
    advice_category: 'Pest Management Guidance',
    explanation: '',
    official_reference: '',
    follow_up_required: false,
  });

  useEffect(() => {
    const fetchFarmers = async () => {
      try {
        const res = await api.get('/farmers');
        setFarmers(res.data || []);
      } catch (err) {
        console.error('Failed to fetch farmers', err);
      } finally {
        setLoading(false);
      }
    };
    fetchFarmers();
  }, []);

  const selectedFarmer = farmers.find((f) => (f._id || f.id) === formData.farmer_id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');
    setSubmitting(true);

    try {
      await api.post('/staff/advice', formData);
      setSuccessMsg(
        `Advisory notice dispatched to ${selectedFarmer?.name || 'the selected farmer'} and queued for mobile alert sync.`
      );
      setFormData({
        farmer_id: '',
        advice_category: 'Pest Management Guidance',
        explanation: '',
        official_reference: '',
        follow_up_required: false,
      });
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Failed to dispatch agricultural advisory.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Officer Portal', to: '/staff/dashboard' },
          { label: 'Agronomist Advisory' },
        ]}
        title="Dispatch Agronomist Advisory"
        description="Send official pesticide compliance notices, spray timing instructions, and voice-alert advisories to registered farmers."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Advisory Dispatch Form */}
        <div className="lg:col-span-2 saas-card p-6">
          {successMsg && (
            <div className="mb-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <p className="text-sm font-medium text-emerald-900">{successMsg}</p>
            </div>
          )}

          {errorMsg && (
            <div className="mb-5 p-4 rounded-xl bg-red-50 border border-red-200 text-sm font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Recipient Farmer
                </label>
                <select
                  required
                  value={formData.farmer_id}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, farmer_id: e.target.value }))
                  }
                  className="saas-input"
                >
                  <option value="">Select target farmer...</option>
                  {farmers.map((f) => (
                    <option key={f._id || f.id} value={f._id || f.id}>
                      {f.name} ({f.village || f.district || 'Farmer'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Advisory Category
                </label>
                <select
                  value={formData.advice_category}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, advice_category: e.target.value }))
                  }
                  className="saas-input"
                >
                  <option value="Pest Management Guidance">Pest Management Guidance</option>
                  <option value="Application Timing & PHI">Application Timing &amp; PHI</option>
                  <option value="Pre-Harvest Compliance">Pre-Harvest Compliance</option>
                  <option value="Soil & Nutrient Remediation">Soil &amp; Nutrient Remediation</option>
                  <option value="Weather & Drift Safety">Weather &amp; Drift Safety</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Official Standard / Bulletin Reference (optional)
              </label>
              <input
                type="text"
                value={formData.official_reference}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, official_reference: e.target.value }))
                }
                placeholder="e.g., CIB&RC Circular 2026-04 / State Agronomy Advisory"
                className="saas-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Detailed Instructions for Farmer
              </label>
              <textarea
                required
                rows={5}
                value={formData.explanation}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, explanation: e.target.value }))
                }
                placeholder="Write clear, actionable spray timing, dosage, safety waiting period, or corrective steps..."
                className="saas-input"
              />
            </div>

            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.follow_up_required}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, follow_up_required: e.target.checked }))
                }
                className="w-4 h-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
              />
              <span className="text-xs font-medium text-slate-700">
                Flag this advisory for follow-up officer site verification
              </span>
            </label>

            <div className="pt-2 flex justify-end">
              <button type="submit" disabled={submitting} className="saas-btn-primary">
                <Send className="w-4 h-4" />
                {submitting ? 'Dispatching...' : 'Send Official Advisory'}
              </button>
            </div>
          </form>
        </div>

        {/* Selected Farmer Profile Card */}
        <div className="saas-card p-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">
            Recipient Verification
          </h3>
          {selectedFarmer ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-800">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{selectedFarmer.name}</p>
                    <p className="text-xs text-slate-500">
                      Language: {selectedFarmer.preferred_language || 'en'}
                    </p>
                  </div>
                </div>
                <StatusBadge status={selectedFarmer.verification_status || 'pending'} />
              </div>

              <div className="space-y-2 text-xs text-slate-600 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>{selectedFarmer.phone || 'No phone on record'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    {[selectedFarmer.village, selectedFarmer.district, selectedFarmer.state]
                      .filter(Boolean)
                      .join(', ') || 'Location unspecified'}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500 leading-relaxed">
              Select a registered farmer from the left dropdown to verify their village location,
              preferred language, and certification status before dispatching an official advisory.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
