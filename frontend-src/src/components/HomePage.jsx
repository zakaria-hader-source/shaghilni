import React, { useState } from 'react';
import {
  Briefcase, Search, Globe, ChevronDown, MapPin, Clock,
  Users, Store, ShieldCheck, MessageCircle, X, Cloud, Sparkles
} from 'lucide-react';
import { translations, SKILLS_CATALOG, IRBID_WORK_GALLERY, getSkillLabel } from '../data/mockData';

export default function HomePage({
  lang,
  setLang,
  jobs = [],
  cloudStatus = 'connected',
  onGoToLogin,
  onGoToRegister
}) {
  const t = translations[lang];
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState('all');
  const [helpOpen, setHelpOpen] = useState(false);

  const getText = (val) => (typeof val === 'object' && val !== null ? (val[lang] || val.ar || val.en || '') : (val ?? ''));

  const filteredJobs = jobs.filter(j => {
    const matchCat = searchCategory === 'all' || j.category === searchCategory;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return matchCat;
    const haystack = [
      getText(j.title),
      getText(j.businessName),
      getText(j.location),
      getSkillLabel(j.category, lang)
    ].join(' ').toLowerCase();
    return matchCat && haystack.includes(q);
  });

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const el = document.getElementById('live-shifts-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col justify-between selection:bg-brand-600 selection:text-white">
      <div>
        {/* ============ TOP WHITE NAVIGATION BAR (Broadcom Portal Style) ============ */}
        <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-6">
              {/* Brand */}
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-rose-600 to-brand-700 text-white flex items-center justify-center shadow-sm">
                  <Briefcase className="w-5 h-5" />
                </div>
                <span className="text-xl font-black tracking-tight text-slate-900">
                  {t.appName}
                </span>
              </div>

              {/* Clean Horizontal Nav Links */}
              <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600">
                <a href="#solutions-section" className="hover:text-brand-700 transition">
                  {lang === 'ar' ? 'الخدمات' : 'Solutions'}
                </a>
                <a href="#irbid-gallery-section" className="hover:text-brand-700 transition">
                  {lang === 'ar' ? 'سوق عمل إربد' : 'Irbid Workplaces'}
                </a>
                <a href="#live-shifts-section" className="hover:text-brand-700 transition">
                  {lang === 'ar' ? 'الورديات المتاحة' : 'Open Shifts'}
                </a>
                <button onClick={() => onGoToRegister('store')} className="hover:text-brand-700 transition">
                  {lang === 'ar' ? 'لأصحاب المحلات' : 'For Stores'}
                </button>
              </nav>
            </div>

            {/* Right: Cloud status + Lang + Login | Register */}
            <div className="flex items-center gap-3 text-xs font-semibold">
              <span
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                  cloudStatus === 'connected'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                <Cloud className="w-3.5 h-3.5" />
                <span>{cloudStatus === 'connected' ? t.cloudConnected : t.cloudSyncing}</span>
              </span>

              <button
                onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition"
              >
                <Globe className="w-3.5 h-3.5 text-brand-600" />
                <span>{lang === 'ar' ? 'English' : 'عربي'}</span>
              </button>

              <div className="flex items-center gap-2 text-slate-700">
                <button
                  onClick={() => onGoToLogin('worker')}
                  className="hover:text-brand-700 font-bold transition"
                >
                  {t.loginTab}
                </button>
                <span className="text-slate-300">|</span>
                <button
                  onClick={() => onGoToRegister('worker')}
                  className="text-brand-700 hover:text-brand-800 font-bold transition"
                >
                  {t.registerTab}
                </button>
              </div>
            </div>
          </div>

          {/* Slim Secondary Sub-Nav Strip (like Broadcom Software v Hardware v) */}
          <div className="bg-slate-50 border-t border-slate-200/80">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 h-10 flex items-center gap-6 text-xs font-semibold text-slate-600 overflow-x-auto no-scrollbar">
              <button
                onClick={() => onGoToLogin('worker')}
                className="flex items-center gap-1 hover:text-brand-700 shrink-0 transition"
              >
                <span>{lang === 'ar' ? 'بوابة الباحثين عن عمل' : 'Job Seekers'}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>
              <button
                onClick={() => onGoToLogin('store')}
                className="flex items-center gap-1 hover:text-brand-700 shrink-0 transition"
              >
                <span>{lang === 'ar' ? 'بوابة المتاجر والمطاعم' : 'Shop Owners'}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>
              <a
                href="#irbid-gallery-section"
                className="flex items-center gap-1 hover:text-brand-700 shrink-0 transition"
              >
                <span>{lang === 'ar' ? 'مدينة إربد — الأردن' : 'Irbid, Jordan'}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </a>
            </div>
          </div>
        </header>

        {/* ============ FULL-WIDTH GRADIENT HERO BANNER (Broadcom Style) ============ */}
        <section className="relative overflow-hidden bg-gradient-to-r from-[#b91c47] via-[#2b1f6b] to-[#1f629a] py-16 sm:py-20 px-4">
          {/* Subtle decorative wave / architectural pattern matching hero texture */}
          <div className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage:
                'radial-gradient(circle at 15% 50%, rgba(255,255,255,0.28) 0%, transparent 45%), radial-gradient(circle at 85% 30%, rgba(56,189,248,0.3) 0%, transparent 40%), repeating-linear-gradient(-35deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 2px, transparent 2px, transparent 28px)'
            }}
          />

          <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6">
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight drop-shadow-sm">
              {t.homeWelcome}
            </h1>

            {/* Unified Search Bar (Exact Broadcom Support Search Box Structure) */}
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-2xl mx-auto bg-white rounded-md shadow-2xl p-1.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5"
            >
              <div className="flex-1 flex items-center gap-2 px-3 py-2">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.homeSearchPlaceholder}
                  className="w-full text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none bg-transparent"
                />
              </div>

              <div className="sm:border-s border-slate-200 px-2 py-1">
                <select
                  value={searchCategory}
                  onChange={(e) => setSearchCategory(e.target.value)}
                  className="w-full sm:w-44 text-xs font-semibold text-slate-700 bg-transparent py-1.5 px-2 focus:outline-none cursor-pointer"
                >
                  <option value="all">{t.homeSearchAll}</option>
                  {SKILLS_CATALOG.map(s => (
                    <option key={s.id} value={s.id}>{s[lang]}</option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="bg-[#0e6692] hover:bg-[#0b5276] text-white text-xs font-bold px-6 py-2.5 rounded transition shrink-0"
              >
                {t.homeSearchBtn}
              </button>
            </form>

            <p className="text-xs sm:text-sm italic text-white/90 max-w-2xl mx-auto">
              {t.homeHeroSub}
            </p>
          </div>
        </section>

        {/* ============ "FIND SOLUTIONS" 3 ELEVATED CARDS (Broadcom Layout) ============ */}
        <section id="solutions-section" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-10">
          {/* Centered Heading with Horizontal Lines */}
          <div className="flex items-center gap-4">
            <div className="flex-1 h-px bg-slate-200"></div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-800 shrink-0">
              {t.homeFindSolutions}
            </h2>
            <div className="flex-1 h-px bg-slate-200"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Card 1 */}
            <div className="bg-white border border-slate-200/80 rounded-lg p-7 shadow-md hover:shadow-xl transition flex flex-col justify-between space-y-5">
              <div className="space-y-3 text-center">
                <div className="w-11 h-11 rounded-xl bg-sky-50 text-[#0e6692] flex items-center justify-center mx-auto">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-[#0e6692]">{t.homeCard1Title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{t.homeCard1Desc}</p>
              </div>
              <button
                onClick={() => onGoToRegister('worker')}
                className="text-xs font-bold text-[#0e6692] hover:underline self-start"
              >
                {t.homeCard1Cta}
              </button>
            </div>

            {/* Card 2 */}
            <div className="bg-white border border-slate-200/80 rounded-lg p-7 shadow-md hover:shadow-xl transition flex flex-col justify-between space-y-5">
              <div className="space-y-3 text-center">
                <div className="w-11 h-11 rounded-xl bg-sky-50 text-[#0e6692] flex items-center justify-center mx-auto">
                  <Store className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-[#0e6692]">{t.homeCard2Title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{t.homeCard2Desc}</p>
              </div>
              <button
                onClick={() => onGoToRegister('store')}
                className="text-xs font-bold text-[#0e6692] hover:underline self-start"
              >
                {t.homeCard2Cta}
              </button>
            </div>

            {/* Card 3 */}
            <div className="bg-white border border-slate-200/80 rounded-lg p-7 shadow-md hover:shadow-xl transition flex flex-col justify-between space-y-5">
              <div className="space-y-3 text-center">
                <div className="w-11 h-11 rounded-xl bg-sky-50 text-[#0e6692] flex items-center justify-center mx-auto">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-[#0e6692]">{t.homeCard3Title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{t.homeCard3Desc}</p>
              </div>
              <button
                onClick={() => onGoToLogin('worker')}
                className="text-xs font-bold text-[#0e6692] hover:underline self-start"
              >
                {t.homeCard3Cta}
              </button>
            </div>
          </div>
        </section>

        {/* ============ REAL IRBID, JORDAN WORKPLACE PHOTO GALLERY ============ */}
        <section id="irbid-gallery-section" className="bg-slate-50 border-y border-slate-200 py-14 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="flex items-center gap-4">
              <div className="flex-1 h-px bg-slate-200"></div>
              <div className="text-center">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  {t.homeIrbidGalleryTitle}
                </h2>
                <p className="text-xs text-slate-500 mt-1">{t.homeIrbidGallerySub}</p>
              </div>
              <div className="flex-1 h-px bg-slate-200"></div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {IRBID_WORK_GALLERY.map((photo, idx) => (
                <div
                  key={photo.id}
                  className={`bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition group ${
                    idx === 0 ? 'sm:col-span-2 lg:col-span-2' : ''
                  }`}
                >
                  <div className="relative h-56 sm:h-64 overflow-hidden bg-slate-200">
                    <img
                      src={photo.src}
                      alt={photo.title[lang]}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      loading="lazy"
                    />
                    <span className="absolute top-3 start-3 bg-slate-900/80 backdrop-blur-sm text-white text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-amber-400" />
                      <span>{photo.tag[lang]}</span>
                    </span>
                  </div>
                  <div className="p-4">
                    <h3 className="text-sm font-bold text-slate-900">{photo.title[lang]}</h3>
                    <p className="text-xs text-slate-500 mt-1">{photo.caption[lang]}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ============ LIVE CLOUD OPEN SHIFTS PREVIEW ============ */}
        <section id="live-shifts-section" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#0e6692]" />
                <span>{t.homeLiveShiftsTitle}</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {filteredJobs.length} {lang === 'ar' ? 'وردية متاحة حالياً من محلات موثّقة' : 'live shifts from verified stores'}
              </p>
            </div>
            <button
              onClick={() => onGoToLogin('worker')}
              className="self-start sm:self-auto bg-[#0e6692] hover:bg-[#0b5276] text-white text-xs font-bold px-4 py-2.5 rounded-lg shadow-sm transition"
            >
              {lang === 'ar' ? 'سجّل دخولك للتقديم' : 'Sign In to Apply'}
            </button>
          </div>

          {filteredJobs.length === 0 ? (
            <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-10 text-center space-y-3">
              <p className="text-sm font-bold text-slate-700">{t.homeNoLiveShifts}</p>
              <div className="flex items-center justify-center gap-3 pt-1">
                <button
                  onClick={() => onGoToRegister('store')}
                  className="bg-[#0e6692] hover:bg-[#0b5276] text-white text-xs font-bold px-4 py-2.5 rounded-lg transition"
                >
                  {t.registerStoreTab}
                </button>
                <button
                  onClick={() => onGoToRegister('worker')}
                  className="bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold px-4 py-2.5 rounded-lg transition"
                >
                  {t.registerWorkerTab}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredJobs.slice(0, 6).map(job => (
                <div key={job.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold text-[#0e6692]">
                      {getSkillLabel(job.category, lang)}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 mt-0.5">{getText(job.title)}</h3>
                    <p className="text-xs text-slate-600">{getText(job.businessName)}</p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-3 pt-2 border-t border-slate-100">
                      <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{getText(job.location)}</span>
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{job.startTime} – {job.endTime}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-sm font-black text-emerald-700">
                      {job.hourlyPay} {t.perHour}
                    </span>
                    <button
                      onClick={() => onGoToLogin('worker')}
                      className="text-xs font-bold text-white bg-[#0e6692] hover:bg-[#0b5276] px-3 py-1.5 rounded-lg transition"
                    >
                      {t.applyNow}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 py-8 px-4 sm:px-6 mt-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-sky-400" />
            <span className="font-bold text-white">{t.appName} — Shaghilni</span>
            <span className="text-slate-500">|</span>
            <span>{lang === 'ar' ? 'مشروع تخرج جامعة اليرموك — إربد، الأردن' : 'Yarmouk University Graduation Project — Irbid, Jordan'}</span>
          </div>
          <span className="text-slate-400 text-[11px]">
            {lang === 'ar' ? 'منصة توظيف جزئي حقيقية متصلة بالسحابة' : 'Live Cloud-Connected On-Demand Staffing Platform'}
          </span>
        </div>
      </footer>

      {/* Floating Bottom Help Pill (Broadcom Style) */}
      <div className="fixed bottom-5 end-5 z-40">
        {helpOpen && (
          <div className="mb-3 w-72 bg-white border border-slate-200 rounded-2xl shadow-2xl p-4 text-xs space-y-2.5 animate-fade-in">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">{lang === 'ar' ? 'مساعدة سريعة — شغلني' : 'Shaghilni Quick Help'}</span>
              <button onClick={() => setHelpOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-slate-600 leading-relaxed">
              {lang === 'ar'
                ? '• إذا كنت تبحث عن عمل: أنشئ حساب باحث عن عمل واختر مهاراتك وقدّم على الورديات.\n• إذا كنت صاحب متجر: أنشئ حساب متجر وانتظر توثيق رقم التسجيل من الإدارة.'
                : '• Job Seekers: Register a worker account, pick your skills, and apply.\n• Shop Owners: Register your store and wait for Admin Registration No. approval.'}
            </p>
            <div className="flex gap-2 pt-1">
              <button onClick={() => onGoToRegister('worker')} className="flex-1 bg-[#0e6692] text-white font-bold py-1.5 rounded-lg">
                {t.registerWorkerTab}
              </button>
              <button onClick={() => onGoToRegister('store')} className="flex-1 bg-slate-100 text-slate-800 font-bold py-1.5 rounded-lg">
                {t.registerStoreTab}
              </button>
            </div>
          </div>
        )}
        <button
          onClick={() => setHelpOpen(!helpOpen)}
          className="flex items-center gap-2 bg-[#1c2340] hover:bg-[#141930] text-white text-xs font-bold px-4 py-3 rounded-full shadow-xl transition"
        >
          <MessageCircle className="w-4 h-4 text-sky-400" />
          <span>{t.homeHelpBtn}</span>
        </button>
      </div>
    </div>
  );
}
