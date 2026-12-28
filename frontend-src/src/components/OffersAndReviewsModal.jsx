import React, { useState } from 'react';
import {
  X, Briefcase, Star, FileText, Download, Check, Clock, Calendar, Ban
} from 'lucide-react';
import { translations } from '../data/mockData';

export default function OffersAndReviewsModal({
  lang,
  role, // 'worker' | 'store'
  offers = [],
  reviews = [],
  onRespondOffer, // (offerId, 'accepted' | 'declined' | 'withdrawn')
  onClose
}) {
  const t = translations[lang];
  const getText = (val) => (typeof val === 'object' && val !== null ? (val[lang] || val.ar || val.en || '') : (val ?? ''));

  const [activeTab, setActiveTab] = useState('present'); // 'present' | 'future' | 'past' | 'reviews'
  const [viewingContract, setViewingContract] = useState(null);

  const presentOffers = offers.filter(o => o.status === 'pending');
  const futureOffers = offers.filter(o => o.status === 'accepted');
  const pastOffers = offers.filter(o => ['declined', 'withdrawn', 'completed'].includes(o.status));

  const visibleOffers =
    activeTab === 'present' ? presentOffers :
    activeTab === 'future' ? futureOffers :
    activeTab === 'past' ? pastOffers : [];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl p-6 max-w-3xl w-full space-y-5 shadow-2xl border border-slate-200 my-auto max-h-[90vh] overflow-y-auto animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-brand-600" />
            <h3 className="text-base font-bold text-slate-900">{t.manageOffersReviews}</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Tabs: Present, Future, Past, Worker Reviews */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-100 p-1.5 rounded-2xl">
          <button
            onClick={() => setActiveTab('present')}
            className={`py-2 px-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'present' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.offersPresentTab} ({presentOffers.length})
          </button>
          <button
            onClick={() => setActiveTab('future')}
            className={`py-2 px-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'future' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.offersFutureTab} ({futureOffers.length})
          </button>
          <button
            onClick={() => setActiveTab('past')}
            className={`py-2 px-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'past' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.offersPastTab} ({pastOffers.length})
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`py-2 px-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'reviews' ? 'bg-white text-amber-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.reviewsTabLabel} ({reviews.length})
          </button>
        </div>

        {/* OFFERS LIST (Present / Future / Past) */}
        {activeTab !== 'reviews' && (
          <div className="space-y-3">
            {visibleOffers.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">
                {lang === 'ar' ? 'لا توجد عروض في هذا القسم حالياً.' : 'No offers in this section yet.'}
              </p>
            ) : (
              visibleOffers.map(offer => (
                <div key={offer.id} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-bold text-slate-900">{offer.jobTitle}</h4>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          offer.status === 'pending'
                            ? 'bg-amber-100 text-amber-800'
                            : offer.status === 'accepted'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}>
                          {offer.status === 'pending'
                            ? (lang === 'ar' ? 'قيد الانتظار' : 'Pending')
                            : offer.status === 'accepted'
                            ? (lang === 'ar' ? 'مقبول — مستقبلي' : 'Accepted')
                            : offer.status === 'withdrawn'
                            ? (lang === 'ar' ? 'مسحوب' : 'Withdrawn')
                            : (lang === 'ar' ? 'مرفوض' : 'Declined')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {role === 'worker'
                          ? `${lang === 'ar' ? 'من:' : 'From:'} ${getText(offer.storeName)}`
                          : `${lang === 'ar' ? 'إلى:' : 'To:'} ${getText(offer.workerName)}`}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 mt-1.5">
                        <span className="font-bold text-emerald-700">{offer.salary} {t.currency} / {lang === 'ar' ? 'شهر' : 'mo'}</span>
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{offer.hoursPerWeek} {lang === 'ar' ? 'ساعة/أسبوع' : 'hrs/wk'}</span>
                        {offer.startDate && (
                          <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{offer.startDate}</span>
                        )}
                      </div>
                    </div>

                    {/* Contract View / Download Button */}
                    <div className="flex items-center gap-2 shrink-0">
                      {offer.contractType === 'pdf' && offer.contractPdfData ? (
                        <a
                          href={offer.contractPdfData}
                          download={offer.contractPdfName || 'contract.pdf'}
                          className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl bg-white border border-brand-200 text-brand-700 hover:bg-brand-50 transition"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{t.downloadPdfContract}</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setViewingContract(offer)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl bg-white border border-brand-200 text-brand-700 hover:bg-brand-50 transition"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>{t.viewContract}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons for Present (Pending) Offers */}
                  {offer.status === 'pending' && onRespondOffer && (
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-200">
                      {role === 'worker' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onRespondOffer(offer.id, 'accepted')}
                            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{t.acceptOffer}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRespondOffer(offer.id, 'declined')}
                            className="flex items-center gap-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold px-4 py-2 rounded-xl transition"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>{t.declineOffer}</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onRespondOffer(offer.id, 'withdrawn')}
                          className="text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-xl transition"
                        >
                          {t.withdrawOffer}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* REVIEWS LIST TAB */}
        {activeTab === 'reviews' && (
          <div className="space-y-3">
            {reviews.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">{t.noReviewsYet}</p>
            ) : (
              reviews.map(rev => (
                <div key={rev.id} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">{getText(rev.reviewerName)}</span>
                      {rev.shiftTitle && (
                        <span className="text-[10px] text-slate-500">• {getText(rev.shiftTitle)}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-amber-500 font-bold text-xs">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      <span>{rev.rating} / 5</span>
                    </div>
                  </div>
                  {rev.comment && (
                    <p className="text-xs text-slate-700 bg-white p-2.5 rounded-xl border border-slate-200">
                      "{rev.comment}"
                    </p>
                  )}
                  <p className="text-[10px] text-slate-400">{rev.timestamp}</p>
                </div>
              ))
            )}
          </div>
        )}

        {/* INLINE CONTRACT VIEWER SUB-MODAL */}
        {viewingContract && (
          <div className="fixed inset-0 z-[60] bg-slate-900/70 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-6 max-w-xl w-full space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-brand-600" />
                  <span>{viewingContract.jobTitle} — {getText(viewingContract.storeName)}</span>
                </h4>
                <button onClick={() => setViewingContract(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-2xl p-4 leading-relaxed">
                {viewingContract.contractText}
              </pre>
              <button
                onClick={() => setViewingContract(null)}
                className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
              >
                {t.close}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
