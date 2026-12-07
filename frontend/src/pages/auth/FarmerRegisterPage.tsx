import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../../services/api';
import { Sprout, ArrowLeft, ShieldAlert, CheckCircle2 } from 'lucide-react';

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
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/farmers/register', form);
      setSuccess(`Registration successful! Your Farmer ID is: ${res.data.farmer_id}. You can now sign in.`);
      setTimeout(() => {
        navigate('/login/farmer');
      }, 3000);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Registration failed. Please check your information.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-agri-bg flex items-center justify-center p-4">
      <div className="max-w-xl w-full bg-white rounded-2xl border border-agri-border shadow-md p-8">
        <Link to="/login/farmer" className="inline-flex items-center space-x-1.5 text-xs font-semibold text-agri-muted hover:text-agri-primary mb-6">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Farmer Login</span>
        </Link>

        <div className="flex items-center space-x-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
            <Sprout className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-agri-dark">New Farmer Registration</h1>
            <p className="text-xs text-agri-muted">Register to maintain verifiable field & crop records</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-agri-error flex items-start space-x-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start space-x-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-agri-text mb-1">Full Legal Name *</label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="Ramesh Patel"
                className="w-full px-3 py-2 text-sm rounded-lg border border-agri-border focus:outline-none focus:border-agri-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-agri-text mb-1">Mobile Phone Number *</label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+919876543214"
                className="w-full px-3 py-2 text-sm rounded-lg border border-agri-border focus:outline-none focus:border-agri-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-agri-text mb-1">Email (Optional)</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="farmer@example.com"
                className="w-full px-3 py-2 text-sm rounded-lg border border-agri-border focus:outline-none focus:border-agri-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-agri-text mb-1">Password (min 8 characters) *</label>
              <input
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className="w-full px-3 py-2 text-sm rounded-lg border border-agri-border focus:outline-none focus:border-agri-primary"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-agri-text mb-1">Residential Address *</label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="House No, Street, Ward"
              className="w-full px-3 py-2 text-sm rounded-lg border border-agri-border focus:outline-none focus:border-agri-primary"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-agri-text mb-1">Village / Town *</label>
              <input
                type="text"
                required
                value={form.village}
                onChange={(e) => setForm({ ...form, village: e.target.value })}
                placeholder="Shivalli"
                className="w-full px-3 py-2 text-sm rounded-lg border border-agri-border focus:outline-none focus:border-agri-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-agri-text mb-1">District *</label>
              <input
                type="text"
                required
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                placeholder="Mandya"
                className="w-full px-3 py-2 text-sm rounded-lg border border-agri-border focus:outline-none focus:border-agri-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-agri-text mb-1">State *</label>
              <input
                type="text"
                required
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                placeholder="Karnataka"
                className="w-full px-3 py-2 text-sm rounded-lg border border-agri-border focus:outline-none focus:border-agri-primary"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-agri-primary hover:bg-agri-dark text-white font-semibold text-sm transition-colors shadow-sm disabled:opacity-50"
            >
              {loading ? 'Submitting Registration...' : 'Complete Farmer Registration'}
            </button>
          </div>
        </form>

        <div className="mt-6 pt-4 border-t border-agri-border text-center text-xs text-agri-muted">
          <span>Already registered? </span>
          <Link to="/login/farmer" className="text-agri-primary hover:underline font-semibold">
            Sign in here
          </Link>
        </div>
      </div>
    </div>
  );
};

