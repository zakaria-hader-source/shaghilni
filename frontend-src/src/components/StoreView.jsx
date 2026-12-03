import React, { useState, useEffect } from 'react';
import { 
  Plus, Users, Clock, DollarSign, Send, Check, Phone, 
  Briefcase, Star, Zap, UserCheck, CheckCircle2, ShieldCheck, Heart,
  AlertTriangle, X, EyeOff, Calendar, ChevronLeft, ChevronRight
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { translations, storeProfile, favoriteWorkersList, earlyTerminationReasons } from '../data/mockData';

const MONTH_NAMES = {
  ar: [
    'كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران',
    'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'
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
  storeJobs = [],
  onNewJobCreated,
  applications = [],
  activeStaff = [],
  favoriteWorkers = favoriteWorkersList,
  pendingStoreReviews = [],
  onAcceptApplicant,
  onDeclineApplicant,
  onStoreEarlyDismiss,
  onSubmitStoreReview,
  onDismissPendingStoreReview
}) {
  const t = translations[lang];

  const getText = (val) => (typeof val === 'object' && val !== null ? (val[lang] || val.ar || val.en || '') : (val ?? ''));

  // Active logged-in store profile (works for ANY verified store, including newly CR-approved stores!)
  const activeStore = {
    email: currentUser?.email || storeProfile.email,
    businessName: currentUser?.businessName || storeProfile.businessName,
    ownerName: currentUser?.ownerName || storeProfile.ownerName,
    address: currentUser?.address || storeProfile.address,
    crNo: currentUser?.crNo || storeProfile.crNo,
    rating: currentUser?.rating || storeProfile.rating
  };

  // Wizard state
  const [orderMode, setOrderMode] = useState('calendar'); // 'instant' | 'calendar'
  const [skill, setSkill] = useState('computer');
  const [count, setCount] = useState(1);
  const [duration, setDuration] = useState(4);
  const [hourlyPay, setHourlyPay] = useState(4.0);
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [broadcastSuccess, setBroadcastSuccess] = useState(false);

  // Calendar picker state (defaults to tomorrow so store can immediately pick dates)
  const today = new Date();
  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const defaultTomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);

  const [calendarMonth, setCalendarMonth] = useState(
    () => new Date(defaultTomorrow.getFullYear(), defaultTomorrow.getMonth(), 1)
  );
  const [selectedDate, setSelectedDate] = useState(() => toISODate(defaultTomorrow));
  const [startTime, setStartTime] = useState('17:00');

  const scheduledDatesSet = new Set(
    storeJobs.filter(j => j.scheduledDate).map(j => j.scheduledDate)
  );
  const scheduledOrders = storeJobs.filter(j => j.isScheduled);

  // Build calendar cells for current month
  const calYear = calendarMonth.getFullYear();
  const calMonthIdx = calendarMonth.getMonth();
  const firstDayOfWeek = new Date(calYear, calMonthIdx, 1).getDay();
  const daysInMonth = new Date(calYear, calMonthIdx + 1, 0).getDate();
  const calendarCells = [];
  for (let i = 0; i < firstDayOfWeek; i++) calendarCells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    calendarCells.push(new Date(calYear, calMonthIdx, day));
  }

  const handleQuickDate = (type) => {
    let target = new Date(todayMidnight);
    if (type === 'tomorrow') {
      target.setDate(target.getDate() + 1);
    } else if (type === 'weekend') {
      // Next Friday (Jordan weekend)
      const diff = (5 - target.getDay() + 7) % 7 || 7;
      target.setDate(target.getDate() + diff);
    }
    setSelectedDate(toISODate(target));
    setCalendarMonth(new Date(target.getFullYear(), target.getMonth(), 1));
  };

  const shiftMonth = (delta) => {
    setCalendarMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  // Store Early Dismiss modal state
  const [dismissTargetStaff, setDismissTargetStaff] = useState(null);
  const [dismissReason, setDismissReason] = useState('');
  const [dismissNotes, setDismissNotes] = useState('');
  const [storeToast, setStoreToast] = useState(null);

  // Store Rating & Favorites popup state (triggered when a worker finishes a shift)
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

  // Available skills in the store order wizard
  const orderSkills = [
    { id: 'computer', label: t.computer },
    { id: 'coding', label: t.coding },
    { id: 'baker', label: t.baker },
    { id: 'gas_station', label: t.gas_station },
    { id: 'librarian', label: t.librarian },
    { id: 'waiter', label: t.waiter },
    { id: 'barista', label: t.barista },
    { id: 'cashier', label: t.cashier },
    { id: 'kitchen', label: t.kitchen },
    { id: 'events', label: t.events },
    { id: 'retail', label: t.retail }
  ];

  // Only show pending incoming applications in the queue
  const applicants = applications.filter(a => a.status === 'pending');

  // Permanent offer state
  const [offerSentWorkers, setOfferSentWorkers] = useState({});

  // Confirm Store Early Dismiss
  const handleConfirmStoreEarlyDismiss = () => {
    if (!dismissTargetStaff || !dismissReason) return;
    const reasonObj = earlyTerminationReasons.find(r => r.id === dismissReason);
    const matchingApp = applications.find(a => a.id === dismissTargetStaff.applicationId);

    let elapsedSecs = 3600; // default 1.0 hr for pre-seeded on-duty staff
    if (matchingApp?.clockInTimestamp) {
      elapsedSecs = Math.max(0, Math.floor((Date.now() - matchingApp.clockInTimestamp) / 1000) + (matchingApp.demoExtraSeconds || 0));
    } else if (dismissTargetStaff.status === 'accepted') {
      elapsedSecs = 0;
    }

    const hourly = matchingApp?.job?.hourlyPay || dismissTargetStaff.hourlyPay || 3.5;
    const hoursWorked = (elapsedSecs / 3600).toFixed(2);
    const partialPay = ((elapsedSecs / 3600) * hourly).toFixed(2);

    if (onStoreEarlyDismiss) {
      onStoreEarlyDismiss(dismissTargetStaff, {
        reason: reasonObj ? reasonObj.label[lang] : dismissReason,
        notes: dismissNotes.trim() || "No notes provided",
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
        ? "توثّق الإنهاء المبكر بالسجل القانوني وانحسب للموظف بس الوقت اللي اشتغله."
        : "Early dismiss completed and permanently logged in the legal audit trail."
    );
    setTimeout(() => setStoreToast(null), 5000);
  };

  // Submit Store Rating & Favorite Worker Popup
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
    confetti({
      particleCount: 60,
      spread: 50,
      origin: { y: 0.6 }
    });
    setStoreToast(
      lang === 'ar'
        ? (addWorkerToFav ? "انحفظ التقييم وانضاف الموظف لقائمة المفضلين ❤️" : "انحفظ تقييم الموظف بنجاح ✓")
        : (addWorkerToFav ? "Rating saved & worker added to Favorites ❤️" : "Worker rating saved successfully ✓")
    );
    setTimeout(() => setStoreToast(null), 5000);
  };

  // 1-Click Broadcast (Instant or Calendar-Scheduled)
  const handleBroadcast = (e, forceInstant = false) => {
    e.preventDefault();
    setIsBroadcasting(true);
    const useCalendar = !forceInstant && orderMode === 'calendar';
    const computedEnd = calcEndTime(startTime, duration);
    const isToday = selectedDate === toISODate(todayMidnight);
    const isTomorrow = selectedDate === toISODate(defaultTomorrow);
    const displayDate = useCalendar
      ? (isToday
          ? (lang === 'ar' ? `اليوم (${selectedDate})` : `Today (${selectedDate})`)
          : isTomorrow
          ? (lang === 'ar' ? `بكرا (${selectedDate})` : `Tomorrow (${selectedDate})`)
          : selectedDate)
      : (lang === 'ar' ? "اليوم" : "Today");

    setTimeout(() => {
      setIsBroadcasting(false);
      setBroadcastSuccess(true);

      const newJob = {
        id: Date.now(),
        storeEmail: activeStore.email,
        title: {
          ar: `${t[skill]} ${useCalendar ? 'مجدول بالتقويم' : 'إضافي عالطلب'}`,
          en: `${useCalendar ? 'Scheduled' : 'On-Demand'} ${t[skill]}`
        },
        businessName: activeStore.businessName,
        location: activeStore.address,
        distanceKm: 0.5,
        walkTimeMin: 6,
        hourlyPay: Number(hourlyPay),
        durationHours: Number(duration),
        startTime: useCalendar ? startTime : "هسا",
        endTime: useCalendar ? computedEnd : `بعد ${duration} ساعات`,
        date: displayDate,
        scheduledDate: useCalendar ? selectedDate : toISODate(todayMidnight),
        isScheduled: useCalendar,
        slotsNeeded: Number(count),
        slotsFilled: 0,
        category: skill,
        requirements: {
          ar: useCalendar ? `التزام بموعد الوردية المجدول (${selectedDate} الساعة ${startTime})` : "جاهز يبلّش شغل دغري",
          en: useCalendar ? `Scheduled shift on ${selectedDate} at ${startTime}` : "Immediate availability"
        },
        verified: true
      };

      if (onNewJobCreated) onNewJobCreated(newJob);

      setTimeout(() => setBroadcastSuccess(false), 4000);
    }, 600);
  };

  // SOS Quick Order
  const handleSOSOrder = () => {
    setOrderMode('instant');
    setSkill('waiter');
    setCount(2);
    setDuration(3);
    setHourlyPay(4.0); // Higher pay for urgency
    handleBroadcast({ preventDefault: () => {} }, true);
  };

  // Accept applicant -> notifies shared App state so worker can clock in
  const handleAcceptApplicant = (app) => {
    if (onAcceptApplicant) onAcceptApplicant(app);
  };

  // Decline applicant
  const handleDeclineApplicant = (id) => {
    if (onDeclineApplicant) onDeclineApplicant(id);
  };

  // Permanent Offer
  const handlePermanentOffer = (workerId) => {
    setOfferSentWorkers(prev => ({ ...prev, [workerId]: true }));
    confetti({
      particleCount: 50,
      spread: 40,
      origin: { y: 0.7 }
    });
    alert(lang === 'ar' ? "تم إرسال عرض العمل الدائم الرسمي للعامل بنجاح!" : "Official permanent offer sent to worker!");
  };

  return (
    <div className="space-y-6">

      {/* Store Toast Banner */}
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
      <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-brand-50 border border-brand-200 text-brand-600 flex items-center justify-center font-bold text-xl shadow-sm">
            {getText(activeStore.businessName).slice(0, 2)}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-slate-900">{getText(activeStore.businessName)}</h2>
              <span className="flex items-center gap-1 text-[11px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-300">
                <ShieldCheck className="w-3.5 h-3.5" />
                {lang === 'ar' ? "محل موثّق" : "Verified"}
              </span>
              <span className="font-mono text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200">
                {activeStore.crNo}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {getText(activeStore.ownerName)} • {getText(activeStore.address)}
            </p>
          </div>
        </div>

        {/* SOS Emergency Rush Button */}
        <button
          onClick={handleSOSOrder}
          className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold px-4 py-2.5 rounded-2xl shadow-md text-xs transition"
          title="Instant 1-tap template for dinner rush"
        >
          <Zap className="w-4 h-4 fill-white animate-bounce" />
          <span>{lang === 'ar' ? "⚡ فزعة مستعجلة: بدنا حدا يساعدنا هسا!" : "⚡ SOS: Need Help Right Now!"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* 1-CLICK & CALENDAR ORDER WIZARD (Left / Primary) */}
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

            {/* Instant vs Calendar Mode Toggle */}
            <div className="inline-flex bg-slate-100 p-1 rounded-2xl border border-slate-200 self-start sm:self-auto shrink-0">
              <button
                type="button"
                onClick={() => setOrderMode('instant')}
                className={`flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl transition ${
                  orderMode === 'instant'
                    ? 'bg-white text-brand-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{t.instantOrderTab}</span>
              </button>
              <button
                type="button"
                onClick={() => setOrderMode('calendar')}
                className={`flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl transition ${
                  orderMode === 'calendar'
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>{t.calendarOrderTab}</span>
              </button>
            </div>
          </div>

          <form onSubmit={handleBroadcast} className="space-y-4">
            
            {/* INTERACTIVE CALENDAR PICKER (when Calendar Mode is active) */}
            {orderMode === 'calendar' && (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4 animate-fade-in">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-brand-600" />
                    <span>{t.pickShiftDate}</span>
                  </span>

                  {/* Quick Date Chips */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleQuickDate('today')}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-brand-400 hover:text-brand-700 transition"
                    >
                      {t.quickToday}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickDate('tomorrow')}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-brand-400 hover:text-brand-700 transition"
                    >
                      {t.quickTomorrow}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickDate('weekend')}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-brand-400 hover:text-brand-700 transition"
                    >
                      {t.quickWeekend}
                    </button>
                  </div>
                </div>

                {/* Month Navigation Header */}
                <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => shiftMonth(-1)}
                      className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                      aria-label="Previous month"
                    >
                      {lang === 'ar' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                    </button>
                    <span className="text-xs font-black text-slate-900">
                      {MONTH_NAMES[lang][calMonthIdx]} {calYear}
                    </span>
                    <button
                      type="button"
                      onClick={() => shiftMonth(1)}
                      className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                      aria-label="Next month"
                    >
                      {lang === 'ar' ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Weekday Headers */}
                  <div className="grid grid-cols-7 gap-1 text-center">
                    {WEEKDAYS[lang].map((wd, i) => (
                      <span key={i} className="text-[10px] font-bold text-slate-400 py-1">
                        {wd}
                      </span>
                    ))}
                  </div>

                  {/* Calendar Day Tiles */}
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
                          data-date={iso}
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
                            <span
                              className={`w-1.5 h-1.5 rounded-full absolute bottom-1 ${
                                isSelected ? 'bg-amber-300' : 'bg-emerald-500'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Start Time Picker & Quick Shift Presets */}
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
                      className="text-xs font-mono font-bold px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {['09:00', '14:00', '17:00', '20:00'].map(preset => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setStartTime(preset)}
                        className={`text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg border transition ${
                          startTime === preset
                            ? 'bg-brand-600 text-white border-brand-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Selected Slot Summary Banner */}
                <div className="flex items-center justify-between bg-brand-50 border border-brand-200 rounded-xl px-3 py-2 text-xs">
                  <span className="font-bold text-brand-800">{t.scheduledFor}:</span>
                  <span className="font-mono font-black text-brand-700" dir="ltr">
                    {selectedDate} • {startTime} – {calcEndTime(startTime, duration)}
                  </span>
                </div>
              </div>
            )}

            {/* 1. Skill Selection Grid */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-2">{t.skillNeeded}</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto p-1 border border-slate-100 rounded-2xl">
                {orderSkills.map(s => (
                  <button
                    type="button"
                    key={s.id}
                    onClick={() => setSkill(s.id)}
                    className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition text-center ${
                      skill === s.id
                        ? 'bg-brand-50 text-brand-700 border-brand-500 ring-2 ring-brand-500/20'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Count, Duration & Pay */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              
              {/* Headcount Stepper */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-center">
                <span className="text-[11px] font-bold text-slate-500 block mb-1">{t.staffCount}</span>
                <div className="flex items-center justify-center gap-3">
                  <button 
                    type="button" 
                    onClick={() => setCount(Math.max(1, count - 1))}
                    className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 flex items-center justify-center"
                  >
                    -
                  </button>
                  <span className="text-base font-black text-slate-900">{count}</span>
                  <button 
                    type="button" 
                    onClick={() => setCount(count + 1)}
                    className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 flex items-center justify-center"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Duration Stepper */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-center">
                <span className="text-[11px] font-bold text-slate-500 block mb-1">{t.durationHours}</span>
                <div className="flex items-center justify-center gap-3">
                  <button 
                    type="button" 
                    onClick={() => setDuration(Math.max(1, duration - 1))}
                    className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 flex items-center justify-center"
                  >
                    -
                  </button>
                  <span className="text-base font-black text-slate-900">{duration}h</span>
                  <button 
                    type="button" 
                    onClick={() => setDuration(duration + 1)}
                    className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 flex items-center justify-center"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Hourly Pay */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-center">
                <span className="text-[11px] font-bold text-slate-500 block mb-1">{t.hourlyPay}</span>
                <div className="flex items-center justify-center gap-1">
                  <input
                    type="number"
                    step="0.25"
                    value={hourlyPay}
                    onChange={(e) => setHourlyPay(e.target.value)}
                    className="w-16 text-center text-base font-black text-brand-600 bg-white border border-slate-200 rounded-lg p-1 focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                  <span className="text-xs font-bold text-slate-400">{t.currency}</span>
                </div>
              </div>

            </div>

            {/* Estimated Total Calculation */}
            <div className="flex items-center justify-between bg-brand-50/60 border border-brand-100 rounded-2xl p-4">
              <span className="text-xs font-bold text-slate-700">{t.estimatedTotal}:</span>
              <div className="text-lg font-black text-brand-700">
                {(count * duration * hourlyPay).toFixed(2)} <span className="text-xs font-bold text-slate-600">{t.currency}</span>
              </div>
            </div>

            {/* Broadcast Button */}
            <button
              type="submit"
              disabled={isBroadcasting}
              className="w-full flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold py-3.5 rounded-2xl shadow-md transition"
            >
              {isBroadcasting ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  {orderMode === 'calendar' ? <Calendar className="w-4 h-4" /> : <Send className="w-4 h-4" />}
                  <span>{orderMode === 'calendar' ? t.scheduleOrderBtn : t.broadcastOrder}</span>
                </>
              )}
            </button>

            {broadcastSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold text-center flex items-center justify-center gap-2 animate-fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{t.orderBroadcasted}</span>
              </div>
            )}

          </form>
        </div>

        {/* SCHEDULED CALENDAR SHIFTS LIST */}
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
                <div
                  key={ord.id}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <h5 className="text-xs font-bold text-slate-900">{getText(ord.title)}</h5>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-1">
                      <span className="font-mono font-bold text-brand-700 bg-brand-50 border border-brand-100 px-2 py-0.5 rounded-md" dir="ltr">
                        📅 {ord.scheduledDate || ord.date}
                      </span>
                      <span className="font-mono" dir="ltr">
                        {ord.startTime} – {ord.endTime} ({ord.durationHours}h)
                      </span>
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

        {/* RIGHT COLUMN: Applicants & Active Staff */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Incoming Applicants Queue */}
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
                {lang === 'ar' ? "مفيش طلبات جديدة هسا" : "No new applicants right now"}
              </p>
            ) : (
              <div className="space-y-3">
                {applicants.map(app => (
                  <div
                    key={app.id}
                    className={`p-3 rounded-2xl flex items-center justify-between gap-3 border transition ${
                      app.isNew
                        ? 'bg-brand-50/60 border-brand-300 ring-1 ring-brand-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={app.avatar} alt="Applicant" className="w-10 h-10 rounded-xl object-cover shrink-0" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h5 className="text-xs font-bold text-slate-900 truncate">{getText(app.workerName)}</h5>
                          {app.isNew && (
                            <span className="text-[10px] font-bold bg-brand-600 text-white px-1.5 py-0.5 rounded-full">
                              {t.newRequest}
                            </span>
                          )}
                        </div>
                        {app.job && (
                          <p className="text-[11px] font-semibold text-brand-700 truncate mt-0.5">
                            {getText(app.job.title)}
                          </p>
                        )}
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                          <span className="flex items-center gap-0.5 font-bold text-amber-500">
                            <Star className="w-3 h-3 fill-amber-500" />
                            {app.rating}
                          </span>
                          <span>•</span>
                          <span>{app.shifts} {lang === 'ar' ? "وردية" : "shifts"}</span>
                          <span>•</span>
                          <span>{getText(app.appliedTime)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleAcceptApplicant(app)}
                        className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
                        title={t.accept}
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeclineApplicant(app.id)}
                        className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition"
                        title={t.decline}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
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
                {lang === 'ar' ? "مفيش موظفين بالمحل هسا" : "No active staff on duty right now"}
              </p>
            ) : (
              activeStaff.map(staff => (
                <div
                  key={staff.id}
                  className={`p-3 rounded-2xl space-y-2.5 border ${
                    staff.status === 'accepted'
                      ? 'bg-amber-50/50 border-amber-200'
                      : 'bg-emerald-50/50 border-emerald-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={staff.avatar} alt="Staff" className="w-10 h-10 rounded-xl object-cover shrink-0" />
                      <div className="min-w-0">
                        <h5 className="text-xs font-bold text-slate-900 truncate">{getText(staff.name)}</h5>
                        <p className="text-[11px] text-slate-500 truncate">
                          {getText(staff.role)}
                          {staff.clockIn ? ` • ${lang === 'ar' ? 'بدأ' : 'Started'} ${staff.clockIn}` : ''}
                        </p>
                      </div>
                    </div>

                    {staff.status === 'accepted' ? (
                      <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-1 rounded-full shrink-0">
                        {t.awaitingCheckIn}
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-1 rounded-full shrink-0">
                        {lang === 'ar' ? "شغّال هسا 🟢" : "On Duty 🟢"}
                      </span>
                    )}
                  </div>

                  {/* Store Early Dismiss Button */}
                  <div className="flex justify-end pt-1 border-t border-slate-200/70">
                    <button
                      type="button"
                      onClick={() => {
                        setDismissTargetStaff(staff);
                        setDismissReason('');
                        setDismissNotes('');
                      }}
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

          {/* Favorites Roster with Contact Consent & Permanent Offer Button */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-3">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
              <span>{t.favoriteWorkers}</span>
            </h4>

            {favoriteWorkers.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">
                {lang === 'ar' ? "مفيش موظفين بالمفضلة لسا — بس يخلص موظف وردية بتقدر تضيفه!" : "No favorite workers yet — add top workers after their shift!"}
              </p>
            ) : (
            <div className="space-y-2">
              {favoriteWorkers.map(fav => {
                const isSent = offerSentWorkers[fav.id];
                return (
                  <div key={fav.id} className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img src={fav.avatar} alt="Fav" className="w-9 h-9 rounded-xl object-cover shrink-0" />
                        <div className="min-w-0">
                          <h6 className="text-xs font-bold text-slate-900 truncate">{getText(fav.name)}</h6>
                          <span className="text-[10px] text-slate-500">
                            {fav.shiftsWithStore} {lang === 'ar' ? "ورديات سابقة معك" : "past shifts"}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => handlePermanentOffer(fav.id)}
                        disabled={isSent}
                        className={`text-[11px] font-bold px-2.5 py-1.5 rounded-xl border transition shrink-0 ${
                          isSent
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-brand-50 text-brand-700 border-brand-200 hover:bg-brand-100'
                        }`}
                      >
                        {isSent ? "✓ " + (lang === 'ar' ? "تم الإرسال" : "Sent") : t.permanentOffer}
                      </button>
                    </div>

                    {/* Shared Contact Info Display (07**********) */}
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
                      <span className="flex items-center gap-0.5 font-bold text-amber-500">
                        <Star className="w-3 h-3 fill-amber-500" />
                        {fav.rating}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </div>

        </div>

      </div>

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
              <img src={dismissTargetStaff.avatar} alt="Staff" className="w-10 h-10 rounded-xl object-cover" />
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
                className="w-full text-xs font-semibold p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
              >
                <option value="">-- {t.reasonRequired} --</option>
                {earlyTerminationReasons.map(r => (
                  <option key={r.id} value={r.id}>{r.label[lang]}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">
                {lang === 'ar' ? "ملاحظات إضافية (اختياري)" : "Additional Notes (Optional)"}
              </label>
              <textarea
                value={dismissNotes}
                onChange={(e) => setDismissNotes(e.target.value)}
                placeholder={lang === 'ar' ? "وضح التفاصيل بدقة للتوثيق القانوني..." : "Provide accurate details for legal documentation..."}
                rows={3}
                className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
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
              <button
                type="button"
                onClick={() => setDismissTargetStaff(null)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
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
              <button
                type="button"
                onClick={() => onDismissPendingStoreReview && onDismissPendingStoreReview(activePendingReview.id)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500">{t.rateWorkerSubtitle}</p>

            {/* Worker & Completed Shift Summary */}
            <div className="flex items-center justify-between gap-3 p-3 bg-emerald-50 border border-emerald-200 rounded-2xl">
              <div className="flex items-center gap-3 min-w-0">
                <img src={activePendingReview.workerAvatar} alt="Worker" className="w-11 h-11 rounded-xl object-cover shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{getText(activePendingReview.workerName)}</p>
                  <p className="text-[11px] text-slate-600 truncate">
                    {getText(activePendingReview.shiftTitle)} • {activePendingReview.durationFormatted || `${activePendingReview.hoursWorked} hrs`} ({activePendingReview.hoursWorked} hrs)
                  </p>
                </div>
              </div>
              <span className="text-sm font-black text-emerald-700 shrink-0">
                {activePendingReview.totalPay} {t.currency}
              </span>
            </div>

            {/* Interactive 1-5 Star Rating */}
            <div className="space-y-1.5 text-center">
              <span className="text-xs font-bold text-slate-700 block">{t.yourRating}</span>
              <div className="flex items-center justify-center gap-2 py-1">
                {[1, 2, 3, 4, 5].map(num => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setStoreRating(num)}
                    className="p-1 transition-transform hover:scale-110"
                    aria-label={`Rate worker ${num} stars`}
                  >
                    <Star
                      className={`w-8 h-8 ${
                        num <= storeRating
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Add Worker to Store Favorites Toggle */}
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

            {/* Optional Comment */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">{t.reviewComment}</label>
              <textarea
                value={storeReviewComment}
                onChange={(e) => setStoreReviewComment(e.target.value)}
                placeholder={t.reviewPlaceholder}
                rows={2}
                className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 bg-brand-600 hover:bg-brand-700 text-white font-bold py-2.5 rounded-xl text-xs shadow-md transition"
              >
                {t.submitRating}
              </button>
              <button
                type="button"
                onClick={() => onDismissPendingStoreReview && onDismissPendingStoreReview(activePendingReview.id)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                {t.skip}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
