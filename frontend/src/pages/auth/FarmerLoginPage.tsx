import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { Sprout, ArrowLeft, Lock, Mail, ShieldAlert } from 'lucide-react';

export const FarmerLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const isEmail = identifier.includes('@');
      await login('farmer', {
        email: isEmail ? identifier : undefined,
        phone: !isEmail ? identifier : undefined,
        password,
      });
      navigate('/farmer/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const autofillDemo = () => {
    setIdentifier('farmer@agri.local');
    setPassword('Farmer@123456');
  };

  return (
    <div className="min-h-screen bg-agri-bg flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-agri-border shadow-md p-8">
        <Link to="/" className="inline-flex items-center space-x-1.5 text-xs font-semibold text-agri-muted hover:text-agri-primary mb-6">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Role Selection</span>
        </Link>

        <div className="flex items-center space-x-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
            <Sprout className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-agri-dark">Farmer Portal Login</h1>
            <p className="text-xs text-agri-muted">Access your fields, crops, and lab requests</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-agri-error flex items-start space-x-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-agri-text mb-1">
              Registered Email or Phone Number
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-agri-muted absolute left-3 top-3" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="farmer@agri.local or +919876543214"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-agri-border focus:outline-none focus:border-agri-primary focus:ring-1 focus:ring-agri-primary"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-agri-text mb-1">
              Account Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-agri-muted absolute left-3 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-agri-border focus:outline-none focus:border-agri-primary focus:ring-1 focus:ring-agri-primary"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-agri-primary hover:bg-agri-dark text-white font-semibold text-sm transition-colors shadow-sm disabled:opacity-50"
          >
            {loading ? 'Authenticating...' : 'Sign In as Farmer'}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-agri-border flex items-center justify-between text-xs">
          <Link to="/register/farmer" className="text-agri-primary hover:underline font-semibold">
            New farmer? Register here
          </Link>
          <button
            onClick={autofillDemo}
            className="text-xs text-agri-muted hover:text-agri-dark underline"
          >
            Quick Login
          </button>
        </div>
      </div>
    </div>
  );
};

