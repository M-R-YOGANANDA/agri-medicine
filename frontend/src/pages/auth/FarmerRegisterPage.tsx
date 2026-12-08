import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../../services/api';
import { Sprout, ArrowLeft, ShieldAlert, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';

export const FarmerRegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    password: '',
    address: '',
    village: '',
    district: '',
    state: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/farmers/register', form);
      setSuccess(`Registration complete. Farmer ID: ${res.data.farmer_id}. Redirecting to login...`);
      setTimeout(() => {
        navigate('/login/farmer');
      }, 2500);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Registration failed. Please check your information.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8F7] flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-xl w-full mx-auto flex items-center justify-between mb-4">
        <Link
          to="/login/farmer"
          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-800 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Farmer Login</span>
        </Link>
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 hover:text-emerald-800">
          <Sprout className="w-4 h-4 text-emerald-700" />
          <span>AgriSafe</span>
        </Link>
      </div>

      <div className="max-w-xl w-full mx-auto my-auto bg-white rounded-2xl border border-slate-200/90 shadow-card p-6 sm:p-8">
        <div className="flex items-center space-x-3.5 mb-6">
          <div className="w-11 h-11 rounded-xl bg-emerald-800 text-white flex items-center justify-center shrink-0">
            <Sprout className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Farmer Registration</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Create your AgriSafe account to manage fields, crops, and safety records
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start space-x-2.5">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start space-x-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
            <span className="font-medium">{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Legal Name *</label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="Enter full name"
                className="saas-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Mobile Phone Number *</label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+919876543210"
                className="saas-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email (Optional)</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@example.com"
                className="saas-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password (min 8 chars) *</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Create password"
                  className="saas-input pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 p-0.5 text-slate-400 hover:text-slate-600 rounded"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Residential Address *</label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="House / Street / Ward"
              className="saas-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Village / Town *</label>
              <input
                type="text"
                required
                value={form.village}
                onChange={(e) => setForm({ ...form, village: e.target.value })}
                placeholder="Village"
                className="saas-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">District *</label>
              <input
                type="text"
                required
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                placeholder="District"
                className="saas-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">State *</label>
              <input
                type="text"
                required
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                placeholder="State"
                className="saas-input"
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="saas-btn-primary w-full py-3">
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{loading ? 'Submitting Registration...' : 'Create Farmer Account'}</span>
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
          <span>Already registered? </span>
          <Link to="/login/farmer" className="text-emerald-800 hover:underline font-semibold">
            Sign in here
          </Link>
        </div>
      </div>

      <div className="text-center text-[11px] text-slate-400 mt-6">
        &copy; 2026 AgriSafe. All rights reserved.
      </div>
    </div>
  );
};
