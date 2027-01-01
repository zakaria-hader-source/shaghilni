import React, { useState, useEffect } from 'react';
import {
  Shield, CheckCircle, AlertOctagon, Check, X, Building2, Mail, Phone, Cloud, Users,
  Search, FileBadge, AlertTriangle, XCircle, Loader2, MapPin, Briefcase
} from 'lucide-react';
import { translations } from '../data/mockData';
import { CLOUD_API_URL, getSavedFirebaseConfig, saveFirebaseConfig } from '../services/cloudDb';
import {
  loadIrbidRegistry,
  verifyStoreInRegistry,
  searchIrbidRegistry,
  STATUS_DISSOLVED_MESSAGE,
  RECORD_NOT_FOUND_MESSAGE
} from '../services/registryLookup';

export default function AdminView({
  lang,
  earlyTerminations = [],
  pendingStores = [],
  workersCount = 0,
  verifiedStoresCount = 0,
  completedShiftsCount = 0,
  cloudStatus = 'connected',
  onApproveStoreCR,
  onRejectStoreCR,
  onManualSync
}) {
  const t = translations[lang];
  const [adminToast, setAdminToast] = useState(null);
  const [toastTone, setToastTone] = useState('emerald'); // 'emerald' | 'rose'
  const [showCloudCfg, setShowCloudCfg] = useState(false);
  const [firebaseJson, setFirebaseJson] = useState(() => {
    const saved = getSavedFirebaseConfig();
    return saved ? JSON.stringify(saved, null, 2) : '';
  });

  // Irbid Chamber of Commerce (2027icc) official registry state
  const [registry, setRegistry] = useState([]);
  const [registryLoading, setRegistryLoading] = useState(true);
  const [registryError, setRegistryError] = useState('');

  // Manual Live Registry Lookup state
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResult, setLookupResult] = useState(null);

  useEffect(() => {
    let active = true;
    setRegistryLoading(true);
    loadIrbidRegistry()
      .then((data) => {
        if (!active) return;
        setRegistry(data);
        setRegistryError('');
      })
      .catch(() => {
        if (!active) return;
        setRegistryError(
          lang === 'ar'
            ? 'تعذّر تحميل سجل غرفة تجارة إربد.'
            : 'Failed to load Irbid Chamber of Commerce registry.'
        );
      })
      .finally(() => {
        if (active) setRegistryLoading(false);
      });
    return () => { active = false; };
  }, []);

  const getText = (val) => (typeof val === 'object' && val !== null ? (val[lang] || val.ar || val.en || '') : (val ?? ''));

  const showToast = (msg, tone = 'emerald', duration = 6000) => {
    setToastTone(tone);
    setAdminToast(msg);
    setTimeout(() => setAdminToast(null), duration);
  };

  const handleApproveStore = (store, verification) => {
    if (!verification || !verification.found) {
      showToast(RECORD_NOT_FOUND_MESSAGE, 'rose', 6000);
      return;
    }
    if (!verification.active) {
      showToast(STATUS_DISSOLVED_MESSAGE, 'rose', 6000);
      return;
    }
    if (onApproveStoreCR) onApproveStoreCR(store.id);
    const regNo = store.registrationNo || store.crNo || '';
    showToast(
      lang === 'ar'
        ? `تم توثيق رقم التسجيل (${regNo}) للمحل "${getText(store.name)}" بنجاح (حالة المصلحة: عامله ✓)! يمكنه الآن تسجيل الدخول بحسابه (${store.email}).`
        : `Approved Registration No. (${regNo}) for "${getText(store.name)}"! They can now sign in with ${store.email}.`,
      'emerald',
      6000
    );
  };

  const handleRejectStore = (store, verification) => {
    let reason = '';
    if (verification && !verification.found) {
      reason = RECORD_NOT_FOUND_MESSAGE;
    } else if (verification && !verification.active) {
      reason = STATUS_DISSOLVED_MESSAGE;
    }
    if (onRejectStoreCR) onRejectStoreCR(store.id, reason);
    showToast(
      reason
        ? `${getText(store.name)}: ${reason}`
        : lang === 'ar'
          ? `تم رفض طلب توثيق "${getText(store.name)}".`
          : `Rejected verification request for "${getText(store.name)}".`,
      'rose',
      6000
    );
  };

  const handleManualLookup = (e) => {
    e.preventDefault();
    if (!lookupQuery.trim()) {
      setLookupResult(null);
      return;
    }
    const res = searchIrbidRegistry(lookupQuery, registry, 10);
    setLookupResult(res);
  };

  const handleSaveFirebase = (e) => {
    e.preventDefault();
    if (!firebaseJson.trim()) {
      saveFirebaseConfig(null);
      showToast(lang === 'ar' ? 'تم الرجوع إلى السيرفر السحابي المجاني الافتراضي.' : 'Switched back to default free cloud server.');
      setShowCloudCfg(false);
      if (onManualSync) onManualSync();
      return;
    }
    try {
      const parsed = JSON.parse(firebaseJson);
      saveFirebaseConfig(parsed);
      showToast(lang === 'ar' ? 'تم حفظ إعدادات Firebase Firestore بنجاح!' : 'Firebase Firestore config saved!');
      setShowCloudCfg(false);
      if (onManualSync) onManualSync();
    } catch {
      showToast(lang === 'ar' ? 'صيغة JSON غير صحيحة.' : 'Invalid JSON format.', 'rose');
    }
  };

  return (
    <div className="space-y-6">
      {adminToast && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs font-bold flex items-center justify-between gap-3 shadow-sm animate-fade-in border ${
            toastTone === 'rose'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {toastTone === 'rose' ? (
              <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span>{adminToast}</span>
          </div>
          <button
            onClick={() => setAdminToast(null)}
            className={toastTone === 'rose' ? 'text-rose-500 hover:text-rose-700' : 'text-emerald-500 hover:text-emerald-700'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Admin Top Header (100% Real Production KPIs — Zero Fake Numbers!) */}
      <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-lg flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-brand-500/20 border border-brand-400 text-brand-400 flex items-center justify-center font-bold">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold">{t.roleAdmin}</h2>
            <p className="text-xs text-slate-400">
              {lang === 'ar'
                ? 'لوحة إدارة النظام الحقيقية — توثيق رقم التسجيل عبر سجل غرفة تجارة إربد والتدقيق القانوني'
                : 'Live Production Admin Dashboard — Irbid Chamber of Commerce Registration Verification & Legal Audit'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:w-auto text-center">
          <div className="bg-slate-800 p-2.5 rounded-xl border border-slate-700">
            <span className="text-[10px] text-slate-400 block">{lang === 'ar' ? 'الباحثين المسجلين' : 'Workers'}</span>
            <span className="text-base font-black text-sky-400">{workersCount}</span>
          </div>
          <div className="bg-slate-800 p-2.5 rounded-xl border border-slate-700">
            <span className="text-[10px] text-slate-400 block">{lang === 'ar' ? 'محلات موثّقة' : 'Stores'}</span>
            <span className="text-base font-black text-brand-400">{verifiedStoresCount}</span>
          </div>
          <div className="bg-slate-800 p-2.5 rounded-xl border border-slate-700">
            <span className="text-[10px] text-slate-400 block">{lang === 'ar' ? 'ورديات مكتملة' : 'Completed'}</span>
            <span className="text-base font-black text-emerald-400">{completedShiftsCount}</span>
          </div>
          <div className="bg-slate-800 p-2.5 rounded-xl border border-slate-700">
            <span className="text-[10px] text-slate-400 block">{lang === 'ar' ? 'تقارير إنهاء مبكر' : 'Early Dismiss'}</span>
            <span className="text-base font-black text-rose-400">{earlyTerminations.length}</span>
          </div>
        </div>
      </div>

      {/* Live Cloud Server Status Banner */}
      <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
            cloudStatus === 'connected' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
          }`}>
            <Cloud className="w-5 h-5" />
          </div>
          <div>
            <p className="font-bold text-slate-900">
              {lang === 'ar' ? 'السيرفر السحابي العالمي المجاني' : 'Global Free Cloud Server'}
              {' • '}
              <span className={cloudStatus === 'connected' ? 'text-emerald-600' : 'text-amber-600'}>
                {cloudStatus === 'connected' ? t.cloudConnected : t.cloudOffline}
              </span>
            </p>
            <p className="text-[11px] text-slate-500 font-mono truncate max-w-md" dir="ltr">
              {getSavedFirebaseConfig() ? 'Firebase Firestore (Custom)' : CLOUD_API_URL}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowCloudCfg(!showCloudCfg)}
          className="text-xs font-bold text-brand-700 bg-brand-50 hover:bg-brand-100 border border-brand-200 px-3 py-2 rounded-xl self-start sm:self-auto"
        >
          {lang === 'ar' ? 'إعدادات Firebase (اختياري)' : 'Optional Firebase Config'}
        </button>
      </div>

      {showCloudCfg && (
        <form onSubmit={handleSaveFirebase} className="bg-white border border-slate-200 rounded-3xl p-5 space-y-3 text-xs">
          <p className="font-bold text-slate-800">
            {lang === 'ar'
              ? 'يعمل الخادم السحابي المجاني تلقائياً. إذا أردت ربطه بمشروع Firebase خاص بك، الصق إعدادات firebaseConfig بصيغة JSON هنا:'
              : 'Free global cloud sync is active by default. Paste your own Firebase web config JSON here if you want to switch to Firestore:'}
          </p>
          <textarea
            dir="ltr"
            rows={5}
            value={firebaseJson}
            onChange={(e) => setFirebaseJson(e.target.value)}
            placeholder='{"apiKey":"...","authDomain":"...","projectId":"..."}'
            className="w-full font-mono text-xs p-3 rounded-2xl border border-slate-300 bg-slate-50"
          />
          <div className="flex gap-2">
            <button type="submit" className="bg-brand-600 text-white font-bold px-4 py-2 rounded-xl">
              {t.saveChanges}
            </button>
            <button type="button" onClick={() => setShowCloudCfg(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold">
              {t.cancel}
            </button>
          </div>
        </form>
      )}

      {/* Irbid Chamber of Commerce Live Registry Lookup (2027icc) */}
      <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileBadge className="w-4 h-4 text-brand-600" />
              <span>
                {lang === 'ar'
                  ? 'الاستعلام المباشر في سجل غرفة تجارة إربد (2027)'
                  : 'Irbid Chamber of Commerce Live Registry Lookup (2027)'}
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {lang === 'ar'
                ? 'ابحث برقم التسجيل (رقم تسجيل الوزارة) أو اسم المحل للتحقق من وجود السجل وأن حالة المصلحة «عامله».'
                : 'Search by Registration No. (Ministry Reg. No.) or Store Name to verify existence and active status (عامله).'}
            </p>
          </div>

          <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border self-start sm:self-auto flex items-center gap-1.5 ${
            registryLoading
              ? 'bg-slate-100 text-slate-600 border-slate-200'
              : registryError
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
          }`}>
            {registryLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{lang === 'ar' ? 'جاري تحميل السجل...' : 'Loading registry...'}</span>
              </>
            ) : registryError ? (
              <span>{registryError}</span>
            ) : (
              <>
                <CheckCircle className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ar'
                    ? `${registry.length.toLocaleString()} منشأة مسجلة`
                    : `${registry.length.toLocaleString()} Registered Records`}
                </span>
              </>
            )}
          </span>
        </div>

        <form onSubmit={handleManualLookup} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="text"
              value={lookupQuery}
              onChange={(e) => {
                setLookupQuery(e.target.value);
                if (!e.target.value.trim()) setLookupResult(null);
              }}
              placeholder={
                lang === 'ar'
                  ? 'أدخل رقم التسجيل (مثلاً: 2712) أو اسم المحل...'
                  : 'Enter Registration No. (e.g. 2712) or Business Name...'
              }
              className="w-full text-xs font-medium ps-10 pe-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <button
            type="submit"
            disabled={registryLoading}
            className="bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 shrink-0"
          >
            <Search className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'سحب البيانات والتحقق' : 'Pull & Verify'}</span>
          </button>
          {lookupResult && (
            <button
              type="button"
              onClick={() => {
                setLookupQuery('');
                setLookupResult(null);
              }}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3.5 py-2.5 rounded-xl transition"
            >
              {lang === 'ar' ? 'مسح' : 'Clear'}
            </button>
          )}
        </form>

        {lookupResult && !lookupResult.emptyQuery && (
          <div className="space-y-2.5 pt-1">
            {!lookupResult.found ? (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs font-bold text-rose-800 flex items-center gap-2">
                <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{lookupResult.message || RECORD_NOT_FOUND_MESSAGE}</span>
              </div>
            ) : (
              lookupResult.matches.map((item, idx) => (
                <div
                  key={`${item.record.r}-${item.record.id}-${idx}`}
                  className={`p-3.5 rounded-2xl border text-xs space-y-2 ${
                    item.active
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : 'bg-rose-50/80 border-rose-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900">{item.record.n}</span>
                      {item.record.t && (
                        <span className="text-[11px] bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md font-semibold">
                          {lang === 'ar' ? `الاسم التجاري: ${item.record.t}` : `Trade: ${item.record.t}`}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] font-bold bg-slate-900 text-white px-2.5 py-0.5 rounded-md">
                        {lang === 'ar' ? `رقم التسجيل: ${item.record.r}` : `Reg. No.: ${item.record.r}`}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                          item.active
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : 'bg-rose-100 text-rose-800 border-rose-300'
                        }`}
                      >
                        {lang === 'ar'
                          ? `حالة المصلحة: ${item.record.s || 'مفسوخ'}`
                          : `Status: ${item.record.s || 'Dissolved'}`}
                      </span>
                    </div>
                  </div>

                  {!item.active && (
                    <div className="p-2.5 bg-rose-100 border border-rose-300 rounded-xl text-rose-900 font-bold flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" />
                      <span>{item.message || STATUS_DISSOLVED_MESSAGE}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-600">
                    <span className="flex items-center gap-1">
                      <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{item.record.p}{item.record.c ? ` (${item.record.c})` : ''}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{item.record.a || 'إربد'}</span>
                    </span>
                    <span className="font-mono text-slate-500">
                      {lang === 'ar'
                        ? `الرقم الوطني للمنشأة: ${item.record.e || '—'} • آخر ترخيص: ${item.record.y || '—'}`
                        : `Entity ID: ${item.record.e || '—'} • Last License: ${item.record.y || '—'}`}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT: Store Registration Number Approval Queue */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-brand-600" />
              <span>{lang === 'ar' ? 'طلبات توثيق رقم التسجيل للمحلات' : 'Store Registration No. Verification Queue'}</span>
            </h3>
            <span className="text-xs font-bold bg-amber-50 text-amber-600 px-2 py-0.5 rounded-full border border-amber-200">
              {pendingStores.length} {lang === 'ar' ? 'بانتظار القبول' : 'Pending'}
            </span>
          </div>

          {pendingStores.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">
              {lang === 'ar' ? 'لا توجد طلبات متاجر بانتظار التوثيق حالياً ✓' : 'No pending store registration requests right now ✓'}
            </p>
          ) : (
            <div className="space-y-3">
              {pendingStores.map(store => {
                const regNo = store.registrationNo || store.crNo || '';
                const verification = !registryLoading
                  ? verifyStoreInRegistry({ registrationNo: regNo, storeName: getText(store.name) }, registry)
                  : null;
                const canApprove = Boolean(verification && verification.found && verification.active);

                return (
                  <div key={store.id} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">{getText(store.name)}</h4>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          {getText(store.ownerName)} • {store.businessType || ''}
                        </p>
                        <p className="text-[11px] text-slate-500">{getText(store.address || store.city)}</p>
                        <div className="flex flex-wrap gap-3 mt-1.5 text-[11px] font-mono text-brand-700" dir="ltr">
                          <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{store.email}</span>
                          <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{store.phone}</span>
                        </div>
                      </div>
                      <span className="font-mono text-[10px] font-bold bg-slate-900 text-white px-2.5 py-1 rounded-md shrink-0">
                        {lang === 'ar' ? `رقم التسجيل: ${regNo || '—'}` : `Reg. No.: ${regNo || '—'}`}
                      </span>
                    </div>

                    {/* Automatic Irbid Chamber of Commerce Verification Box */}
                    {registryLoading ? (
                      <div className="p-3 bg-white border border-slate-200 rounded-xl text-[11px] text-slate-500 flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-600" />
                        <span>{lang === 'ar' ? 'جاري التحقق من رقم التسجيل في سجل غرفة تجارة إربد...' : 'Verifying Registration No. in Irbid Chamber registry...'}</span>
                      </div>
                    ) : verification && !verification.found ? (
                      <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs space-y-1">
                        <div className="flex items-center gap-2 text-rose-800 font-bold">
                          <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                          <span>{RECORD_NOT_FOUND_MESSAGE}</span>
                        </div>
                        <p className="text-[11px] text-rose-600">
                          {lang === 'ar'
                            ? `لم يتم العثور على رقم التسجيل (${regNo || 'فارغ'}) في قاعدة بيانات غرفة تجارة إربد.`
                            : `Registration No. (${regNo || 'empty'}) was not found in the Irbid Chamber of Commerce registry.`}
                        </p>
                      </div>
                    ) : verification && !verification.active ? (
                      <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl text-xs space-y-1.5">
                        <div className="flex items-center gap-2 text-rose-900 font-bold">
                          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                          <span>{STATUS_DISSOLVED_MESSAGE}</span>
                        </div>
                        <div className="text-[11px] text-rose-700 space-y-0.5 bg-white/80 p-2 rounded-lg border border-rose-100">
                          <div><strong>{lang === 'ar' ? 'الاسم في السجل:' : 'Registered Name:'}</strong> {verification.record.n}</div>
                          <div><strong>{lang === 'ar' ? 'حالة المصلحة:' : 'Status:'}</strong> {verification.record.s || 'مفسوخ'}</div>
                          <div><strong>{lang === 'ar' ? 'المهنة:' : 'Activity:'}</strong> {verification.record.p}</div>
                        </div>
                      </div>
                    ) : verification && verification.active ? (
                      <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] space-y-1.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="font-bold text-emerald-800 flex items-center gap-1.5">
                            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>
                              {lang === 'ar'
                                ? 'سجل موثّق في غرفة تجارة إربد'
                                : 'Verified in Irbid Chamber of Commerce'}
                            </span>
                          </span>
                          <span className="font-bold bg-emerald-100 text-emerald-900 border border-emerald-300 px-2 py-0.5 rounded-full">
                            {lang === 'ar' ? `حالة المصلحة: ${verification.record.s} ✓` : `Status: ${verification.record.s} ✓`}
                          </span>
                        </div>
                        <div className="bg-white/90 rounded-lg p-2 border border-emerald-100 text-slate-700 space-y-0.5">
                          <div><strong>{lang === 'ar' ? 'الاسم المسجل:' : 'Official Name:'}</strong> {verification.record.n}</div>
                          {verification.record.t && (
                            <div><strong>{lang === 'ar' ? 'الاسم التجاري:' : 'Trade Name:'}</strong> {verification.record.t}</div>
                          )}
                          <div><strong>{lang === 'ar' ? 'المهنة / القطاع:' : 'Activity:'}</strong> {verification.record.p}{verification.record.c ? ` — ${verification.record.c}` : ''}</div>
                          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-slate-500 pt-0.5">
                            <span>{lang === 'ar' ? `العنوان: ${verification.record.a || 'إربد'}` : `Address: ${verification.record.a || 'Irbid'}`}</span>
                            <span dir="ltr">{lang === 'ar' ? `الوطني للمنشأة: ${verification.record.e || '—'}` : `Entity ID: ${verification.record.e || '—'}`}</span>
                            <span>{lang === 'ar' ? `آخر ترخيص: ${verification.record.y || '—'}` : `Last License: ${verification.record.y || '—'}`}</span>
                          </div>
                        </div>
                      </div>
                    ) : null}

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                      <button
                        onClick={() => handleApproveStore(store, verification)}
                        disabled={!canApprove}
                        title={
                          !canApprove
                            ? (verification?.message || (lang === 'ar' ? 'يجب أن يكون السجل موجوداً وحالة المصلحة «عامله»' : 'Must exist in registry with active status'))
                            : ''
                        }
                        className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs font-bold px-3.5 py-1.5 rounded-xl transition shadow-sm"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'اعتماد وتوثيق رقم التسجيل' : 'Approve Registration'}</span>
                      </button>
                      <button
                        onClick={() => handleRejectStore(store, verification)}
                        className="flex items-center gap-1 bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-bold px-3 py-1.5 rounded-xl transition"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'رفض' : 'Reject'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT: Tamper-Proof Early Termination Audit Log */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <AlertOctagon className="w-4 h-4 text-rose-600" />
              <span>{lang === 'ar' ? 'سجل الإنهاء المبكر القانوني' : 'Tamper-Proof Early Termination Audit Log'}</span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {lang === 'ar' ? 'سجل إلكتروني دائم وموثّق يحفظ حق الموظف والمحل' : 'Permanent legal audit trail recording party, time, hours, and verified cause'}
            </p>
          </div>

          {earlyTerminations.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
              <Users className="w-7 h-7 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-500">
                {lang === 'ar' ? 'لا توجد أي تقارير إنهاء مبكر مسجّلة حتى الآن — السجل نظيف!' : 'No early termination reports logged yet — clean audit trail!'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {earlyTerminations.map(record => (
                <div key={record.id} className="p-3.5 bg-rose-50/50 border border-rose-200 rounded-2xl text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-md">
                      {record.id}
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium">{record.timestamp}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-slate-700">
                    <div>
                      <span className="text-slate-400 block text-[10px]">{lang === 'ar' ? 'الوردية / المحل:' : 'Shift / Store:'}</span>
                      <span className="font-bold">{record.shiftTitle} ({record.businessName})</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">{lang === 'ar' ? 'الجهة المنفذة:' : 'Terminated By:'}</span>
                      <span className="font-bold text-rose-700">{record.terminatedBy}</span>
                    </div>
                  </div>

                  <div className="bg-white p-2.5 rounded-xl border border-rose-100">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">{lang === 'ar' ? 'السبب الموثّق:' : 'Logged Reason:'}</span>
                    <p className="text-slate-800 font-semibold mt-0.5">{record.reason}</p>
                    {record.notes && record.notes !== 'No notes provided' && (
                      <p className="text-[11px] text-slate-500 italic mt-1">"{record.notes}"</p>
                    )}
                  </div>

                  <div className="flex justify-between items-center text-[11px] text-slate-500 pt-1">
                    <span>{lang === 'ar' ? 'الوقت الفعلي:' : 'Clocked Time:'} <b>{record.hoursWorked} hrs</b></span>
                    <span>{lang === 'ar' ? 'المبلغ المستحق:' : 'Exact Pay:'} <b className="text-emerald-600">{record.partialPay} JOD</b></span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
