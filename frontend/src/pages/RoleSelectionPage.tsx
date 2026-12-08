import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  FlaskConical,
  Shield,
  Briefcase,
  Store,
  ChevronRight,
  Search,
  ArrowLeft,
  UserPlus,
} from 'lucide-react';
import { useLanguage, LanguageSelector } from '../features/i18n/LanguageContext';

export const RoleSelectionPage: React.FC = () => {
  const { t } = useLanguage();

  const roles = [
    {
      id: 'farmer',
      title: t('roleFarmer', 'Farmer'),
      description: t(
        'roleFarmerDesc',
        'Manage land and crop details, application timing, purchase verification, and harvest safety.'
      ),
      icon: Sprout,
      to: '/login/farmer',
      badge: t('roleFarmerBadge', 'Cultivation & Sprays'),
      accent: 'bg-emerald-700',
    },
    {
      id: 'shopkeeper',
      title: t('roleShopkeeper', 'Shopkeeper'),
      description: t(
        'roleShopkeeperDesc',
        'Verify farmer eligibility, run purchase checks against label limits, calculate dosage, and manage stock.'
      ),
      icon: Store,
      to: '/login/shopkeeper',
      badge: t('roleShopkeeperBadge', 'Authorized Retail'),
      accent: 'bg-emerald-800',
    },
    {
      id: 'staff',
      title: t('roleStaff', 'Agricultural Officer'),
      description: t(
        'roleStaffDesc',
        'Verify field boundaries, inspect reported crop loss, and issue spray advisories.'
      ),
      icon: Briefcase,
      to: '/login/staff',
      badge: t('roleStaffBadge', 'Field Verification'),
      accent: 'bg-green-800',
    },
    {
      id: 'laboratory',
      title: t('roleLab', 'Testing Laboratory'),
      description: t(
        'roleLabDesc',
        'Track sample custody, run residue analysis, and publish certified laboratory test reports.'
      ),
      icon: FlaskConical,
      to: '/login/laboratory',
      badge: t('roleLabBadge', 'Residue Analysis'),
      accent: 'bg-teal-700',
    },
    {
      id: 'admin',
      title: t('roleAdmin', 'Administrator'),
      description: t(
        'roleAdminDesc',
        'Approve land records and area changes, maintain standards and product catalogues, and view activity history.'
      ),
      icon: Shield,
      to: '/login/admin',
      badge: t('roleAdminBadge', 'System Oversight'),
      accent: 'bg-slate-800',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F6F8F7] flex flex-col">
      <header className="bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <Link to="/" className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#0F3D19] flex items-center justify-center text-white">
                <Sprout className="w-4 h-4 text-emerald-200" />
              </div>
              <span className="font-bold text-slate-900 text-base">{t('brandName', 'AgriSafe')}</span>
            </Link>
            <span className="text-slate-300 hidden sm:inline">|</span>
            <Link
              to="/"
              className="hidden sm:inline-flex items-center space-x-1 text-xs font-semibold text-slate-500 hover:text-emerald-800"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t('backToHome', 'Back to Home')}</span>
            </Link>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3">
            <LanguageSelector variant="outline" />
            <Link
              to="/register/farmer"
              className="saas-btn-primary"
            >
              <UserPlus className="w-4 h-4" />
              <span>{t('farmerRegister', 'Farmer Register')}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-10 sm:py-14">
        <div className="text-center mb-10">
          <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight">
            {t('rolesSectionHeading', 'Select Your Portal')}
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-slate-500 max-w-xl mx-auto">
            {t(
              'rolesSectionSub',
              'Sign in to your AgriSafe workspace for crop management, chemical checks, lab testing, or field verification.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {roles.map((r) => (
            <Link
              key={r.id}
              to={r.to}
              className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-card hover:shadow-card-hover hover:border-emerald-700/40 transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-11 h-11 rounded-xl ${r.accent} text-white flex items-center justify-center`}>
                    <r.icon className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 bg-slate-50 px-2.5 py-1 rounded-full border border-slate-200">
                    {r.badge}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 group-hover:text-emerald-800 transition-colors">
                  {r.title}
                </h2>
                <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
                  {r.description}
                </p>
              </div>

              <div className="mt-6 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-emerald-800">
                <span>{t('enterPortal', 'Open Portal')}</span>
                <ChevronRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}

          <Link
            to="/traceability"
            className="bg-gradient-to-br from-[#0F3D19] to-[#1B5E20] text-white rounded-2xl border border-emerald-900 p-6 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between group"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 rounded-xl bg-white/15 text-white flex items-center justify-center">
                  <Search className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-semibold bg-white/15 text-emerald-100 px-2.5 py-1 rounded-full">
                  Crop Buyer Portal
                </span>
              </div>
              <h2 className="text-lg font-bold text-white">
                {t('marketplaceCardTitle', 'Crop Buyer & Traceability')}
              </h2>
              <p className="text-sm text-emerald-100/85 mt-1.5 leading-relaxed">
                {t(
                  'marketplaceCardDesc',
                  'Browse verified harvest listings, farmer regions, harvest dates, and certified residue reports.'
                )}
              </p>
            </div>

            <div className="mt-6 pt-3.5 border-t border-white/15 flex items-center justify-between text-xs font-semibold text-emerald-100">
              <span>{t('browseHarvests', 'Open Buyer Dashboard')}</span>
              <ChevronRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        </div>
      </main>

      <footer className="py-6 text-center text-xs text-slate-400 border-t border-slate-200 bg-white">
        <p>&copy; 2026 {t('footerCopy', 'AgriSafe. All rights reserved.')}</p>
      </footer>
    </div>
  );
};

export default RoleSelectionPage;
