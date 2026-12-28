import React, { useState } from 'react';
import {
  Shield, CheckCircle, AlertOctagon, Check, X, Building2, Mail, Phone, Cloud, Users
} from 'lucide-react';
import { translations } from '../data/mockData';
import { CLOUD_API_URL, getSavedFirebaseConfig, saveFirebaseConfig } from '../services/cloudDb';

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
  const [showCloudCfg, setShowCloudCfg] = useState(false);
  const [firebaseJson, setFirebaseJson] = useState(() => {
    const saved = getSavedFirebaseConfig();
    return saved ? JSON.stringify(saved, null, 2) : '';
  });

  const getText = (val) => (typeof val === 'object' && val !== null ? (val[lang] || val.ar || val.en || '') : (val ?? ''));

  const handleApproveStore = (store) => {
    if (onApproveStoreCR) onApproveStoreCR(store.id);
    setAdminToast(
      lang === 'ar'
        ? `تم توثيق السجل التجاري لـ "${getText(store.name)}" بنجاح! يمكنه الآن تسجيل الدخول بحسابه (${store.email}).`
        : `Approved CR for "${getText(store.name)}"! They can now sign in with ${store.email}.`
    );
    setTimeout(() => setAdminToast(null), 6000);
  };

  const handleRejectStore = (store) => {
    if (onRejectStoreCR) onRejectStoreCR(store.id);
    setAdminToast(
      lang === 'ar'
        ? `تم رفض طلب توثيق "${getText(store.name)}".`
        : `Rejected verification request for "${getText(store.name)}".`
    );
    setTimeout(() => setAdminToast(null), 5000);
  };

  const handleSaveFirebase = (e) => {
    e.preventDefault();
    if (!firebaseJson.trim()) {
      saveFirebaseConfig(null);
      setAdminToast(lang === 'ar' ? 'تم الرجوع إلى السيرفر السحابي المجاني الافتراضي.' : 'Switched back to default free cloud server.');
      setShowCloudCfg(false);
      if (onManualSync) onManualSync();
      return;
    }
    try {
      const parsed = JSON.parse(firebaseJson);
      saveFirebaseConfig(parsed);
      setAdminToast(lang === 'ar' ? 'تم حفظ إعدادات Firebase Firestore بنجاح!' : 'Firebase Firestore config saved!');
      setShowCloudCfg(false);
      if (onManualSync) onManualSync();
    } catch {
      setAdminToast(lang === 'ar' ? 'صيغة JSON غير صحيحة.' : 'Invalid JSON format.');
    }
  };

  return (
    <div className="space-y-6">
      {adminToast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl px-4 py-3 text-xs font-bold flex items-center justify-between gap-3 shadow-sm animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{adminToast}</span>
          </div>
          <button onClick={() => setAdminToast(null)} className="text-emerald-500 hover:text-emerald-700">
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
                ? 'لوحة إدارة النظام الحقيقية — توثيق المحلات والتدقيق القانوني (إربد، الأردن)'
                : 'Live Production Admin Dashboard — Store Verification & Legal Audit (Irbid, Jordan)'}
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT: Store Commercial Registration Approval Queue */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-brand-600" />
              <span>{lang === 'ar' ? 'طلبات توثيق السجلات التجارية للمحلات' : 'Store CR Verification Queue'}</span>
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
              {pendingStores.map(store => (
                <div key={store.id} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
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
                    <span className="font-mono text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded-md shrink-0">
                      {store.crNo}
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                    <button
                      onClick={() => handleApproveStore(store)}
                      className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-1.5 rounded-xl transition shadow-sm"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'اعتماد وتوثيق السجل' : 'Approve CR'}</span>
                    </button>
                    <button
                      onClick={() => handleRejectStore(store)}
                      className="flex items-center gap-1 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold px-3 py-1.5 rounded-xl transition"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'رفض' : 'Reject'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT: Tamper-Proof Early Termination Audit Log */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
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
