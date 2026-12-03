import React, { useState, useEffect, useRef } from 'react';
import { 
  MapPin, Clock, DollarSign, Star, CheckCircle, AlertTriangle, 
  Share2, X, Play, Square, Award, Navigation, Flame, QrCode,
  Heart, Phone, EyeOff, Calendar
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { translations, sampleJobs, workerProfile, earlyTerminationReasons } from '../data/mockData';

function computeElapsedSeconds(app) {
  if (!app || app.status !== 'in_progress' || !app.clockInTimestamp) return 0;
  return Math.max(0, Math.floor((Date.now() - app.clockInTimestamp) / 1000) + (app.demoExtraSeconds || 0));
}

export default function WorkerView({
  lang,
  demoMode,
  onLogTermination,
  currentUser,
  jobs = sampleJobs,
  applications = [],
  onApplyToJob,
  onUpdateApplicationStatus,
  onAddDemoSeconds,
  onCompleteShift,
  onSubmitWorkerReview,
  storesFavoritingWorker = [],
  onToggleShareContact,
  dismissNotices = [],
  onClearDismissNotice
}) {
  const t = translations[lang];

  const getText = (val) => (typeof val === 'object' && val !== null ? (val[lang] || val.ar || val.en || '') : (val ?? ''));

  // Merge default worker profile with logged-in worker's real account data
  const profile = {
    email: currentUser?.email || workerProfile.email,
    phone: currentUser?.phone || workerProfile.phone || "0791234567",
    name: currentUser?.name || workerProfile.name[lang],
    rawName: currentUser?.rawName || workerProfile.name,
    roleTitle: currentUser?.roleTitle
      ? getText(currentUser.roleTitle)
      : (currentUser?.isNewUser
          ? (lang === 'ar' ? "عضو جديد — بدور ع شغل" : "New Member — Looking for Work")
          : workerProfile.roleTitle[lang]),
    city: currentUser?.cityText || getText(currentUser?.city) || workerProfile.city[lang],
    avatar: currentUser?.avatar || workerProfile.avatar,
    rating: currentUser?.rating ?? workerProfile.rating,
    reviewsCount: currentUser?.reviewsCount ?? workerProfile.reviewsCount,
    completedShifts: currentUser?.completedShifts ?? workerProfile.completedShifts,
    weeklyEarned: currentUser?.weeklyEarned ?? workerProfile.weeklyEarned,
    badges: currentUser?.badges || workerProfile.badges
  };

  // State
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isAvailable, setIsAvailable] = useState(true);
  const [toastMessage, setToastMessage] = useState(null);

  // Contact sharing phone inputs per favorite store
  const [phoneInputs, setPhoneInputs] = useState({});
  const [phoneError, setPhoneError] = useState({});

  // Worker post-shift Rating & Favorites popup state
  const [showWorkerReviewModal, setShowWorkerReviewModal] = useState(false);
  const [workerReviewRating, setWorkerReviewRating] = useState(5);
  const [workerReviewComment, setWorkerReviewComment] = useState('');
  const [workerFavoriteStore, setWorkerFavoriteStore] = useState(true);

  // Filter applications belonging to the currently logged-in worker
  const myApplications = applications.filter(a => a.workerEmail === profile.email);
  const pendingApplications = myApplications.filter(a => a.status === 'pending');

  // Only an application that the STORE ACCEPTED (or already clocked into) becomes an activeShift
  const activeApplication =
    myApplications.find(a => a.status === 'in_progress') ||
    myApplications.find(a => a.status === 'accepted') ||
    null;

  const activeShift = activeApplication
    ? {
        ...activeApplication.job,
        applicationId: activeApplication.id,
        status: activeApplication.status, // 'accepted' | 'in_progress'
        clockInTime: activeApplication.clockInTime,
        clockInTimestamp: activeApplication.clockInTimestamp,
        demoExtraSeconds: activeApplication.demoExtraSeconds || 0
      }
    : null;

  const activeAppRef = useRef(activeApplication);
  activeAppRef.current = activeApplication;

  // Persistent timer (initialized from clockInTimestamp so it NEVER resets on logout/login!)
  const [elapsedSeconds, setElapsedSeconds] = useState(() => computeElapsedSeconds(activeApplication));
  const [showEarlyModal, setShowEarlyModal] = useState(false);
  const [selectedReason, setSelectedReason] = useState('');
  const [earlyNotes, setEarlyNotes] = useState('');
  const [showReceipt, setShowReceipt] = useState(false);
  const [completedShiftData, setCompletedShiftData] = useState(null);
  const [showQRModal, setShowQRModal] = useState(false);

  // Keep elapsedSeconds synced immediately whenever activeApplication changes or updates
  useEffect(() => {
    setElapsedSeconds(computeElapsedSeconds(activeApplication));
  }, [activeApplication?.id, activeApplication?.status, activeApplication?.clockInTimestamp, activeApplication?.demoExtraSeconds]);

  // Timer loop for active shift (based on persisted clockInTimestamp + demoExtraSeconds)
  useEffect(() => {
    if (!activeShift || activeShift.status !== 'in_progress') return;
    const interval = setInterval(() => {
      const currentApp = activeAppRef.current;
      if (!currentApp || currentApp.status !== 'in_progress') return;
      if (demoMode && onAddDemoSeconds) {
        // 1 real second passes naturally + 599 extra seconds = 600s (10 mins) per real second!
        onAddDemoSeconds(currentApp.id, 599);
      }
      setElapsedSeconds(computeElapsedSeconds(currentApp));
    }, 1000);
    return () => clearInterval(interval);
  }, [activeShift?.applicationId, activeShift?.status, demoMode]);

  // Format elapsed seconds to HH:MM:SS
  const formatTime = (totalSeconds) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Calculate live earnings
  const calculateLiveEarnings = () => {
    if (!activeShift) return 0;
    const hours = elapsedSeconds / 3600;
    return (hours * activeShift.hourlyPay).toFixed(2);
  };

  // Handle shift application -> send job request to the store (NO immediate clock-in!)
  const handleApply = (job) => {
    if (onApplyToJob) {
      onApplyToJob(job, {
        email: profile.email,
        name: profile.name,
        rawName: profile.rawName,
        city: profile.city,
        rating: profile.rating,
        completedShifts: profile.completedShifts,
        avatar: profile.avatar
      });
    }
    setToastMessage(t.pendingRequestSent);
    setTimeout(() => setToastMessage(null), 5000);
  };

  // Start shift clock-in (persists clockInTimestamp so logging out NEVER resets the clock!)
  const handleClockIn = () => {
    if (!activeShift) return;
    const nowTs = Date.now();
    const clockInTime = new Date(nowTs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (onUpdateApplicationStatus) {
      onUpdateApplicationStatus(activeShift.applicationId, 'in_progress', {
        clockInTime,
        clockInTimestamp: nowTs,
        demoExtraSeconds: 0
      });
    }
    setElapsedSeconds(0);
    setShowQRModal(false);
  };

  // Finish shift (Normal Clock-Out) -> EXACT pro-rated pay for actual time worked (NO full-hour minimum!)
  const handleClockOut = () => {
    if (!activeShift) return;
    const liveSecs = computeElapsedSeconds(activeApplication);
    const hoursNum = liveSecs / 3600;
    const exactHours = hoursNum.toFixed(2);
    const exactPay = (hoursNum * activeShift.hourlyPay).toFixed(2);
    const finishedData = {
      ...activeShift,
      clockOutTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      durationFormatted: formatTime(liveSecs),
      hoursWorked: exactHours,
      totalPay: exactPay,
      completedAt: new Date().toLocaleDateString()
    };

    setCompletedShiftData(finishedData);
    if (onCompleteShift) {
      onCompleteShift(activeShift.applicationId, finishedData, profile);
    } else if (onUpdateApplicationStatus) {
      onUpdateApplicationStatus(activeShift.applicationId, 'completed');
    }
    setElapsedSeconds(0);

    // Show Worker Rating & Favorites popup first!
    setWorkerReviewRating(5);
    setWorkerReviewComment('');
    setWorkerFavoriteStore(true);
    setShowWorkerReviewModal(true);

    // Trigger celebratory confetti
    confetti({
      particleCount: 90,
      spread: 60,
      origin: { y: 0.6 }
    });
  };

  // Submit worker's rating & favorite choice, then show Digital Shift Receipt
  const handleSubmitWorkerReviewModal = (e) => {
    e.preventDefault();
    if (onSubmitWorkerReview && completedShiftData) {
      onSubmitWorkerReview({
        shiftData: completedShiftData,
        rating: workerReviewRating,
        comment: workerReviewComment.trim(),
        favoriteStore: workerFavoriteStore,
        workerName: profile.name
      });
    }
    setShowWorkerReviewModal(false);
    setShowReceipt(true);
  };

  // Handle sharing or hiding 07********** contact info with a store that favorited the worker
  const handleSharePhone = (favStore) => {
    if (favStore.allowDirectCall) {
      if (onToggleShareContact) {
        onToggleShareContact(favStore.id, false, "", profile.email);
      }
      setPhoneError(prev => ({ ...prev, [favStore.id]: null }));
      return;
    }

    const rawPhone = (phoneInputs[favStore.id] ?? profile.phone ?? "").replace(/[\s\-()]+/g, "");
    if (!/^07\d{8}$/.test(rawPhone)) {
      setPhoneError(prev => ({ ...prev, [favStore.id]: t.invalidPhone }));
      return;
    }

    setPhoneError(prev => ({ ...prev, [favStore.id]: null }));
    if (onToggleShareContact) {
      onToggleShareContact(favStore.id, true, rawPhone, profile.email);
    }
  };

  // Confirm Early Termination
  const handleConfirmEarlyTermination = () => {
    if (!selectedReason || !activeShift) return;
    const reasonObj = earlyTerminationReasons.find(r => r.id === selectedReason);
    const liveSecs = computeElapsedSeconds(activeApplication);
    const hours = (liveSecs / 3600).toFixed(2);
    const totalEarned = ((liveSecs / 3600) * activeShift.hourlyPay).toFixed(2);

    const record = {
      id: `TRM-${Date.now().toString().slice(-4)}`,
      shiftTitle: activeShift.title[lang],
      businessName: activeShift.businessName[lang],
      workerName: profile.name,
      terminatedBy: `${t.roleWorker} (${profile.name})`,
      reason: reasonObj ? reasonObj.label[lang] : selectedReason,
      notes: earlyNotes || "No notes provided",
      hoursWorked: hours,
      partialPay: totalEarned,
      timestamp: new Date().toLocaleString()
    };

    if (onLogTermination) {
      onLogTermination(record);
    }
    if (onUpdateApplicationStatus) {
      onUpdateApplicationStatus(activeShift.applicationId, 'terminated');
    }

    setShowEarlyModal(false);
    setElapsedSeconds(0);
    setSelectedReason('');
    setEarlyNotes('');
    alert(lang === 'ar' ? "توثّق الإنهاء المبكر بالسجل القانوني عشان نحفظ حق الطرفين." : "Early termination safely logged in legal audit trail.");
  };

  // Expanded Categories list
  const categories = [
    { id: 'all', label: t.allCategories },
    { id: 'computer', label: t.computer },
    { id: 'coding', label: t.coding },
    { id: 'baker', label: t.baker },
    { id: 'gas_station', label: t.gas_station },
    { id: 'librarian', label: t.librarian },
    { id: 'waiter', label: t.waiter },
    { id: 'barista', label: t.barista },
    { id: 'cashier', label: t.cashier },
    { id: 'events', label: t.events }
  ];

  const filteredJobs = selectedCategory === 'all' 
    ? jobs 
    : jobs.filter(j => j.category === selectedCategory);

  return (
    <div className="space-y-6">
      
      {/* Worker Profile & Accrued Earnings Bar */}
      <div className="bg-gradient-to-r from-brand-900 via-brand-800 to-brand-700 text-white p-5 rounded-3xl shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-48 h-48 rounded-full bg-white/5 pointer-events-none blur-xl"></div>
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          
          <div className="flex items-center gap-4">
            <img 
              src={profile.avatar} 
              alt="Worker" 
              className="w-16 h-16 rounded-2xl object-cover border-2 border-white/20 shadow-md"
            />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold">{profile.name}</h2>
                <span className="flex items-center gap-1 text-xs bg-amber-400 text-slate-900 font-bold px-2 py-0.5 rounded-full">
                  <Star className="w-3 h-3 fill-slate-900" />
                  {profile.rating} ({profile.reviewsCount})
                </span>
              </div>
              <p className="text-xs text-brand-100 mt-0.5">
                {profile.roleTitle} • {profile.city}
              </p>
              
              {/* Badges */}
              <div className="flex flex-wrap gap-1.5 mt-2">
                {profile.badges.map((b, i) => (
                  <span key={i} className="text-[11px] bg-white/10 backdrop-blur-sm px-2 py-0.5 rounded-md text-brand-50 border border-white/10">
                    {b.title[lang]}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Availability Switch & Wallet */}
          <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-white/10">
            <div className="text-left sm:text-right">
              <span className="text-xs text-brand-200">{t.weeklyEarnings}</span>
              <div className="text-2xl font-black text-amber-300">
                {profile.weeklyEarned} <span className="text-xs font-bold text-white">{t.currency}</span>
              </div>
            </div>

            <button 
              onClick={() => setIsAvailable(!isAvailable)}
              className={`mt-2 flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-full transition-all ${
                isAvailable 
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40' 
                  : 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isAvailable ? 'bg-emerald-400 animate-ping' : 'bg-rose-400'}`}></span>
              <span>{isAvailable ? t.availableNow : t.busyNow}</span>
            </button>
          </div>

        </div>
      </div>

      {/* DISMISSED EARLY BY STORE NOTICES */}
      {dismissNotices.length > 0 && (
        <div className="space-y-2">
          {dismissNotices.map(notice => (
            <div
              key={notice.id}
              className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl px-4 py-3 text-xs flex items-start justify-between gap-3 shadow-sm animate-fade-in"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">{t.dismissedByStoreNotice}</p>
                  <p className="text-[11px] text-rose-700 mt-0.5">
                    {notice.businessName} • {notice.shiftTitle} — {notice.reason} ({notice.hoursWorked} hrs • {notice.partialPay} {t.currency})
                  </p>
                </div>
              </div>
              {onClearDismissNotice && (
                <button
                  onClick={() => onClearDismissNotice(notice.id)}
                  className="text-rose-400 hover:text-rose-700 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* REQUEST SENT TOAST BANNER */}
      {toastMessage && (
        <div className="bg-brand-50 border border-brand-200 text-brand-800 rounded-2xl px-4 py-3 text-xs font-bold flex items-center justify-between gap-3 shadow-sm animate-fade-in">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-brand-600 shrink-0" />
            <span>{toastMessage}</span>
          </div>
          <button onClick={() => setToastMessage(null)} className="text-brand-500 hover:text-brand-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* PENDING APPLICATIONS BANNER (Waiting for Store Approval) */}
      {pendingApplications.length > 0 && (
        <div className="bg-amber-50/80 border border-amber-200 rounded-3xl p-4 shadow-sm space-y-2.5 animate-fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-800 font-bold text-xs">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>{t.pendingRequestsTitle}</span>
            </div>
            <span className="text-[11px] font-bold bg-amber-200/80 text-amber-900 px-2.5 py-0.5 rounded-full">
              {pendingApplications.length}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {pendingApplications.map(app => (
              <div
                key={app.id}
                className="flex items-center gap-2 bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs"
              >
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                <span className="font-bold text-slate-800">{app.job?.title?.[lang]}</span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-600">{app.job?.businessName?.[lang]}</span>
                <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                  {t.applicationPending}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ACTIVE SHIFT FLOATING CARD (Only shown AFTER store approves the application) */}
      {activeShift && (
        <div className="bg-amber-50 border-2 border-amber-400 rounded-3xl p-5 shadow-xl relative animate-fade-in">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md">
                <Flame className="w-6 h-6 animate-bounce" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-700 bg-amber-200/70 px-2 py-0.5 rounded-full">
                  {activeShift.status === 'accepted' ? t.approvedReadyBadge : t.activeShiftTitle}
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1">{activeShift.title[lang]}</h3>
                <p className="text-xs text-slate-600">{activeShift.businessName[lang]} • {activeShift.location[lang]}</p>
              </div>
            </div>

            {/* Timer and Earnings Widget */}
            <div className="flex items-center gap-6 bg-white px-5 py-3 rounded-2xl border border-amber-200 shadow-sm w-full md:w-auto justify-around">
              <div>
                <span className="text-[11px] font-bold text-slate-400 block uppercase">{t.elapsedTime}</span>
                <span className="font-mono text-2xl font-black text-slate-900 tracking-tight">
                  {formatTime(elapsedSeconds)}
                </span>
              </div>
              <div className="h-8 w-px bg-slate-200"></div>
              <div>
                <span className="text-[11px] font-bold text-slate-400 block uppercase">{t.currentEarnings}</span>
                <span className="font-mono text-2xl font-black text-emerald-600">
                  {calculateLiveEarnings()} <span className="text-xs font-bold text-slate-600">{t.currency}</span>
                </span>
              </div>
            </div>

            {/* Shift Controls */}
            <div className="flex items-center gap-2 w-full md:w-auto">
              {activeShift.status === 'accepted' ? (
                <button
                  onClick={() => setShowQRModal(true)}
                  className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-3 rounded-xl shadow-md transition"
                >
                  <QrCode className="w-5 h-5" />
                  <span>{t.clockIn}</span>
                </button>
              ) : (
                <button
                  onClick={handleClockOut}
                  className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-3 rounded-xl shadow-md transition"
                >
                  <Square className="w-4 h-4 fill-white" />
                  <span>{t.clockOut}</span>
                </button>
              )}

              <button
                onClick={() => setShowEarlyModal(true)}
                className="flex items-center justify-center gap-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold px-3 py-3 rounded-xl text-xs transition"
                title={t.endEarly}
              >
                <AlertTriangle className="w-4 h-4" />
                <span className="hidden sm:inline">{t.endEarly}</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* STORES THAT FAVORITED THIS WORKER + DIRECT CALL CONTACT CONSENT (07**********) */}
      <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-rose-50 border border-rose-200 text-rose-500 flex items-center justify-center shrink-0">
              <Heart className="w-5 h-5 fill-rose-500" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">{t.storesFavoritedYou}</h3>
              <p className="text-xs text-slate-500">{t.storesFavoritedYouDesc}</p>
            </div>
          </div>
          <span className="text-xs font-bold bg-rose-50 text-rose-600 px-3 py-1 rounded-full border border-rose-200 self-start sm:self-auto">
            {storesFavoritingWorker.length} {lang === 'ar' ? "متاجر" : "stores"}
          </span>
        </div>

        {storesFavoritingWorker.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">
            {lang === 'ar' ? "لم يقم أي متجر بإضافتك للمفضلة بعد" : "No stores have favorited you yet"}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {storesFavoritingWorker.map(favStore => {
              const inputVal = phoneInputs[favStore.id] ?? favStore.sharedPhone ?? profile.phone ?? "";
              return (
                <div
                  key={favStore.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-xs font-bold text-slate-900">{favStore.businessName[lang]}</h4>
                      <span className="flex items-center gap-0.5 text-[11px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 shrink-0">
                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                        {favStore.rating}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">{favStore.location[lang]}</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      ❤️ {favStore.shiftsTogether} {lang === 'ar' ? "ورديات سابقة مع هذا المتجر" : "past shifts together"}
                    </p>
                  </div>

                  {/* Contact Info Consent (07**********) */}
                  <div className="pt-2.5 border-t border-slate-200 space-y-2">
                    {favStore.allowDirectCall ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                          <div className="flex items-center gap-1.5 text-emerald-800 text-xs font-bold">
                            <Phone className="w-3.5 h-3.5 text-emerald-600" />
                            <span dir="ltr">{favStore.sharedPhone}</span>
                          </div>
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                            {t.contactShared}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSharePhone(favStore)}
                          className="w-full flex items-center justify-center gap-1.5 text-[11px] font-bold py-2 px-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 transition"
                        >
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>{t.hideContact}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="tel"
                            dir="ltr"
                            maxLength={10}
                            value={inputVal}
                            onChange={(e) => {
                              setPhoneInputs(prev => ({ ...prev, [favStore.id]: e.target.value }));
                              if (phoneError[favStore.id]) {
                                setPhoneError(prev => ({ ...prev, [favStore.id]: null }));
                              }
                            }}
                            placeholder={t.phonePlaceholder}
                            className="w-full text-xs font-mono font-semibold px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                          />
                        </div>
                        {phoneError[favStore.id] && (
                          <p className="text-[10px] font-bold text-rose-600">{phoneError[favStore.id]}</p>
                        )}
                        <button
                          type="button"
                          onClick={() => handleSharePhone(favStore)}
                          className="w-full flex items-center justify-center gap-1.5 text-[11px] font-bold py-2 px-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white shadow-sm transition"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{t.shareContact}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SHIFT RADAR & NEARBY JOBS */}
      <div className="space-y-4">
        
        {/* Radar Map Header Banner */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="relative flex items-center justify-center w-12 h-12 rounded-2xl bg-brand-50 border border-brand-200 text-brand-600">
                <Navigation className="w-6 h-6 animate-radar" />
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-brand-600 rounded-full border-2 border-white"></span>
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">{t.shiftsNearYou}</h3>
                <p className="text-xs text-slate-500">{t.radarSubtitle}</p>
              </div>
            </div>

            <span className="text-xs font-bold text-brand-600 bg-brand-50 px-3 py-1.5 rounded-full border border-brand-100">
              {filteredJobs.length} {lang === 'ar' ? "وظائف متوفرة" : "available shifts"}
            </span>
          </div>

          {/* Category Filter Pills (Horizontal Scrollable for smooth UX) */}
          <div className="flex gap-2 overflow-x-auto pb-1 pt-1 border-t border-slate-100 no-scrollbar">
            {categories.map(c => (
              <button
                key={c.id}
                onClick={() => setSelectedCategory(c.id)}
                className={`text-xs font-bold px-3.5 py-2 rounded-xl shrink-0 transition-all ${
                  selectedCategory === c.id
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Job Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredJobs.map(job => {
            const jobApp = myApplications.find(a => a.jobId === job.id);
            const appStatus = jobApp?.status || null;
            const isDisabled = Boolean(appStatus);
            return (
              <div 
                key={job.id}
                className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold text-brand-600 uppercase tracking-wider">
                        {t[job.category]}
                      </span>
                      <h4 className="text-base font-bold text-slate-900 mt-0.5">{job.title[lang]}</h4>
                      <p className="text-xs font-medium text-slate-600">{job.businessName[lang]}</p>
                    </div>

                    {/* Pay Pill */}
                    <div className="text-right shrink-0">
                      <div className="text-lg font-black text-brand-700">
                        {job.hourlyPay} <span className="text-xs font-bold text-slate-600">{t.perHour}</span>
                      </div>
                      <span className="text-[11px] text-slate-400 font-medium">
                        {job.durationHours} hrs = {(job.hourlyPay * job.durationHours).toFixed(1)} {t.currency}
                      </span>
                    </div>
                  </div>

                  {/* Distance, Date & Time details */}
                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 mt-3 pt-3 border-t border-slate-100">
                    {job.date && (
                      <div className="flex items-center gap-1 text-brand-700 bg-brand-50 border border-brand-100 font-bold px-2 py-0.5 rounded-lg">
                        <Calendar className="w-3.5 h-3.5 text-brand-600" />
                        <span>{job.date}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{job.location[lang]} ({job.distanceKm} {t.distanceKm})</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{job.startTime} – {job.endTime} ({job.durationHours} hrs)</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 mt-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    📋 <span className="font-semibold text-slate-700">{job.requirements[lang]}</span>
                  </p>
                </div>

                {/* Card Footer: Slots and Quick Apply */}
                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs font-semibold text-slate-500">
                    {Math.max(0, job.slotsNeeded - job.slotsFilled)} {t.slotsLeft} ({job.slotsNeeded} {t.slots})
                  </span>

                  <button
                    onClick={() => handleApply(job)}
                    disabled={isDisabled}
                    className={`flex items-center gap-1.5 text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-sm ${
                      appStatus === 'pending'
                        ? 'bg-amber-50 text-amber-800 border border-amber-300 cursor-not-allowed'
                        : appStatus === 'accepted' || appStatus === 'in_progress'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-not-allowed'
                        : appStatus === 'completed' || appStatus === 'terminated'
                        ? 'bg-slate-100 text-slate-600 border border-slate-200 cursor-not-allowed'
                        : appStatus === 'declined'
                        ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                        : 'bg-brand-600 hover:bg-brand-700 text-white'
                    }`}
                  >
                    {appStatus === 'pending' ? (
                      <>
                        <Clock className="w-4 h-4 text-amber-600" />
                        <span>{t.applied}</span>
                      </>
                    ) : appStatus === 'accepted' || appStatus === 'in_progress' ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                        <span>{t.applicationAccepted}</span>
                      </>
                    ) : appStatus === 'completed' || appStatus === 'terminated' ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-slate-500" />
                        <span>{t.applicationCompleted}</span>
                      </>
                    ) : appStatus === 'declined' ? (
                      <span>{t.applicationDeclined}</span>
                    ) : (
                      <span>{t.applyNow}</span>
                    )}
                  </button>
                </div>

              </div>
            );
          })}
        </div>

      </div>

      {/* QR CODE CHECK-IN MODAL */}
      {showQRModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl animate-fade-in">
            <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto border border-brand-200">
              <QrCode className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              {lang === 'ar' ? "امسح كود الحضور بالمحل" : "Scan Store QR Code to Clock In"}
            </h3>
            <p className="text-xs text-slate-500">
              {lang === 'ar' 
                ? "وجّه الكاميرا ع كود QR عند الكاشير عشان تثبت وصولك ويبلّش العداد يحسبلك" 
                : "Point your camera at the store's counter QR code to confirm physical presence and start the clock"}
            </p>

            {/* Simulated QR Viewfinder */}
            <div className="w-48 h-48 mx-auto border-4 border-dashed border-brand-500 rounded-3xl p-3 flex flex-col items-center justify-center bg-slate-50 relative overflow-hidden">
              <div className="w-36 h-36 bg-slate-800 rounded-xl flex items-center justify-center text-white text-xs font-mono">
                [ QR_SCANNER ]
              </div>
              <div className="absolute inset-x-0 top-0 h-1 bg-brand-500 animate-pulse"></div>
            </div>

            <button
              onClick={handleClockIn}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow-md transition"
            >
              {lang === 'ar' ? "أكّد الحضور وبلّش العداد" : "Confirm Check-In & Start Clock"}
            </button>
          </div>
        </div>
      )}

      {/* MANDATORY EARLY TERMINATION MODAL */}
      {showEarlyModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-600">
                <AlertTriangle className="w-6 h-6" />
                <h3 className="text-lg font-bold">{t.endEarly}</h3>
              </div>
              <button onClick={() => setShowEarlyModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 bg-rose-50 p-3 rounded-xl border border-rose-100">
              {t.endEarlyDesc}
            </p>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block">{t.reasonRequired} *</label>
              <select 
                value={selectedReason}
                onChange={(e) => setSelectedReason(e.target.value)}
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
                value={earlyNotes}
                onChange={(e) => setEarlyNotes(e.target.value)}
                placeholder={lang === 'ar' ? "وضح التفاصيل بدقة للتوثيق..." : "Provide accurate details for documentation..."}
                rows={3}
                className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={handleConfirmEarlyTermination}
                disabled={!selectedReason}
                className="flex-1 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-xs transition shadow-md"
              >
                {t.confirmEndEarly}
              </button>
              <button
                onClick={() => setShowEarlyModal(false)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                {t.cancel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WORKER POST-SHIFT RATING & FAVORITES POPUP MODAL */}
      {showWorkerReviewModal && completedShiftData && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitWorkerReviewModal}
            className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl border-2 border-slate-100 animate-fade-in"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-brand-700">
                <Star className="w-6 h-6 fill-amber-400 text-amber-500" />
                <h3 className="text-lg font-bold text-slate-900">{t.rateShiftTitle}</h3>
              </div>
              <button
                type="button"
                onClick={() => { setShowWorkerReviewModal(false); setShowReceipt(true); }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-slate-900">{completedShiftData.businessName[lang]}</p>
                <p className="text-slate-600">
                  {completedShiftData.title[lang]} • {completedShiftData.durationFormatted || `${completedShiftData.hoursWorked} hrs`} ({completedShiftData.hoursWorked} hrs)
                </p>
              </div>
              <span className="text-base font-black text-emerald-700">
                {completedShiftData.totalPay} {t.currency}
              </span>
            </div>

            <p className="text-xs text-slate-500">{t.rateStoreSubtitle}</p>

            {/* Interactive 1-5 Star Picker */}
            <div className="space-y-1.5 text-center">
              <span className="text-xs font-bold text-slate-700 block">{t.yourRating}</span>
              <div className="flex items-center justify-center gap-2 py-1">
                {[1, 2, 3, 4, 5].map(num => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setWorkerReviewRating(num)}
                    className="p-1 transition-transform hover:scale-110"
                    aria-label={`Rate ${num} stars`}
                  >
                    <Star
                      className={`w-8 h-8 ${
                        num <= workerReviewRating
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Favorite Store Toggle */}
            <button
              type="button"
              onClick={() => setWorkerFavoriteStore(!workerFavoriteStore)}
              className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold border transition ${
                workerFavoriteStore
                  ? 'bg-rose-50 text-rose-700 border-rose-300 ring-2 ring-rose-200'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Heart className={`w-4 h-4 ${workerFavoriteStore ? 'fill-rose-500 text-rose-500' : 'text-slate-400'}`} />
              <span>{t.addStoreToFavorites}</span>
            </button>

            {/* Optional Comment */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">{t.reviewComment}</label>
              <textarea
                value={workerReviewComment}
                onChange={(e) => setWorkerReviewComment(e.target.value)}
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
                {t.submitAndReceipt}
              </button>
              <button
                type="button"
                onClick={() => { setShowWorkerReviewModal(false); setShowReceipt(true); }}
                className="px-4 py-2.5 rounded-xl text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                {t.skip}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DIGITAL SHIFT RECEIPT MODAL */}
      {showReceipt && completedShiftData && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-5 shadow-2xl border-2 border-slate-100 text-center animate-fade-in relative">
            
            {/* Header Badge */}
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200">
              <Award className="w-8 h-8" />
            </div>

            <div>
              <span className="text-[10px] font-bold tracking-widest uppercase text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                {t.receiptTitle}
              </span>
              <h3 className="text-xl font-black text-slate-900 mt-1">{completedShiftData.title[lang]}</h3>
              <p className="text-xs text-slate-500">{completedShiftData.businessName[lang]}</p>
            </div>

            {/* Receipt Bill Breakdown */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs space-y-2.5 text-slate-700 text-left rtl:text-right">
              <div className="flex justify-between">
                <span className="text-slate-400">{t.workerName}:</span>
                <span className="font-bold text-slate-900">{profile.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">{t.hoursWorked}:</span>
                <span className="font-bold text-slate-900" dir="ltr">
                  {completedShiftData.durationFormatted ? `${completedShiftData.durationFormatted} (${completedShiftData.hoursWorked} hrs)` : `${completedShiftData.hoursWorked} hrs`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">{t.hourlyPay}:</span>
                <span className="font-bold text-slate-900">{completedShiftData.hourlyPay} {t.currency}</span>
              </div>
              <div className="border-t border-dashed border-slate-300 pt-2 flex justify-between items-center text-sm">
                <span className="font-bold text-slate-900">{t.totalPayDue}:</span>
                <span className="text-lg font-black text-emerald-600">
                  {completedShiftData.totalPay} {t.currency}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-400">{t.signatureNotice}</p>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  alert(lang === 'ar' ? "تم نسخ تفاصيل الإيصال للمشاركة عبر واتساب" : "Receipt details copied to clipboard!");
                }}
                className="flex-1 flex items-center justify-center gap-1.5 bg-brand-600 hover:bg-brand-700 text-white font-bold py-2.5 rounded-xl text-xs shadow-md transition"
              >
                <Share2 className="w-4 h-4" />
                <span>{t.shareReceipt}</span>
              </button>
              <button
                onClick={() => setShowReceipt(false)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                {t.close}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
