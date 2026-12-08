import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  Clock,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  LogIn,
  CloudSun,
  FlaskConical,
  Briefcase,
  TrendingUp,
} from 'lucide-react';
import { useLanguage, LanguageSelector } from '../features/i18n/LanguageContext';

export const HomePage: React.FC = () => {
  const { t } = useLanguage();

  const capabilities = [
    {
      label: t('sysCapWeather', 'Weather-based advisories'),
      icon: CloudSun,
    },
    {
      label: t('sysCapTracking', 'Application and harvest safety tracking'),
      icon: CheckCircle2,
    },
    {
      label: t('sysCapLab', 'Laboratory residue reporting'),
      icon: FlaskConical,
    },
    {
      label: t('sysCapOfficer', 'Agricultural officer verification'),
      icon: Briefcase,
    },
    {
      label: t('sysCapTraceability', 'Crop traceability'),
      icon: TrendingUp,
    },
  ];

  return (
    <div id="top" className="min-h-screen bg-[#F6F8F7] text-slate-900 flex flex-col font-sans">
      {/* Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center space-x-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#0F3D19] flex items-center justify-center text-white shadow-sm">
              <Sprout className="w-5 h-5 text-emerald-200" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              {t('brandName', 'AgriSafe')}
            </span>
          </Link>

          <nav className="hidden md:flex items-center space-x-8 text-sm font-medium text-slate-600">
            <a href="#top" className="hover:text-emerald-800 transition-colors">
              {t('navHome', 'Home')}
            </a>
            <a href="#capabilities" className="hover:text-emerald-800 transition-colors">
              {t('navCapabilities', 'Capabilities')}
            </a>
            <Link to="/traceability" className="hover:text-emerald-800 transition-colors">
              {t('marketplace', 'Crop Traceability')}
            </Link>
          </nav>

          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            <LanguageSelector variant="outline" />
            <Link
              to="/login"
              className="px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              {t('signInLogin', 'Login')}
            </Link>
            <Link
              to="/register/farmer"
              className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold shadow-sm transition-colors"
            >
              {t('getStarted', 'Get Started')}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white to-[#F6F8F7] border-b border-slate-200/80 py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center space-x-2 bg-emerald-50 border border-emerald-200/80 px-3 py-1 rounded-full text-emerald-800 text-xs font-semibold">
                <Sprout className="w-3.5 h-3.5" />
                <span>{t('officialCompliance', 'Crop Protection & Chemical Safety')}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 tracking-tight leading-[1.15]">
                {t('heroTitle', 'Smarter Agricultural Chemical Management')}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                {t(
                  'heroDescription',
                  'Helping farmers make informed decisions about agricultural chemical application, purchase requirements and crop safety.'
                )}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to="/login"
                  className="inline-flex items-center space-x-2 px-6 py-3.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-sm sm:text-base shadow-sm"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{t('loginToPortal', 'Login to Portal')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <a
                  href="#capabilities"
                  className="inline-flex items-center px-6 py-3.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm sm:text-base shadow-sm"
                >
                  {t('learnMore', 'Learn More')}
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-3xl overflow-hidden border border-slate-200/90 bg-white p-2 shadow-card-hover">
                <img
                  src="/images/hero-farmer.jpg"
                  alt={t('heroImageAlt', 'Farmer preparing crop protection spray in an agricultural field')}
                  className="w-full h-72 sm:h-[400px] object-cover object-center rounded-2xl"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Two Core Features */}
      <section id="capabilities" className="py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              {t('coreCapabilitiesHeading', 'Core Capabilities')}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Decision support from input purchase to safe harvest
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-7 sm:p-8 shadow-card hover:shadow-card-hover transition-shadow space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-emerald-800 flex items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                {t('capTimingTitle', 'Application Timing')}
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {t(
                  'capTimingDesc',
                  'Guidance on when pesticides or fertilizers should or should not be applied based on weather conditions, crop growth stage and safety intervals.'
                )}
              </p>
              <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2 text-xs text-slate-600">
                <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/70">Crop growth stage</span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/70">Product label rules</span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/70">Pre-Harvest Intervals</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-7 sm:p-8 shadow-card hover:shadow-card-hover transition-shadow space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-emerald-800 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                {t('capPurchaseTitle', 'Purchase Verification')}
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {t(
                  'capPurchaseDesc',
                  'Support to determine which agricultural products are appropriate to buy, authorized and safe for active cultivated land before purchase.'
                )}
              </p>
              <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2 text-xs text-slate-600">
                <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/70">Active cultivated area</span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/70">Recommended dosage</span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/70">Purchase vs usage logs</span>
              </div>
            </div>
          </div>

          {/* Concise Supporting System Capabilities */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-7 sm:p-8 shadow-card">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-5">
              {t('systemCapabilitiesHeading', 'System Capabilities')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {capabilities.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/70 flex items-start space-x-3"
                  >
                    <Icon className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span className="text-xs sm:text-sm font-medium text-slate-700 leading-snug">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-white border-t border-slate-200 py-8 text-sm text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <Sprout className="w-4 h-4 text-emerald-700" />
              <span className="font-bold text-slate-900">{t('brandName', 'AgriSafe')}</span>
            </div>
            <p className="text-xs text-slate-500">
              {t('footerDescription', 'Practical guidance for safer crop protection, harvest timing, and crop traceability.')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600">
            <Link to="/login" className="hover:text-emerald-800 transition-colors">
              {t('loginToPortal', 'Login to Portal')}
            </Link>
            <Link to="/register/farmer" className="hover:text-emerald-800 transition-colors">
              {t('farmerRegister', 'Farmer Register')}
            </Link>
            <Link to="/traceability" className="hover:text-emerald-800 transition-colors">
              {t('marketplace', 'Crop Traceability')}
            </Link>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-400">
          <span>{t('footerCompliance', 'Aligned with CIB&RC label rules & FSSAI MRL standards.')}</span>
          <span>&copy; 2026 {t('footerCopy', 'AgriSafe. All rights reserved.')}</span>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;
