import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  ArrowLeft,
  Lock,
  Mail,
  ShieldAlert,
  Eye,
  EyeOff,
  LucideIcon,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

interface RoleLoginLayoutProps {
  roleTitle: string;
  roleSubtitle: string;
  identifierLabel: string;
  identifierPlaceholder: string;
  passwordLabel?: string;
  submitLabel: string;
  footerLabel: string;
  roleIcon: LucideIcon;
  identifier: string;
  password: string;
  error: string;
  loading: boolean;
  onIdentifierChange: (v: string) => void;
  onPasswordChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  showRegisterLink?: boolean;
}

export const RoleLoginLayout: React.FC<RoleLoginLayoutProps> = ({
  roleTitle,
  roleSubtitle,
  identifierLabel,
  identifierPlaceholder,
  passwordLabel = 'Password',
  submitLabel,
  footerLabel,
  roleIcon: RoleIcon,
  identifier,
  password,
  error,
  loading,
  onIdentifierChange,
  onPasswordChange,
  onSubmit,
  showRegisterLink = false,
}) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="min-h-screen bg-agri-bg flex flex-col lg:flex-row">
      {/* Left Enterprise Brand Panel (Desktop) */}
      <div className="hidden lg:flex lg:w-[44%] bg-gradient-to-br from-[#0F3D19] via-[#14532D] to-[#1B5E20] text-white p-10 xl:p-14 flex-col justify-between">
        <div>
          <Link to="/" className="inline-flex items-center space-x-3 group">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center">
              <Sprout className="w-5 h-5 text-emerald-200" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight block leading-none">AgriSafe</span>
              <span className="text-[11px] text-emerald-200/80 font-medium">Agricultural Safety Platform</span>
            </div>
          </Link>

          <div className="mt-14 space-y-5 max-w-md">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-emerald-100">
              <RoleIcon className="w-3.5 h-3.5" />
              <span>{footerLabel}</span>
            </div>
            <h2 className="text-3xl font-bold tracking-tight leading-snug">
              Trusted crop protection and safety records across every stage.
            </h2>
            <p className="text-sm text-emerald-100/85 leading-relaxed">
              Sign in to manage field registrations, application timing guidance, pre-harvest safety checks, and verified residue reporting.
            </p>
          </div>
        </div>

        <div className="space-y-3 border-t border-white/15 pt-6 max-w-md text-xs text-emerald-100/90">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>Active cultivated acreage dosage verification</span>
          </div>
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>Product label restrictions &amp; harvest safety intervals</span>
          </div>
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>Role-isolated access aligned with CIB&amp;RC &amp; FSSAI rules</span>
          </div>
        </div>
      </div>

      {/* Right Login Workspace */}
      <div className="flex-1 flex flex-col justify-between p-4 sm:p-8 lg:p-12">
        {/* Top Utility Links */}
        <div className="flex items-center justify-between max-w-md w-full mx-auto">
          <Link
            to="/login"
            className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-800 px-3 py-1.5 rounded-lg bg-white border border-slate-200 shadow-sm"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Portals</span>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 hover:text-emerald-800 lg:hidden"
          >
            <Sprout className="w-4 h-4 text-emerald-700" />
            <span>AgriSafe</span>
          </Link>
        </div>

        {/* Centered Login Card */}
        <div className="my-auto py-8 max-w-md w-full mx-auto">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-card p-6 sm:p-8">
            <div className="flex items-center space-x-3.5 mb-6">
              <div className="w-11 h-11 rounded-xl bg-emerald-800 text-white flex items-center justify-center shrink-0">
                <RoleIcon className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">{roleTitle}</h1>
                <p className="text-xs text-slate-500 mt-0.5">{roleSubtitle}</p>
              </div>
            </div>

            {error && (
              <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start space-x-2.5">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span className="font-medium leading-relaxed">{error}</span>
              </div>
            )}

            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {identifierLabel}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => onIdentifierChange(e.target.value)}
                    placeholder={identifierPlaceholder}
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {passwordLabel}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => onPasswordChange(e.target.value)}
                    placeholder="Enter password"
                    className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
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

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-2.5 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{loading ? 'Signing in...' : submitLabel}</span>
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
              {showRegisterLink ? (
                <Link to="/register/farmer" className="text-emerald-800 hover:underline font-semibold">
                  New farmer? Register here
                </Link>
              ) : (
                <span className="text-slate-500 font-medium">{footerLabel}</span>
              )}
              <Link to="/login" className="text-slate-600 hover:text-emerald-800 font-semibold">
                Switch Portal
              </Link>
            </div>
          </div>
        </div>

        <div className="text-center text-[11px] text-slate-400 max-w-md w-full mx-auto">
          &copy; 2026 AgriSafe. Role-authorized access.
        </div>
      </div>
    </div>
  );
};
