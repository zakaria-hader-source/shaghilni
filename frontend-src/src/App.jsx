import React, { useState, useEffect, useRef } from 'react';
import HomePage from './components/HomePage';
import Header from './components/Header';
import LoginScreen from './components/LoginScreen';
import WorkerView from './components/WorkerView';
import StoreView from './components/StoreView';
import AdminView from './components/AdminView';
import {
  loadLocalCache, fetchCloudState, pushCloudState
} from './services/cloudDb';

function generateRandomQrToken(storeEmail) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 8; i++) {
    rand += chars[Math.floor(Math.random() * chars.length)];
  }
  return `SHAGHILNI|STORE:${storeEmail}|CODE:${rand}`;
}

export default function App() {
  // Navigation when logged out: 'home' | 'auth'
  const [publicPage, setPublicPage] = useState('home');
  const [authInitialMode, setAuthInitialMode] = useState('login');
  const [authInitialRole, setAuthInitialRole] = useState('worker');

  // Logged-in account email
  const [currentUserEmail, setCurrentUserEmail] = useState(null);

  const [lang, setLang] = useState('ar');     // 'ar' (Saudi Arabic) | 'en'
  const [theme, setTheme] = useState('light'); // 'light' | 'dark'
  const [cloudStatus, setCloudStatus] = useState('syncing'); // 'syncing' | 'connected' | 'offline'

  // Single unified cloud-synced production state (ZERO fake accounts / ZERO demo reports)
  const [db, setDb] = useState(() => loadLocalCache());
  const dbRef = useRef(db);
  dbRef.current = db;
  const isPushingRef = useRef(false);

  // Sync from global free cloud server
  const syncFromCloud = async () => {
    if (isPushingRef.current) return;
    const res = await fetchCloudState();
    if (res.ok && res.data) {
      setCloudStatus('connected');
      // Only overwrite local state if cloud has newer or equal version
      if ((res.data.updatedAt || 0) >= (dbRef.current.updatedAt || 0)) {
        setDb(res.data);
      }
    } else {
      setCloudStatus('offline');
    }
  };

  // Initial cloud sync + 4-second live polling while tab is visible
  useEffect(() => {
    syncFromCloud();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncFromCloud();
      }
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  // Commit any mutation locally + push immediately to global cloud server
  const commitState = (updater) => {
    setDb(prev => {
      const next = { ...updater(prev), updatedAt: Date.now() };
      isPushingRef.current = true;
      setCloudStatus('syncing');
      pushCloudState(next).then(res => {
        isPushingRef.current = false;
        setCloudStatus(res.ok ? 'connected' : 'offline');
      });
      return next;
    });
  };

  // Document direction & theme
  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [theme]);

  const getLocalized = (val) => (typeof val === 'object' && val !== null ? (val[lang] || val.ar || val.en || '') : (val ?? ''));

  const activeAccount = currentUserEmail
    ? db.accounts.find(a => a.email?.toLowerCase() === currentUserEmail.toLowerCase()) || null
    : null;

  const currentUser = activeAccount
    ? {
        ...activeAccount,
        displayName: getLocalized(activeAccount.name),
        name: getLocalized(activeAccount.name),
        rawName: activeAccount.name,
        cityText: getLocalized(activeAccount.city),
        ownerText: activeAccount.ownerName ? getLocalized(activeAccount.ownerName) : undefined
      }
    : null;

  const role = activeAccount?.role || 'worker';

  // ================= AUTH & ACCOUNT ACTIONS =================
  const handleLogin = (account) => {
    setCurrentUserEmail(account.email);
  };

  const handleRegisterWorker = (newWorker) => {
    commitState(prev => ({
      ...prev,
      accounts: [...prev.accounts, newWorker]
    }));
    setCurrentUserEmail(newWorker.email);
  };

  const handleRegisterStore = (newStore) => {
    // Store starts pending CR approval — CANNOT log in yet!
    commitState(prev => ({
      ...prev,
      accounts: [...prev.accounts, newStore]
    }));
  };

  const handleLogout = () => {
    setCurrentUserEmail(null);
    setPublicPage('home');
  };

  // Customize / Change Profile Settings (for BOTH Worker & Store)
  const handleSaveProfile = (email, updates) => {
    commitState(prev => {
      const nextAccounts = prev.accounts.map(a =>
        a.email.toLowerCase() === email.toLowerCase() ? { ...a, ...updates } : a
      );
      // Keep registered phone synced across any stores where worker shared contact
      const nextFavWorkers = updates.phone
        ? prev.favoriteWorkers.map(f =>
            f.workerEmail === email && f.allowDirectCall
              ? { ...f, sharedPhone: updates.phone, name: updates.name || f.name, avatar: updates.avatar ?? f.avatar }
              : f.workerEmail === email
              ? { ...f, name: updates.name || f.name, avatar: updates.avatar ?? f.avatar }
              : f
          )
        : prev.favoriteWorkers;
      const nextFavStores = updates.phone
        ? prev.storesFavoritingWorker.map(s =>
            s.workerEmail === email && s.allowDirectCall
              ? { ...s, sharedPhone: updates.phone }
              : s
          )
        : prev.storesFavoritingWorker;
      return {
        ...prev,
        accounts: nextAccounts,
        favoriteWorkers: nextFavWorkers,
        storesFavoritingWorker: nextFavStores
      };
    });
  };

  // ================= ADMIN ACTIONS =================
  const handleApproveStoreCR = (storeId) => {
    commitState(prev => ({
      ...prev,
      accounts: prev.accounts.map(a =>
        a.id === storeId ? { ...a, verified: true, verificationStatus: 'approved', rejectionReason: '' } : a
      )
    }));
  };

  const handleRejectStoreCR = (storeId, rejectionReason = '') => {
    commitState(prev => ({
      ...prev,
      accounts: prev.accounts.map(a =>
        a.id === storeId
          ? { ...a, verified: false, verificationStatus: 'rejected', rejectionReason: rejectionReason || '' }
          : a
      )
    }));
  };

  // ================= STORE QR CODE GENERATOR =================
  const handleGenerateStoreQr = (storeEmail) => {
    const token = generateRandomQrToken(storeEmail);
    commitState(prev => ({
      ...prev,
      storeQrCodes: {
        ...(prev.storeQrCodes || {}),
        [storeEmail]: {
          code: token,
          generatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      }
    }));
  };

  // ================= JOBS, APPLICATIONS & SHIFTS =================
  const handleNewJobCreated = (newJob) => {
    commitState(prev => ({
      ...prev,
      jobs: [newJob, ...prev.jobs]
    }));
  };

  const handleApplyToJob = (job, workerInfo) => {
    commitState(prev => {
      const exists = prev.applications.some(
        a => a.jobId === job.id && a.workerEmail === workerInfo.email && a.status !== 'declined'
      );
      if (exists) return prev;
      const newApp = {
        id: Date.now(),
        jobId: job.id,
        storeEmail: job.storeEmail,
        job,
        workerEmail: workerInfo.email,
        workerName: typeof workerInfo.rawName === 'object' ? workerInfo.rawName : { ar: workerInfo.name, en: workerInfo.name },
        skills: workerInfo.skills || [],
        rating: workerInfo.rating ?? 0,
        shifts: workerInfo.completedShifts ?? 0,
        appliedTime: { ar: 'الآن', en: 'Just now' },
        avatar: workerInfo.avatar || '',
        status: 'pending',
        clockInTime: null,
        clockInTimestamp: null,
        isNew: true
      };
      return { ...prev, applications: [newApp, ...prev.applications] };
    });
  };

  const handleAcceptApplicant = (app) => {
    commitState(prev => {
      const nextApps = prev.applications.map(a =>
        a.id === app.id ? { ...a, status: 'accepted', isNew: false } : a
      );
      const nextJobs = prev.jobs.map(j =>
        j.id === app.jobId ? { ...j, slotsFilled: Math.min(j.slotsNeeded, j.slotsFilled + 1) } : j
      );
      const alreadyInStaff = prev.activeStaff.some(s => s.applicationId === app.id);
      const nextStaff = alreadyInStaff
        ? prev.activeStaff
        : [
            {
              id: Date.now(),
              applicationId: app.id,
              storeEmail: app.storeEmail || activeAccount?.email,
              workerEmail: app.workerEmail,
              name: app.workerName,
              role: app.job?.title || { ar: 'موظف وردية', en: 'Shift Worker' },
              clockIn: null,
              clockInTimestamp: null,
              hourlyPay: app.job?.hourlyPay || 3.5,
              hoursExpected: app.job?.durationHours || 4,
              status: 'accepted',
              avatar: app.avatar || ''
            },
            ...prev.activeStaff
          ];
      return { ...prev, applications: nextApps, jobs: nextJobs, activeStaff: nextStaff };
    });
  };

  const handleDeclineApplicant = (appId) => {
    commitState(prev => ({
      ...prev,
      applications: prev.applications.map(a =>
        a.id === appId ? { ...a, status: 'declined', isNew: false } : a
      )
    }));
  };

  const handleUpdateApplicationStatus = (appId, status, extra = {}) => {
    commitState(prev => {
      const targetApp = prev.applications.find(a => a.id === appId);
      const nextApps = prev.applications.map(a =>
        a.id === appId ? { ...a, status, ...extra } : a
      );
      let nextStaff = prev.activeStaff;
      if (status === 'in_progress') {
        nextStaff = prev.activeStaff.map(s =>
          s.applicationId === appId
            ? {
                ...s,
                status: 'in_progress',
                clockIn: extra.clockInTime || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                clockInTimestamp: extra.clockInTimestamp || Date.now()
              }
            : s
        );
      } else if (status === 'completed' || status === 'terminated') {
        nextStaff = prev.activeStaff.filter(s => s.applicationId !== appId);
      }

      // If worker terminated early with earnedPay, add to their earnings total
      let nextAccounts = prev.accounts;
      if (status === 'terminated' && extra.earnedPay && targetApp?.workerEmail) {
        const earned = Number(extra.earnedPay) || 0;
        nextAccounts = prev.accounts.map(a =>
          a.email === targetApp.workerEmail
            ? { ...a, weeklyEarned: Number(((a.weeklyEarned || 0) + earned).toFixed(2)) }
            : a
        );
      }

      return { ...prev, accounts: nextAccounts, applications: nextApps, activeStaff: nextStaff };
    });
  };

  // Worker completes shift -> exact earnings added + queues Store rating popup!
  const handleWorkerCompleteShift = (appId, finishedData, workerInfo) => {
    const earnedNum = Number(finishedData.totalPay) || 0;
    const reviewItem = {
      id: `sr-${Date.now()}`,
      applicationId: appId,
      storeEmail: finishedData.storeEmail,
      shiftTitle: finishedData.title,
      businessName: finishedData.businessName,
      workerEmail: workerInfo.email,
      workerName: typeof workerInfo.rawName === 'object' ? workerInfo.rawName : { ar: workerInfo.name, en: workerInfo.name },
      workerAvatar: workerInfo.avatar || '',
      hoursWorked: finishedData.hoursWorked,
      durationFormatted: finishedData.durationFormatted,
      totalPay: finishedData.totalPay,
      completedAt: finishedData.completedAt
    };

    commitState(prev => ({
      ...prev,
      applications: prev.applications.map(a => (a.id === appId ? { ...a, status: 'completed' } : a)),
      activeStaff: prev.activeStaff.filter(s => s.applicationId !== appId),
      accounts: prev.accounts.map(a =>
        a.email === workerInfo.email
          ? {
              ...a,
              completedShifts: (a.completedShifts || 0) + 1,
              weeklyEarned: Number(((a.weeklyEarned || 0) + earnedNum).toFixed(2))
            }
          : a
      ),
      pendingStoreReviews: [reviewItem, ...prev.pendingStoreReviews]
    }));
  };

  // ================= REVIEWS & FAVORITES =================
  const handleWorkerSubmitReview = ({ shiftData, rating, comment, favoriteStore, workerName }) => {
    commitState(prev => {
      const newRev = {
        id: `rev-${Date.now()}`,
        from: 'worker',
        reviewerEmail: activeAccount?.email,
        reviewerName: workerName,
        targetEmail: shiftData.storeEmail,
        targetName: shiftData.businessName,
        shiftTitle: shiftData.title,
        rating,
        comment,
        timestamp: new Date().toLocaleString()
      };
      const nextReviews = [newRev, ...prev.reviews];
      // Recalculate Store average rating
      const storeRevs = nextReviews.filter(r => r.from === 'worker' && r.targetEmail === shiftData.storeEmail);
      const avg = Number((storeRevs.reduce((s, r) => s + Number(r.rating), 0) / storeRevs.length).toFixed(1));
      const nextAccounts = prev.accounts.map(a =>
        a.email === shiftData.storeEmail ? { ...a, rating: avg, reviewsCount: storeRevs.length } : a
      );
      const nextWorkerFavs = favoriteStore && shiftData.businessName
        ? [shiftData.businessName, ...prev.workerFavoriteStores.filter(s => (s.en || s.ar) !== (shiftData.businessName.en || shiftData.businessName.ar))]
        : prev.workerFavoriteStores;
      return { ...prev, reviews: nextReviews, accounts: nextAccounts, workerFavoriteStores: nextWorkerFavs };
    });
  };

  const handleStoreSubmitReview = ({ reviewItem, rating, comment, addToFavorites, storeAccount }) => {
    commitState(prev => {
      const storeAcc = storeAccount || activeAccount;
      const storeEmail = storeAcc?.email || reviewItem.storeEmail;
      const storeNameObj = storeAcc?.businessName || reviewItem.businessName;
      const storeAddrObj = storeAcc?.address || { ar: 'إربد', en: 'Irbid' };

      const newRev = {
        id: `rev-${Date.now()}`,
        from: 'store',
        reviewerEmail: storeEmail,
        reviewerName: storeNameObj,
        targetEmail: reviewItem.workerEmail,
        targetName: reviewItem.workerName,
        shiftTitle: reviewItem.shiftTitle,
        rating,
        comment,
        timestamp: new Date().toLocaleString()
      };
      const nextReviews = [newRev, ...prev.reviews];

      // Recalculate Worker average rating from all store reviews
      const wRevs = nextReviews.filter(r => r.from === 'store' && r.targetEmail === reviewItem.workerEmail);
      const avg = Number((wRevs.reduce((s, r) => s + Number(r.rating), 0) / wRevs.length).toFixed(1));
      const nextAccounts = prev.accounts.map(a =>
        a.email === reviewItem.workerEmail ? { ...a, rating: avg, reviewsCount: wRevs.length } : a
      );

      let nextFavWorkers = prev.favoriteWorkers;
      let nextFavStores = prev.storesFavoritingWorker;

      if (addToFavorites) {
        const existsW = prev.favoriteWorkers.find(w => w.workerEmail === reviewItem.workerEmail && w.storeEmail === storeEmail);
        const existingConsent = prev.storesFavoritingWorker.find(s => s.workerEmail === reviewItem.workerEmail && s.storeEmail === storeEmail);
        nextFavWorkers = existsW
          ? prev.favoriteWorkers.map(w =>
              w.workerEmail === reviewItem.workerEmail && w.storeEmail === storeEmail
                ? { ...w, shiftsWithStore: w.shiftsWithStore + 1, rating: avg }
                : w
            )
          : [
              {
                id: Date.now(),
                storeEmail,
                workerEmail: reviewItem.workerEmail,
                name: reviewItem.workerName,
                role: reviewItem.shiftTitle || { ar: 'موظف وردية', en: 'Shift Staff' },
                shiftsWithStore: 1,
                rating: avg,
                avatar: reviewItem.workerAvatar || '',
                allowDirectCall: existingConsent?.allowDirectCall || false,
                sharedPhone: existingConsent?.sharedPhone || ''
              },
              ...prev.favoriteWorkers
            ];

        const existsS = prev.storesFavoritingWorker.find(s => s.workerEmail === reviewItem.workerEmail && s.storeEmail === storeEmail);
        nextFavStores = existsS
          ? prev.storesFavoritingWorker.map(s =>
              s.workerEmail === reviewItem.workerEmail && s.storeEmail === storeEmail
                ? { ...s, shiftsTogether: s.shiftsTogether + 1 }
                : s
            )
          : [
              {
                id: `fav-store-${Date.now()}`,
                workerEmail: reviewItem.workerEmail,
                storeEmail,
                businessName: storeNameObj,
                location: storeAddrObj,
                rating: storeAcc?.rating || 0,
                shiftsTogether: 1,
                allowDirectCall: false,
                sharedPhone: ''
              },
              ...prev.storesFavoritingWorker
            ];
      }

      return {
        ...prev,
        reviews: nextReviews,
        accounts: nextAccounts,
        favoriteWorkers: nextFavWorkers,
        storesFavoritingWorker: nextFavStores,
        pendingStoreReviews: prev.pendingStoreReviews.filter(item => item.id !== reviewItem.id)
      };
    });
  };

  const handleDismissPendingStoreReview = (reviewId) => {
    commitState(prev => ({
      ...prev,
      pendingStoreReviews: prev.pendingStoreReviews.filter(item => item.id !== reviewId)
    }));
  };

  // Share ONLY account's registered phone number
  const handleToggleShareContact = (favStoreId, allowDirectCall, registeredPhone, workerEmail) => {
    commitState(prev => {
      const targetStore = prev.storesFavoritingWorker.find(s => s.id === favStoreId);
      const nextFavStores = prev.storesFavoritingWorker.map(s =>
        s.id === favStoreId
          ? { ...s, allowDirectCall, sharedPhone: allowDirectCall ? registeredPhone : '' }
          : s
      );
      const nextFavWorkers = targetStore?.storeEmail
        ? prev.favoriteWorkers.map(w =>
            w.workerEmail === workerEmail && w.storeEmail === targetStore.storeEmail
              ? { ...w, allowDirectCall, sharedPhone: allowDirectCall ? registeredPhone : '' }
              : w
          )
        : prev.favoriteWorkers;
      return { ...prev, storesFavoritingWorker: nextFavStores, favoriteWorkers: nextFavWorkers };
    });
  };

  // ================= PERMANENT OFFERS & CONTRACTS =================
  const handleSendPermanentOffer = (newOffer) => {
    commitState(prev => ({
      ...prev,
      permanentOffers: [newOffer, ...(prev.permanentOffers || [])]
    }));
  };

  const handleRespondOffer = (offerId, status) => {
    commitState(prev => ({
      ...prev,
      permanentOffers: (prev.permanentOffers || []).map(o =>
        o.id === offerId ? { ...o, status } : o
      )
    }));
  };

  // ================= EARLY TERMINATIONS =================
  const handleStoreEarlyDismiss = (staff, { reason, notes, hoursWorked, partialPay, shiftTitle, businessName, workerName }) => {
    const record = {
      id: `TRM-${Date.now().toString().slice(-4)}`,
      shiftTitle,
      businessName,
      workerName,
      terminatedBy: `Store (${businessName})`,
      reason,
      notes: notes || 'No notes provided',
      hoursWorked,
      partialPay,
      timestamp: new Date().toLocaleString()
    };

    commitState(prev => {
      const nextNotices = staff.workerEmail
        ? [
            {
              id: record.id,
              workerEmail: staff.workerEmail,
              businessName,
              shiftTitle,
              reason,
              hoursWorked,
              partialPay,
              timestamp: record.timestamp
            },
            ...prev.workerDismissNotices
          ]
        : prev.workerDismissNotices;

      return {
        ...prev,
        earlyTerminations: [record, ...prev.earlyTerminations],
        activeStaff: prev.activeStaff.filter(s => s.id !== staff.id),
        applications: staff.applicationId
          ? prev.applications.map(a => (a.id === staff.applicationId ? { ...a, status: 'terminated' } : a))
          : prev.applications,
        workerDismissNotices: nextNotices
      };
    });
  };

  const handleClearDismissNotice = (noticeId) => {
    commitState(prev => ({
      ...prev,
      workerDismissNotices: prev.workerDismissNotices.filter(n => n.id !== noticeId)
    }));
  };

  const handleLogTermination = (record) => {
    commitState(prev => ({
      ...prev,
      earlyTerminations: [record, ...prev.earlyTerminations]
    }));
  };

  // ================= RENDER PUBLIC PAGES (HOME OR LOGIN/REGISTER) =================
  if (!currentUser) {
    if (publicPage === 'home') {
      return (
        <HomePage
          lang={lang}
          setLang={setLang}
          jobs={db.jobs}
          cloudStatus={cloudStatus}
          onGoToLogin={(roleType) => {
            setAuthInitialMode('login');
            setAuthInitialRole(roleType || 'worker');
            setPublicPage('auth');
          }}
          onGoToRegister={(roleType) => {
            setAuthInitialMode('register');
            setAuthInitialRole(roleType || 'worker');
            setPublicPage('auth');
          }}
        />
      );
    }

    return (
      <LoginScreen
        accounts={db.accounts}
        onLogin={handleLogin}
        onRegisterWorker={handleRegisterWorker}
        onRegisterStore={handleRegisterStore}
        onBackHome={() => setPublicPage('home')}
        initialMode={authInitialMode}
        initialRole={authInitialRole}
        lang={lang}
        setLang={setLang}
      />
    );
  }

  // ================= RENDER AUTHENTICATED PORTAL =================
  const pendingCRStores = db.accounts.filter(a => a.role === 'store' && a.verificationStatus === 'pending');
  const verifiedStoresCount = db.accounts.filter(a => a.role === 'store' && a.verified).length;
  const workersCount = db.accounts.filter(a => a.role === 'worker').length;
  const completedShiftsCount = db.applications.filter(a => a.status === 'completed').length;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between selection:bg-brand-500 selection:text-white transition-colors">
      <div>
        <Header
          role={role}
          lang={lang}
          setLang={setLang}
          currentUser={currentUser}
          onLogout={handleLogout}
          theme={theme}
          setTheme={setTheme}
          cloudStatus={cloudStatus}
          onManualSync={syncFromCloud}
        />

        <main className="max-w-6xl mx-auto px-4 py-6 animate-fade-in">
          {role === 'worker' && (
            <WorkerView
              lang={lang}
              onLogTermination={handleLogTermination}
              currentUser={currentUser}
              jobs={db.jobs}
              applications={db.applications}
              storeQrCodes={db.storeQrCodes || {}}
              offers={(db.permanentOffers || []).filter(o => o.workerEmail === currentUser.email)}
              workerReviews={db.reviews.filter(r => r.from === 'store' && r.targetEmail === currentUser.email)}
              onApplyToJob={handleApplyToJob}
              onUpdateApplicationStatus={handleUpdateApplicationStatus}
              onCompleteShift={handleWorkerCompleteShift}
              onSubmitWorkerReview={handleWorkerSubmitReview}
              storesFavoritingWorker={db.storesFavoritingWorker.filter(s => s.workerEmail === currentUser.email)}
              onToggleShareContact={handleToggleShareContact}
              dismissNotices={db.workerDismissNotices.filter(n => n.workerEmail === currentUser.email)}
              onClearDismissNotice={handleClearDismissNotice}
              onSaveProfile={handleSaveProfile}
              onRespondOffer={handleRespondOffer}
            />
          )}

          {role === 'store' && (
            <StoreView
              lang={lang}
              currentUser={currentUser}
              allAccounts={db.accounts}
              allReviews={db.reviews}
              storeJobs={db.jobs.filter(j => j.storeEmail === currentUser.email)}
              storeOffers={(db.permanentOffers || []).filter(o => o.storeEmail === currentUser.email)}
              activeQrRecord={(db.storeQrCodes || {})[currentUser.email] || null}
              onGenerateStoreQr={handleGenerateStoreQr}
              onNewJobCreated={handleNewJobCreated}
              applications={db.applications.filter(a => a.storeEmail === currentUser.email)}
              activeStaff={db.activeStaff.filter(s => s.storeEmail === currentUser.email)}
              favoriteWorkers={db.favoriteWorkers.filter(f => f.storeEmail === currentUser.email)}
              pendingStoreReviews={db.pendingStoreReviews.filter(r => r.storeEmail === currentUser.email)}
              onAcceptApplicant={handleAcceptApplicant}
              onDeclineApplicant={handleDeclineApplicant}
              onStoreEarlyDismiss={handleStoreEarlyDismiss}
              onSubmitStoreReview={handleStoreSubmitReview}
              onDismissPendingStoreReview={handleDismissPendingStoreReview}
              onSendPermanentOffer={handleSendPermanentOffer}
              onRespondOffer={handleRespondOffer}
              onSaveProfile={handleSaveProfile}
            />
          )}

          {role === 'admin' && (
            <AdminView
              lang={lang}
              earlyTerminations={db.earlyTerminations}
              pendingStores={pendingCRStores}
              workersCount={workersCount}
              verifiedStoresCount={verifiedStoresCount}
              completedShiftsCount={completedShiftsCount}
              cloudStatus={cloudStatus}
              onApproveStoreCR={handleApproveStoreCR}
              onRejectStoreCR={handleRejectStoreCR}
              onManualSync={syncFromCloud}
            />
          )}
        </main>
      </div>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-4 mt-8 transition-colors">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800 dark:text-slate-200">
              {lang === 'ar' ? 'مشروع تخرج: شغلني — Shaghilni' : 'Graduation Project: Shaghilni'}
            </span>
            <span>•</span>
            <span className="text-brand-600 dark:text-brand-400 font-semibold">
              {role === 'worker' && (lang === 'ar' ? 'بوابة الباحثين عن عمل' : 'Looking for Work Portal')}
              {role === 'store' && (lang === 'ar' ? 'بوابة أصحاب المحلات والمطاعم' : 'Shop Owners Portal')}
              {role === 'admin' && (lang === 'ar' ? 'إدارة النظام' : 'System Administration')}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500">
            {lang === 'ar' ? 'منصة التوظيف الجزئي والورديات الفورية — إربد، الأردن' : 'On-Demand Shift Work Platform — Irbid, Jordan'}
          </div>
        </div>
      </footer>
    </div>
  );
}
