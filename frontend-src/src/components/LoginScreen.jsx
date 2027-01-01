import React, { useState } from 'react';
import {
  Briefcase, User, Store, ArrowRight, ArrowLeft, Globe, Lock, Mail,
  Phone, MapPin, CheckCircle2, UserPlus, Sparkles, AlertCircle, Building2,
  FileBadge, Camera, Home
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { translations, SKILLS_CATALOG } from '../data/mockData';

// Compress uploaded image to compact dataURL so it syncs smoothly to cloud storage
function compressImageFile(file, maxDim = 220) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function LoginScreen({
  accounts = [],
  onLogin,
  onRegisterWorker,
  onRegisterStore,
  onBackHome,
  initialMode = 'login',
  initialRole = 'worker',
  lang,
  setLang
}) {
  const t = translations[lang];

  // Auth Mode: 'login' | 'register'
  const [authMode, setAuthMode] = useState(initialMode);
  // Visible Role Tab (ONLY 'worker' | 'store' — System Admin is masked inside 'worker'!)
  const [selectedRole, setSelectedRole] = useState(initialRole === 'store' ? 'store' : 'worker');
  // Register sub-type: 'worker' | 'store'
  const [registerType, setRegisterType] = useState(initialRole === 'store' ? 'store' : 'worker');

  // Login form state (clean production form — zero fake credentials pre-filled)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loginError, setLoginError] = useState('');
  const [storePendingBanner, setStorePendingBanner] = useState(false);

  // Worker Registration form state
  const [regFullName, setRegFullName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regCity, setRegCity] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhoto, setRegPhoto] = useState('');
  const [regSelectedSkills, setRegSelectedSkills] = useState([]);
  const [regError, setRegError] = useState('');

  // Store Registration form state
  const [storeName, setStoreName] = useState('');
  const [storeOwner, setStoreOwner] = useState('');
  const [storeRegNo, setStoreRegNo] = useState('');
  const [storeType, setStoreType] = useState('');
  const [storePhone, setStorePhone] = useState('');
  const [storeEmail, setStoreEmail] = useState('');
  const [storeAddress, setStoreAddress] = useState('');
  const [storePassword, setStorePassword] = useState('');
  const [storeLogo, setStoreLogo] = useState('');

  const toggleSkill = (skillId) => {
    setRegSelectedSkills(prev =>
      prev.includes(skillId) ? prev.filter(s => s !== skillId) : [...prev, skillId]
    );
  };

  const handlePhotoUpload = async (e, setter) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setter(dataUrl);
    } catch {
      setRegError(lang === 'ar' ? 'تعذّرت قراءة الصورة، يرجى تجربة صورة أخرى.' : 'Could not read image file');
    }
  };

  // Authenticate against real cloud accounts
  // NOTE: System Administrator is MASKED inside the 'worker' ("Looking for Work") tab!
  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setLoginError('');
    setStorePendingBanner(false);

    const normalizedEmail = (email || '').trim().toLowerCase();
    const matched = accounts.find(a => a.email && a.email.toLowerCase() === normalizedEmail);

    if (!matched || matched.password !== password) {
      setLoginError(
        lang === 'ar'
          ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
          : 'Invalid email address or password.'
      );
      return;
    }

    // Mask Admin inside Looking for Work ('worker') tab ONLY
    if (matched.role === 'admin') {
      if (selectedRole !== 'worker') {
        setLoginError(
          lang === 'ar'
            ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة لحساب المحلات.'
            : 'Invalid store credentials.'
        );
        return;
      }
      onLogin(matched);
      return;
    }

    // Enforce selected tab matches account role
    if (selectedRole === 'worker' && matched.role !== 'worker') {
      setLoginError(
        lang === 'ar'
          ? 'هذا الحساب مسجّل كصاحب متجر — اختر تبويب "صاحب متجر / مطعم" للدخول.'
          : 'This account is registered as a Store. Switch to the Shop Owner tab.'
      );
      return;
    }

    if (selectedRole === 'store' && matched.role !== 'store') {
      setLoginError(
        lang === 'ar'
          ? 'هذا الحساب مسجّل كباحث عن عمل — اختر تبويب "باحث عن عمل" للدخول.'
          : 'This account is registered as a Worker. Switch to the Looking for Work tab.'
      );
      return;
    }

    // Store accounts CANNOT open until System Admin approves their Registration No.
    if (matched.role === 'store' && matched.verificationStatus === 'pending') {
      setLoginError(
        lang === 'ar'
          ? 'حساب متجرك ما زال بانتظار موافقة وتوثيق إدارة النظام على رقم التسجيل. لا يمكنك تسجيل الدخول إلا بعد القبول.'
          : 'Your store account is still pending System Admin Registration No. approval. You cannot log in until approved.'
      );
      return;
    }

    if (matched.role === 'store' && matched.verificationStatus === 'rejected') {
      setLoginError(
        matched.rejectionReason
          ? matched.rejectionReason
          : lang === 'ar'
            ? 'تم رفض طلب توثيق هذا المحل من قبل إدارة النظام.'
            : 'This store registration was rejected by System Admin.'
      );
      return;
    }

    onLogin(matched);
  };

  // Worker Account Registration
  const handleRegisterWorkerSubmit = (e) => {
    e.preventDefault();
    setRegError('');

    const cleanPhone = regPhone.replace(/[\s\-()]+/g, '');
    if (!/^07\d{8}$/.test(cleanPhone)) {
      setRegError(
        lang === 'ar'
          ? 'يرجى إدخال رقم هاتف أردني صحيح يبدأ بـ 07 ويتكون من 10 أرقام.'
          : 'Please enter a valid 10-digit Jordanian mobile number starting with 07.'
      );
      return;
    }

    const normEmail = regEmail.trim().toLowerCase();
    if (accounts.some(a => a.email.toLowerCase() === normEmail)) {
      setRegError(
        lang === 'ar'
          ? 'هذا البريد الإلكتروني مسجّل مسبقاً! يرجى تسجيل الدخول.'
          : 'This email is already registered! Try signing in instead.'
      );
      return;
    }

    if (regSelectedSkills.length === 0) {
      setRegError(
        lang === 'ar'
          ? 'يرجى اختيار مهارة واحدة على الأقل لتظهر للمتاجر.'
          : 'Please select at least one skill.'
      );
      return;
    }

    const newWorker = {
      id: `W-${Date.now().toString().slice(-5)}`,
      role: 'worker',
      name: { ar: regFullName.trim(), en: regFullName.trim() },
      roleTitle: { ar: 'باحث عن عمل', en: 'Job Seeker' },
      phone: cleanPhone,
      email: normEmail,
      password: regPassword,
      city: { ar: regCity.trim(), en: regCity.trim() },
      skills: regSelectedSkills,
      rating: 0,
      reviewsCount: 0,
      completedShifts: 0,
      weeklyEarned: 0,
      avatar: regPhoto || '',
      verified: true,
      verificationStatus: 'approved',
      createdAt: new Date().toISOString()
    };

    confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
    if (onRegisterWorker) onRegisterWorker(newWorker);
  };

  // Store Account Registration (Requires System Admin Approval before Login!)
  const handleRegisterStoreSubmit = (e) => {
    e.preventDefault();
    setRegError('');

    const cleanPhone = storePhone.replace(/[\s\-()]+/g, '');
    if (!/^07\d{8}$/.test(cleanPhone)) {
      setRegError(
        lang === 'ar'
          ? 'يرجى إدخال رقم هاتف صحيح للمتجر يبدأ بـ 07 ويتكون من 10 أرقام.'
          : 'Please enter a valid 10-digit mobile number starting with 07.'
      );
      return;
    }

    const normEmail = storeEmail.trim().toLowerCase();
    if (accounts.some(a => a.email.toLowerCase() === normEmail)) {
      setRegError(
        lang === 'ar'
          ? 'هذا البريد الإلكتروني مسجّل من قبل في النظام.'
          : 'This email is already registered.'
      );
      return;
    }

    const newStore = {
      id: `ST-${Date.now().toString().slice(-5)}`,
      role: 'store',
      name: { ar: storeName.trim(), en: storeName.trim() },
      businessName: { ar: storeName.trim(), en: storeName.trim() },
      ownerName: { ar: storeOwner.trim(), en: storeOwner.trim() },
      businessType: storeType.trim() || (lang === 'ar' ? 'متجر / نشاط تجاري' : 'Local Business'),
      registrationNo: storeRegNo.trim(),
      crNo: storeRegNo.trim(),
      phone: cleanPhone,
      email: normEmail,
      password: storePassword,
      city: storeAddress.trim(),
      address: { ar: storeAddress.trim(), en: storeAddress.trim() },
      avatar: storeLogo || '',
      preferredSkills: [],
      rating: 0,
      reviewsCount: 0,
      verified: false,
      verificationStatus: 'pending',
      submittedAt: new Date().toLocaleString(),
      createdAt: new Date().toISOString()
    };

    if (onRegisterStore) onRegisterStore(newStore);
    setStorePendingBanner(true);
    setAuthMode('login');
    setSelectedRole('store');
    setEmail(normEmail);
    setPassword('');
    // Clear store form
    setStoreName('');
    setStoreOwner('');
    setStoreRegNo('');
    setStoreType('');
    setStorePhone('');
    setStoreEmail('');
    setStoreAddress('');
    setStorePassword('');
    setStoreLogo('');
  };

  // ONLY 2 visible roles on Login (Admin is strictly masked inside 'worker'!)
  const visibleRoles = [
    {
      id: 'worker',
      title: t.roleWorker,
      desc: t.roleWorkerDesc,
      icon: User,
      color: 'from-blue-600 to-indigo-600'
    },
    {
      id: 'store',
      title: t.roleStore,
      desc: t.roleStoreDesc,
      icon: Store,
      color: 'from-amber-500 to-orange-600'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-slate-50 to-brand-50/40 flex flex-col justify-between py-8 px-4 selection:bg-brand-500 selection:text-white">
      {/* Top Navbar */}
      <div className="max-w-4xl w-full mx-auto flex items-center justify-between pb-4 gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-rose-600 to-brand-700 text-white flex items-center justify-center shadow-md">
            <Briefcase className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900">{t.appName}</h1>
            <p className="text-xs text-slate-500">{t.tagline}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onBackHome && (
            <button
              onClick={onBackHome}
              className="flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-sm transition"
            >
              <Home className="w-4 h-4 text-brand-600" />
              <span>{t.backToHome}</span>
            </button>
          )}
          <button
            onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
            className="flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-sm transition"
          >
            <Globe className="w-4 h-4 text-brand-600" />
            <span>{lang === 'ar' ? 'English' : 'عربي'}</span>
          </button>
        </div>
      </div>

      {/* Main Card */}
      <div className="max-w-4xl w-full mx-auto bg-white border border-slate-200/80 rounded-3xl shadow-xl overflow-hidden">
        {/* Login vs Create Account Bar */}
        <div className="flex border-b border-slate-200 bg-slate-50/60 p-2 gap-2">
          <button
            onClick={() => { setAuthMode('login'); setLoginError(''); setRegError(''); }}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
              authMode === 'login'
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <User className="w-4 h-4 text-brand-600" />
            <span>{t.loginTab}</span>
          </button>

          <button
            onClick={() => { setAuthMode('register'); setLoginError(''); setRegError(''); setStorePendingBanner(false); }}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
              authMode === 'register'
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <UserPlus className="w-4 h-4 text-emerald-600" />
            <span>{t.registerTab}</span>
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {/* Store Pending Approval Confirmation Banner */}
          {storePendingBanner && (
            <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs space-y-1 animate-fade-in">
              <p className="font-bold text-emerald-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{t.storePendingSuccessTitle}</span>
              </p>
              <p className="text-emerald-800">{t.storePendingSuccessDesc}</p>
            </div>
          )}

          {/* ================= MODE 1: SIGN IN ================= */}
          {authMode === 'login' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Left: ONLY 2 Visible Role Cards (Admin is masked inside Looking for Work!) */}
              <div className="md:col-span-6 space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">{t.loginTitle}</h2>
                  <p className="text-xs text-slate-500 mt-1">{t.loginSubtitle}</p>
                </div>

                <div className="space-y-3 pt-1">
                  {visibleRoles.map((r) => {
                    const Icon = r.icon;
                    const isSelected = selectedRole === r.id;
                    return (
                      <div
                        key={r.id}
                        onClick={() => { setSelectedRole(r.id); setLoginError(''); }}
                        className={`cursor-pointer p-4 rounded-2xl border-2 transition-all flex items-start gap-3.5 ${
                          isSelected
                            ? 'border-brand-600 bg-brand-50/50 shadow-md ring-2 ring-brand-500/10'
                            : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
                        }`}
                      >
                        <div className={`w-11 h-11 rounded-xl bg-gradient-to-tr ${r.color} text-white flex items-center justify-center shrink-0 shadow-sm`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-sm font-bold text-slate-900">{r.title}</h3>
                          <p className="text-xs text-slate-500 mt-1 leading-relaxed">{r.desc}</p>
                        </div>
                        {isSelected && (
                          <div className="text-brand-600 self-center">
                            <CheckCircle2 className="w-5 h-5 fill-brand-600 text-white" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-600 flex items-center justify-between gap-2">
                  <span>{t.noAccount}</span>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('register'); setRegisterType(selectedRole); }}
                    className="font-bold text-brand-700 hover:underline"
                  >
                    {t.registerNow}
                  </button>
                </div>
              </div>

              {/* Right: Clean Real Login Form (No Demo Buttons) */}
              <div className="md:col-span-6 bg-slate-50/80 border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-5">
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      {lang === 'ar' ? 'بوابة الدخول' : 'Portal'}
                    </span>
                    <span className="text-xs font-bold text-brand-600 bg-brand-100 px-2.5 py-0.5 rounded-full">
                      {visibleRoles.find(r => r.id === selectedRole)?.title}
                    </span>
                  </div>

                  {loginError && (
                    <div className="mt-3 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold flex items-start gap-2 animate-fade-in">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <span>{loginError}</span>
                    </div>
                  )}

                  <form onSubmit={handleLoginSubmit} className="space-y-4 pt-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">{t.emailOrPhone}</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 flex items-center px-3 pointer-events-none text-slate-400">
                          <Mail className="w-4 h-4" />
                        </div>
                        <input
                          type="email"
                          dir="ltr"
                          required
                          placeholder="name@example.com"
                          value={email}
                          onChange={(e) => { setEmail(e.target.value); if (loginError) setLoginError(''); }}
                          className="w-full text-xs font-medium pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">{t.password}</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 flex items-center px-3 pointer-events-none text-slate-400">
                          <Lock className="w-4 h-4" />
                        </div>
                        <input
                          type="password"
                          dir="ltr"
                          required
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => { setPassword(e.target.value); if (loginError) setLoginError(''); }}
                          className="w-full text-xs font-medium pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="checkbox"
                        id="remember"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded text-brand-600 focus:ring-brand-500 border-slate-300"
                      />
                      <label htmlFor="remember" className="text-xs text-slate-600 font-medium">
                        {t.rememberMe}
                      </label>
                    </div>

                    <button
                      type="submit"
                      className="w-full flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white font-bold py-3 rounded-xl shadow-md transition text-xs"
                    >
                      <span>{t.signIn}</span>
                      {lang === 'ar' ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* ================= MODE 2: CREATE ACCOUNT (WORKER OR STORE) ================= */}
          {authMode === 'register' && (
            <div className="max-w-2xl mx-auto space-y-5">
              <div className="text-center space-y-1">
                <h2 className="text-2xl font-black text-slate-900">{t.registerTitle}</h2>
                <p className="text-xs text-slate-500">{t.registerSubtitle}</p>
              </div>

              {/* Account Type Toggle: Worker vs Store */}
              <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => { setRegisterType('worker'); setRegError(''); }}
                  className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                    registerType === 'worker'
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <User className="w-4 h-4" />
                  <span>{t.registerWorkerTab}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setRegisterType('store'); setRegError(''); }}
                  className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                    registerType === 'store'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Store className="w-4 h-4" />
                  <span>{t.registerStoreTab}</span>
                </button>
              </div>

              {regError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{regError}</span>
                </div>
              )}

              {/* ---------- WORKER REGISTRATION FORM ---------- */}
              {registerType === 'worker' && (
                <form onSubmit={handleRegisterWorkerSubmit} className="space-y-4 bg-slate-50/70 border border-slate-200 rounded-3xl p-6 shadow-sm">
                  {/* Profile Picture Upload */}
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-slate-200 border border-slate-300 overflow-hidden flex items-center justify-center shrink-0">
                      {regPhoto ? (
                        <img src={regPhoto} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-7 h-7 text-slate-400" />
                      )}
                    </div>
                    <div>
                      <label className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer transition">
                        <Camera className="w-3.5 h-3.5 text-brand-600" />
                        <span>{t.uploadPhoto}</span>
                        <input type="file" accept="image/*" onChange={(e) => handlePhotoUpload(e, setRegPhoto)} className="hidden" />
                      </label>
                      <p className="text-[10px] text-slate-400 mt-1">
                        {lang === 'ar' ? 'اختياري — يمكنك إضافتها أو تعديلها لاحقاً' : 'Optional — can be changed anytime in Profile Settings'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">{t.fullName} *</label>
                    <input
                      type="text"
                      required
                      placeholder={lang === 'ar' ? 'مثلاً: محمد العلي' : 'e.g. Mohammad Al-Ali'}
                      value={regFullName}
                      onChange={(e) => setRegFullName(e.target.value)}
                      className="w-full text-xs font-medium px-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">{t.phoneNumber} *</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 flex items-center px-3 pointer-events-none text-slate-400">
                          <Phone className="w-4 h-4" />
                        </div>
                        <input
                          type="tel"
                          dir="ltr"
                          required
                          maxLength={10}
                          placeholder="079XXXXXXX"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          className="w-full text-xs font-mono font-medium pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">{t.emailOrPhone} *</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 flex items-center px-3 pointer-events-none text-slate-400">
                          <Mail className="w-4 h-4" />
                        </div>
                        <input
                          type="email"
                          dir="ltr"
                          required
                          placeholder="name@email.com"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          className="w-full text-xs font-medium pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">{t.cityArea} *</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 flex items-center px-3 pointer-events-none text-slate-400">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        required
                        placeholder={lang === 'ar' ? 'إربد — شارع الجامعة' : 'Irbid — University Street'}
                        value={regCity}
                        onChange={(e) => setRegCity(e.target.value)}
                        className="w-full text-xs font-medium pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>
                  </div>

                  {/* Expanded 24 Skills Selector */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700 block">{t.selectSkills} *</label>
                      <span className="text-[11px] font-bold text-brand-600">
                        {regSelectedSkills.length} {lang === 'ar' ? 'مختارة' : 'selected'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto p-2 bg-white border border-slate-200 rounded-2xl">
                      {SKILLS_CATALOG.map((s) => {
                        const isSelected = regSelectedSkills.includes(s.id);
                        return (
                          <button
                            type="button"
                            key={s.id}
                            onClick={() => toggleSkill(s.id)}
                            className={`text-[11px] font-bold px-3 py-1.5 rounded-full border transition flex items-center gap-1 ${
                              isSelected
                                ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <span>{s[lang]}</span>
                            {isSelected && <span>✓</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">{t.password} *</label>
                    <input
                      type="password"
                      dir="ltr"
                      required
                      minLength={6}
                      placeholder="••••••••"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="w-full text-xs font-medium px-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 rounded-2xl shadow-md transition text-xs"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{t.signUpSubmit}</span>
                  </button>
                </form>
              )}

              {/* ---------- STORE REGISTRATION FORM (PENDING ADMIN CR APPROVAL) ---------- */}
              {registerType === 'store' && (
                <form onSubmit={handleRegisterStoreSubmit} className="space-y-4 bg-amber-50/40 border border-amber-200 rounded-3xl p-6 shadow-sm">
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-[11px] text-amber-900 font-semibold">
                    {lang === 'ar'
                      ? 'ملاحظة مهمة: لا يمكن فتح حساب المتجر إلا بعد مراجعة مدير النظام لرقم التسجيل والتأكد من أن حالة المصلحة «عامله» في سجل غرفة تجارة إربد.'
                      : 'Important: Store accounts require System Administrator verification of your Registration No. against the Irbid Chamber of Commerce registry before you can sign in.'}
                  </div>

                  {/* Store Logo Upload */}
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-white border border-amber-200 overflow-hidden flex items-center justify-center shrink-0">
                      {storeLogo ? (
                        <img src={storeLogo} alt="Logo" className="w-full h-full object-cover" />
                      ) : (
                        <Store className="w-7 h-7 text-amber-500" />
                      )}
                    </div>
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer transition">
                      <Camera className="w-3.5 h-3.5 text-amber-600" />
                      <span>{t.uploadLogo}</span>
                      <input type="file" accept="image/*" onChange={(e) => handlePhotoUpload(e, setStoreLogo)} className="hidden" />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">{t.businessNameLabel} *</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 flex items-center px-3 pointer-events-none text-slate-400">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <input
                          type="text"
                          required
                          placeholder={lang === 'ar' ? 'مثلاً: مقهى السعادة' : 'e.g. Al-Saada Café'}
                          value={storeName}
                          onChange={(e) => setStoreName(e.target.value)}
                          className="w-full text-xs font-medium pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">{t.ownerNameLabel} *</label>
                      <input
                        type="text"
                        required
                        placeholder={lang === 'ar' ? 'اسم المالك الكامل' : 'Owner Full Name'}
                        value={storeOwner}
                        onChange={(e) => setStoreOwner(e.target.value)}
                        className="w-full text-xs font-medium px-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">{t.crNumberLabel} *</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 flex items-center px-3 pointer-events-none text-slate-400">
                          <FileBadge className="w-4 h-4" />
                        </div>
                        <input
                          type="text"
                          dir="ltr"
                          required
                          placeholder={lang === 'ar' ? 'مثلاً: 2712' : 'e.g. 2712'}
                          value={storeRegNo}
                          onChange={(e) => setStoreRegNo(e.target.value)}
                          className="w-full text-xs font-mono font-medium pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">{t.businessTypeLabel} *</label>
                      <input
                        type="text"
                        required
                        placeholder={lang === 'ar' ? 'مقهى / مطعم / سوبرماركت...' : 'Café / Restaurant / Retail'}
                        value={storeType}
                        onChange={(e) => setStoreType(e.target.value)}
                        className="w-full text-xs font-medium px-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">{t.phoneNumber} *</label>
                      <input
                        type="tel"
                        dir="ltr"
                        required
                        maxLength={10}
                        placeholder="078XXXXXXX"
                        value={storePhone}
                        onChange={(e) => setStorePhone(e.target.value)}
                        className="w-full text-xs font-mono font-medium px-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">{t.emailOrPhone} *</label>
                      <input
                        type="email"
                        dir="ltr"
                        required
                        placeholder="store@business.jo"
                        value={storeEmail}
                        onChange={(e) => setStoreEmail(e.target.value)}
                        className="w-full text-xs font-medium px-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">{t.storeAddressLabel} *</label>
                    <input
                      type="text"
                      required
                      placeholder={lang === 'ar' ? 'إربد — شارع الجامعة، بجانب البوابة الرئيسية' : 'Irbid — University St, near Main Gate'}
                      value={storeAddress}
                      onChange={(e) => setStoreAddress(e.target.value)}
                      className="w-full text-xs font-medium px-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">{t.password} *</label>
                    <input
                      type="password"
                      dir="ltr"
                      required
                      minLength={6}
                      placeholder="••••••••"
                      value={storePassword}
                      onChange={(e) => setStorePassword(e.target.value)}
                      className="w-full text-xs font-medium px-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700 text-white font-bold py-3.5 rounded-2xl shadow-md transition text-xs"
                  >
                    <Store className="w-4 h-4" />
                    <span>{t.signUpStoreSubmit}</span>
                  </button>
                </form>
              )}

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className="text-xs font-semibold text-brand-600 hover:underline"
                >
                  {t.haveAccount} {t.signInNow}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="max-w-4xl w-full mx-auto text-center text-xs text-slate-400 pt-6">
        <p>
          {lang === 'ar'
            ? 'مشروع تخرج: شغلني — منصة العمل الجزئي والورديات الفورية (إربد، الأردن)'
            : 'Graduation Project: Shaghilni — On-Demand Shift Work Platform (Irbid, Jordan)'}
        </p>
      </div>
    </div>
  );
}
