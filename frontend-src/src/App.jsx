import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import LoginScreen from './components/LoginScreen';
import WorkerView from './components/WorkerView';
import StoreView from './components/StoreView';
import AdminView from './components/AdminView';
import { sampleJobs, favoriteWorkersList, allAccounts } from './data/mockData';

const INITIAL_APPLICATIONS = [
  {
    id: 201,
    jobId: 1,
    storeEmail: "store@shaghilni.jo",
    job: sampleJobs[0],
    workerEmail: "tareq@shaghilni.jo",
    workerName: { ar: "طارق الشناق", en: "Tareq Al-Shannaq" },
    univ: { ar: "نظم معلومات حاسوبية — إربد", en: "Computer Info Systems — Irbid" },
    rating: 4.8,
    shifts: 12,
    appliedTime: { ar: "قبل 4 دقايق", en: "4 mins ago" },
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
    status: 'pending',
    clockInTime: null,
    clockInTimestamp: null,
    demoExtraSeconds: 0,
    isNew: false
  },
  {
    id: 202,
    jobId: 8,
    storeEmail: "madina@shaghilni.jo",
    job: sampleJobs[7],
    workerEmail: "sara@shaghilni.jo",
    workerName: { ar: "سارة النجار", en: "Sara Al-Najjar" },
    univ: { ar: "إدارة أعمال وتجزئة — إربد", en: "Business Admin & Retail — Irbid" },
    rating: 4.9,
    shifts: 19,
    appliedTime: { ar: "قبل 7 دقايق", en: "7 mins ago" },
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    status: 'pending',
    clockInTime: null,
    clockInTimestamp: null,
    demoExtraSeconds: 0,
    isNew: false
  }
];

const INITIAL_ACTIVE_STAFF = [
  {
    id: 301,
    applicationId: null,
    storeEmail: "store@shaghilni.jo",
    workerEmail: "ahmad.z@shaghilni.jo",
    name: { ar: "أحمد الزعبي", en: "Ahmad Al-Zoubi" },
    role: { ar: "نادل / سفرجي", en: "Waiter" },
    clockIn: "17:00",
    clockInTimestamp: null,
    hourlyPay: 3.5,
    hoursExpected: 4,
    status: 'in_progress',
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80"
  }
];

const INITIAL_STORES_FAVORITING_WORKER = [
  {
    id: "fav-store-alquds-zaid",
    workerEmail: "worker@shaghilni.jo",
    storeEmail: "store@shaghilni.jo",
    businessName: { ar: "مطعم ومقهى القدس", en: "Al-Quds Restaurant & Café" },
    location: { ar: "شارع الجامعة — جنب البنك العربي، إربد", en: "University St — next to Arab Bank, Irbid" },
    rating: 4.8,
    shiftsTogether: 4,
    allowDirectCall: false,
    sharedPhone: ""
  },
  {
    id: "fav-store-albaraka-zaid",
    workerEmail: "worker@shaghilni.jo",
    storeEmail: "albaraka@shaghilni.jo",
    businessName: { ar: "مقهى البركة", en: "Al-Baraka Café" },
    location: { ar: "شارع الجامعة — مقابل البوابة الرئيسية، إربد", en: "University St — Main Gate, Irbid" },
    rating: 4.9,
    shiftsTogether: 3,
    allowDirectCall: true,
    sharedPhone: "0791234567"
  },
  {
    id: "fav-store-madina-zaid",
    workerEmail: "worker@shaghilni.jo",
    storeEmail: "madina@shaghilni.jo",
    businessName: { ar: "سوبرماركت المدينة سنتر", en: "Madina Center Supermarket" },
    location: { ar: "دوار القبة، إربد", en: "Al-Qubba Circle, Irbid" },
    rating: 4.6,
    shiftsTogether: 2,
    allowDirectCall: false,
    sharedPhone: ""
  },
  {
    id: "fav-store-alquds-ahmad",
    workerEmail: "ahmad.z@shaghilni.jo",
    storeEmail: "store@shaghilni.jo",
    businessName: { ar: "مطعم ومقهى القدس", en: "Al-Quds Restaurant & Café" },
    location: { ar: "شارع الجامعة — جنب البنك العربي، إربد", en: "University St — next to Arab Bank, Irbid" },
    rating: 4.8,
    shiftsTogether: 6,
    allowDirectCall: true,
    sharedPhone: "0798881122"
  }
];

function loadStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  // Store logged-in user's email so we always read live account data from `accounts`
  const [currentUserEmail, setCurrentUserEmail] = useState(null);

  const [lang, setLang] = useState('ar');     // 'ar' | 'en'
  const [theme, setTheme] = useState('light'); // 'light' | 'dark'
  const [demoMode, setDemoMode] = useState(false);

  // Shared state across all accounts (persisted in localStorage)
  const [accounts, setAccounts] = useState(() => loadStorage('shaghelny_accounts_v4', allAccounts));
  const [jobs, setJobs] = useState(() => loadStorage('shaghelny_jobs_v4', sampleJobs));
  const [applications, setApplications] = useState(() => loadStorage('shaghelny_apps_v4', INITIAL_APPLICATIONS));
  const [activeStaff, setActiveStaff] = useState(() => loadStorage('shaghelny_staff_v4', INITIAL_ACTIVE_STAFF));
  const [favoriteWorkers, setFavoriteWorkers] = useState(() => loadStorage('shaghelny_fav_workers_v4', favoriteWorkersList));
  const [storesFavoritingWorker, setStoresFavoritingWorker] = useState(() => loadStorage('shaghelny_fav_stores_v4', INITIAL_STORES_FAVORITING_WORKER));
  const [workerFavoriteStores, setWorkerFavoriteStores] = useState(() => loadStorage('shaghelny_worker_fav_stores_v4', []));
  const [pendingStoreReviews, setPendingStoreReviews] = useState(() => loadStorage('shaghelny_pending_store_reviews_v4', []));
  const [reviews, setReviews] = useState(() => loadStorage('shaghelny_reviews_v4', []));
  const [workerDismissNotices, setWorkerDismissNotices] = useState(() => loadStorage('shaghelny_dismiss_notices_v4', []));
  const [earlyTerminations, setEarlyTerminations] = useState(() => loadStorage('shaghelny_terms_v4', [
    {
      id: "TRM-0419",
      shiftTitle: "مساعد كاشير مسائي",
      businessName: "سوبرماركت المدينة سنتر",
      workerName: "محمد التميمي",
      terminatedBy: "Store (سوبرماركت المدينة سنتر)",
      reason: "خلص الشغل بالمحل بكّير (من طرف المحل)",
      notes: "اندفع حق 2.5 ساعة كاملة كاش",
      hoursWorked: "2.50",
      partialPay: "8.13",
      timestamp: "2026-11-10 19:40"
    }
  ]));

  useEffect(() => { try { localStorage.setItem('shaghelny_accounts_v4', JSON.stringify(accounts)); } catch {} }, [accounts]);
  useEffect(() => { try { localStorage.setItem('shaghelny_jobs_v4', JSON.stringify(jobs)); } catch {} }, [jobs]);
  useEffect(() => { try { localStorage.setItem('shaghelny_apps_v4', JSON.stringify(applications)); } catch {} }, [applications]);
  useEffect(() => { try { localStorage.setItem('shaghelny_staff_v4', JSON.stringify(activeStaff)); } catch {} }, [activeStaff]);
  useEffect(() => { try { localStorage.setItem('shaghelny_fav_workers_v4', JSON.stringify(favoriteWorkers)); } catch {} }, [favoriteWorkers]);
  useEffect(() => { try { localStorage.setItem('shaghelny_fav_stores_v4', JSON.stringify(storesFavoritingWorker)); } catch {} }, [storesFavoritingWorker]);
  useEffect(() => { try { localStorage.setItem('shaghelny_worker_fav_stores_v4', JSON.stringify(workerFavoriteStores)); } catch {} }, [workerFavoriteStores]);
  useEffect(() => { try { localStorage.setItem('shaghelny_pending_store_reviews_v4', JSON.stringify(pendingStoreReviews)); } catch {} }, [pendingStoreReviews]);
  useEffect(() => { try { localStorage.setItem('shaghelny_reviews_v4', JSON.stringify(reviews)); } catch {} }, [reviews]);
  useEffect(() => { try { localStorage.setItem('shaghelny_dismiss_notices_v4', JSON.stringify(workerDismissNotices)); } catch {} }, [workerDismissNotices]);
  useEffect(() => { try { localStorage.setItem('shaghelny_terms_v4', JSON.stringify(earlyTerminations)); } catch {} }, [earlyTerminations]);

  // Adjust document direction when language toggles
  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  // Adjust dark class when theme toggles
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Resolve active account from `accounts`
  const activeAccount = currentUserEmail
    ? accounts.find(a => a.email.toLowerCase() === currentUserEmail.toLowerCase()) || null
    : null;

  const getLocalized = (val) => (typeof val === 'object' && val !== null ? (val[lang] || val.ar || val.en || '') : (val ?? ''));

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

  // Handle Login
  const handleLogin = (account) => {
    setCurrentUserEmail(account.email);
  };

  // Register new worker account and log them in
  const handleRegisterAccount = (newAccount) => {
    setAccounts(prev => {
      const exists = prev.some(a => a.email.toLowerCase() === newAccount.email.toLowerCase());
      return exists ? prev : [...prev, newAccount];
    });
    setCurrentUserEmail(newAccount.email);
  };

  // Handle Logout
  const handleLogout = () => {
    setCurrentUserEmail(null);
  };

  // Admin approves a store in the CR Verification Queue -> store can now log in!
  const handleApproveStoreCR = (storeId) => {
    setAccounts(prev =>
      prev.map(a => a.id === storeId
        ? { ...a, verified: true, verificationStatus: 'approved' }
        : a
      )
    );
  };

  // Admin rejects a store in the CR Verification Queue
  const handleRejectStoreCR = (storeId) => {
    setAccounts(prev =>
      prev.map(a => a.id === storeId
        ? { ...a, verified: false, verificationStatus: 'rejected' }
        : a
      )
    );
  };

  // Handle new job created by store
  const handleNewJobCreated = (newJob) => {
    setJobs(prev => [newJob, ...prev]);
  };

  // Worker submits a Quick Apply request -> goes to THAT specific store's queue as 'pending'
  const handleApplyToJob = (job, workerInfo) => {
    const alreadyApplied = applications.some(
      a => a.jobId === job.id && a.workerEmail === workerInfo.email && a.status !== 'declined'
    );
    if (alreadyApplied) return;

    const newApplication = {
      id: Date.now(),
      jobId: job.id,
      storeEmail: job.storeEmail || "store@shaghilni.jo",
      job,
      workerEmail: workerInfo.email,
      workerName: typeof workerInfo.rawName === 'object' ? workerInfo.rawName : { ar: workerInfo.name, en: workerInfo.name },
      univ: { ar: workerInfo.city || "إربد", en: workerInfo.city || "Irbid" },
      rating: workerInfo.rating ?? 5.0,
      shifts: workerInfo.completedShifts ?? 0,
      appliedTime: { ar: "هسا", en: "Just now" },
      avatar: workerInfo.avatar,
      status: 'pending',
      clockInTime: null,
      clockInTimestamp: null,
      demoExtraSeconds: 0,
      isNew: true
    };

    setApplications(prev => [newApplication, ...prev]);
  };

  // Store accepts a pending job request -> worker can now clock in!
  const handleAcceptApplicant = (app) => {
    setApplications(prev =>
      prev.map(a => a.id === app.id ? { ...a, status: 'accepted', isNew: false } : a)
    );

    if (app.jobId) {
      setJobs(prev =>
        prev.map(j => j.id === app.jobId
          ? { ...j, slotsFilled: Math.min(j.slotsNeeded, j.slotsFilled + 1) }
          : j
        )
      );
    }

    setActiveStaff(prev => {
      if (prev.some(s => s.applicationId === app.id)) return prev;
      return [
        {
          id: Date.now(),
          applicationId: app.id,
          storeEmail: app.storeEmail || app.job?.storeEmail || activeAccount?.email,
          workerEmail: app.workerEmail,
          name: app.workerName,
          role: app.job?.title || { ar: "موظف وردية جزئية", en: "Temporary Shift Staff" },
          clockIn: null,
          clockInTimestamp: null,
          hourlyPay: app.job?.hourlyPay || 3.5,
          hoursExpected: app.job?.durationHours || 4,
          status: 'accepted',
          avatar: app.avatar
        },
        ...prev
      ];
    });
  };

  // Store declines a pending job request
  const handleDeclineApplicant = (appId) => {
    setApplications(prev =>
      prev.map(a => a.id === appId ? { ...a, status: 'declined', isNew: false } : a)
    );
  };

  // Worker updates an accepted shift status (clock in, complete, or terminate early)
  const handleUpdateApplicationStatus = (appId, status, extra = {}) => {
    setApplications(prev =>
      prev.map(a => a.id === appId ? { ...a, status, ...extra } : a)
    );

    if (status === 'in_progress') {
      setActiveStaff(prev =>
        prev.map(s => s.applicationId === appId
          ? {
              ...s,
              status: 'in_progress',
              clockIn: extra.clockInTime || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              clockInTimestamp: extra.clockInTimestamp || Date.now()
            }
          : s
        )
      );
    } else if (status === 'completed' || status === 'terminated') {
      setActiveStaff(prev => prev.filter(s => s.applicationId !== appId));
    }
  };

  // Persist demo-mode fast-forward seconds so timer never loses progress on logout/refresh
  const handleAddDemoSeconds = (appId, deltaSeconds) => {
    setApplications(prev =>
      prev.map(a => a.id === appId
        ? { ...a, demoExtraSeconds: (a.demoExtraSeconds || 0) + deltaSeconds }
        : a
      )
    );
  };

  // Worker completes shift -> queues a Rating & Favorites popup for THAT store & adds exact earned pay!
  const handleWorkerCompleteShift = (appId, finishedData, workerInfo) => {
    handleUpdateApplicationStatus(appId, 'completed');

    const earnedNum = Number(finishedData.totalPay) || 0;
    setAccounts(prev =>
      prev.map(a => a.email === workerInfo.email
        ? {
            ...a,
            completedShifts: (a.completedShifts || 0) + 1,
            weeklyEarned: Number(((a.weeklyEarned || 0) + earnedNum).toFixed(2))
          }
        : a
      )
    );

    const reviewItem = {
      id: `sr-${Date.now()}`,
      applicationId: appId,
      storeEmail: finishedData.storeEmail || "store@shaghilni.jo",
      shiftTitle: finishedData.title,
      businessName: finishedData.businessName,
      workerEmail: workerInfo.email,
      workerName: typeof workerInfo.rawName === 'object' ? workerInfo.rawName : { ar: workerInfo.name, en: workerInfo.name },
      workerAvatar: workerInfo.avatar,
      hoursWorked: finishedData.hoursWorked,
      durationFormatted: finishedData.durationFormatted,
      totalPay: finishedData.totalPay,
      completedAt: finishedData.completedAt
    };
    setPendingStoreReviews(prev => [reviewItem, ...prev]);
  };

  // Worker submits rating & favorite choice for the Store
  const handleWorkerSubmitReview = ({ shiftData, rating, comment, favoriteStore, workerName }) => {
    setReviews(prev => [
      {
        id: `rev-${Date.now()}`,
        from: 'worker',
        reviewerName: workerName,
        targetName: shiftData.businessName,
        rating,
        comment,
        timestamp: new Date().toLocaleString()
      },
      ...prev
    ]);
    if (favoriteStore && shiftData.businessName) {
      setWorkerFavoriteStores(prev => {
        const key = shiftData.businessName.en || shiftData.businessName.ar;
        if (prev.some(s => (s.en || s.ar) === key)) return prev;
        return [shiftData.businessName, ...prev];
      });
    }
  };

  // Store submits rating & favorite choice for the Worker
  const handleStoreSubmitReview = ({ reviewItem, rating, comment, addToFavorites, storeAccount }) => {
    const storeAcc = storeAccount || activeAccount;
    const storeEmail = storeAcc?.email || reviewItem.storeEmail;
    const storeNameObj = storeAcc?.businessName || reviewItem.businessName;
    const storeAddrObj = storeAcc?.address || { ar: "إربد", en: "Irbid" };

    setReviews(prev => [
      {
        id: `rev-${Date.now()}`,
        from: 'store',
        reviewerName: storeNameObj,
        targetName: reviewItem.workerName,
        rating,
        comment,
        timestamp: new Date().toLocaleString()
      },
      ...prev
    ]);

    if (addToFavorites) {
      // 1. Add/update worker in THIS store's favoriteWorkers roster
      setFavoriteWorkers(prev => {
        const exists = prev.find(w => w.workerEmail === reviewItem.workerEmail && w.storeEmail === storeEmail);
        if (exists) {
          return prev.map(w => (w.workerEmail === reviewItem.workerEmail && w.storeEmail === storeEmail)
            ? { ...w, shiftsWithStore: w.shiftsWithStore + 1, rating }
            : w
          );
        }
        // Check if worker already shared contact with this store
        const existingConsent = storesFavoritingWorker.find(
          s => s.workerEmail === reviewItem.workerEmail && s.storeEmail === storeEmail
        );
        return [
          {
            id: Date.now(),
            storeEmail,
            workerEmail: reviewItem.workerEmail,
            name: reviewItem.workerName,
            role: reviewItem.shiftTitle || { ar: "موظف وردية مميز", en: "Top Shift Worker" },
            shiftsWithStore: 1,
            rating,
            status: "available",
            avatar: reviewItem.workerAvatar,
            allowDirectCall: existingConsent?.allowDirectCall || false,
            sharedPhone: existingConsent?.sharedPhone || ""
          },
          ...prev
        ];
      });

      // 2. Ensure THIS store is in THIS worker's "Stores That Favorited You" list
      setStoresFavoritingWorker(prev => {
        const exists = prev.find(s => s.workerEmail === reviewItem.workerEmail && s.storeEmail === storeEmail);
        if (exists) {
          return prev.map(s =>
            (s.workerEmail === reviewItem.workerEmail && s.storeEmail === storeEmail)
              ? { ...s, shiftsTogether: s.shiftsTogether + 1 }
              : s
          );
        }
        return [
          {
            id: `fav-store-${Date.now()}`,
            workerEmail: reviewItem.workerEmail,
            storeEmail,
            businessName: storeNameObj,
            location: storeAddrObj,
            rating: storeAcc?.rating || 4.8,
            shiftsTogether: 1,
            allowDirectCall: false,
            sharedPhone: ""
          },
          ...prev
        ];
      });
    }

    setPendingStoreReviews(prev => prev.filter(item => item.id !== reviewItem.id));
  };

  const handleDismissPendingStoreReview = (reviewId) => {
    setPendingStoreReviews(prev => prev.filter(item => item.id !== reviewId));
  };

  // Worker updates contact-info sharing (07**********) for a specific store that favorited them
  const handleToggleShareContact = (favStoreId, allowDirectCall, phoneNumber, workerEmail) => {
    const targetStore = storesFavoritingWorker.find(s => s.id === favStoreId);
    setStoresFavoritingWorker(prev =>
      prev.map(s =>
        s.id === favStoreId
          ? { ...s, allowDirectCall, sharedPhone: allowDirectCall ? phoneNumber : "" }
          : s
      )
    );

    if (targetStore?.storeEmail) {
      setFavoriteWorkers(prev =>
        prev.map(w => (w.workerEmail === workerEmail && w.storeEmail === targetStore.storeEmail)
          ? { ...w, allowDirectCall, sharedPhone: allowDirectCall ? phoneNumber : "" }
          : w
        )
      );
    }
  };

  // Store triggers Early Dismiss on an active staff member
  const handleStoreEarlyDismiss = (staff, { reason, notes, hoursWorked, partialPay, shiftTitle, businessName, workerName }) => {
    const record = {
      id: `TRM-${Date.now().toString().slice(-4)}`,
      shiftTitle,
      businessName,
      workerName,
      terminatedBy: `Store (${businessName})`,
      reason,
      notes: notes || "No notes provided",
      hoursWorked,
      partialPay,
      timestamp: new Date().toLocaleString()
    };

    setEarlyTerminations(prev => [record, ...prev]);
    setActiveStaff(prev => prev.filter(s => s.id !== staff.id));

    if (staff.applicationId) {
      setApplications(prev =>
        prev.map(a => a.id === staff.applicationId ? { ...a, status: 'terminated' } : a)
      );
      if (staff.workerEmail) {
        setWorkerDismissNotices(prev => [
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
          ...prev
        ]);
      }
    }
  };

  const handleClearDismissNotice = (noticeId) => {
    setWorkerDismissNotices(prev => prev.filter(n => n.id !== noticeId));
  };

  // Handle new early termination logged by worker
  const handleLogTermination = (record) => {
    setEarlyTerminations(prev => [record, ...prev]);
  };

  // 1. If not logged in, render the Dedicated Login / Register Screen
  if (!currentUser) {
    return (
      <LoginScreen
        accounts={accounts}
        onLogin={handleLogin}
        onRegisterAccount={handleRegisterAccount}
        lang={lang}
        setLang={setLang}
      />
    );
  }

  const pendingCRStores = accounts.filter(a => a.role === 'store' && a.verificationStatus === 'pending');
  const verifiedStoresCount = accounts.filter(a => a.role === 'store' && a.verified).length;

  // 2. If logged in, render the App with the strictly locked portal
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between selection:bg-brand-500 selection:text-white transition-colors">
      
      <div>
        <Header 
          role={role} 
          lang={lang} 
          setLang={setLang}
          demoMode={demoMode}
          setDemoMode={setDemoMode}
          currentUser={currentUser}
          onLogout={handleLogout}
          theme={theme}
          setTheme={setTheme}
        />

        <main className="max-w-6xl mx-auto px-4 py-6 animate-fade-in">
          {role === 'worker' && (
            <WorkerView 
              lang={lang} 
              demoMode={demoMode}
              onLogTermination={handleLogTermination}
              currentUser={currentUser}
              jobs={jobs}
              applications={applications}
              onApplyToJob={handleApplyToJob}
              onUpdateApplicationStatus={handleUpdateApplicationStatus}
              onAddDemoSeconds={handleAddDemoSeconds}
              onCompleteShift={handleWorkerCompleteShift}
              onSubmitWorkerReview={handleWorkerSubmitReview}
              storesFavoritingWorker={storesFavoritingWorker.filter(s => s.workerEmail === currentUser.email)}
              onToggleShareContact={handleToggleShareContact}
              dismissNotices={workerDismissNotices.filter(n => n.workerEmail === currentUser.email)}
              onClearDismissNotice={handleClearDismissNotice}
            />
          )}

          {role === 'store' && (
            <StoreView 
              lang={lang}
              currentUser={currentUser}
              storeJobs={jobs.filter(j => j.storeEmail === currentUser.email)}
              onNewJobCreated={handleNewJobCreated}
              applications={applications.filter(a => a.storeEmail === currentUser.email)}
              activeStaff={activeStaff.filter(s => s.storeEmail === currentUser.email)}
              favoriteWorkers={favoriteWorkers.filter(f => f.storeEmail === currentUser.email)}
              pendingStoreReviews={pendingStoreReviews.filter(r => r.storeEmail === currentUser.email)}
              onAcceptApplicant={handleAcceptApplicant}
              onDeclineApplicant={handleDeclineApplicant}
              onStoreEarlyDismiss={handleStoreEarlyDismiss}
              onSubmitStoreReview={handleStoreSubmitReview}
              onDismissPendingStoreReview={handleDismissPendingStoreReview}
            />
          )}

          {role === 'admin' && (
            <AdminView 
              lang={lang}
              earlyTerminations={earlyTerminations}
              pendingStores={pendingCRStores}
              verifiedStoresCount={verifiedStoresCount}
              onApproveStoreCR={handleApproveStoreCR}
              onRejectStoreCR={handleRejectStoreCR}
            />
          )}
        </main>
      </div>

      {/* Graduation Project Presentation Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-4 mt-8 transition-colors">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800 dark:text-slate-200">
              {lang === 'ar' ? "مشروع تخرج: شغلني — Shaghilni" : "Graduation Project: Shaghilni"}
            </span>
            <span>•</span>
            <span className="text-brand-600 dark:text-brand-400 font-semibold">
              {role === 'worker' && (lang === 'ar' ? "بوابة الباحثين عن شغل" : "Looking for Work Portal")}
              {role === 'store' && (lang === 'ar' ? "بوابة أصحاب المحلات والمطاعم" : "Shop Owners Portal")}
              {role === 'admin' && (lang === 'ar' ? "بوابة إدارة النظام" : "System Administration")}
            </span>
          </div>

          <div className="text-[11px] text-slate-400 dark:text-slate-500">
            {lang === 'ar' ? "نموذج العمل: الشغل الجزئي عالطلب (On-Demand Shift Work)" : "Business Model: On-Demand Shift Work Platform"}
          </div>
        </div>
      </footer>

    </div>
  );
}
