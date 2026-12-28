import React, { useState } from 'react';
import { X, Camera, User, Store, Plus, CheckCircle2, AlertCircle } from 'lucide-react';
import { translations, SKILLS_CATALOG, getSkillLabel } from '../data/mockData';

function compressImage(file, maxDim = 220) {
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
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function ProfileSettingsModal({
  lang,
  currentUser,
  onSaveProfile,
  onClose
}) {
  const t = translations[lang];
  const isStore = currentUser?.role === 'store';
  const getText = (val) => (typeof val === 'object' && val !== null ? (val[lang] || val.ar || val.en || '') : (val ?? ''));

  const [name, setName] = useState(
    isStore ? getText(currentUser?.businessName || currentUser?.name) : getText(currentUser?.rawName || currentUser?.name)
  );
  const [ownerName, setOwnerName] = useState(getText(currentUser?.ownerName || ''));
  const [businessType, setBusinessType] = useState(currentUser?.businessType || '');
  const [roleTitle, setRoleTitle] = useState(getText(currentUser?.roleTitle || ''));
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [city, setCity] = useState(
    isStore ? getText(currentUser?.address || currentUser?.city) : getText(currentUser?.city)
  );
  const [avatar, setAvatar] = useState(currentUser?.avatar || '');
  const [skills, setSkills] = useState(
    Array.isArray(isStore ? currentUser?.preferredSkills : currentUser?.skills)
      ? (isStore ? currentUser.preferredSkills : currentUser.skills)
      : []
  );
  const [customSkill, setCustomSkill] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');

  const toggleSkill = (id) => {
    setSkills(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]);
  };

  const handleAddCustomSkill = () => {
    const trimmed = customSkill.trim();
    if (!trimmed) return;
    if (!skills.includes(trimmed)) {
      setSkills(prev => [...prev, trimmed]);
    }
    setCustomSkill('');
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImage(file);
      setAvatar(dataUrl);
    } catch {
      setError(lang === 'ar' ? 'تعذّر رفع الصورة' : 'Failed to process image');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const cleanPhone = phone.replace(/[\s\-()]+/g, '');
    if (!/^07\d{8}$/.test(cleanPhone)) {
      setError(
        lang === 'ar'
          ? 'يجب أن يكون رقم الهاتف رقماً أردنياً صحيحاً يبدأ بـ 07 ويتكون من 10 أرقام.'
          : 'Phone number must be a valid 10-digit Jordanian mobile starting with 07.'
      );
      return;
    }

    const updates = {
      phone: cleanPhone,
      avatar,
      ...(newPassword.trim().length >= 6 ? { password: newPassword.trim() } : {})
    };

    if (isStore) {
      updates.name = { ar: name.trim(), en: name.trim() };
      updates.businessName = { ar: name.trim(), en: name.trim() };
      updates.ownerName = { ar: ownerName.trim(), en: ownerName.trim() };
      updates.businessType = businessType.trim();
      updates.city = city.trim();
      updates.address = { ar: city.trim(), en: city.trim() };
      updates.preferredSkills = skills;
    } else {
      updates.name = { ar: name.trim(), en: name.trim() };
      updates.roleTitle = { ar: roleTitle.trim() || 'باحث عن عمل', en: roleTitle.trim() || 'Job Seeker' };
      updates.city = { ar: city.trim(), en: city.trim() };
      updates.skills = skills;
    }

    onSaveProfile(currentUser.email, updates);
    onClose();
  };

  const customOnlySkills = skills.filter(id => !SKILLS_CATALOG.some(s => s.id === id));

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl border border-slate-200 my-auto max-h-[90vh] overflow-y-auto animate-fade-in"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 className="text-base font-bold text-slate-900">{t.profileSettingsTitle}</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Photo / Logo Upload */}
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
            {avatar ? (
              <img src={avatar} alt="Profile" className="w-full h-full object-cover" />
            ) : isStore ? (
              <Store className="w-7 h-7 text-amber-500" />
            ) : (
              <User className="w-7 h-7 text-slate-400" />
            )}
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer transition">
            <Camera className="w-4 h-4 text-brand-600" />
            <span>{isStore ? t.uploadLogo : t.uploadPhoto}</span>
            <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
          </label>
        </div>

        {/* Name */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 block">
              {isStore ? t.businessNameLabel : t.fullName} *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full text-xs font-medium px-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 block">{t.phoneNumber} *</label>
            <input
              type="tel"
              dir="ltr"
              required
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full text-xs font-mono font-medium px-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </div>

        {isStore ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">{t.ownerNameLabel}</label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full text-xs font-medium px-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">{t.businessTypeLabel}</label>
              <input
                type="text"
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                className="w-full text-xs font-medium px-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 block">{t.bioLabel}</label>
            <input
              type="text"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder={lang === 'ar' ? 'مثلاً: طالب جامعي ومهتم بالضيافة والكمبيوتر' : 'e.g. University student, hospitality & tech'}
              className="w-full text-xs font-medium px-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        )}

        {/* Place of Residence / Address */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700 block">
            {isStore ? t.storeAddressLabel : t.cityArea} *
          </label>
          <input
            type="text"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full text-xs font-medium px-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        {/* Skills Selector (All 24 Skills + Custom Skill Adder!) */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 block">
            {isStore
              ? (lang === 'ar' ? 'المهارات التي يحتاجها متجرك عادةً' : 'Common Skills Your Store Hires')
              : t.selectSkills}
          </label>
          <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-2xl">
            {SKILLS_CATALOG.map(s => {
              const active = skills.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleSkill(s.id)}
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full border transition ${
                    active
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {s[lang]} {active ? '✓' : ''}
                </button>
              );
            })}
            {customOnlySkills.map(cs => (
              <button
                key={cs}
                type="button"
                onClick={() => toggleSkill(cs)}
                className="text-[11px] font-bold px-2.5 py-1 rounded-full border bg-emerald-600 text-white border-emerald-600"
              >
                {getSkillLabel(cs, lang)} ✕
              </button>
            ))}
          </div>

          {/* Add Custom Skill Input */}
          <div className="flex gap-2">
            <input
              type="text"
              value={customSkill}
              onChange={(e) => setCustomSkill(e.target.value)}
              placeholder={t.addCustomSkill}
              className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="button"
              onClick={handleAddCustomSkill}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.addSkillBtn}</span>
            </button>
          </div>
        </div>

        {/* Optional Password Change */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700 block">{t.newPasswordOptional}</label>
          <input
            type="password"
            dir="ltr"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full text-xs px-3 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div className="flex items-center gap-2 pt-2">
          <button
            type="submit"
            className="flex-1 flex items-center justify-center gap-1.5 bg-brand-600 hover:bg-brand-700 text-white font-bold py-2.5 rounded-xl text-xs shadow-md transition"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{t.saveChanges}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            {t.cancel}
          </button>
        </div>
      </form>
    </div>
  );
}
