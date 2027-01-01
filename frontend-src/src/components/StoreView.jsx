import React, { useState, useEffect } from 'react';
import {
  Plus, Users, Clock, Send, Check, Phone, Briefcase, Star, Zap, UserCheck,
  CheckCircle2, ShieldCheck, Heart, AlertTriangle, X, EyeOff, Calendar,
  ChevronLeft, ChevronRight, QrCode, RefreshCw, Maximize2, SlidersHorizontal,
  FileText, Upload, Eye, User, Store
} from 'lucide-react';
import QRCode from 'qrcode';
import confetti from 'canvas-confetti';
import {
  translations, earlyTerminationReasons, SKILLS_CATALOG, getSkillLabel,
  buildDefaultContractTemplate
} from '../data/mockData';
import ProfileSettingsModal from './ProfileSettingsModal';
import OffersAndReviewsModal from './OffersAndReviewsModal';

const MONTH_NAMES = {
  ar: [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ],
  en: [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]
};

const WEEKDAYS = {
  ar: ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
};

function toISODate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function calcEndTime(startStr, durHours) {
  const [h = 17, m = 0] = (startStr || '17:00').split(':').map(Number);
  const totalMins = (h * 60 + m + Number(durHours || 1) * 60) % (24 * 60);
  const endH = String(Math.floor(totalMins / 60)).padStart(2, '0');
  const endM = String(totalMins % 60).padStart(2, '0');
  return `${endH}:${endM}`;
}

export default function StoreView({
  lang,
  currentUser,
  allAccounts = [],
  allReviews = [],
  storeJobs = [],
  storeOffers = [],
  activeQrRecord = null,
  onGenerateStoreQr,
  onNewJobCreated,
  applications = [],
  activeStaff = [],
  favoriteWorkers = [],
  pendingStoreReviews = [],
  onAcceptApplicant,
  onDeclineApplicant,
  onStoreEarlyDismiss,
  onSubmitStoreReview,
  onDismissPendingStoreReview,
  onSendPermanentOffer,
  onRespondOffer,
  onSaveProfile
}) {
  const t = translations[lang];
  const getText = (val) => (typeof val === 'object' && val !== null ? (val[lang] || val.ar || val.en || '') : (val ?? ''));

  const activeStore = {
    email: currentUser?.email || '',
    businessName: currentUser?.businessName || { ar: currentUser?.name || '', en: currentUser?.name || '' },
    ownerName: currentUser?.ownerName || { ar: '', en: '' },
    address: currentUser?.address || { ar: currentUser?.city || '', en: currentUser?.city || '' },
    registrationNo: currentUser?.registrationNo || currentUser?.crNo || '',
    crNo: currentUser?.registrationNo || currentUser?.crNo || '',
    avatar: currentUser?.avatar || '',
    rating: currentUser?.rating ?? 0
  };

  // Wizard state (expanded 24 skills + calendar mode)
  const [orderMode, setOrderMode] = useState('calendar');
  const [skill, setSkill] = useState('barista');
  const [count, setCount] = useState(1);
  const [duration, setDuration] = useState(4);
  const [hourlyPay, setHourlyPay] = useState(3.5);
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [broadcastSuccess, setBroadcastSuccess] = useState(false);

  // Calendar picker state
  const today = new Date();
  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const defaultTomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(defaultTomorrow.getFullYear(), defaultTomorrow.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(() => toISODate(defaultTomorrow));
  const [startTime, setStartTime] = useState('17:00');

  // Modals state
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showOffersModal, setShowOffersModal] = useState(false);
  const [inspectWorkerEmail, setInspectWorkerEmail] = useState(null);

  // Store Random QR Code image data URL + Fullscreen modal
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [showQrFullscreen, setShowQrFullscreen] = useState(false);

  // Auto-ensure store has a random QR code when StoreView mounts
  useEffect(() => {
    if (activeStore.email && !activeQrRecord?.code && onGenerateStoreQr) {
      onGenerateStoreQr(activeStore.email);
    }
  }, [activeStore.email, activeQrRecord?.code]);

  // Render scannable QR image whenever activeQrRecord.code changes
  useEffect(() => {
    if (!activeQrRecord?.code) return;
    QRCode.toDataURL(activeQrRecord.code, {
      width: 280,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' }
    })
      .then(url => setQrDataUrl(url))
      .catch(() => {});
  }, [activeQrRecord?.code]);

  // Permanent Offer & Contract Composer Modal state
  const [offerTargetWorker, setOfferTargetWorker] = useState(null);
  const [offerJobTitle, setOfferJobTitle] = useState('');
  const [offerSalary, setOfferSalary] = useState('300');
  const [offerHoursPerWeek, setOfferHoursPerWeek] = useState('24');
  const [offerStartDate, setOfferStartDate] = useState(() => toISODate(defaultTomorrow));
  const [contractMethod, setContractMethod] = useState('template'); // 'template' | 'pdf'
  const [contractText, setContractText] = useState('');
  const [contractPdfData, setContractPdfData] = useState('');
  const [contractPdfName, setContractPdfName] = useState('');
  const [offerError, setOfferError] = useState('');

  // Store Early Dismiss modal state
  const [dismissTargetStaff, setDismissTargetStaff] = useState(null);
  const [dismissReason, setDismissReason] = useState('');
  const [dismissNotes, setDismissNotes] = useState('');
  const [storeToast, setStoreToast] = useState(null);

  // Post-shift Rating & Favorites popup
  const activePendingReview = pendingStoreReviews[0] || null;
  const [storeRating, setStoreRating] = useState(5);
  const [storeReviewComment, setStoreReviewComment] = useState('');
  const [addWorkerToFav, setAddWorkerToFav] = useState(true);

  useEffect(() => {
    if (activePendingReview) {
      setStoreRating(5);
      setStoreReviewComment('');
      setAddWorkerToFav(true);
    }
  }, [activePendingReview?.id]);

  // Lookup real worker profile & reviews left by other stores
  const getWorkerDetails = (workerEmail) => {
    const acc = allAccounts.find(a => a.email?.toLowerCase() === (workerEmail || '').toLowerCase());
    const revs = allReviews.filter(r => r.from === 'store' && r.targetEmail === workerEmail);
    return { account: acc, reviews: revs };
  };

  // Open Permanent Offer modal with pre-filled contract template
  const openOfferComposer = (workerObj) => {
    const wName = getText(workerObj.name || workerObj.workerName);
    const defaultTitle = lang === 'ar' ? 'موظف بدوام ثابت' : 'Permanent Part-Time Staff';
    setOfferTargetWorker({
      email: workerObj.workerEmail || workerObj.email,
      name: workerObj.name || workerObj.workerName,
      avatar: workerObj.avatar || ''
    });
    setOfferJobTitle(defaultTitle);
    setOfferSalary('300');
    setOfferHoursPerWeek('24');
    setOfferStartDate(toISODate(defaultTomorrow));
    setContractMethod('template');
    setContractPdfData('');
    setContractPdfName('');
    setOfferError('');
    setContractText(
      buildDefaultContractTemplate({
        lang,
        storeName: getText(activeStore.businessName),
        registrationNo: activeStore.registrationNo,
        crNo: activeStore.registrationNo,
        workerName: wName,
        jobTitle: defaultTitle,
        salary: '300',
        hoursPerWeek: '24',
        startDate: toISODate(defaultTomorrow)
      })
    );
  };

  const handleRefreshContractTemplate = () => {
    if (!offerTargetWorker) return;
    setContractText(
      buildDefaultContractTemplate({
        lang,
        storeName: getText(activeStore.businessName),
        registrationNo: activeStore.registrationNo,
        crNo: activeStore.registrationNo,
        workerName: getText(offerTargetWorker.name),
        jobTitle: offerJobTitle,
        salary: offerSalary,
        hoursPerWeek: offerHoursPerWeek,
        startDate: offerStartDate
      })
    );
  };

  const handlePdfUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setOfferError(lang === 'ar' ? 'يرجى رفع ملف بصيغة PDF فقط.' : 'Please upload a PDF file only.');
      return;
    }
    if (file.size > 400 * 1024) {
      setOfferError(lang === 'ar' ? 'يجب أن يكون حجم ملف PDF أقل من 400 كيلوبايت للمزامنة السحابية.' : 'PDF must be under 400 KB for cloud sync.');
      return;
    }
    setOfferError('');
    const reader = new FileReader();
    reader.onload = () => {
      setContractPdfData(reader.result);
      setContractPdfName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitOffer = (e) => {
    e.preventDefault();
    if (!offerTargetWorker) return;
    setOfferError('');

    if (contractMethod === 'pdf' && !contractPdfData) {
      setOfferError(lang === 'ar' ? 'يرجى اختيار ملف العقد PDF أولاً.' : 'Please select a PDF contract file first.');
      return;
    }
    if (contractMethod === 'template' && !contractText.trim()) {
      setOfferError(lang === 'ar' ? 'يرجى كتابة نص العقد قبل الإرسال.' : 'Please write the contract text before sending.');
      return;
    }

    if (onSendPermanentOffer) {
      onSendPermanentOffer({
        id: `OFF-${Date.now()}`,
        storeEmail: activeStore.email,
        storeName: activeStore.businessName,
        workerEmail: offerTargetWorker.email,
        workerName: offerTargetWorker.name,
        jobTitle: offerJobTitle.trim(),
        salary: offerSalary,
        hoursPerWeek: offerHoursPerWeek,
        startDate: offerStartDate,
        contractType: contractMethod,
        contractText: contractMethod === 'template' ? contractText : '',
        contractPdfData: contractMethod === 'pdf' ? contractPdfData : '',
        contractPdfName: contractMethod === 'pdf' ? contractPdfName : '',
        status: 'pending',
        createdAt: new Date().toLocaleString()
      });
    }

    confetti({ particleCount: 55, spread: 45, origin: { y: 0.7 } });
    setOfferTargetWorker(null);
    setStoreToast(t.permanentOfferSent);
    setTimeout(() => setStoreToast(null), 5000);
  };

  // Calendar grid cells
  const scheduledDatesSet = new Set(storeJobs.filter(j => j.scheduledDate).map(j => j.scheduledDate));
  const scheduledOrders = storeJobs.filter(j => j.isScheduled);
  const calYear = calendarMonth.getFullYear();
  const calMonthIdx = calendarMonth.getMonth();
  const firstDayOfWeek = new Date(calYear, calMonthIdx, 1).getDay();
  const daysInMonth = new Date(calYear, calMonthIdx + 1, 0).getDate();
  const calendarCells = [];
  for (let i = 0; i < firstDayOfWeek; i++) calendarCells.push(null);
  for (let day = 1; day <= daysInMonth; day++) calendarCells.push(new Date(calYear, calMonthIdx, day));

  const handleQuickDate = (type) => {
    let target = new Date(todayMidnight);
    if (type === 'tomorrow') target.setDate(target.getDate() + 1);
    else if (type === 'weekend') {
      const diff = (5 - target.getDay() + 7) % 7 || 7;
      target.setDate(target.getDate() + diff);
    }
    setSelectedDate(toISODate(target));
    setCalendarMonth(new Date(target.getFullYear(), target.getMonth(), 1));
  };

  const shiftMonth = (delta) => setCalendarMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));

  const applicants = applications.filter(a => a.status === 'pending');

  // Confirm Store Early Dismiss
  const handleConfirmStoreEarlyDismiss = () => {
    if (!dismissTargetStaff || !dismissReason) return;
    const reasonObj = earlyTerminationReasons.find(r => r.id === dismissReason);
    const matchingApp = applications.find(a => a.id === dismissTargetStaff.applicationId);

    let elapsedSecs = 0;
    if (matchingApp?.clockInTimestamp) {
      elapsedSecs = Math.max(0, Math.floor((Date.now() - matchingApp.clockInTimestamp) / 1000));
    }
    const hourly = matchingApp?.job?.hourlyPay || dismissTargetStaff.hourlyPay || 3.5;
    const hoursWorked = (elapsedSecs / 3600).toFixed(2);
    const partialPay = ((elapsedSecs / 3600) * hourly).toFixed(2);

    if (onStoreEarlyDismiss) {
      onStoreEarlyDismiss(dismissTargetStaff, {
        reason: reasonObj ? reasonObj.label[lang] : dismissReason,
        notes: dismissNotes.trim() || 'No notes provided',
        hoursWorked,
        partialPay,
        shiftTitle: getText(dismissTargetStaff.role),
        businessName: getText(activeStore.businessName),
        workerName: getText(dismissTargetStaff.name)
      });
    }

    setDismissTargetStaff(null);
    setDismissReason('');
    setDismissNotes('');
    setStoreToast(
      lang === 'ar'
        ? 'تم توثيق الإنهاء المبكر بالسجل القانوني وحساب مستحقات الموظف بدقة.'
        : 'Early dismiss completed and permanently logged in the legal audit trail.'
    );
    setTimeout(() => setStoreToast(null), 5000);
  };

  const handleSubmitStoreReviewModal = (e) => {
    e.preventDefault();
    if (!activePendingReview) return;
    if (onSubmitStoreReview) {
      onSubmitStoreReview({
        reviewItem: activePendingReview,
        rating: storeRating,
        comment: storeReviewComment.trim(),
        addToFavorites: addWorkerToFav,
        storeAccount: activeStore
      });
    }
    confetti({ particleCount: 60, spread: 50, origin: { y: 0.6 } });
    setStoreToast(
      lang === 'ar'
        ? (addWorkerToFav ? 'تم حفظ التقييم وإضافة الموظف لقائمة المفضلين ❤️' : 'تم حفظ تقييم الموظف بنجاح ✓')
        : (addWorkerToFav ? 'Rating saved & worker added to Favorites ❤️' : 'Worker rating saved successfully ✓')
    );
    setTimeout(() => setStoreToast(null), 5000);
  };

  // Broadcast New Shift Order (Instant or Calendar)
  const handleBroadcast = (e, forceInstant = false) => {
    e.preventDefault();
    setIsBroadcasting(true);
    const useCalendar = !forceInstant && orderMode === 'calendar';
    const computedEnd = calcEndTime(startTime, duration);
    const isToday = selectedDate === toISODate(todayMidnight);
    const isTomorrow = selectedDate === toISODate(defaultTomorrow);
    const displayDate = useCalendar
      ? (isToday ? (lang === 'ar' ? `اليوم (${selectedDate})` : `Today (${selectedDate})`)
          : isTomorrow ? (lang === 'ar' ? `غداً (${selectedDate})` : `Tomorrow (${selectedDate})`)
          : selectedDate)
      : (lang === 'ar' ? 'اليوم' : 'Today');

    setTimeout(() => {
      setIsBroadcasting(false);
      setBroadcastSuccess(true);

      const newJob = {
        id: Date.now(),
        storeEmail: activeStore.email,
        title: {
          ar: `${getSkillLabel(skill, 'ar')} ${useCalendar ? 'مجدول بالتقويم' : 'فوري'}`,
          en: `${useCalendar ? 'Scheduled' : 'On-Demand'} ${getSkillLabel(skill, 'en')}`
        },
        businessName: activeStore.businessName,
        location: activeStore.address,
        hourlyPay: Number(hourlyPay),
        durationHours: Number(duration),
        startTime: useCalendar ? startTime : (lang === 'ar' ? 'الآن' : 'Now'),
        endTime: useCalendar ? computedEnd : `+${duration}h`,
        date: displayDate,
        scheduledDate: useCalendar ? selectedDate : toISODate(todayMidnight),
        isScheduled: useCalendar,
        slotsNeeded: Number(count),
        slotsFilled: 0,
        category: skill,
        requirements: {
          ar: useCalendar ? `الالتزام بالحضور يوم ${selectedDate} الساعة ${startTime}` : 'جاهزية فورية للعمل',
          en: useCalendar ? `Scheduled shift on ${selectedDate} at ${startTime}` : 'Immediate availability'
        },
        verified: true
      };

      if (onNewJobCreated) onNewJobCreated(newJob);
      setTimeout(() => setBroadcastSuccess(false), 4000);
    }, 450);
  };

  const handleSOSOrder = () => {
    setOrderMode('instant');
    setSkill('waiter');
    setCount(2);
    setDuration(3);
    setHourlyPay(4.0);
    handleBroadcast({ preventDefault: () => {} }, true);
  };

  const inspectedData = inspectWorkerEmail ? getWorkerDetails(inspectWorkerEmail) : null;
  const storeReceivedReviews = allReviews.filter(r => r.from === 'worker' && r.targetEmail === activeStore.email);

  return (
    <div className="space-y-6">
      {storeToast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl px-4 py-3 text-xs font-bold flex items-center justify-between gap-3 shadow-sm animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{storeToast}</span>
          </div>
          <button onClick={() => setStoreToast(null)} className="text-emerald-500 hover:text-emerald-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Store Profile Card */}
      <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-brand-50 border border-brand-200 text-brand-600 flex items-center justify-center font-bold text-xl shadow-sm overflow-hidden shrink-0">
            {activeStore.avatar ? (
              <img src={activeStore.avatar} alt="Store" className="w-full h-full object-cover" />
            ) : (
              <Store className="w-7 h-7" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-slate-900">{getText(activeStore.businessName)}</h2>
              <span className="flex items-center gap-1 text-[11px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-300">
                <ShieldCheck className="w-3.5 h-3.5" />
                {lang === 'ar' ? 'محل موثّق' : 'Verified'}
              </span>
              {activeStore.registrationNo && (
                <span className="font-mono text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200">
                  {lang === 'ar' ? `رقم التسجيل: ${activeStore.registrationNo}` : `Reg. No.: ${activeStore.registrationNo}`}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {getText(activeStore.ownerName)} • {getText(activeStore.address)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowProfileModal(true)}
            className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-3.5 py-2.5 rounded-2xl text-xs transition"
          >
            <SlidersHorizontal className="w-4 h-4 text-brand-600" />
            <span>{t.customizeProfile}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowOffersModal(true)}
            className="flex items-center gap-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 font-bold px-3.5 py-2.5 rounded-2xl text-xs transition"
          >
            <Briefcase className="w-4 h-4" />
            <span>{t.manageOffersReviews} ({storeOffers.length})</span>
          </button>
          <button
            onClick={handleSOSOrder}
            className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold px-4 py-2.5 rounded-2xl shadow-md text-xs transition"
          >
            <Zap className="w-4 h-4 fill-white animate-bounce" />
            <span>{lang === 'ar' ? '⚡ طلب طارئ: نحتاج موظفين الآن!' : '⚡ SOS: Need Help Now!'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: 1-Click & Calendar Order Wizard + Scheduled Orders */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-brand-600" />
                  <span>{t.orderWizardTitle}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1">{t.orderWizardSubtitle}</p>
              </div>

              <div className="inline-flex bg-slate-100 p-1 rounded-2xl border border-slate-200 self-start sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setOrderMode('instant')}
                  className={`flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl transition ${
                    orderMode === 'instant' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>{t.instantOrderTab}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOrderMode('calendar')}
                  className={`flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl transition ${
                    orderMode === 'calendar' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{t.calendarOrderTab}</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleBroadcast} className="space-y-4">
              {/* Interactive Calendar Picker */}
              {orderMode === 'calendar' && (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4 animate-fade-in">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-brand-600" />
                      <span>{t.pickShiftDate}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => handleQuickDate('today')} className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-brand-400">
                        {t.quickToday}
                      </button>
                      <button type="button" onClick={() => handleQuickDate('tomorrow')} className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-brand-400">
                        {t.quickTomorrow}
                      </button>
                      <button type="button" onClick={() => handleQuickDate('weekend')} className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-brand-400">
                        {t.quickWeekend}
                      </button>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <button type="button" onClick={() => shiftMonth(-1)} className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700">
                        {lang === 'ar' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                      </button>
                      <span className="text-xs font-black text-slate-900">
                        {MONTH_NAMES[lang][calMonthIdx]} {calYear}
                      </span>
                      <button type="button" onClick={() => shiftMonth(1)} className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700">
                        {lang === 'ar' ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center">
                      {WEEKDAYS[lang].map((wd, i) => (
                        <span key={i} className="text-[10px] font-bold text-slate-400 py-1">{wd}</span>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1">
                      {calendarCells.map((cellDate, idx) => {
                        if (!cellDate) return <div key={`empty-${idx}`} />;
                        const iso = toISODate(cellDate);
                        const isPast = cellDate < todayMidnight;
                        const isSelected = iso === selectedDate;
                        const isTodayCell = iso === toISODate(todayMidnight);
                        const hasOrder = scheduledDatesSet.has(iso);
                        return (
                          <button
                            key={iso}
                            type="button"
                            disabled={isPast}
                            onClick={() => setSelectedDate(iso)}
                            className={`relative h-9 rounded-xl text-xs font-bold flex flex-col items-center justify-center transition ${
                              isSelected
                                ? 'bg-brand-600 text-white shadow-md ring-2 ring-brand-300'
                                : isPast
                                ? 'text-slate-300 cursor-not-allowed bg-slate-50/50'
                                : isTodayCell
                                ? 'bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100'
                                : 'bg-slate-50 text-slate-700 hover:bg-brand-50 hover:text-brand-700'
                            }`}
                          >
                            <span>{cellDate.getDate()}</span>
                            {hasOrder && (
                              <span className={`w-1.5 h-1.5 rounded-full absolute bottom-1 ${isSelected ? 'bg-amber-300' : 'bg-emerald-500'}`} />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-brand-600" />
                        <span>{t.pickStartTime}:</span>
                      </label>
                      <input
                        type="time"
                        dir="ltr"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="text-xs font-mono font-bold px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-slate-900"
                      />
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {['09:00', '14:00', '17:00', '20:00'].map(preset => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setStartTime(preset)}
                          className={`text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg border transition ${
                            startTime === preset ? 'bg-brand-600 text-white border-brand-600' : 'bg-white text-slate-600 border-slate-200'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between bg-brand-50 border border-brand-200 rounded-xl px-3 py-2 text-xs">
                    <span className="font-bold text-brand-800">{t.scheduledFor}:</span>
                    <span className="font-mono font-black text-brand-700" dir="ltr">
                      {selectedDate} • {startTime} – {calcEndTime(startTime, duration)}
                    </span>
                  </div>
                </div>
              )}

              {/* Expanded 24 Skills Grid */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-2">{t.skillNeeded}</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-52 overflow-y-auto p-1.5 border border-slate-100 rounded-2xl">
                  {SKILLS_CATALOG.map(s => (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => setSkill(s.id)}
                      className={`py-2 px-2.5 rounded-xl text-[11px] font-bold border transition text-center ${
                        skill === s.id
                          ? 'bg-brand-50 text-brand-700 border-brand-500 ring-2 ring-brand-500/20'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {s[lang]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Count, Duration, Pay */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-center">
                  <span className="text-[11px] font-bold text-slate-500 block mb-1">{t.staffCount}</span>
                  <div className="flex items-center justify-center gap-3">
                    <button type="button" onClick={() => setCount(Math.max(1, count - 1))} className="w-7 h-7 rounded-lg bg-white border border-slate-200 font-bold">-</button>
                    <span className="text-base font-black text-slate-900">{count}</span>
                    <button type="button" onClick={() => setCount(count + 1)} className="w-7 h-7 rounded-lg bg-white border border-slate-200 font-bold">+</button>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-center">
                  <span className="text-[11px] font-bold text-slate-500 block mb-1">{t.durationHours}</span>
                  <div className="flex items-center justify-center gap-3">
                    <button type="button" onClick={() => setDuration(Math.max(1, duration - 1))} className="w-7 h-7 rounded-lg bg-white border border-slate-200 font-bold">-</button>
                    <span className="text-base font-black text-slate-900">{duration}h</span>
                    <button type="button" onClick={() => setDuration(duration + 1)} className="w-7 h-7 rounded-lg bg-white border border-slate-200 font-bold">+</button>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-center">
                  <span className="text-[11px] font-bold text-slate-500 block mb-1">{t.hourlyPay}</span>
                  <div className="flex items-center justify-center gap-1">
                    <input
                      type="number"
                      step="0.25"
                      min="1"
                      value={hourlyPay}
                      onChange={(e) => setHourlyPay(e.target.value)}
                      className="w-16 text-center text-base font-black text-brand-600 bg-white border border-slate-200 rounded-lg p-1"
                    />
                    <span className="text-xs font-bold text-slate-400">{t.currency}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between bg-brand-50/60 border border-brand-100 rounded-2xl p-4">
                <span className="text-xs font-bold text-slate-700">{t.estimatedTotal}:</span>
                <div className="text-lg font-black text-brand-700">
                  {(count * duration * hourlyPay).toFixed(2)} <span className="text-xs font-bold text-slate-600">{t.currency}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={isBroadcasting}
                className="w-full flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold py-3.5 rounded-2xl shadow-md transition text-xs"
              >
                {isBroadcasting ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    {orderMode === 'calendar' ? <Calendar className="w-4 h-4" /> : <Send className="w-4 h-4" />}
                    <span>{orderMode === 'calendar' ? t.scheduleOrderBtn : t.broadcastOrder}</span>
                  </>
                )}
              </button>

              {broadcastSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold text-center flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{t.orderBroadcasted}</span>
                </div>
              )}
            </form>
          </div>

          {/* Scheduled Calendar Shifts List */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-brand-600" />
                <span>{t.scheduledOrdersTitle}</span>
              </h4>
              <span className="text-xs font-bold bg-brand-50 text-brand-600 px-2.5 py-0.5 rounded-full">
                {scheduledOrders.length}
              </span>
            </div>
            {scheduledOrders.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">{t.noScheduledOrders}</p>
            ) : (
              <div className="space-y-2.5">
                {scheduledOrders.map(ord => (
                  <div key={ord.id} className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h5 className="text-xs font-bold text-slate-900">{getText(ord.title)}</h5>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-1">
                        <span className="font-mono font-bold text-brand-700 bg-brand-50 border border-brand-100 px-2 py-0.5 rounded-md" dir="ltr">
                          📅 {ord.scheduledDate || ord.date}
                        </span>
                        <span className="font-mono" dir="ltr">{ord.startTime} – {ord.endTime} ({ord.durationHours}h)</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <span className="text-[11px] font-bold text-slate-600 bg-white border border-slate-200 px-2.5 py-1 rounded-xl">
                        {ord.slotsNeeded} {t.slots}
                      </span>
                      <span className="text-xs font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-xl">
                        {ord.hourlyPay} {t.perHour}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Live Store QR Code Generator + Applicants + Active Staff + Favorites */}
        <div className="lg:col-span-5 space-y-6">
          {/* ============ RANDOM SCANNABLE CHECK-IN QR CODE CARD ============ */}
          <div className="bg-white border-2 border-brand-200 rounded-3xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <QrCode className="w-4 h-4 text-brand-600" />
                <span>{t.storeQrTitle}</span>
              </h4>
              <button
                type="button"
                onClick={() => setShowQrFullscreen(true)}
                className="text-xs font-bold text-brand-600 hover:text-brand-800 flex items-center gap-1"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>{t.fullscreenQr}</span>
              </button>
            </div>

            <p className="text-[11px] text-slate-500">{t.storeQrDesc}</p>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col items-center gap-2.5">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="Store Check-In QR" className="w-44 h-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm" />
              ) : (
                <div className="w-44 h-44 rounded-xl bg-slate-200 animate-pulse" />
              )}
              {activeQrRecord?.code && (
                <span className="font-mono text-[10px] text-slate-500 bg-white px-2.5 py-1 rounded-lg border border-slate-200" dir="ltr">
                  {activeQrRecord.code}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => onGenerateStoreQr && onGenerateStoreQr(activeStore.email)}
              className="w-full flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2.5 rounded-xl transition shadow-sm"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t.generateNewQr}</span>
            </button>
          </div>

          {/* Incoming Shift Applicants Queue (with Skills & Other Stores' Reviews!) */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-brand-600" />
                <span>{t.applicantsQueue}</span>
              </h4>
              <span className="text-xs font-bold bg-brand-50 text-brand-600 px-2 py-0.5 rounded-full">
                {applicants.length}
              </span>
            </div>

            {applicants.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">
                {lang === 'ar' ? 'لا توجد طلبات جديدة حالياً' : 'No new applicants right now'}
              </p>
            ) : (
              <div className="space-y-3">
                {applicants.map(app => {
                  const { account: wAcc, reviews: wRevs } = getWorkerDetails(app.workerEmail);
                  const wSkills = wAcc?.skills || app.skills || [];
                  return (
                    <div key={app.id} className="p-3.5 rounded-2xl border bg-brand-50/40 border-brand-200 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                            {app.avatar ? <img src={app.avatar} alt="" className="w-full h-full object-cover" /> : <User className="w-5 h-5 text-slate-500" />}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h5 className="text-xs font-bold text-slate-900 truncate">{getText(app.workerName)}</h5>
                              <span className="text-[10px] font-bold bg-brand-600 text-white px-1.5 py-0.5 rounded-full">{t.newRequest}</span>
                            </div>
                            {app.job && (
                              <p className="text-[11px] font-semibold text-brand-700 truncate">{getText(app.job.title)}</p>
                            )}
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                              <span className="flex items-center gap-0.5 font-bold text-amber-500">
                                <Star className="w-3 h-3 fill-amber-500" />
                                {wAcc?.rating > 0 ? wAcc.rating : (lang === 'ar' ? 'جديد' : 'New')}
                              </span>
                              <span>•</span>
                              <span>{wRevs.length} {lang === 'ar' ? 'تقييمات' : 'reviews'}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => onAcceptApplicant && onAcceptApplicant(app)}
                            className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
                            title={t.accept}
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDeclineApplicant && onDeclineApplicant(app.id)}
                            className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold"
                            title={t.decline}
                          >
                            ✕
                          </button>
                        </div>
                      </div>

                      {/* Applicant Skills Preview */}
                      {wSkills.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {wSkills.slice(0, 4).map(sk => (
                            <span key={sk} className="text-[10px] font-bold bg-white border border-slate-200 text-slate-600 px-2 py-0.5 rounded-md">
                              {getSkillLabel(sk, lang)}
                            </span>
                          ))}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => setInspectWorkerEmail(app.workerEmail)}
                        className="w-full flex items-center justify-center gap-1.5 text-[11px] font-bold py-1.5 rounded-xl bg-white hover:bg-slate-100 text-brand-700 border border-brand-200 transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{t.viewSkillsAndReviews} ({wRevs.length})</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Staff Currently On-Duty */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-3">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              <span>{t.activeStaffTitle}</span>
            </h4>

            {activeStaff.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">
                {lang === 'ar' ? 'لا يوجد موظفون عاملون في المتجر حالياً' : 'No active staff on duty right now'}
              </p>
            ) : (
              activeStaff.map(staff => (
                <div
                  key={staff.id}
                  className={`p-3 rounded-2xl space-y-2.5 border ${
                    staff.status === 'accepted' ? 'bg-amber-50/50 border-amber-200' : 'bg-emerald-50/50 border-emerald-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                        {staff.avatar ? <img src={staff.avatar} alt="" className="w-full h-full object-cover" /> : <User className="w-5 h-5 text-slate-500" />}
                      </div>
                      <div className="min-w-0">
                        <h5 className="text-xs font-bold text-slate-900 truncate">{getText(staff.name)}</h5>
                        <p className="text-[11px] text-slate-500 truncate">
                          {getText(staff.role)} {staff.clockIn ? `• ${staff.clockIn}` : ''}
                        </p>
                      </div>
                    </div>

                    {staff.status === 'accepted' ? (
                      <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-1 rounded-full shrink-0">
                        {t.awaitingCheckIn}
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-1 rounded-full shrink-0">
                        {lang === 'ar' ? 'يعمل الآن 🟢' : 'On Duty 🟢'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                    <button
                      type="button"
                      onClick={() => setInspectWorkerEmail(staff.workerEmail)}
                      className="text-[11px] font-bold text-brand-700 hover:underline flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{t.viewSkillsAndReviews}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => { setDismissTargetStaff(staff); setDismissReason(''); setDismissNotes(''); }}
                      className="flex items-center gap-1.5 text-[11px] font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-1.5 rounded-xl transition"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{t.storeEarlyDismiss}</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Favorite Workers Roster (with Skills/Reviews viewer + Permanent Offer Contract Composer!) */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-3">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
              <span>{t.favoriteWorkers}</span>
            </h4>

            {favoriteWorkers.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">
                {lang === 'ar' ? 'لا يوجد موظفون في المفضلة بعد — يمكنك إضافة الموظف بعد انتهاء ورديته!' : 'No favorite workers yet — add top workers after their shift!'}
              </p>
            ) : (
              <div className="space-y-2.5">
                {favoriteWorkers.map(fav => (
                  <div key={fav.id} className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                          {fav.avatar ? <img src={fav.avatar} alt="" className="w-full h-full object-cover" /> : <User className="w-4 h-4 text-slate-500" />}
                        </div>
                        <div className="min-w-0">
                          <h6 className="text-xs font-bold text-slate-900 truncate">{getText(fav.name)}</h6>
                          <span className="text-[10px] text-slate-500">
                            {fav.shiftsWithStore} {lang === 'ar' ? 'ورديات معك' : 'past shifts'}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openOfferComposer(fav)}
                        className="text-[11px] font-bold px-2.5 py-1.5 rounded-xl border bg-brand-50 text-brand-700 border-brand-200 hover:bg-brand-100 transition shrink-0"
                      >
                        {t.permanentOffer}
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/70 text-[11px]">
                      {fav.allowDirectCall && fav.sharedPhone ? (
                        <span className="flex items-center gap-1.5 font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                          <Phone className="w-3 h-3 text-emerald-600" />
                          <span dir="ltr">{fav.sharedPhone}</span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-slate-400">
                          <EyeOff className="w-3 h-3" />
                          <span>{t.contactHidden}</span>
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => setInspectWorkerEmail(fav.workerEmail)}
                        className="text-[11px] font-bold text-brand-700 hover:underline flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" />
                        <span>{t.viewSkillsAndReviews}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============ FULLSCREEN STORE QR CODE MODAL ============ */}
      {showQrFullscreen && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center space-y-5 shadow-2xl relative animate-fade-in">
            <button onClick={() => setShowQrFullscreen(false)} className="absolute top-4 end-4 p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-black text-slate-900">{getText(activeStore.businessName)}</h3>
            <p className="text-xs text-slate-500">{t.storeQrTitle}</p>
            {qrDataUrl && <img src={qrDataUrl} alt="Fullscreen QR" className="w-72 h-72 mx-auto rounded-2xl border-2 border-slate-200 p-2 bg-white shadow-md" />}
            <p className="font-mono text-xs text-slate-600 bg-slate-100 px-3 py-1.5 rounded-xl inline-block" dir="ltr">
              {activeQrRecord?.code}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onGenerateStoreQr && onGenerateStoreQr(activeStore.email)}
                className="flex-1 flex items-center justify-center gap-1.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold py-2.5 rounded-xl"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{t.generateNewQr}</span>
              </button>
              <button type="button" onClick={() => setShowQrFullscreen(false)} className="px-4 py-2.5 rounded-xl text-xs font-bold border border-slate-200 text-slate-700">
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ EMPLOYEE SKILLS & OTHER STORES REVIEWS MODAL ============ */}
      {inspectWorkerEmail && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl border border-slate-200 my-auto max-h-[85vh] overflow-y-auto animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-slate-900">{t.viewSkillsAndReviews}</h3>
              <button onClick={() => setInspectWorkerEmail(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {inspectedData?.account ? (
              <>
                <div className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-200 p-4 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-2xl bg-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                      {inspectedData.account.avatar ? (
                        <img src={inspectedData.account.avatar} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-7 h-7 text-slate-500" />
                      )}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{getText(inspectedData.account.name)}</h4>
                      <p className="text-xs text-slate-500">{getText(inspectedData.account.city)}</p>
                      <div className="flex items-center gap-2 text-xs text-amber-600 font-bold mt-0.5">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        <span>
                          {inspectedData.account.rating > 0 ? `${inspectedData.account.rating} / 5` : (lang === 'ar' ? 'لا يوجد تقييم بعد' : 'No rating yet')}
                        </span>
                        <span className="text-slate-400">•</span>
                        <span className="text-slate-600">{inspectedData.account.completedShifts || 0} {lang === 'ar' ? 'ورديات مكتملة' : 'completed shifts'}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const target = inspectedData.account;
                      setInspectWorkerEmail(null);
                      openOfferComposer(target);
                    }}
                    className="text-[11px] font-bold px-3 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white shrink-0"
                  >
                    {t.permanentOffer}
                  </button>
                </div>

                {/* Worker Skills */}
                <div className="space-y-2">
                  <h5 className="text-xs font-bold text-slate-800">{t.workerSkills}</h5>
                  {(inspectedData.account.skills || []).length === 0 ? (
                    <p className="text-xs text-slate-400">{lang === 'ar' ? 'لم يضف مهارات بعد' : 'No skills listed'}</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {inspectedData.account.skills.map(sk => (
                        <span key={sk} className="text-xs font-bold bg-brand-50 text-brand-700 border border-brand-200 px-3 py-1 rounded-full">
                          {getSkillLabel(sk, lang)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Reviews Left by Other Stores */}
                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <h5 className="text-xs font-bold text-slate-800">
                    {t.otherStoresReviews} ({inspectedData.reviews.length})
                  </h5>
                  {inspectedData.reviews.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4 bg-slate-50 rounded-2xl">{t.noReviewsYet}</p>
                  ) : (
                    <div className="space-y-2">
                      {inspectedData.reviews.map(rev => (
                        <div key={rev.id} className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-900">{getText(rev.reviewerName)}</span>
                            <span className="flex items-center gap-0.5 font-bold text-amber-500">
                              <Star className="w-3.5 h-3.5 fill-amber-400" /> {rev.rating} / 5
                            </span>
                          </div>
                          {rev.comment && <p className="text-xs text-slate-700">"{rev.comment}"</p>}
                          <p className="text-[10px] text-slate-400">{rev.timestamp}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500 text-center py-4">{lang === 'ar' ? 'تعذّر العثور على ملف الموظف.' : 'Worker profile not found.'}</p>
            )}
          </div>
        </div>
      )}

      {/* ============ PERMANENT OFFER & CONTRACT COMPOSER MODAL (PDF OR TEMPLATE) ============ */}
      {offerTargetWorker && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSubmitOffer}
            className="bg-white rounded-3xl p-6 max-w-xl w-full space-y-4 shadow-2xl border border-slate-200 my-auto max-h-[90vh] overflow-y-auto animate-fade-in"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-brand-600" />
                <h3 className="text-base font-bold text-slate-900">{t.sendOfferModalTitle}</h3>
              </div>
              <button type="button" onClick={() => setOfferTargetWorker(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold text-slate-800">
              {lang === 'ar' ? 'الموظف:' : 'Worker:'} {getText(offerTargetWorker.name)}
            </div>

            {offerError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold">
                ⚠️ {offerError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">{t.offerJobTitle} *</label>
                <input
                  type="text"
                  required
                  value={offerJobTitle}
                  onChange={(e) => setOfferJobTitle(e.target.value)}
                  className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">{t.offerSalary} *</label>
                <input
                  type="number"
                  required
                  min="50"
                  value={offerSalary}
                  onChange={(e) => setOfferSalary(e.target.value)}
                  className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-300 font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">{t.offerHoursPerWeek} *</label>
                <input
                  type="number"
                  required
                  min="4"
                  max="48"
                  value={offerHoursPerWeek}
                  onChange={(e) => setOfferHoursPerWeek(e.target.value)}
                  className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-300 font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">{t.offerStartDate} *</label>
                <input
                  type="date"
                  dir="ltr"
                  required
                  value={offerStartDate}
                  onChange={(e) => setOfferStartDate(e.target.value)}
                  className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-300 font-mono"
                />
              </div>
            </div>

            {/* Contract Option Selector: PDF Upload OR In-App Template */}
            <div className="space-y-2 pt-1">
              <label className="text-xs font-bold text-slate-700 block">{t.contractMethod}</label>
              <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setContractMethod('template')}
                  className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    contractMethod === 'template' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{t.contractTemplateOption}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setContractMethod('pdf')}
                  className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    contractMethod === 'pdf' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{t.contractPdfOption}</span>
                </button>
              </div>
            </div>

            {contractMethod === 'template' ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">{t.contractContentLabel}</label>
                  <button
                    type="button"
                    onClick={handleRefreshContractTemplate}
                    className="text-[11px] font-bold text-brand-600 hover:underline"
                  >
                    {lang === 'ar' ? 'تحديث النموذج بالبيانات أعلاه' : 'Sync fields into template'}
                  </button>
                </div>
                <textarea
                  rows={8}
                  value={contractText}
                  onChange={(e) => setContractText(e.target.value)}
                  className="w-full text-xs p-3 rounded-2xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 leading-relaxed"
                />
              </div>
            ) : (
              <div className="p-5 border-2 border-dashed border-slate-300 rounded-2xl text-center space-y-2 bg-slate-50">
                <Upload className="w-7 h-7 text-brand-600 mx-auto" />
                <label className="inline-block bg-white border border-brand-300 text-brand-700 font-bold text-xs px-4 py-2 rounded-xl cursor-pointer hover:bg-brand-50 transition">
                  <span>{t.uploadPdfContract}</span>
                  <input type="file" accept="application/pdf" onChange={handlePdfUpload} className="hidden" />
                </label>
                {contractPdfName && (
                  <p className="text-xs font-bold text-emerald-700">✓ {contractPdfName}</p>
                )}
              </div>
            )}

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 bg-brand-600 hover:bg-brand-700 text-white font-bold py-3 rounded-xl text-xs shadow-md transition"
              >
                {t.sendOfferBtn}
              </button>
              <button
                type="button"
                onClick={() => setOfferTargetWorker(null)}
                className="px-4 py-3 rounded-xl text-xs font-bold border border-slate-200 text-slate-600"
              >
                {t.cancel}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* STORE EARLY DISMISS LEGAL MODAL */}
      {dismissTargetStaff && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-600">
                <AlertTriangle className="w-6 h-6" />
                <h3 className="text-base font-bold">{t.storeEarlyDismissTitle}</h3>
              </div>
              <button onClick={() => setDismissTargetStaff(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
              <div className="w-10 h-10 rounded-xl bg-slate-200 overflow-hidden flex items-center justify-center">
                {dismissTargetStaff.avatar ? <img src={dismissTargetStaff.avatar} alt="" className="w-full h-full object-cover" /> : <User className="w-5 h-5 text-slate-500" />}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">{getText(dismissTargetStaff.name)}</p>
                <p className="text-[11px] text-slate-500">{getText(dismissTargetStaff.role)}</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 bg-rose-50 p-3 rounded-xl border border-rose-100">
              {t.storeEarlyDismissDesc}
            </p>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block">{t.reasonRequired} *</label>
              <select
                value={dismissReason}
                onChange={(e) => setDismissReason(e.target.value)}
                className="w-full text-xs font-semibold p-3 rounded-xl border border-slate-300 bg-white"
              >
                <option value="">-- {t.reasonRequired} --</option>
                {earlyTerminationReasons.map(r => (
                  <option key={r.id} value={r.id}>{r.label[lang]}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">
                {lang === 'ar' ? 'ملاحظات إضافية (اختياري)' : 'Additional Notes (Optional)'}
              </label>
              <textarea
                value={dismissNotes}
                onChange={(e) => setDismissNotes(e.target.value)}
                rows={3}
                className="w-full text-xs p-3 rounded-xl border border-slate-300"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={handleConfirmStoreEarlyDismiss}
                disabled={!dismissReason}
                className="flex-1 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-xs transition shadow-md"
              >
                {t.confirmEndEarly}
              </button>
              <button type="button" onClick={() => setDismissTargetStaff(null)} className="px-4 py-2.5 rounded-xl text-xs font-bold border border-slate-200 text-slate-600">
                {t.cancel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STORE POST-SHIFT RATING & FAVORITES POPUP MODAL */}
      {activePendingReview && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitStoreReviewModal}
            className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl border-2 border-slate-100 animate-fade-in"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Star className="w-6 h-6 fill-amber-400 text-amber-500" />
                <h3 className="text-base font-bold text-slate-900">{t.rateWorkerTitle}</h3>
              </div>
              <button type="button" onClick={() => onDismissPendingStoreReview && onDismissPendingStoreReview(activePendingReview.id)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500">{t.rateWorkerSubtitle}</p>

            <div className="flex items-center justify-between gap-3 p-3 bg-emerald-50 border border-emerald-200 rounded-2xl">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                  {activePendingReview.workerAvatar ? <img src={activePendingReview.workerAvatar} alt="" className="w-full h-full object-cover" /> : <User className="w-5 h-5 text-slate-500" />}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{getText(activePendingReview.workerName)}</p>
                  <p className="text-[11px] text-slate-600 truncate">
                    {getText(activePendingReview.shiftTitle)} • {activePendingReview.durationFormatted} ({activePendingReview.hoursWorked} hrs)
                  </p>
                </div>
              </div>
              <span className="text-sm font-black text-emerald-700 shrink-0">
                {activePendingReview.totalPay} {t.currency}
              </span>
            </div>

            <div className="space-y-1.5 text-center">
              <span className="text-xs font-bold text-slate-700 block">{t.yourRating}</span>
              <div className="flex items-center justify-center gap-2 py-1">
                {[1, 2, 3, 4, 5].map(num => (
                  <button key={num} type="button" onClick={() => setStoreRating(num)} className="p-1 transition-transform hover:scale-110">
                    <Star className={`w-8 h-8 ${num <= storeRating ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`} />
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAddWorkerToFav(!addWorkerToFav)}
              className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold border transition ${
                addWorkerToFav
                  ? 'bg-rose-50 text-rose-700 border-rose-300 ring-2 ring-rose-200'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Heart className={`w-4 h-4 ${addWorkerToFav ? 'fill-rose-500 text-rose-500' : 'text-slate-400'}`} />
              <span>{t.addWorkerToFavorites}</span>
            </button>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">{t.reviewComment}</label>
              <textarea
                value={storeReviewComment}
                onChange={(e) => setStoreReviewComment(e.target.value)}
                placeholder={t.reviewPlaceholder}
                rows={2}
                className="w-full text-xs p-3 rounded-xl border border-slate-300"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button type="submit" className="flex-1 bg-brand-600 hover:bg-brand-700 text-white font-bold py-2.5 rounded-xl text-xs shadow-md transition">
                {t.submitRating}
              </button>
              <button type="button" onClick={() => onDismissPendingStoreReview && onDismissPendingStoreReview(activePendingReview.id)} className="px-4 py-2.5 rounded-xl text-xs font-bold border border-slate-200 text-slate-600">
                {t.skip}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PROFILE SETTINGS MODAL */}
      {showProfileModal && (
        <ProfileSettingsModal
          lang={lang}
          currentUser={currentUser}
          onSaveProfile={onSaveProfile}
          onClose={() => setShowProfileModal(false)}
        />
      )}

      {/* MANAGE OFFERS & REVIEWS MODAL */}
      {showOffersModal && (
        <OffersAndReviewsModal
          lang={lang}
          role="store"
          offers={storeOffers}
          reviews={storeReceivedReviews}
          onRespondOffer={onRespondOffer}
          onClose={() => setShowOffersModal(false)}
        />
      )}
    </div>
  );
}
