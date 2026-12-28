import React, { useState, useEffect, useRef } from 'react';
import {
  MapPin, Clock, Star, CheckCircle, AlertTriangle, Share2, X, Square, Award,
  Navigation, Flame, QrCode, Heart, Phone, EyeOff, Calendar, Camera,
  SlidersHorizontal, Briefcase, User
} from 'lucide-react';
import jsQR from 'jsqr';
import confetti from 'canvas-confetti';
import {
  translations, earlyTerminationReasons, SKILLS_CATALOG, getSkillLabel
} from '../data/mockData';
import ProfileSettingsModal from './ProfileSettingsModal';
import OffersAndReviewsModal from './OffersAndReviewsModal';

function computeElapsedSeconds(app) {
  if (!app || app.status !== 'in_progress' || !app.clockInTimestamp) return 0;
  return Math.max(0, Math.floor((Date.now() - app.clockInTimestamp) / 1000));
}

export default function WorkerView({
  lang,
  onLogTermination,
  currentUser,
  jobs = [],
  applications = [],
  storeQrCodes = {},
  offers = [],
  workerReviews = [],
  onApplyToJob,
  onUpdateApplicationStatus,
  onCompleteShift,
  onSubmitWorkerReview,
  storesFavoritingWorker = [],
  onToggleShareContact,
  dismissNotices = [],
  onClearDismissNotice,
  onSaveProfile,
  onRespondOffer
}) {
  const t = translations[lang];
  const getText = (val) => (typeof val === 'object' && val !== null ? (val[lang] || val.ar || val.en || '') : (val ?? ''));

  const profile = {
    email: currentUser?.email || '',
    phone: currentUser?.phone || '',
    name: currentUser?.name || '',
    rawName: currentUser?.rawName || { ar: currentUser?.name || '', en: currentUser?.name || '' },
    roleTitle: getText(currentUser?.roleTitle) || (lang === 'ar' ? 'باحث عن عمل' : 'Job Seeker'),
    city: currentUser?.cityText || getText(currentUser?.city) || '',
    avatar: currentUser?.avatar || '',
    skills: Array.isArray(currentUser?.skills) ? currentUser.skills : [],
    rating: currentUser?.rating ?? 0,
    reviewsCount: currentUser?.reviewsCount ?? workerReviews.length,
    completedShifts: currentUser?.completedShifts ?? 0,
    weeklyEarned: currentUser?.weeklyEarned ?? 0
  };

  // UI state
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isAvailable, setIsAvailable] = useState(true);
  const [toastMessage, setToastMessage] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showOffersModal, setShowOffersModal] = useState(false);

  // Post-shift Rating & Favorites popup state
  const [showWorkerReviewModal, setShowWorkerReviewModal] = useState(false);
  const [workerReviewRating, setWorkerReviewRating] = useState(5);
  const [workerReviewComment, setWorkerReviewComment] = useState('');
  const [workerFavoriteStore, setWorkerFavoriteStore] = useState(true);

  // Applications for this logged-in worker
  const myApplications = applications.filter(a => a.workerEmail === profile.email);
  const pendingApplications = myApplications.filter(a => a.status === 'pending');

  // Active shift exists ONLY after store accepts the worker's application
  const activeApplication =
    myApplications.find(a => a.status === 'in_progress') ||
    myApplications.find(a => a.status === 'accepted') ||
    null;

  const activeShift = activeApplication
    ? {
        ...activeApplication.job,
        applicationId: activeApplication.id,
        storeEmail: activeApplication.storeEmail || activeApplication.job?.storeEmail,
        status: activeApplication.status, // 'accepted' | 'in_progress'
        clockInTime: activeApplication.clockInTime,
        clockInTimestamp: activeApplication.clockInTimestamp
      }
    : null;

  const activeAppRef = useRef(activeApplication);
  activeAppRef.current = activeApplication;

  // Persistent real-time timer (NEVER resets on logout, NEVER auto-stops on overtime!)
  const [elapsedSeconds, setElapsedSeconds] = useState(() => computeElapsedSeconds(activeApplication));
  const [showEarlyModal, setShowEarlyModal] = useState(false);
  const [selectedReason, setSelectedReason] = useState('');
  const [earlyNotes, setEarlyNotes] = useState('');
  const [showReceipt, setShowReceipt] = useState(false);
  const [completedShiftData, setCompletedShiftData] = useState(null);

  // Real Camera QR Scanner state
  const [showQRModal, setShowQRModal] = useState(false);
  const [cameraState, setCameraState] = useState('idle'); // 'idle' | 'requesting' | 'scanning' | 'denied' | 'matched'
  const [qrError, setQrError] = useState('');
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);

  // Sync elapsedSeconds whenever activeApplication updates
  useEffect(() => {
    setElapsedSeconds(computeElapsedSeconds(activeApplication));
  }, [activeApplication?.id, activeApplication?.status, activeApplication?.clockInTimestamp]);

  // Continuous 1-second timer (keeps ticking past scheduled durationHours for Overtime!)
  useEffect(() => {
    if (!activeShift || activeShift.status !== 'in_progress') return;
    const interval = setInterval(() => {
      const currentApp = activeAppRef.current;
      if (!currentApp || currentApp.status !== 'in_progress') return;
      setElapsedSeconds(computeElapsedSeconds(currentApp));
    }, 1000);
    return () => clearInterval(interval);
  }, [activeShift?.applicationId, activeShift?.status]);

  // Stop camera stream cleanly
  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  // Cleanup camera if modal closes or component unmounts
  useEffect(() => {
    if (!showQRModal) {
      stopCamera();
      setCameraState('idle');
      setQrError('');
    }
    return () => stopCamera();
  }, [showQRModal]);

  // Request worker's camera permission & start continuous jsQR scanning
  const startCameraScanner = async () => {
    setQrError('');
    setCameraState('requesting');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraState('denied');
      setQrError(t.qrCameraDenied);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
      streamRef.current = stream;
      setCameraState('scanning');

      // Attach stream to video element on next tick
      setTimeout(() => {
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        videoRef.current.play().then(() => {
          scanFrameLoop();
        }).catch(() => {
          setCameraState('denied');
          setQrError(t.qrCameraDenied);
        });
      }, 80);
    } catch {
      setCameraState('denied');
      setQrError(t.qrCameraDenied);
    }
  };

  const scanFrameLoop = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert'
      });

      if (decoded && decoded.data) {
        const expectedQr = storeQrCodes[activeShift?.storeEmail]?.code;
        if (expectedQr && decoded.data.trim() === expectedQr.trim()) {
          // Valid store QR code scanned! Start shift clock!
          stopCamera();
          setCameraState('matched');
          setQrError('');
          setTimeout(() => {
            triggerVerifiedClockIn();
          }, 500);
          return;
        } else {
          setQrError(t.qrWrongCode);
        }
      }
    }
    rafRef.current = requestAnimationFrame(scanFrameLoop);
  };

  // Called ONLY after a valid store QR code has been scanned by camera
  const triggerVerifiedClockIn = () => {
    if (!activeShift) return;
    const nowTs = Date.now();
    const clockInTime = new Date(nowTs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (onUpdateApplicationStatus) {
      onUpdateApplicationStatus(activeShift.applicationId, 'in_progress', {
        clockInTime,
        clockInTimestamp: nowTs
      });
    }
    setElapsedSeconds(0);
    setShowQRModal(false);
  };

  // Format elapsed seconds to HH:MM:SS
  const formatTime = (totalSeconds) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Overtime math (clock NEVER auto-stops when scheduled hours are reached!)
  const scheduledSeconds = activeShift ? Number(activeShift.durationHours || 0) * 3600 : 0;
  const isOvertime = activeShift?.status === 'in_progress' && scheduledSeconds > 0 && elapsedSeconds > scheduledSeconds;
  const overtimeSeconds = isOvertime ? elapsedSeconds - scheduledSeconds : 0;

  // Exact pro-rated earnings (regular + overtime)
  const calculateLiveEarnings = () => {
    if (!activeShift) return '0.00';
    return ((elapsedSeconds / 3600) * Number(activeShift.hourlyPay || 0)).toFixed(2);
  };

  // Quick Apply -> sends pending request to the store (cannot clock in until approved!)
  const handleApply = (job) => {
    if (onApplyToJob) {
      onApplyToJob(job, {
        email: profile.email,
        name: profile.name,
        rawName: profile.rawName,
        city: profile.city,
        skills: profile.skills,
        rating: profile.rating,
        completedShifts: profile.completedShifts,
        avatar: profile.avatar
      });
    }
    setToastMessage(t.pendingRequestSent);
    setTimeout(() => setToastMessage(null), 5000);
  };

  // Finish shift (Normal Clock-Out) -> exact pro-rated pay (including all overtime!)
  const handleClockOut = () => {
    if (!activeShift) return;
    const liveSecs = computeElapsedSeconds(activeApplication);
    const hoursNum = liveSecs / 3600;
    const exactPay = (hoursNum * Number(activeShift.hourlyPay || 0)).toFixed(2);
    const otSecs = scheduledSeconds > 0 && liveSecs > scheduledSeconds ? liveSecs - scheduledSeconds : 0;

    const finishedData = {
      ...activeShift,
      isEarlyDismiss: false,
      clockOutTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      durationFormatted: formatTime(liveSecs),
      overtimeFormatted: otSecs > 0 ? formatTime(otSecs) : null,
      hoursWorked: hoursNum.toFixed(2),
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

    // Show Worker Rating & Favorites popup first, then Digital Shift Receipt
    setWorkerReviewRating(5);
    setWorkerReviewComment('');
    setWorkerFavoriteStore(true);
    setShowWorkerReviewModal(true);

    confetti({ particleCount: 90, spread: 60, origin: { y: 0.6 } });
  };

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

  // Confirm Worker Early Termination -> logs legal record AND immediately displays Earnings Receipt!
  const handleConfirmEarlyTermination = () => {
    if (!selectedReason || !activeShift) return;
    const reasonObj = earlyTerminationReasons.find(r => r.id === selectedReason);
    const liveSecs = computeElapsedSeconds(activeApplication);
    const hoursNum = liveSecs / 3600;
    const hoursStr = hoursNum.toFixed(2);
    const totalEarned = (hoursNum * Number(activeShift.hourlyPay || 0)).toFixed(2);
    const reasonLabel = reasonObj ? reasonObj.label[lang] : selectedReason;

    const record = {
      id: `TRM-${Date.now().toString().slice(-4)}`,
      shiftTitle: getText(activeShift.title),
      businessName: getText(activeShift.businessName),
      workerName: profile.name,
      terminatedBy: `${t.roleWorker} (${profile.name})`,
      reason: reasonLabel,
      notes: earlyNotes || 'No notes provided',
      hoursWorked: hoursStr,
      partialPay: totalEarned,
      timestamp: new Date().toLocaleString()
    };

    if (onLogTermination) onLogTermination(record);
    if (onUpdateApplicationStatus) {
      onUpdateApplicationStatus(activeShift.applicationId, 'terminated', {
        earnedPay: totalEarned
      });
    }

    // Show Earnings Receipt immediately for Early Dismiss!
    setCompletedShiftData({
      ...activeShift,
      isEarlyDismiss: true,
      earlyReason: reasonLabel,
      durationFormatted: formatTime(liveSecs),
      hoursWorked: hoursStr,
      totalPay: totalEarned,
      completedAt: new Date().toLocaleDateString()
    });

    setShowEarlyModal(false);
    setElapsedSeconds(0);
    setSelectedReason('');
    setEarlyNotes('');
    setShowReceipt(true);
  };

  // Share ONLY the account's registered phone number (NO custom phone input allowed!)
  const handleToggleRegisteredPhone = (favStore) => {
    if (!onToggleShareContact) return;
    if (favStore.allowDirectCall) {
      onToggleShareContact(favStore.id, false, '', profile.email);
    } else {
      onToggleShareContact(favStore.id, true, profile.phone, profile.email);
    }
  };

  const pendingOffersCount = offers.filter(o => o.status === 'pending').length;

  const filteredJobs = selectedCategory === 'all'
    ? jobs
    : jobs.filter(j => j.category === selectedCategory);

  return (
    <div className="space-y-6">
      {/* Worker Profile & Action Header Bar */}
      <div className="bg-gradient-to-r from-brand-900 via-brand-800 to-brand-700 text-white p-5 rounded-3xl shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-48 h-48 rounded-full bg-white/5 pointer-events-none blur-xl"></div>
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/15 border-2 border-white/25 overflow-hidden flex items-center justify-center shrink-0 shadow-md">
              {profile.avatar ? (
                <img src={profile.avatar} alt={profile.name} className="w-full h-full object-cover" />
              ) : (
                <User className="w-8 h-8 text-white/80" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold">{profile.name}</h2>
                <span className="flex items-center gap-1 text-xs bg-amber-400 text-slate-900 font-bold px-2 py-0.5 rounded-full">
                  <Star className="w-3 h-3 fill-slate-900" />
                  {profile.rating > 0 ? `${profile.rating} (${profile.reviewsCount})` : (lang === 'ar' ? 'جديد' : 'New')}
                </span>
              </div>
              <p className="text-xs text-brand-100 mt-0.5">
                {profile.roleTitle} • {profile.city} • <span dir="ltr">{profile.phone}</span>
              </p>

              {/* Worker Skills Pills */}
              {profile.skills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {profile.skills.slice(0, 6).map((sk, i) => (
                    <span key={i} className="text-[11px] bg-white/10 backdrop-blur-sm px-2 py-0.5 rounded-md text-brand-50 border border-white/10">
                      {getSkillLabel(sk, lang)}
                    </span>
                  ))}
                  {profile.skills.length > 6 && (
                    <span className="text-[11px] bg-white/10 px-2 py-0.5 rounded-md text-brand-100">
                      +{profile.skills.length - 6}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right: Earnings + Profile Settings + Offers & Reviews + Availability */}
          <div className="flex flex-col items-start md:items-end gap-2.5 w-full md:w-auto pt-3 md:pt-0 border-t md:border-t-0 border-white/10">
            <div className="flex items-center justify-between md:justify-end gap-4 w-full">
              <div className="text-start md:text-end">
                <span className="text-xs text-brand-200">{t.weeklyEarnings}</span>
                <div className="text-2xl font-black text-amber-300">
                  {Number(profile.weeklyEarned || 0).toFixed(2)} <span className="text-xs font-bold text-white">{t.currency}</span>
                </div>
              </div>

              <button
                onClick={() => setIsAvailable(!isAvailable)}
                className={`flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-full transition-all ${
                  isAvailable
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${isAvailable ? 'bg-emerald-400 animate-ping' : 'bg-rose-400'}`}></span>
                <span>{isAvailable ? t.availableNow : t.busyNow}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowProfileModal(true)}
                className="flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 transition"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{t.customizeProfile}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowOffersModal(true)}
                className="flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 shadow-sm transition"
              >
                <Briefcase className="w-3.5 h-3.5" />
                <span>{t.manageOffersReviews}</span>
                {pendingOffersCount > 0 && (
                  <span className="bg-rose-600 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
                    {pendingOffersCount}
                  </span>
                )}
              </button>
            </div>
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
                <button onClick={() => onClearDismissNotice(notice.id)} className="text-rose-400 hover:text-rose-700 shrink-0">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TOAST BANNER */}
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

      {/* PENDING APPLICATIONS BANNER */}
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
              <div key={app.id} className="flex items-center gap-2 bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                <span className="font-bold text-slate-800">{getText(app.job?.title)}</span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-600">{getText(app.job?.businessName)}</span>
                <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                  {t.applicationPending}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ACTIVE SHIFT FLOATING CARD (Only shown AFTER store approves! Supports Overtime!) */}
      {activeShift && (
        <div className={`border-2 rounded-3xl p-5 shadow-xl relative animate-fade-in space-y-3 ${
          isOvertime ? 'bg-orange-50 border-orange-500' : 'bg-amber-50 border-amber-400'
        }`}>
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className={`w-12 h-12 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-md ${
                isOvertime ? 'bg-orange-600' : 'bg-amber-500'
              }`}>
                <Flame className="w-6 h-6 animate-bounce" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-800 bg-amber-200/80 px-2.5 py-0.5 rounded-full">
                    {activeShift.status === 'accepted' ? t.approvedReadyBadge : t.activeShiftTitle}
                  </span>
                  {isOvertime && (
                    <span className="text-xs font-black text-white bg-orange-600 px-2.5 py-0.5 rounded-full animate-pulse">
                      {t.overtimeBadge} (+{formatTime(overtimeSeconds)})
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-bold text-slate-900 mt-1">{getText(activeShift.title)}</h3>
                <p className="text-xs text-slate-600">
                  {getText(activeShift.businessName)} • {getText(activeShift.location)} • {t.scheduledDuration}: {activeShift.durationHours}h
                </p>
              </div>
            </div>

            {/* Timer and Live Earnings Widget */}
            <div className="flex items-center gap-6 bg-white px-5 py-3 rounded-2xl border border-amber-200 shadow-sm w-full md:w-auto justify-around">
              <div>
                <span className="text-[11px] font-bold text-slate-400 block uppercase">{t.elapsedTime}</span>
                <span className="font-mono text-2xl font-black text-slate-900 tracking-tight" dir="ltr">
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
                  className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-3 rounded-xl shadow-md transition text-xs"
                >
                  <QrCode className="w-5 h-5" />
                  <span>{t.clockIn}</span>
                </button>
              ) : (
                <button
                  onClick={handleClockOut}
                  className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-3 rounded-xl shadow-md transition text-xs"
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

          {activeShift.status === 'in_progress' && (
            <p className="text-[11px] font-semibold text-amber-800 bg-white/70 px-3 py-1.5 rounded-xl border border-amber-200/80">
              ⏱️ {t.overtimeNote}
            </p>
          )}
        </div>
      )}

      {/* STORES THAT FAVORITED THIS WORKER (REGISTERED ACCOUNT PHONE ONLY!) */}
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
            {storesFavoritingWorker.length} {lang === 'ar' ? 'محلات' : 'stores'}
          </span>
        </div>

        {storesFavoritingWorker.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">
            {lang === 'ar' ? 'لم يقم أي متجر بإضافتك إلى المفضلة بعد — أكمل أول وردية لتظهر هنا!' : 'No stores have favorited you yet — complete shifts to appear here!'}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {storesFavoritingWorker.map(favStore => (
              <div key={favStore.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-xs font-bold text-slate-900">{getText(favStore.businessName)}</h4>
                    {favStore.rating > 0 && (
                      <span className="flex items-center gap-0.5 text-[11px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 shrink-0">
                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                        {favStore.rating}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    <span className="truncate">{getText(favStore.location)}</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    ❤️ {favStore.shiftsTogether} {lang === 'ar' ? 'ورديات سابقة مع هذا المحل' : 'past shifts together'}
                  </p>
                </div>

                {/* REGISTERED ACCOUNT PHONE ONLY (No custom phone input!) */}
                <div className="pt-2.5 border-t border-slate-200 space-y-2">
                  <div className="flex items-center justify-between text-[11px] bg-white border border-slate-200 rounded-xl px-3 py-2">
                    <span className="text-slate-500">{t.registeredPhoneOnly}:</span>
                    <span className="font-mono font-bold text-slate-900" dir="ltr">{profile.phone}</span>
                  </div>

                  {favStore.allowDirectCall ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-1.5 text-[11px] font-bold text-emerald-800">
                        <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-emerald-600" />{t.contactShared}</span>
                        <span dir="ltr">{profile.phone}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleRegisteredPhone(favStore)}
                        className="w-full flex items-center justify-center gap-1.5 text-[11px] font-bold py-2 px-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 transition"
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>{t.hideContact}</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleToggleRegisteredPhone(favStore)}
                      className="w-full flex items-center justify-center gap-1.5 text-[11px] font-bold py-2 px-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white shadow-sm transition"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{t.shareContact}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* OPEN SHIFTS & EXPANDED 24-SKILL FILTER */}
      <div className="space-y-4">
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="relative flex items-center justify-center w-12 h-12 rounded-2xl bg-brand-50 border border-brand-200 text-brand-600">
                <Navigation className="w-6 h-6" />
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-brand-600 rounded-full border-2 border-white"></span>
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">{t.shiftsNearYou}</h3>
                <p className="text-xs text-slate-500">{t.radarSubtitle}</p>
              </div>
            </div>

            <span className="text-xs font-bold text-brand-600 bg-brand-50 px-3 py-1.5 rounded-full border border-brand-100">
              {filteredJobs.length} {lang === 'ar' ? 'ورديات متاحة' : 'available shifts'}
            </span>
          </div>

          {/* Expanded 24 Skills Filter Pills */}
          <div className="flex gap-2 overflow-x-auto pb-1 pt-1 border-t border-slate-100 no-scrollbar">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`text-xs font-bold px-3.5 py-2 rounded-xl shrink-0 transition-all ${
                selectedCategory === 'all' ? 'bg-slate-900 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t.allCategories}
            </button>
            {SKILLS_CATALOG.map(c => (
              <button
                key={c.id}
                onClick={() => setSelectedCategory(c.id)}
                className={`text-xs font-bold px-3.5 py-2 rounded-xl shrink-0 transition-all ${
                  selectedCategory === c.id ? 'bg-slate-900 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {c[lang]}
              </button>
            ))}
          </div>
        </div>

        {/* Job Cards Grid */}
        {filteredJobs.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-10 text-center space-y-2">
            <p className="text-sm font-bold text-slate-700">
              {lang === 'ar' ? 'لا توجد ورديات منشورة في هذا التخصص حالياً' : 'No open shifts posted in this category right now'}
            </p>
            <p className="text-xs text-slate-500">
              {lang === 'ar' ? 'فور قيام أي متجر موثّق بنشر وردية جديدة ستظهر لك هنا تلقائياً!' : 'As soon as a verified store posts a shift, it appears here live!'}
            </p>
          </div>
        ) : (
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
                          {getSkillLabel(job.category, lang)}
                        </span>
                        <h4 className="text-base font-bold text-slate-900 mt-0.5">{getText(job.title)}</h4>
                        <p className="text-xs font-medium text-slate-600">{getText(job.businessName)}</p>
                      </div>
                      <div className="text-end shrink-0">
                        <div className="text-lg font-black text-brand-700">
                          {job.hourlyPay} <span className="text-xs font-bold text-slate-600">{t.perHour}</span>
                        </div>
                        <span className="text-[11px] text-slate-400 font-medium">
                          {job.durationHours}h = {(job.hourlyPay * job.durationHours).toFixed(1)} {t.currency}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 mt-3 pt-3 border-t border-slate-100">
                      {job.date && (
                        <div className="flex items-center gap-1 text-brand-700 bg-brand-50 border border-brand-100 font-bold px-2 py-0.5 rounded-lg">
                          <Calendar className="w-3.5 h-3.5 text-brand-600" />
                          <span>{job.date}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{getText(job.location)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span dir="ltr">{job.startTime} – {job.endTime} ({job.durationHours}h)</span>
                      </div>
                    </div>

                    {job.requirements && (
                      <p className="text-xs text-slate-500 mt-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                        📋 <span className="font-semibold text-slate-700">{getText(job.requirements)}</span>
                      </p>
                    )}
                  </div>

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
                          ? 'bg-rose-50 text-rose-700 border border-rose-200 cursor-not-allowed'
                          : 'bg-brand-600 hover:bg-brand-700 text-white'
                      }`}
                    >
                      {appStatus === 'pending' ? (
                        <><Clock className="w-4 h-4 text-amber-600" /><span>{t.applied}</span></>
                      ) : appStatus === 'accepted' || appStatus === 'in_progress' ? (
                        <><CheckCircle className="w-4 h-4 text-emerald-600" /><span>{t.applicationAccepted}</span></>
                      ) : appStatus === 'completed' ? (
                        <><CheckCircle className="w-4 h-4 text-slate-500" /><span>{t.applicationCompleted}</span></>
                      ) : appStatus === 'terminated' ? (
                        <span>{t.applicationTerminated}</span>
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
        )}
      </div>

      {/* ============ REAL CAMERA QR CODE SCANNER MODAL (NO BYPASS! WITH CLOSE BUTTON!) ============ */}
      {showQRModal && activeShift && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full text-center space-y-4 shadow-2xl animate-fade-in relative">
            {/* Close X Button */}
            <button
              type="button"
              onClick={() => setShowQRModal(false)}
              aria-label={t.close}
              className="absolute top-4 end-4 p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto border border-brand-200">
              <QrCode className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900">{t.qrScanTitle}</h3>
              <p className="text-xs text-slate-500 mt-1">{t.qrScanDesc}</p>
            </div>

            {/* Live Camera Viewfinder */}
            <div className="w-64 h-64 mx-auto border-4 border-dashed border-brand-500 rounded-3xl p-2 flex flex-col items-center justify-center bg-slate-900 relative overflow-hidden">
              {cameraState === 'scanning' ? (
                <>
                  <video
                    ref={videoRef}
                    className="w-full h-full object-cover rounded-2xl"
                    playsInline
                    muted
                  />
                  <div className="absolute inset-x-4 top-1/2 h-0.5 bg-emerald-400 shadow-lg animate-pulse pointer-events-none" />
                </>
              ) : cameraState === 'matched' ? (
                <div className="text-emerald-400 flex flex-col items-center gap-2 p-4">
                  <CheckCircle className="w-12 h-12" />
                  <p className="text-xs font-bold">{t.qrVerifiedStarting}</p>
                </div>
              ) : (
                <div className="text-slate-300 flex flex-col items-center gap-2 p-4">
                  <Camera className="w-10 h-10 text-slate-400" />
                  <span className="text-[11px] font-semibold">
                    {cameraState === 'requesting'
                      ? (lang === 'ar' ? 'جاري طلب إذن الكاميرا...' : 'Requesting camera permission...')
                      : (lang === 'ar' ? 'اضغط بالأسفل للسماح بفتح الكاميرا' : 'Click below to allow camera access')}
                  </span>
                </div>
              )}
              <canvas ref={canvasRef} className="hidden" />
            </div>

            {cameraState === 'scanning' && !qrError && (
              <p className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                📷 {t.qrScanningActive}
              </p>
            )}

            {qrError && (
              <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                ⚠️ {qrError}
              </p>
            )}

            <div className="flex items-center gap-2 pt-1">
              {cameraState !== 'scanning' && cameraState !== 'matched' && (
                <button
                  type="button"
                  onClick={startCameraScanner}
                  className="flex-1 flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white font-bold py-3 rounded-xl shadow-md transition text-xs"
                >
                  <Camera className="w-4 h-4" />
                  <span>{t.qrAllowCamera}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowQRModal(false)}
                className={`${cameraState === 'scanning' ? 'w-full' : 'px-4'} py-3 rounded-xl text-xs font-bold border border-slate-200 text-slate-700 hover:bg-slate-100 transition`}
              >
                {t.close}
              </button>
            </div>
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
                {lang === 'ar' ? 'ملاحظات إضافية (اختياري)' : 'Additional Notes (Optional)'}
              </label>
              <textarea
                value={earlyNotes}
                onChange={(e) => setEarlyNotes(e.target.value)}
                placeholder={lang === 'ar' ? 'اكتب التفاصيل بدقة للتوثيق...' : 'Provide accurate details for documentation...'}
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
              <button type="button" onClick={() => { setShowWorkerReviewModal(false); setShowReceipt(true); }} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-slate-900">{getText(completedShiftData.businessName)}</p>
                <p className="text-slate-600">
                  {getText(completedShiftData.title)} • {completedShiftData.durationFormatted} ({completedShiftData.hoursWorked} hrs)
                </p>
              </div>
              <span className="text-base font-black text-emerald-700">
                {completedShiftData.totalPay} {t.currency}
              </span>
            </div>

            <p className="text-xs text-slate-500">{t.rateStoreSubtitle}</p>

            <div className="space-y-1.5 text-center">
              <span className="text-xs font-bold text-slate-700 block">{t.yourRating}</span>
              <div className="flex items-center justify-center gap-2 py-1">
                {[1, 2, 3, 4, 5].map(num => (
                  <button key={num} type="button" onClick={() => setWorkerReviewRating(num)} className="p-1 transition-transform hover:scale-110">
                    <Star className={`w-8 h-8 ${num <= workerReviewRating ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`} />
                  </button>
                ))}
              </div>
            </div>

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
              <button type="submit" className="flex-1 bg-brand-600 hover:bg-brand-700 text-white font-bold py-2.5 rounded-xl text-xs shadow-md transition">
                {t.submitAndReceipt}
              </button>
              <button type="button" onClick={() => { setShowWorkerReviewModal(false); setShowReceipt(true); }} className="px-4 py-2.5 rounded-xl text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50">
                {t.skip}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DIGITAL SHIFT & EARLY DISMISS EARNINGS RECEIPT MODAL */}
      {showReceipt && completedShiftData && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-5 shadow-2xl border-2 border-slate-100 text-center animate-fade-in relative">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto border ${
              completedShiftData.isEarlyDismiss
                ? 'bg-amber-50 text-amber-600 border-amber-200'
                : 'bg-emerald-50 text-emerald-600 border-emerald-200'
            }`}>
              {completedShiftData.isEarlyDismiss ? <AlertTriangle className="w-8 h-8" /> : <Award className="w-8 h-8" />}
            </div>

            <div>
              <span className={`text-[10px] font-bold tracking-widest uppercase px-2.5 py-0.5 rounded-full ${
                completedShiftData.isEarlyDismiss
                  ? 'text-amber-800 bg-amber-100'
                  : 'text-emerald-700 bg-emerald-100'
              }`}>
                {completedShiftData.isEarlyDismiss ? t.earlyReceiptTitle : t.receiptTitle}
              </span>
              <h3 className="text-xl font-black text-slate-900 mt-1">{getText(completedShiftData.title)}</h3>
              <p className="text-xs text-slate-500">{getText(completedShiftData.businessName)}</p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs space-y-2.5 text-slate-700 text-start">
              <div className="flex justify-between">
                <span className="text-slate-400">{t.workerName}:</span>
                <span className="font-bold text-slate-900">{profile.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">{t.hoursWorked}:</span>
                <span className="font-bold text-slate-900" dir="ltr">
                  {completedShiftData.durationFormatted} ({completedShiftData.hoursWorked} hrs)
                </span>
              </div>
              {completedShiftData.overtimeFormatted && (
                <div className="flex justify-between text-orange-700">
                  <span>{t.overtimeBadge}:</span>
                  <span className="font-bold" dir="ltr">+{completedShiftData.overtimeFormatted}</span>
                </div>
              )}
              {completedShiftData.isEarlyDismiss && completedShiftData.earlyReason && (
                <div className="flex justify-between gap-2 text-rose-700">
                  <span className="shrink-0">{lang === 'ar' ? 'سبب الإنهاء:' : 'Reason:'}</span>
                  <span className="font-bold text-end">{completedShiftData.earlyReason}</span>
                </div>
              )}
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
                  const summary = `${t.appName} — ${profile.name} | ${getText(completedShiftData.businessName)} | ${completedShiftData.durationFormatted} | ${completedShiftData.totalPay} ${t.currency}`;
                  navigator.clipboard?.writeText(summary);
                  setToastMessage(lang === 'ar' ? 'تم نسخ تفاصيل الإيصال للمشاركة عبر واتساب!' : 'Receipt details copied to clipboard!');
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
          role="worker"
          offers={offers}
          reviews={workerReviews}
          onRespondOffer={onRespondOffer}
          onClose={() => setShowOffersModal(false)}
        />
      )}
    </div>
  );
}
