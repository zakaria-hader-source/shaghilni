import React, { useState } from 'react';
import { Shield, CheckCircle, AlertOctagon, Check, X, Building2, Mail } from 'lucide-react';
import { translations } from '../data/mockData';

export default function AdminView({
  lang,
  earlyTerminations = [],
  pendingStores = [],
  verifiedStoresCount = 9,
  onApproveStoreCR,
  onRejectStoreCR
}) {
  const t = translations[lang];
  const [adminToast, setAdminToast] = useState(null);

  const getText = (val) => (typeof val === 'object' && val !== null ? (val[lang] || val.ar || val.en || '') : (val ?? ''));

  const handleApproveStore = (store) => {
    if (onApproveStoreCR) onApproveStoreCR(store.id);
    setAdminToast(
      lang === 'ar'
        ? `تم توثيق السجل التجاري لـ "${getText(store.name)}" بنجاح! هسا بتقدر تفوت بحسابهم (${store.email}).`
        : `Approved CR for "${getText(store.name)}"! You can now sign in with ${store.email}.`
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

      {/* Admin Top Stats Header */}
      <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-brand-500/20 border border-brand-400 text-brand-400 flex items-center justify-center font-bold">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold">{t.roleAdmin}</h2>
            <p className="text-xs text-slate-400">
              {lang === 'ar' 
                ? "لوحة التوثيق والرقابة القانونية وحل النزاعات — إربد وعمّان" 
                : "Verification, Legal Audit & Dispute Resolution Dashboard"}
            </p>
          </div>
        </div>

        {/* Quick KPI badges */}
        <div className="grid grid-cols-3 gap-3 w-full md:w-auto text-center">
          <div className="bg-slate-800 p-2.5 rounded-xl border border-slate-700">
            <span className="text-[10px] text-slate-400 block">{lang === 'ar' ? "ورديات خلصت" : "Shifts"}</span>
            <span className="text-base font-black text-emerald-400">142</span>
          </div>
          <div className="bg-slate-800 p-2.5 rounded-xl border border-slate-700">
            <span className="text-[10px] text-slate-400 block">{lang === 'ar' ? "محلات موثّقة" : "Stores"}</span>
            <span className="text-base font-black text-brand-400">{verifiedStoresCount}</span>
          </div>
          <div className="bg-slate-800 p-2.5 rounded-xl border border-slate-700">
            <span className="text-[10px] text-slate-400 block">{lang === 'ar' ? "قضايا مسجّلة" : "Disputes"}</span>
            <span className="text-base font-black text-rose-400">{earlyTerminations.length}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* LEFT COLUMN: Store Commercial Registration Approvals */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-brand-600" />
              <span>{lang === 'ar' ? "طابور توثيق السجلات التجارية" : "Store Verification Queue"}</span>
            </h3>
            <span className="text-xs font-bold bg-amber-50 text-amber-600 px-2 py-0.5 rounded-full border border-amber-200">
              {pendingStores.length} {lang === 'ar' ? "بانتظار التوثيق" : "Pending"}
            </span>
          </div>

          {pendingStores.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">
              {lang === 'ar' ? "خلصت كل طلبات توثيق المحلات ✓" : "All store verification requests processed ✓"}
            </p>
          ) : (
            <div className="space-y-3">
              {pendingStores.map(store => (
                <div key={store.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">{getText(store.name)}</h4>
                      <p className="text-[11px] text-slate-500">
                        {getText(store.ownerName)} • {store.city}
                      </p>
                      <p className="text-[11px] font-mono text-brand-700 mt-1 flex items-center gap-1" dir="ltr">
                        <Mail className="w-3 h-3 text-brand-500" />
                        <span>{store.email}</span>
                      </p>
                    </div>
                    <span className="font-mono text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded-md shrink-0">
                      {store.crNo}
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                    <button
                      onClick={() => handleApproveStore(store)}
                      className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition shadow-sm"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? "وافق ووثّق السجل" : "Approve CR"}</span>
                    </button>
                    <button
                      onClick={() => handleRejectStore(store)}
                      className="flex items-center gap-1 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold px-3 py-1.5 rounded-xl transition"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? "رفض" : "Reject"}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Early Termination Audit Log (Legal Compliance) */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <AlertOctagon className="w-4 h-4 text-rose-600" />
                <span>{lang === 'ar' ? "سجل الإنهاء المبكر القانوني" : "Tamper-Proof Early Termination Audit Log"}</span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {lang === 'ar' ? "سجل دائم وموثّق بحفظ حق العامل والمحل كإثبات قانوني" : "Permanent legal audit trail recording party, time, hours, and verified cause"}
              </p>
            </div>
          </div>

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
                    <span className="text-slate-400 block text-[10px]">{lang === 'ar' ? "الوردية / المحل:" : "Shift / Store:"}</span>
                    <span className="font-bold">{record.shiftTitle} ({record.businessName})</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">{lang === 'ar' ? "مين أنهى الوردية:" : "Terminated By:"}</span>
                    <span className="font-bold text-rose-700">{record.terminatedBy}</span>
                  </div>
                </div>

                <div className="bg-white p-2.5 rounded-xl border border-rose-100">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">{lang === 'ar' ? "السبب الموثّق:" : "Logged Reason:"}</span>
                  <p className="text-slate-800 font-semibold mt-0.5">{record.reason}</p>
                  {record.notes && record.notes !== "No notes provided" && (
                    <p className="text-[11px] text-slate-500 italic mt-1">"{record.notes}"</p>
                  )}
                </div>

                <div className="flex justify-between items-center text-[11px] text-slate-500 pt-1">
                  <span>{lang === 'ar' ? "الوقت اللي انشغل:" : "Clocked Time:"} <b>{record.hoursWorked} hrs</b></span>
                  <span>{lang === 'ar' ? "المبلغ المستحق بالضبط:" : "Exact Calculated Pay:"} <b className="text-emerald-600">{record.partialPay} JOD</b></span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
