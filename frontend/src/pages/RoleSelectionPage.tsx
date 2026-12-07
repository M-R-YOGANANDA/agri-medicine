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
  UserPlus
} from 'lucide-react';
import { useLanguage, LanguageSelector } from '../features/i18n/LanguageContext';

export const RoleSelectionPage: React.FC = () => {
  const { t } = useLanguage();

  const roles = [
    {
      id: 'farmer',
      title: t('roleFarmer', 'Farmer Portal'),
      description: t('roleFarmerDesc', 'Register land, manage crops, request lab tests, track harvest, and plan applications based on active acreage.'),
      icon: Sprout,
      to: '/login/farmer',
      badge: t('roleFarmerBadge', 'Producers & Growers'),
      color: 'bg-emerald-600',
    },
    {
      id: 'laboratory',
      title: t('roleLab', 'Laboratory Personnel'),
      description: t('roleLabDesc', 'Manage sample testing, LC-MS/MS residue checks, publish certified reports and food safety advice.'),
      icon: FlaskConical,
      to: '/login/laboratory',
      badge: t('roleLabBadge', 'Quality & Testing'),
      color: 'bg-teal-700',
    },
    {
      id: 'staff',
      title: t('roleStaff', 'Agricultural Staff'),
      description: t('roleStaffDesc', 'Conduct field inspections, verify crop-failure claims with GPS evidence, and issue advisory guidance.'),
      icon: Briefcase,
      to: '/login/staff',
      badge: t('roleStaffBadge', 'Field Officers & Experts'),
      color: 'bg-emerald-800',
    },
    {
      id: 'shopkeeper',
      title: t('roleShopkeeper', 'Agricultural Shopkeeper'),
      description: t('roleShopkeeperDesc', 'Stock verified products, validate intended uses, calculate dosages, and register authorized sales.'),
      icon: Store,
      to: '/login/shopkeeper',
      badge: t('roleShopkeeperBadge', 'Input Retailers'),
      color: 'bg-green-700',
    },
    {
      id: 'admin',
      title: t('roleAdmin', 'System Administrator'),
      description: t('roleAdminDesc', 'Review land verifications, configure food safety standards, approve area changes & inspect audit trails.'),
      icon: Shield,
      to: '/login/admin',
      badge: t('roleAdminBadge', 'Governance & Security'),
      color: 'bg-slate-800',
    },
  ];

  return (
    <div className="min-h-screen bg-agri-bg flex flex-col justify-between p-6 sm:p-12">
      <div className="max-w-5xl mx-auto w-full">
        {/* Navigation Bar */}
        <div className="flex items-center justify-between mb-8">
          <Link
            to="/"
            className="inline-flex items-center space-x-2 text-sm font-semibold text-emerald-800 hover:text-emerald-950 transition-colors bg-white px-3.5 py-1.5 rounded-lg border border-emerald-200 shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('backToHome', 'Back to Home')}</span>
          </Link>

          <div className="flex items-center space-x-3">
            <LanguageSelector variant="outline" />
            <Link
              to="/register/farmer"
              className="inline-flex items-center space-x-1.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 px-4 py-1.5 rounded-lg shadow-xs transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>{t('farmerRegister', 'Register as Farmer')}</span>
            </Link>
          </div>
        </div>

        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center space-x-2 bg-emerald-100 border border-emerald-300 px-3 py-1 rounded-full text-agri-primary text-xs font-semibold uppercase tracking-wider mb-4">
            <Sprout className="w-4 h-4 text-agri-primary" />
            <span>{t('systemTitle', 'Smart Pesticide & Fertilizer Management System')}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-agri-dark tracking-tight">
            {t('rolesSectionHeading', 'Sign In to Your Designated Role Portal')}
          </h1>
          <p className="mt-4 text-base sm:text-lg text-agri-muted max-w-2xl mx-auto">
            {t(
              'rolesSectionSub',
              'Select your specialized workspace to manage crop cycles, chemical applications, laboratory testing, and audit inspections.'
            )}
          </p>

          <div className="mt-6 flex justify-center">
            <Link
              to="/traceability"
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-lg bg-white border border-agri-border shadow-xs text-sm font-semibold text-agri-dark hover:bg-agri-surface hover:border-emerald-300 transition-all"
            >
              <Search className="w-4 h-4 text-agri-primary" />
              <span>{t('browseHarvests', 'Public Buyer Traceability & Lab Test Verification')}</span>
            </Link>
          </div>
        </div>

        {/* 5 Distinct Role Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {roles.map((r) => (
            <Link
              key={r.id}
              to={r.to}
              className="bg-white rounded-2xl border border-agri-border p-6 shadow-sm hover:shadow-md hover:border-agri-primary transition-all duration-200 flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 rounded-xl ${r.color} text-white flex items-center justify-center shadow-sm`}>
                    <r.icon className="w-6 h-6" />
                  </div>
                  <span className="text-[11px] font-semibold text-agri-muted bg-agri-surface px-2.5 py-1 rounded-full border border-agri-border">
                    {r.badge}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-agri-dark group-hover:text-agri-primary transition-colors">
                  {r.title}
                </h2>
                <p className="text-sm text-agri-muted mt-2 leading-relaxed">
                  {r.description}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-agri-border flex items-center justify-between text-sm font-semibold text-agri-primary">
                <span>{t('enterPortal', 'Access Portal')}</span>
                <ChevronRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-16 text-center text-xs text-agri-muted">
        <p>Smart Agri Management System &copy; 2026. {t('footerCompliance', 'Compliant with CIB&RC Product Labels & FSSAI MRL Standards.')}</p>
        <p className="mt-1 text-emerald-800/60">{t('footerContact', 'For login assistance, contact your system administrator.')}</p>
      </footer>
    </div>
  );
};
export default RoleSelectionPage;
