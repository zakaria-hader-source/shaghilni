import React, { useState } from 'react';
import { 
  Briefcase, User, Store, Shield, ArrowRight, ArrowLeft, 
  Globe, Lock, Mail, Phone, MapPin, CheckCircle2, UserPlus, Sparkles, KeyRound, AlertCircle
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { translations, officialAccounts } from '../data/mockData';

export default function LoginScreen({ accounts = [], onLogin, onRegisterAccount, lang, setLang }) {
  const t = translations[lang];

  // Auth Mode: 'login' | 'register'
  const [authMode, setAuthMode] = useState('login');

  // Selected role tab: 'worker' | 'store' | 'admin'
  const [selectedRole, setSelectedRole] = useState('worker');

  // Login form state
  const [email, setEmail] = useState(officialAccounts.worker.email);
  const [password, setPassword] = useState(officialAccounts.worker.password);
  const [rememberMe, setRememberMe] = useState(true);
  const [loginError, setLoginError] = useState('');

  // Worker Registration form state
  const [regFullName, setRegFullName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regCity, setRegCity] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regSelectedSkills, setRegSelectedSkills] = useState(['computer', 'coding']);

  // Available skill chips for registration
  const availableSkills = [
    { id: 'computer', label: t.computer },
    { id: 'coding', label: t.coding },
    { id: 'librarian', label: t.librarian },
    { id: 'baker', label: t.baker },
    { id: 'gas_station', label: t.gas_station },
    { id: 'waiter', label: t.waiter },
    { id: 'barista', label: t.barista },
    { id: 'cashier', label: t.cashier },
    { id: 'retail', label: t.retail },
    { id: 'events', label: t.events },
    { id: 'kitchen', label: t.kitchen }
  ];

  const toggleSkill = (skillId) => {
    if (regSelectedSkills.includes(skillId)) {
      setRegSelectedSkills(regSelectedSkills.filter(s => s !== skillId));
    } else {
      setRegSelectedSkills([...regSelectedSkills, skillId]);
    }
  };

  // When clicking a role card, pre-fill the primary account for that role
  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    setLoginError('');
    const acc = officialAccounts[role];
    if (acc) {
      setEmail(acc.email);
      setPassword(acc.password);
    }
  };

  // Authenticate against all real accounts (workers, verified stores, pending CR stores, admin)
  const attemptLogin = (inputEmail, inputPassword) => {
    setLoginError('');
    const normalizedEmail = (inputEmail || '').trim().toLowerCase();
    const matched = accounts.find(a => a.email.toLowerCase() === normalizedEmail);

    if (!matched || matched.password !== inputPassword) {
      setLoginError(
        lang === 'ar'
          ? "الإيميل أو كلمة السر غلط! تأكد من ملف shaghilni_accounts.txt على سطح المكتب."
          : "Invalid email or password. Check shaghilni_accounts.txt on your Desktop."
      );
      return;
    }

    if (matched.role === 'store' && matched.verificationStatus === 'pending') {
      setLoginError(
        lang === 'ar'
          ? "هاد المحل لسا بطابور توثيق السجل التجاري عند المشرف! فوت بحساب المشرف واضغط (وافق ووثّق السجل) أول."
          : "This store is still in the Admin CR Verification Queue. Sign in as Admin and click Approve CR first."
      );
      return;
    }

    if (matched.role === 'store' && matched.verificationStatus === 'rejected') {
      setLoginError(
        lang === 'ar'
          ? "للأسف انرفض طلب توثيق هاد المحل من الإدارة."
          : "This store's CR verification request was rejected by Admin."
      );
      return;
    }

    onLogin(matched);
  };

  // Submit standard login
  const handleLoginSubmit = (e) => {
    e.preventDefault();
    attemptLogin(email, password);
  };

  // Submit new worker registration
  const handleRegisterSubmit = (e) => {
    e.preventDefault();

    if (!regFullName.trim()) {
      alert(lang === 'ar' ? "اكتب اسمك الكامل لو سمحت" : "Please enter your full name");
      return;
    }

    const newWorkerAccount = {
      id: `W-${Date.now().toString().slice(-4)}`,
      role: 'worker',
      isNewUser: true,
      name: { ar: regFullName.trim(), en: regFullName.trim() },
      roleTitle: { ar: "عضو جديد — بدور ع شغل", en: "New Member — Looking for Work" },
      phone: regPhone.trim() || "0790000000",
      email: regEmail.trim() || `worker.${Date.now().toString().slice(-3)}@shaghilni.jo`,
      password: regPassword || "WorkerPass2026!",
      city: { ar: regCity.trim() || "إربد — شارع الجامعة", en: regCity.trim() || "Irbid — University St" },
      skills: regSelectedSkills,
      rating: 5.0,
      reviewsCount: 0,
      completedShifts: 0,
      weeklyEarned: 0,
      avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80",
      badges: [
        { title: { ar: "عضو جديد موثّق 🌟", en: "Verified New Member 🌟" } },
        { title: { ar: "جاهز للشغل دغري 🚀", en: "Immediate Availability 🚀" } }
      ]
    };

    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 }
    });

    if (onRegisterAccount) {
      onRegisterAccount(newWorkerAccount);
    } else {
      onLogin(newWorkerAccount);
    }
  };

  const roles = [
    {
      id: 'worker',
      title: t.roleWorker,
      desc: t.roleWorkerDesc,
      icon: User,
      color: 'from-blue-600 to-indigo-600',
      sampleEmail: "worker@shaghilni.jo"
    },
    {
      id: 'store',
      title: t.roleStore,
      desc: t.roleStoreDesc,
      icon: Store,
      color: 'from-amber-500 to-orange-600',
      sampleEmail: "store@shaghilni.jo"
    },
    {
      id: 'admin',
      title: t.roleAdmin,
      desc: t.roleAdminDesc,
      icon: Shield,
      color: 'from-slate-800 to-slate-900',
      sampleEmail: "admin@shaghilni.jo"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-slate-50 to-brand-50/40 flex flex-col justify-between py-8 px-4 relative selection:bg-brand-500 selection:text-white">
      
      {/* Top Navbar */}
      <div className="max-w-4xl w-full mx-auto flex items-center justify-between pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-brand-700 to-brand-500 text-white flex items-center justify-center shadow-md shadow-brand-500/20">
            <Briefcase className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900">{t.appName}</h1>
            <p className="text-xs text-slate-500">{t.tagline}</p>
          </div>
        </div>

        <button
          onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
          className="flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-sm transition"
        >
          <Globe className="w-4 h-4 text-brand-600" />
          <span>{lang === 'ar' ? 'English' : 'عربي'}</span>
        </button>
      </div>

      {/* Main Container */}
      <div className="max-w-4xl w-full mx-auto bg-white border border-slate-200/80 rounded-3xl shadow-xl overflow-hidden">
        
        {/* Auth Mode Toggle Bar (Login vs Register) */}
        <div className="flex border-b border-slate-200 bg-slate-50/60 p-2 gap-2">
          <button
            onClick={() => setAuthMode('login')}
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
            onClick={() => {
              setAuthMode('register');
              setSelectedRole('worker');
            }}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
              authMode === 'register'
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <UserPlus className="w-4 h-4 text-emerald-600" />
            <span>{t.registerTab} ({t.roleWorker})</span>
          </button>
        </div>

        <div className="p-6 sm:p-8">
          
          {/* ================= MODE 1: SIGN IN ================= */}
          {authMode === 'login' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              
              {/* Left: Role Selection (3 options) */}
              <div className="md:col-span-7 space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">{t.loginTitle}</h2>
                  <p className="text-xs text-slate-500 mt-1">{t.loginSubtitle}</p>
                </div>

                <div className="space-y-3 pt-1">
                  {roles.map((r) => {
                    const Icon = r.icon;
                    const isSelected = selectedRole === r.id;
                    return (
                      <div
                        key={r.id}
                        onClick={() => handleRoleSelect(r.id)}
                        className={`cursor-pointer p-3.5 rounded-2xl border-2 transition-all flex items-start gap-3.5 ${
                          isSelected
                            ? 'border-brand-600 bg-brand-50/50 shadow-md ring-2 ring-brand-500/10'
                            : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
                        }`}
                      >
                        <div className={`w-11 h-11 rounded-xl bg-gradient-to-tr ${r.color} text-white flex items-center justify-center shrink-0 shadow-sm`}>
                          <Icon className="w-5 h-5" />
                        </div>

                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <h3 className="text-sm font-bold text-slate-900">{r.title}</h3>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                              {r.sampleEmail}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{r.desc}</p>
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

                {/* Helpful note pointing to desktop file */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl text-[11px] text-slate-600 flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-brand-600 shrink-0" />
                  <span>
                    {lang === 'ar' 
                      ? "كل حسابات العمال والمحلات (وكمان المحلات اللي بطابور التوثيق) موجودة بملف shaghilni_accounts.txt على سطح المكتب — اكتب أي إيميل وباسورد منهم وفوت دغري."
                      : "All worker, store, and pending CR queue accounts are saved in shaghilni_accounts.txt on your Desktop — sign in with any of them!"}
                  </span>
                </div>
              </div>

              {/* Right: Login Credentials */}
              <div className="md:col-span-5 bg-slate-50/80 border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-5">
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      {lang === 'ar' ? "بوابة الدخول" : "Portal"}
                    </span>
                    <span className="text-xs font-bold text-brand-600 bg-brand-100 px-2.5 py-0.5 rounded-full">
                      {roles.find(r => r.id === selectedRole)?.title}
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
                        <div className="absolute inset-y-0 left-0 rtl:left-auto rtl:right-0 flex items-center px-3 pointer-events-none text-slate-400">
                          <Mail className="w-4 h-4" />
                        </div>
                        <input
                          type="text"
                          dir="ltr"
                          required
                          value={email}
                          onChange={(e) => { setEmail(e.target.value); if (loginError) setLoginError(''); }}
                          className="w-full text-xs font-medium pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-bold text-slate-700">{t.password}</label>
                        <a href="#forgot" onClick={(e) => e.preventDefault()} className="text-[11px] text-brand-600 hover:underline font-semibold">
                          {t.forgotPassword}
                        </a>
                      </div>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 rtl:left-auto rtl:right-0 flex items-center px-3 pointer-events-none text-slate-400">
                          <Lock className="w-4 h-4" />
                        </div>
                        <input
                          type="text"
                          dir="ltr"
                          required
                          value={password}
                          onChange={(e) => { setPassword(e.target.value); if (loginError) setLoginError(''); }}
                          className="w-full text-xs font-medium pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 font-mono"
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

                <div className="pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => attemptLogin(email, password)}
                    className="w-full flex items-center justify-center gap-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold py-2.5 rounded-xl text-xs shadow-sm transition"
                  >
                    <span>⚡ {t.quickDemoLogin}</span>
                  </button>
                  <p className="text-[10px] text-slate-400 text-center mt-2">
                    {lang === 'ar' ? "دخول فوري بالحساب المكتوب فوق" : "Instant sign-in with the credentials above"}
                  </p>
                </div>

              </div>

            </div>
          )}

          {/* ================= MODE 2: REGISTER (LOOKING FOR WORK) ================= */}
          {authMode === 'register' && (
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="text-center space-y-1">
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full uppercase tracking-wider">
                  {lang === 'ar' ? "حساب جديد — بدور ع شغل" : "New Account — Looking for Work"}
                </span>
                <h2 className="text-2xl font-black text-slate-900">{t.registerTitle}</h2>
                <p className="text-xs text-slate-500">{t.registerSubtitle}</p>
              </div>

              <form onSubmit={handleRegisterSubmit} className="space-y-4 bg-slate-50/70 border border-slate-200 rounded-3xl p-6 shadow-sm">
                
                {/* 1. Full Name */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">{t.fullName} *</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 rtl:left-auto rtl:right-0 flex items-center px-3 pointer-events-none text-slate-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      placeholder={lang === 'ar' ? "مثلاً: زيد المحاسنة" : "e.g. Zaid Al-Mahasneh"}
                      value={regFullName}
                      onChange={(e) => setRegFullName(e.target.value)}
                      className="w-full text-xs font-medium pl-9 rtl:pl-3 rtl:pr-9 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                {/* 2. Phone & Email Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">{t.phoneNumber} *</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 rtl:left-auto rtl:right-0 flex items-center px-3 pointer-events-none text-slate-400">
                        <Phone className="w-4 h-4" />
                      </div>
                      <input
                        type="tel"
                        required
                        placeholder="079XXXXXXX"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        className="w-full text-xs font-medium pl-9 rtl:pl-3 rtl:pr-9 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">{t.emailOrPhone} *</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 rtl:left-auto rtl:right-0 flex items-center px-3 pointer-events-none text-slate-400">
                        <Mail className="w-4 h-4" />
                      </div>
                      <input
                        type="email"
                        required
                        placeholder="name@email.com"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="w-full text-xs font-medium pl-9 rtl:pl-3 rtl:pr-9 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. City & Area */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">{t.cityArea} *</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 rtl:left-auto rtl:right-0 flex items-center px-3 pointer-events-none text-slate-400">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      placeholder={lang === 'ar' ? "إربد — شارع الجامعة / الحي الشرقي" : "Irbid — University Street / Eastern District"}
                      value={regCity}
                      onChange={(e) => setRegCity(e.target.value)}
                      className="w-full text-xs font-medium pl-9 rtl:pl-3 rtl:pr-9 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                {/* 4. Skills Selector */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 block">{t.selectSkills}</label>
                    <span className="text-[10px] text-slate-400 font-medium">
                      {lang === 'ar' ? "اختار مجالات شغلك" : "Select fields you work in"}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {availableSkills.map((s) => {
                      const isSelected = regSelectedSkills.includes(s.id);
                      return (
                        <button
                          type="button"
                          key={s.id}
                          onClick={() => toggleSkill(s.id)}
                          className={`text-xs font-bold px-3 py-1.5 rounded-full border transition flex items-center gap-1.5 ${
                            isSelected
                              ? 'bg-brand-600 text-white border-brand-600 shadow-sm ring-2 ring-brand-500/20'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <span>{s.label}</span>
                          {isSelected && <span className="text-[10px]">✓</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 5. Password */}
                <div className="space-y-1 pt-1">
                  <label className="text-xs font-bold text-slate-700 block">{t.password} *</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 rtl:left-auto rtl:right-0 flex items-center px-3 pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="w-full text-xs font-medium pl-9 rtl:pl-3 rtl:pr-9 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 rounded-2xl shadow-md transition text-xs pt-3 mt-4"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{t.signUpSubmit}</span>
                </button>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => setAuthMode('login')}
                    className="text-xs font-semibold text-brand-600 hover:underline"
                  >
                    {t.haveAccount} {t.signInNow}
                  </button>
                </div>

              </form>
            </div>
          )}

        </div>

      </div>

      {/* Footer info */}
      <div className="max-w-4xl w-full mx-auto text-center text-xs text-slate-400 pt-6">
        <p>
          {lang === 'ar' ? "مشروع تخرج: شغلني — منصة الشغل الجزئي عالطلب (إربد وعمّان)" : "Graduation Project: Shaghilni — On-Demand Shift Work Platform"}
        </p>
      </div>

    </div>
  );
}
