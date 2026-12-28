import React, { useState, useRef, useEffect } from 'react';
import {
  Briefcase, User, Store, Shield, LogOut, Settings, Sun, Moon, Check,
  ChevronDown, Cloud, RefreshCw
} from 'lucide-react';
import { translations } from '../data/mockData';

export default function Header({
  role,
  lang,
  setLang,
  currentUser,
  onLogout,
  theme,
  setTheme,
  cloudStatus = 'connected',
  onManualSync
}) {
  const t = translations[lang];
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const roleConfig = {
    worker: { title: t.roleWorker, icon: User },
    store: { title: t.roleStore, icon: Store },
    admin: { title: t.roleAdmin, icon: Shield }
  };

  const currentRoleInfo = roleConfig[role] || roleConfig.worker;
  const RoleIcon = currentRoleInfo.icon;

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-rose-600 to-brand-700 text-white flex items-center justify-center shadow-md">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white font-sans">
              {t.appName}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
              {t.tagline}
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Live Cloud Sync Indicator */}
          <button
            type="button"
            onClick={onManualSync}
            title={lang === 'ar' ? 'تحديث البيانات من السحابة' : 'Sync now from cloud'}
            className={`hidden sm:flex items-center gap-1.5 text-[11px] font-bold px-3 py-2 rounded-xl border transition ${
              cloudStatus === 'connected'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                : cloudStatus === 'syncing'
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            {cloudStatus === 'syncing' ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Cloud className="w-3.5 h-3.5" />
            )}
            <span>
              {cloudStatus === 'connected'
                ? t.cloudConnected
                : cloudStatus === 'syncing'
                ? t.cloudSyncing
                : t.cloudOffline}
            </span>
          </button>

          {/* Active User Badge */}
          {currentUser && (
            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700">
              <div className="w-7 h-7 rounded-xl bg-brand-600 text-white flex items-center justify-center text-xs font-bold overflow-hidden">
                {currentUser.avatar ? (
                  <img src={currentUser.avatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  <RoleIcon className="w-3.5 h-3.5" />
                )}
              </div>
              <div className="text-start">
                <span className="text-xs font-bold text-slate-900 dark:text-white block leading-tight max-w-[140px] truncate">
                  {currentUser.name}
                </span>
                <span className="text-[10px] font-semibold text-brand-600 dark:text-brand-400 block">
                  {currentRoleInfo.title}
                </span>
              </div>
            </div>
          )}

          {/* Settings Gear Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className={`p-2.5 rounded-2xl border transition-all flex items-center gap-1 ${
                dropdownOpen
                  ? 'bg-brand-50 border-brand-300 text-brand-600 dark:bg-slate-800 dark:border-slate-600'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50'
              }`}
              title={t.settings}
            >
              <Settings className={`w-5 h-5 transition-transform duration-300 ${dropdownOpen ? 'rotate-90 text-brand-600' : ''}`} />
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 rtl:right-auto rtl:left-0 mt-2 w-64 bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 py-3 px-2 z-50 animate-fade-in text-xs space-y-2">
                <div className="px-3 py-2 bg-slate-50 dark:bg-slate-700/50 rounded-2xl">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">
                    {t.loggedInAs}
                  </span>
                  <p className="font-bold text-slate-900 dark:text-white truncate mt-0.5" dir="ltr">
                    {currentUser?.email || currentUser?.name}
                  </p>
                  <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300">
                    {currentRoleInfo.title}
                  </span>
                </div>

                {/* Language Switcher */}
                <div className="px-2 pt-1">
                  <span className="text-[11px] font-bold text-slate-400 block mb-1.5 px-1">
                    {t.changeLanguage}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-700/60 p-1 rounded-xl">
                    <button
                      onClick={() => setLang('ar')}
                      className={`py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 ${
                        lang === 'ar' ? 'bg-white dark:bg-slate-800 text-brand-600 shadow-sm' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <span>العربية</span>
                      {lang === 'ar' && <Check className="w-3 h-3 text-brand-600" />}
                    </button>
                    <button
                      onClick={() => setLang('en')}
                      className={`py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 ${
                        lang === 'en' ? 'bg-white dark:bg-slate-800 text-brand-600 shadow-sm' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <span>English</span>
                      {lang === 'en' && <Check className="w-3 h-3 text-brand-600" />}
                    </button>
                  </div>
                </div>

                {/* Theme Switcher */}
                <div className="px-2 pt-1">
                  <span className="text-[11px] font-bold text-slate-400 block mb-1.5 px-1">
                    {t.changeTheme}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-700/60 p-1 rounded-xl">
                    <button
                      onClick={() => setTheme('light')}
                      className={`py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                        theme === 'light' ? 'bg-white dark:bg-slate-800 text-amber-600 shadow-sm' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'نهاري' : 'Light'}</span>
                    </button>
                    <button
                      onClick={() => setTheme('dark')}
                      className={`py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                        theme === 'dark' ? 'bg-white dark:bg-slate-800 text-indigo-400 shadow-sm' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Moon className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'ليلي' : 'Dark'}</span>
                    </button>
                  </div>
                </div>

                <div className="border-t border-slate-200 dark:border-slate-700 my-1"></div>

                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-bold transition"
                >
                  <span className="flex items-center gap-2">
                    <LogOut className="w-4 h-4" />
                    <span>{t.logout}</span>
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
