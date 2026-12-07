import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  ShieldCheck,
  FlaskConical,
  Store,
  Briefcase,
  Shield,
  ChevronRight,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight,
  LogIn,
  UserPlus,
  ShoppingBag,
  ChevronDown
} from 'lucide-react';
import { useLanguage, LanguageSelector } from '../features/i18n/LanguageContext';

export const HomePage: React.FC = () => {
  const [loginMenuOpen, setLoginMenuOpen] = useState(false);
  const { t } = useLanguage();

  const roles = [
    {
      id: 'farmer',
      title: t('roleFarmer', 'Farmer Portal'),
      desc: t('roleFarmerDesc', 'Field registration, active area dosage plans, harvest PHI tracking.'),
      icon: Sprout,
      to: '/login/farmer',
      badge: t('roleFarmerBadge', 'Growers'),
      color: 'bg-emerald-600',
    },
    {
      id: 'laboratory',
      title: t('roleLab', 'Laboratory Personnel'),
      desc: t('roleLabDesc', 'LC-MS/MS residue analysis, sample chain of custody, reports.'),
      icon: FlaskConical,
      to: '/login/laboratory',
      badge: t('roleLabBadge', 'Testing'),
      color: 'bg-teal-700',
    },
    {
      id: 'staff',
      title: t('roleStaff', 'Agricultural Staff'),
      desc: t('roleStaffDesc', 'On-site field inspections, crop failure verification & advice.'),
      icon: Briefcase,
      to: '/login/staff',
      badge: t('roleStaffBadge', 'Field Officers'),
      color: 'bg-emerald-800',
    },
    {
      id: 'shopkeeper',
      title: t('roleShopkeeper', 'Agricultural Shopkeeper'),
      desc: t('roleShopkeeperDesc', 'Registered chemical batch sales, dosage calculation & inventory.'),
      icon: Store,
      to: '/login/shopkeeper',
      badge: t('roleShopkeeperBadge', 'Retailers'),
      color: 'bg-green-700',
    },
    {
      id: 'admin',
      title: t('roleAdmin', 'System Administrator'),
      desc: t('roleAdminDesc', 'Land deed verification, CIB&RC catalogs, audit logs.'),
      icon: Shield,
      to: '/login/admin',
      badge: t('roleAdminBadge', 'Governance'),
      color: 'bg-slate-800',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F4F9F2] text-slate-800 flex flex-col font-sans">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-emerald-100 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Logo & Brand */}
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-emerald-800 to-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-700/20 group-hover:scale-105 transition-transform">
              <Sprout className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-emerald-950 block leading-tight">
                {t('brandName', 'Smart AgriTrace')}
              </span>
              <span className="text-xs text-emerald-700 font-medium tracking-wide block">
                {t('systemTitle', 'Pesticide & Fertilizer Management System')}
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center space-x-8 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-emerald-700 transition-colors">
              {t('features', 'Core Features')}
            </a>
            <Link to="/traceability" className="hover:text-emerald-700 transition-colors flex items-center space-x-1">
              <ShoppingBag className="w-4 h-4 text-emerald-600" />
              <span>{t('marketplace', 'Buyer Marketplace')}</span>
            </Link>
            <a href="#roles" className="hover:text-emerald-700 transition-colors">
              {t('portalRoles', 'Portal Roles')}
            </a>
            <a href="#standards" className="hover:text-emerald-700 transition-colors">
              {t('standards', 'CIB&RC & FSSAI Standards')}
            </a>
          </nav>

          {/* Top Actions: Language Selector, Login Dropdown & Register */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Language Switcher */}
            <LanguageSelector variant="outline" />

            {/* Login Dropdown */}
            <div className="relative">
              <button
                onClick={() => setLoginMenuOpen(!loginMenuOpen)}
                className="flex items-center space-x-2 px-3.5 py-2 rounded-lg border border-emerald-300 text-emerald-900 bg-white hover:bg-emerald-50 text-sm font-semibold transition-all shadow-xs"
              >
                <LogIn className="w-4 h-4 text-emerald-700" />
                <span className="hidden sm:inline">{t('signInLogin', 'Sign In / Login')}</span>
                <ChevronDown className="w-3.5 h-3.5 text-emerald-600" />
              </button>

              {loginMenuOpen && (
                <div
                  onMouseLeave={() => setLoginMenuOpen(false)}
                  className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-emerald-100 py-2 z-50 animate-in fade-in slide-in-from-top-2"
                >
                  <div className="px-4 py-2 border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    {t('selectRole', 'Select Your Role Portal')}
                  </div>
                  {roles.map((r) => {
                    const Icon = r.icon;
                    return (
                      <Link
                        key={r.id}
                        to={r.to}
                        onClick={() => setLoginMenuOpen(false)}
                        className="flex items-center space-x-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 transition-colors"
                      >
                        <div className={`w-7 h-7 rounded-md ${r.color} flex items-center justify-center text-white shrink-0`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-medium text-slate-800">{r.title}</div>
                          <div className="text-xs text-slate-500">{r.badge}</div>
                        </div>
                      </Link>
                    );
                  })}
                  <div className="border-t border-slate-100 mt-1 pt-1">
                    <Link
                      to="/login"
                      onClick={() => setLoginMenuOpen(false)}
                      className="block px-4 py-2 text-xs font-semibold text-center text-emerald-700 hover:bg-emerald-50"
                    >
                      {t('viewAllLogins', 'View All Login Options')} &rarr;
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Farmer Sign Up Button */}
            <Link
              to="/register/farmer"
              className="flex items-center space-x-1.5 sm:space-x-2 px-3 sm:px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold shadow-md shadow-emerald-800/20 transition-all hover:shadow-lg"
            >
              <UserPlus className="w-4 h-4" />
              <span className="hidden sm:inline">{t('farmerRegister', 'Farmer Register')}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-8 pb-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Column: Headline and Value Proposition */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center space-x-2 bg-emerald-100 border border-emerald-200 px-3.5 py-1.5 rounded-full text-emerald-900 text-xs font-semibold uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                <span>{t('heroPill', 'Official Agricultural Compliance & Traceability')}</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-[1.15]">
                {t('heroTitlePrefix', 'Responsible Crop Protection, ')}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-800 via-emerald-600 to-teal-700 block mt-1">
                  {t('heroTitleHighlight', 'Verified From Field to Table')}
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                {t(
                  'heroDescription',
                  'An integrated platform connecting farmers, testing laboratories, government field officers, and input shopkeepers. Ensuring chemical application dosage is strictly calculated on active cultivated land, adhering to official CIB&RC labels, and validated with accredited residue testing.'
                )}
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/login"
                  className="inline-flex items-center space-x-2.5 px-6 py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-base shadow-lg shadow-emerald-800/25 hover:shadow-xl hover:translate-y-[-1px] transition-all"
                >
                  <LogIn className="w-5 h-5" />
                  <span>{t('accessPortals', 'Access Role Portals')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  to="/register/farmer"
                  className="inline-flex items-center space-x-2 px-6 py-3.5 rounded-xl bg-white border border-emerald-300 hover:bg-emerald-50 text-emerald-900 font-semibold text-base shadow-xs transition-all"
                >
                  <Sprout className="w-5 h-5 text-emerald-700" />
                  <span>{t('farmerRegister', 'Register as Farmer')}</span>
                </Link>

                <Link
                  to="/traceability"
                  className="inline-flex items-center space-x-2 px-5 py-3.5 rounded-xl text-slate-700 hover:text-emerald-800 hover:bg-emerald-100/50 font-medium text-base transition-colors"
                >
                  <ShoppingBag className="w-5 h-5 text-emerald-600" />
                  <span>{t('browseMarketplace', 'Public Marketplace')}</span>
                </Link>
              </div>

              {/* Trust Indicators */}
              <div className="pt-6 border-t border-emerald-100 grid grid-cols-3 gap-4 text-center sm:text-left">
                <div>
                  <div className="text-xl sm:text-2xl font-black text-emerald-900">{t('statCibrc', '100% CIB&RC Compliance')}</div>
                  <div className="text-xs text-slate-500 font-medium">{t('statCibrcDesc', 'Official Registered Labels')}</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-black text-emerald-900">{t('statLab', 'LC-MS/MS Accredited')}</div>
                  <div className="text-xs text-slate-500 font-medium">{t('statLabDesc', 'Residue Safety Testing')}</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-black text-emerald-900">{t('statArea', 'GPS & Active Area')}</div>
                  <div className="text-xs text-slate-500 font-medium">{t('statAreaDesc', 'Damage Verification')}</div>
                </div>
              </div>
            </div>

            {/* Right Column: Hero Image with Farmer Spraying */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto rounded-3xl overflow-hidden shadow-2xl border-4 border-white bg-white">
                <img
                  src="/images/hero-farmer.jpg"
                  alt="Farmer applying safe pesticide dosage on agricultural field"
                  className="w-full h-[460px] object-cover object-center transform hover:scale-102 transition-transform duration-700"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent flex flex-col justify-end p-6 text-white">
                  <span className="inline-flex items-center space-x-1.5 bg-emerald-500/90 text-white text-xs font-bold px-2.5 py-1 rounded-full w-max mb-2 backdrop-blur-xs">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{t('activeLandPill', 'Active Cultivated Land Application')}</span>
                  </span>
                  <h3 className="text-xl font-bold">{t('fieldSafetyTitle', 'Field-Level Application Safety')}</h3>
                  <p className="text-xs text-slate-200 mt-1">
                    {t(
                      'fieldSafetyDesc',
                      'Chemical purchases are strictly distinguished from actual field spray logs. Dosages follow active cultivated acreage to prevent over-application.'
                    )}
                  </p>
                </div>
              </div>

              {/* Floating Stat Badge */}
              <div className="absolute -bottom-6 -left-6 bg-white p-4 rounded-2xl shadow-xl border border-emerald-100 hidden sm:flex items-center space-x-3.5">
                <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-800">
                  <ShieldCheck className="w-7 h-7" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-800">{t('phiBadgeTitle', 'Pre-Harvest Interval (PHI)')}</div>
                  <div className="text-xs text-slate-500">{t('phiBadgeDesc', 'Automated harvest delay safeguards')}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Role Access Portals Section */}
      <section id="roles" className="py-16 bg-white border-y border-emerald-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="text-xs font-bold text-emerald-700 uppercase tracking-widest mb-2">
              {t('rolesSectionTitle', 'Integrated User Roles')}
            </h2>
            <h3 className="text-3xl font-black text-slate-900 tracking-tight">
              {t('rolesSectionHeading', 'Select Your Designated Portal to Sign In')}
            </h3>
            <p className="mt-3 text-slate-600 text-sm sm:text-base">
              {t(
                'rolesSectionSub',
                'Each stakeholder participates in an unbroken chain of custody, ensuring agricultural safety, validation, and fair commerce.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {roles.map((role) => {
              const Icon = role.icon;
              return (
                <div
                  key={role.id}
                  className="bg-[#F8FCF7] border border-emerald-100 rounded-2xl p-6 hover:shadow-xl hover:border-emerald-300 transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className={`w-12 h-12 rounded-xl ${role.color} text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white text-slate-600 border border-slate-200">
                        {role.badge}
                      </span>
                    </div>
                    <h4 className="text-xl font-bold text-slate-900 group-hover:text-emerald-800 transition-colors">
                      {role.title}
                    </h4>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                      {role.desc}
                    </p>
                  </div>

                  <div className="pt-6 mt-6 border-t border-emerald-100/80 flex items-center justify-between">
                    <Link
                      to={role.to}
                      className="inline-flex items-center space-x-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-900"
                    >
                      <span>{t('enterPortal', 'Sign In to Portal')}</span>
                      <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </Link>
                  </div>
                </div>
              );
            })}

            {/* Public Traceability Card */}
            <div className="bg-gradient-to-br from-emerald-800 to-teal-900 border border-emerald-700 rounded-2xl p-6 text-white flex flex-col justify-between shadow-lg">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-white/20 text-white flex items-center justify-center">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/20 text-white">
                    {t('marketplace', 'Public Marketplace')}
                  </span>
                </div>
                <h4 className="text-xl font-bold text-white">
                  {t('marketplaceCardTitle', 'Buyer Crop Marketplace')}
                </h4>
                <p className="text-sm text-emerald-100 mt-2 leading-relaxed">
                  {t(
                    'marketplaceCardDesc',
                    'Explore verified, lab-tested crops ready for purchase with full chemical spray timelines and downloadable residue certificates.'
                  )}
                </p>
              </div>

              <div className="pt-6 mt-6 border-t border-white/20">
                <Link
                  to="/traceability"
                  className="inline-flex items-center space-x-1.5 text-sm font-bold text-white hover:text-emerald-200"
                >
                  <span>{t('browseHarvests', 'Browse Traceable Harvests')}</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Architectural Pillars */}
      <section id="features" className="py-16 bg-[#F4F9F2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <h2 className="text-xs font-bold text-emerald-700 uppercase tracking-widest mb-2">
              {t('pillarsTitle', 'Agricultural Rigor')}
            </h2>
            <h3 className="text-3xl font-black text-slate-900 tracking-tight">
              {t('pillarsHeading', 'Designed for Authentic Indian Farming Realities')}
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-xs">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center mb-4">
                <Layers className="w-5 h-5" />
              </div>
              <h5 className="font-bold text-slate-900 text-base">{t('pillarAreaTitle', 'Active Cultivated Area')}</h5>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                {t('pillarAreaDesc', 'Dosage calculations strictly adjust if a crop portion suffers partial failure, preventing dangerous over-concentration.')}
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-xs">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center mb-4">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h5 className="font-bold text-slate-900 text-base">{t('pillarLabelTitle', 'CIB&RC Label Strictness')}</h5>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                {t('pillarLabelDesc', 'Every pesticide application is validated against registered government labels for targeted pest, dilution, and dosage limits.')}
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-xs">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center mb-4">
                <Calendar className="w-5 h-5" />
              </div>
              <h5 className="font-bold text-slate-900 text-base">{t('pillarPhiTitle', 'Pre-Harvest Interval (PHI)')}</h5>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                {t('pillarPhiDesc', 'Harvesting cannot be confirmed if the safety breakdown interval of any applied chemical has not safely elapsed.')}
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-xs">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center mb-4">
                <FlaskConical className="w-5 h-5" />
              </div>
              <h5 className="font-bold text-slate-900 text-base">{t('pillarLabTitle', 'LC-MS/MS Residue Testing')}</h5>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                {t('pillarLabDesc', 'Accredited testing labs log quantitative pesticide residue levels compared directly with official FSSAI/Codex MRL standards.')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-slate-900 text-slate-400 py-12 border-t border-slate-800 text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white">
              <Sprout className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-white">{t('brandName', 'Smart AgriTrace')}</div>
              <div className="text-xs text-slate-400">{t('systemTitle', 'Pesticide & Fertilizer Management System')}</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-xs text-slate-400">
            <Link to="/login" className="hover:text-white">{t('signInLogin', 'Role Login')}</Link>
            <Link to="/register/farmer" className="hover:text-white">{t('farmerRegister', 'Farmer Sign Up')}</Link>
            <Link to="/traceability" className="hover:text-white">{t('marketplace', 'Buyer Marketplace')}</Link>
            <span>{t('footerCompliance', 'Compliant with CIB&RC & FSSAI Standards')}</span>
          </div>

          <div className="text-xs text-slate-400">
            &copy; 2026 {t('footerCopy', 'Smart AgriTrace Platform. All rights reserved.')}
          </div>
        </div>
      </footer>
    </div>
  );
};
export default HomePage;
