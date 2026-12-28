// ============================================================================
// شغلني (Shaghilni) — Production Data Catalog, Saudi Arabic Translations,
// Expanded 24 Skills, Irbid Real Workplace Gallery & Contract Template
// (Zero fake accounts, zero demo jobs, zero demo reports)
// ============================================================================

export const ADMIN_ACCOUNT = {
  id: "ADM-01",
  email: "zakariahader278@gmail.com",
  password: "Zakariagamer@12",
  role: "admin",
  name: { ar: "زكريا حيدر — مدير النظام", en: "Zakaria Hader — System Admin" },
  roleTitle: { ar: "مدير النظام العام", en: "System Administrator" },
  phone: "0790000000",
  city: { ar: "إربد — الأردن", en: "Irbid — Jordan" },
  avatar: "",
  verified: true,
  verificationStatus: "approved",
  level: "Super Administrator"
};

// Expanded 24 Real-World Skills used across:
// (1) Worker Registration, (2) Store Worker Ordering, (3) Profile Settings
export const SKILLS_CATALOG = [
  { id: 'waiter', ar: "نادل / سفرجي", en: "Waiter / Server" },
  { id: 'barista', ar: "باريستا وتحضير قهوة", en: "Barista & Coffee" },
  { id: 'cashier', ar: "كاشير ونقاط بيع POS", en: "Cashier & POS" },
  { id: 'baker', ar: "خبّاز ومعجنات", en: "Baker & Pastry" },
  { id: 'kitchen', ar: "مساعد مطبخ وشيف", en: "Kitchen Helper & Cook" },
  { id: 'retail', ar: "بائع ومبيعات تجزئة", en: "Retail Sales" },
  { id: 'computer', ar: "كمبيوتر وإدخال بيانات", en: "Computer & Data Entry" },
  { id: 'coding', ar: "برمجة وتطوير ويب", en: "Coding & Web Dev" },
  { id: 'graphic_design', ar: "تصميم جرافيك", en: "Graphic Design" },
  { id: 'social_media', ar: "سوشيال ميديا وتصوير", en: "Social Media & Photo" },
  { id: 'delivery', ar: "توصيل طلبات", en: "Delivery Driver" },
  { id: 'warehouse', ar: "مستودعات وجرد مخزون", en: "Warehouse & Inventory" },
  { id: 'reception', ar: "استقبال وخدمة عملاء", en: "Reception & Customer Care" },
  { id: 'accounting', ar: "محاسبة وفواتير", en: "Accounting & Bookkeeping" },
  { id: 'librarian', ar: "أمين مكتبة وأرشفة", en: "Librarian & Archiving" },
  { id: 'events', ar: "تنظيم فعاليات ومناسبات", en: "Event Organizing" },
  { id: 'gas_station', ar: "عامل محطة وقود", en: "Gas Station Attendant" },
  { id: 'security', ar: "أمن وحراسة", en: "Security Guard" },
  { id: 'cleaning', ar: "نظافة وتعقيم", en: "Cleaning & Housekeeping" },
  { id: 'pharmacy_assist', ar: "مساعد صيدلي", en: "Pharmacy Assistant" },
  { id: 'tutoring', ar: "تدريس خصوصي ومساعدة أكاديمية", en: "Tutoring & Academic Help" },
  { id: 'tailoring', ar: "خياطة وتفصيل", en: "Tailoring & Alterations" },
  { id: 'electrician', ar: "صيانة وكهرباء عامة", en: "Maintenance & Electrical" },
  { id: 'car_wash', ar: "غسيل وتلميع سيارات", en: "Car Wash & Detailing" }
];

export function getSkillLabel(skillId, lang = 'ar') {
  const found = SKILLS_CATALOG.find(s => s.id === skillId);
  if (found) return found[lang] || found.ar;
  return skillId;
}

// Real Photographs from Irbid & Jordan Markets / Workplaces (bundled locally in public/images/irbid/)
export const IRBID_WORK_GALLERY = [
  {
    id: "irbid-1",
    src: "./images/irbid/irbid-clock-square.jpg",
    title: { ar: "دوار الساعة والمحلات وسط إربد", en: "Clock Square & Local Shops, Downtown Irbid" },
    caption: { ar: "قلب الحركة التجارية والمخابز والمقاهي في إربد", en: "Heart of downtown Irbid's bakeries, cafés, and local commerce" },
    tag: { ar: "وسط البلد — إربد", en: "Downtown Irbid" }
  },
  {
    id: "irbid-2",
    src: "./images/irbid/irbid-old-street.jpg",
    title: { ar: "شارع البارحة والمحلات التجارية — إربد", en: "Al-Barha Commercial Street, Irbid" },
    caption: { ar: "محلات تجارية يومية تحتاج موظفين مرنين وقت الذروة", en: "Everyday local businesses relying on flexible shift staff" },
    tag: { ar: "البارحة — إربد", en: "Al-Barha, Irbid" }
  },
  {
    id: "irbid-3",
    src: "./images/irbid/jordan-local-market.jpg",
    title: { ar: "سوق شارع الهاشمي — تجارة ومبيعات", en: "Al-Hashemi Street Market & Retail" },
    caption: { ar: "شباب وشابات يشتغلون بالمبيعات والأسواق المحلية", en: "Local retail workers serving daily shoppers in Jordan" },
    tag: { ar: "المبيعات والأسواق", en: "Retail & Markets" }
  },
  {
    id: "irbid-4",
    src: "./images/irbid/jordan-market-vendors.jpg",
    title: { ar: "العاملين في الأسواق الشعبية الأردنية", en: "Shopkeepers in Traditional Jordanian Markets" },
    caption: { ar: "أصحاب المحلات والعاملين يد بيد لخدمة الزباين", en: "Store owners and staff working hand-in-hand" },
    tag: { ar: "الأسواق المحلية", en: "Local Souq" }
  },
  {
    id: "irbid-5",
    src: "./images/irbid/jordan-shop-work.jpg",
    title: { ar: "ورش الصيانة والخدمات الفنية", en: "Technical & Maintenance Workshops" },
    caption: { ar: "فرص عمل مرنة لأصحاب المهارات الفنية والحرفية", en: "Flexible opportunities for technical and maintenance skills" },
    tag: { ar: "الصيانة والحرف", en: "Technical Trades" }
  }
];

export function buildDefaultContractTemplate({
  lang = 'ar',
  storeName = '',
  crNo = '',
  workerName = '',
  jobTitle = '',
  salary = '',
  hoursPerWeek = '24',
  startDate = ''
}) {
  if (lang === 'en') {
    return `PERMANENT EMPLOYMENT CONTRACT — SHAGHILNI PLATFORM

Date: ${new Date().toLocaleDateString()}

1. FIRST PARTY (Employer / Store):
   Business Name: ${storeName || '[Store Name]'}
   Commercial Registration (CR No.): ${crNo || '[CR Number]'}

2. SECOND PARTY (Employee):
   Full Name: ${workerName || '[Employee Name]'}

3. POSITION & SCHEDULE:
   - Job Title: ${jobTitle || '[Job Title]'}
   - Agreed Start Date: ${startDate || '[Start Date]'}
   - Weekly Working Hours: ${hoursPerWeek || '24'} hours/week (schedule mutually agreed)

4. COMPENSATION:
   - Monthly Salary: ${salary || '[Amount]'} JOD paid at the end of each working month.

5. PROBATION & TERMS:
   - Probation period of 30 days in accordance with Jordanian Labor Law.
   - Either party must provide at least 14 days written notice prior to termination.
   - Both parties commit to mutual respect, punctuality, and workplace safety.

Digital Verification: Issued electronically via Shaghilni Platform.`;
  }

  return `عقد عمل دائم — منصة شغلني

التاريخ: ${new Date().toLocaleDateString('ar-SA')}

أولاً: الطرف الأول (صاحب العمل / المنشأة):
- اسم المنشأة: ${storeName || '[اسم المحل]'}
- رقم السجل التجاري: ${crNo || '[رقم السجل التجاري]'}

ثانياً: الطرف الثاني (الموظف):
- الاسم الكامل: ${workerName || '[اسم الموظف]'}

ثالثاً: المسمى الوظيفي وساعات الدوام:
- المسمى الوظيفي: ${jobTitle || '[المسمى الوظيفي]'}
- تاريخ المباشرة المتفق عليه: ${startDate || '[تاريخ البداية]'}
- ساعات العمل الأسبوعية: ${hoursPerWeek || '24'} ساعة أسبوعياً حسب جدول الدوام المتفق عليه بين الطرفين.

رابعاً: الراتب والمستحقات:
- الراتب الشهري المتفق عليه: ${salary || '[المبلغ]'} دينار أردني يُصرف نهاية كل شهر ميلادي.

خامساً: الشروط العامة:
- فترة تجربة مدتها 30 يوماً وفق أنظمة قانون العمل الأردني.
- يلتزم الطرفان بالاحترام المتبادل والالتزام بمواعيد الحضور وسلامة بيئة العمل.
- في حال رغبة أحد الطرفين بإنهاء العقد يلتزم بإشعار الطرف الآخر قبل 14 يوماً على الأقل.

التوثيق الإلكتروني: صادر وموثّق عبر منصة شغلني للتوظيف.`;
}

// ============================================================================
// Translations — Authentic Saudi Arabian Arabic (ar) & Clean English (en)
// ============================================================================
const skillLabelsAr = Object.fromEntries(SKILLS_CATALOG.map(s => [s.id, s.ar]));
const skillLabelsEn = Object.fromEntries(SKILLS_CATALOG.map(s => [s.id, s.en]));

export const translations = {
  ar: {
    ...skillLabelsAr,
    appName: "شغلني",
    tagline: "منصة الشغل الجزئي والورديات الفورية — إربد، الأردن",
    roleWorker: "أدور على شغل",
    roleStore: "صاحب محل / مطعم",
    roleAdmin: "إدارة النظام",
    logout: "تسجيل الخروج",
    backToHome: "الصفحة الرئيسية",

    // Cloud Status
    cloudConnected: "متصل بالسحابة",
    cloudSyncing: "جاري المزامنة...",
    cloudOffline: "وضع محلي",

    // Home Page (Broadcom-inspired)
    homeWelcome: "هلا بك في منصة شغلني",
    homeSearchPlaceholder: "ابحث عن وردية، مهارة، أو محل في إربد...",
    homeSearchAll: "كل التخصصات",
    homeSearchBtn: "بحث",
    homeHeroSub: "منصة التوظيف الجزئي والورديات حسب الطلب في إربد — قدّم على شغل أو اطلب موظف موثّق بضغطة زر",
    homeFindSolutions: "اكتشف خدمات شغلني",
    homeCard1Title: "للباحثين عن عمل",
    homeCard1Desc: "سجّل حسابك، أضف مهاراتك، قدّم على الورديات القريبة منك في إربد، واستلم حقك كامل بالثانية مع احتساب الوقت الإضافي.",
    homeCard1Cta: "ابدأ ودوّر على شغل ←",
    homeCard2Title: "لأصحاب المحلات والمتاجر",
    homeCard2Desc: "اطلب موظف فوري أو عبر التقويم، اطّلع على مهارات وتقييمات المتقدمين، وولّد كود QR خاص بمحلك لتسجيل الحضور.",
    homeCard2Cta: "سجّل محلك الحين ←",
    homeCard3Title: "العقود والتوثيق القانوني",
    homeCard3Desc: "توثيق كامل للسجلات التجارية، عقود توظيف دائم PDF أو داخل التطبيق، وإيصالات فورية للإنهاء المبكر تحفظ حق الجميع.",
    homeCard3Cta: "سجّل دخولك ←",
    homeIrbidGalleryTitle: "من قلب سوق العمل في إربد — الأردن",
    homeIrbidGallerySub: "صور حقيقية من شوارع وأسواق ومحلات مدينة إربد اللي نخدمها يومياً",
    homeLiveShiftsTitle: "الورديات المفتوحة الحين في إربد",
    homeNoLiveShifts: "ما فيه ورديات منشورة الحين — سجّل كصاحب محل وانشر أول وردية!",
    homeHelpBtn: "هلا! كيف نقدر نساعدك؟",

    // Settings Dropdown & Theme
    settings: "الإعدادات",
    changeLanguage: "تغيير اللغة",
    changeTheme: "المظهر",
    themeLight: "الوضع النهاري ☀️",
    themeDark: "الوضع الليلي 🌙",
    loggedInAs: "مسجل دخول بحساب",
    customizeProfile: "تعديل الملف الشخصي",
    manageOffersReviews: "إدارة العروض والتقييمات",

    // Auth & Registration
    loginTab: "تسجيل الدخول",
    registerTab: "إنشاء حساب جديد",
    loginTitle: "هلا بك في شغلني",
    registerTitle: "أنشئ حسابك الجديد الحين",
    loginSubtitle: "اختر نوع حسابك وكمّل تسجيل الدخول",
    registerSubtitle: "سجّل بياناتك الصحيحة عشان تبدأ تستخدم المنصة بشكل فعلي",
    registerWorkerTab: "حساب باحث عن عمل",
    registerStoreTab: "حساب محل / متجر",
    fullName: "الاسم الكامل (الأول والعائلة)",
    businessNameLabel: "اسم المحل / المنشأة",
    ownerNameLabel: "اسم صاحب المحل",
    crNumberLabel: "رقم السجل التجاري (CR No.)",
    businessTypeLabel: "نوع النشاط (مقهى، مطعم، سوبرماركت...)",
    emailOrPhone: "البريد الإلكتروني",
    phoneNumber: "رقم الجوال (07XXXXXXXX)",
    cityArea: "مكان السكن / المدينة والحي (مثلاً: إربد — شارع الجامعة)",
    storeAddressLabel: "عنوان المحل بالتفصيل (المدينة والشارع)",
    selectSkills: "المهارات اللي تجيدها (اختر واحدة أو أكثر)",
    password: "كلمة المرور",
    confirmPassword: "تأكيد كلمة المرور",
    signIn: "تسجيل الدخول",
    signUpSubmit: "إنشاء حساب باحث عن عمل 🚀",
    signUpStoreSubmit: "إرسال طلب تسجيل المحل للتوثيق 🏪",
    rememberMe: "تذكّر بياناتي",
    forgotPassword: "نسيت كلمة المرور؟",
    noAccount: "ما عندك حساب؟",
    haveAccount: "عندك حساب من قبل؟",
    registerNow: "أنشئ حساب جديد الحين",
    signInNow: "سجّل دخولك من هنا",
    roleWorkerDesc: "دوّر على ورديات يومية وساعات مرنة واستلم أرباحك أول بأول",
    roleStoreDesc: "اطلب موظفين موثوقين لوقت الضغط في محلك بضغطة زر",
    storePendingSuccessTitle: "وصلنا طلب تسجيل محلك بنجاح! 🎉",
    storePendingSuccessDesc: "حساب محلك الحين في قائمة انتظار التوثيق عند إدارة النظام. بمجرد ما يتم قبول السجل التجاري، بتقدر تسجل دخولك مباشرة وتبدأ تطلب موظفين.",

    // Worker View
    availableNow: "جاهز للشغل الحين",
    busyNow: "مشغول الحين",
    weeklyEarnings: "أرباحك الإجمالية",
    currency: "د.أ",
    perHour: "د.أ / ساعة",
    shiftsNearYou: "الورديات المتاحة في إربد",
    radarSubtitle: "ابحث وقدّم على الورديات المناسبة لمهاراتك",
    applyNow: "قدّم الحين",
    applied: "بانتظار موافقة المحل ⏳",
    applicationPending: "بانتظار موافقة المحل",
    applicationAccepted: "أبشر، انقبلت — جاهز للشغل ✓",
    applicationDeclined: "المحل اعتذر عن الطلب",
    applicationCompleted: "مكتملة ✓",
    applicationTerminated: "إنهاء مبكر",
    pendingRequestSent: "أرسلنا طلبك للمحل! انتظر موافقة صاحب المحل قبل ما تسجّل حضورك بالكاميرا.",
    pendingRequestsTitle: "طلباتك اللي قيد المراجعة عند المحلات",
    approvedReadyBadge: "أبشر، المحل وافق على طلبك — امسح كود QR لبدء الشغل",
    awaitingCheckIn: "مقبول — بانتظار مسح الكود ⏳",
    appliedForShift: "الوردية المطلوبة",
    newRequest: "طلب جديد",

    // Overtime & Camera QR
    overtimeBadge: "وقت إضافي (Overtime) 🔥",
    overtimeNote: "العداد يكمل يحسب تلقائياً لأي وقت إضافي بدون توقف",
    scheduledDuration: "المدة المتفق عليها",
    regularPay: "أجر الوقت الأساسي",
    overtimePay: "أجر الوقت الإضافي",
    qrScanTitle: "مسح كود QR لتسجيل الحضور",
    qrScanDesc: "لازم تسمح بفتح الكاميرا وتمسح كود QR المعروض في صفحة المحل عشان يبدأ عداد الشغل.",
    qrAllowCamera: "السماح بفتح الكاميرا ومسح الكود",
    qrScanningActive: "الكاميرا شغّالة... وجّهها على كود QR الخاص بالمحل",
    qrCameraDenied: "تم رفض إذن الكاميرا أو ما فيه كاميرا متوفرة على جهازك. ما تقدر تبدأ الوردية إلا بعد مسح كود QR بالكاميرا.",
    qrWrongCode: "هذا الكود غلط أو منتهي! تأكد إنك تمسح كود QR الحالي الموجود عند المحل.",
    qrVerifiedStarting: "تم التحقق من كود المحل بنجاح! جاري تشغيل عداد الوردية...",
    storeQrTitle: "كود QR العشوائي لتسجيل حضور الموظفين",
    storeQrDesc: "اعرض هذا الكود للموظف عشان يمسحه بكاميرا جواله ويبدأ الوردية. تقدر تولّد كود عشوائي جديد بأي وقت.",
    generateNewQr: "توليد كود QR عشوائي جديد",
    fullscreenQr: "عرض مكبّر للكاشير",

    // Ratings, Favorites & Contact Sharing
    rateShiftTitle: "قيّم الوردية والمحل",
    rateWorkerTitle: "قيّم الموظف بعد انتهاء الوردية",
    rateStoreSubtitle: "علمنا كيف كانت تجربتك بالشغل في هذا المحل",
    rateWorkerSubtitle: "الموظف خلّص ورديته! قيّم شغله وضيفه للمفضلة إذا عجبك أداؤه",
    yourRating: "تقييمك (من 5 نجوم)",
    reviewComment: "ملاحظات التقييم (اختياري)",
    reviewPlaceholder: "اكتب رأيك بتجربة الشغل والتعامل...",
    addStoreToFavorites: "حط هذا المحل بالمفضلة ❤️",
    addWorkerToFavorites: "حط هذا الموظف بالمفضلة ❤️",
    submitAndReceipt: "احفظ التقييم واعرض الإيصال",
    submitRating: "احفظ التقييم",
    skip: "تخطّي",
    storesFavoritedYou: "المحلات اللي ضافتك للمفضلة",
    storesFavoritedYouDesc: "تقدر تشارك رقم جوالك المسجّل في حسابك فقط مع أي محل ضافك للمفضلة عشان يتواصلون معك مباشرة",
    registeredPhoneOnly: "رقمك المسجّل في الحساب",
    shareContact: "مشاركة رقمي المسجّل",
    hideContact: "إخفاء الرقم",
    contactShared: "رقمك ظاهر لهم",
    contactHidden: "الرقم مخفي (خاص)",
    storeEarlyDismiss: "إنهاء مبكر",
    storeEarlyDismissTitle: "إنهاء وردية الموظف مبكراً (توثيق قانوني)",
    storeEarlyDismissDesc: "راح ينحسب للموظف الوقت اللي اشتغله فعلياً فقط، ويتوثق سبب الإنهاء في السجل القانوني.",
    dismissedByStoreNotice: "المحل أنهى ورديتك مبكراً وتوثّق حقك بالسجل القانوني.",

    // Worker Details & Permanent Offers + Contracts
    viewSkillsAndReviews: "عرض المهارات والتقييمات",
    workerSkills: "مهارات الموظف",
    otherStoresReviews: "تقييمات المحلات الأخرى",
    noReviewsYet: "ما فيه تقييمات مسجّلة للحين",
    sendOfferModalTitle: "إرسال عرض توظيف دائم وعقد عمل",
    offerJobTitle: "المسمى الوظيفي",
    offerSalary: "الراتب الشهري (د.أ)",
    offerHoursPerWeek: "ساعات العمل بالأسبوع",
    offerStartDate: "تاريخ بداية العمل",
    contractMethod: "طريقة إرفاق العقد",
    contractPdfOption: "رفع ملف عقد PDF",
    contractTemplateOption: "كتابة العقد داخل التطبيق (نموذج جاهز)",
    uploadPdfContract: "اختر ملف العقد (PDF)",
    contractContentLabel: "نص عقد العمل (قابل للتعديل)",
    sendOfferBtn: "إرسال العرض والعقد الرسمي 💼",
    offersPresentTab: "الحالية (قيد الانتظار)",
    offersFutureTab: "المستقبلية (مقبولة)",
    offersPastTab: "السابقة (منتهية / مرفوضة)",
    reviewsTabLabel: "تقييمات الموظف",
    viewContract: "عرض العقد",
    downloadPdfContract: "تحميل عقد PDF",
    acceptOffer: "قبول العرض ✓",
    declineOffer: "رفض العرض",
    withdrawOffer: "سحب العرض",

    // Profile Settings
    profileSettingsTitle: "تخصيص وتعديل الملف الشخصي",
    uploadPhoto: "تغيير الصورة الشخصية",
    uploadLogo: "تغيير شعار المحل",
    addCustomSkill: "أضف مهارة إضافية",
    addSkillBtn: "إضافة",
    saveChanges: "حفظ التعديلات",
    newPasswordOptional: "كلمة مرور جديدة (اختياري — اتركه فاضي إذا ما تبي تغيرها)",
    bioLabel: "نبذة عنك / المسمى",

    distanceKm: "كم",
    walkMin: "دقيقة مشي",
    slotsLeft: "شواغر متبقية",
    slots: "شواغر",
    allCategories: "الكل",

    // Active Shift
    activeShiftTitle: "ورديتك الشغّالة الحين",
    clockedInAt: "وقت الحضور",
    elapsedTime: "الوقت المنقضي",
    currentEarnings: "المبلغ المستحق لحد الحين",
    clockIn: "تسجيل الحضور بالكاميرا (QR)",
    clockOut: "إنهاء الوردية (Check-Out)",
    endEarly: "إنهاء مبكر (ظرف طارئ)",
    endEarlyDesc: "راح نوثّق وقت الخروج والسبب ونطلع لك إيصال بمستحقاتك عن الوقت اللي اشتغلته",
    confirmEndEarly: "تأكيد الإنهاء وعرض الإيصال",
    cancel: "إلغاء",
    reasonRequired: "اختر سبب الإنهاء الإجباري",

    // Store View
    orderWizardTitle: "اطلب موظف جزئي بضغطة زر",
    orderWizardSubtitle: "حدّد المهارة والوقت، سواء فوري أو بالتقويم، والموظفين في إربد يقدمون عليك مباشرة",
    instantOrderTab: "فوري (الحين)",
    calendarOrderTab: "جدولة بالتقويم",
    pickShiftDate: "اختر يوم الوردية من التقويم",
    pickStartTime: "وقت بداية الوردية",
    scheduledFor: "موعد الوردية المجدول",
    scheduleOrderBtn: "📅 أكّد الحجز وانشر الطلب بالتقويم",
    scheduledOrdersTitle: "وردياتك المجدولة بالتقويم",
    noScheduledOrders: "ما فيه ورديات مجدولة بالتقويم للحين",
    quickToday: "اليوم",
    quickTomorrow: "بكرا",
    quickWeekend: "نهاية الأسبوع",
    skillNeeded: "وش المهارة المطلوبة؟",
    staffCount: "كم موظف تحتاج؟",
    durationHours: "مدة الوردية (ساعات)",
    hourlyPay: "الأجر بالساعة (د.أ)",
    estimatedTotal: "التكلفة التقديرية",
    broadcastOrder: "🚀 انشر الطلب الحين",
    orderBroadcasted: "تم نشر الطلب بنجاح وصار ظاهر للباحثين عن عمل!",
    activeStaffTitle: "الموظفين الشغّالين عندك الحين",
    favoriteWorkers: "الموظفين المفضلين عندك",
    directCall: "دعوة لوردية خاصة",
    permanentOffer: "عرض توظيف دائم 💼",
    permanentOfferSent: "تم إرسال عرض التوظيف الدائم والعقد بنجاح!",
    applicantsQueue: "طلبات المتقدمين للوردية",
    accept: "قبول",
    decline: "اعتذار",

    // Receipt
    receiptTitle: "إيصال إتمام الوردية الرقمي",
    earlyReceiptTitle: "إيصال إنهاء الوردية المبكر",
    receiptSubtitle: "حساب دقيق للوقت الفعلي اللي اشتغلته",
    storeName: "اسم المحل",
    workerName: "اسم الموظف",
    hoursWorked: "الوقت الفعلي المنقضي",
    totalPayDue: "المبلغ المستحق بالضبط",
    signatureNotice: "هذا الإيصال موثّق إلكترونياً عبر منصة شغلني",
    close: "إغلاق",
    shareReceipt: "مشاركة عبر واتساب"
  },
  en: {
    ...skillLabelsEn,
    appName: "Shaghilni",
    tagline: "On-demand part-time staffing platform — Irbid, Jordan",
    roleWorker: "Looking for Work",
    roleStore: "Shop Owner (Business)",
    roleAdmin: "System Admin",
    logout: "Log Out",
    backToHome: "Home",

    // Cloud Status
    cloudConnected: "Cloud Synced",
    cloudSyncing: "Syncing...",
    cloudOffline: "Local Cache",

    // Home Page
    homeWelcome: "Welcome to Shaghilni",
    homeSearchPlaceholder: "Search shifts, skills, or stores in Irbid...",
    homeSearchAll: "All Categories",
    homeSearchBtn: "Search",
    homeHeroSub: "On-demand hourly shifts & part-time staffing in Irbid, Jordan — apply or hire verified staff in one click.",
    homeFindSolutions: "Find Solutions",
    homeCard1Title: "For Job Seekers",
    homeCard1Desc: "Create your profile, add skills, apply for nearby shifts in Irbid, scan store QR codes, and earn exact pay including overtime.",
    homeCard1Cta: "Find Shifts →",
    homeCard2Title: "For Shop Owners & Stores",
    homeCard2Desc: "Order staff instantly or via calendar, review applicant skills & store ratings, and display live QR check-in codes.",
    homeCard2Cta: "Register Your Store →",
    homeCard3Title: "Contracts & Legal Audit",
    homeCard3Desc: "Admin CR verification, permanent employment offers with PDF or in-app contracts, and instant early-dismiss receipts.",
    homeCard3Cta: "Sign In →",
    homeIrbidGalleryTitle: "Real Workplaces in Irbid, Jordan",
    homeIrbidGallerySub: "Authentic scenes from the streets, markets, and local businesses of Irbid",
    homeLiveShiftsTitle: "Live Open Shifts in Irbid",
    homeNoLiveShifts: "No live shifts posted yet — register as a store to post the first shift!",
    homeHelpBtn: "Hi! How may I help you?",

    // Settings Dropdown & Theme
    settings: "Settings",
    changeLanguage: "Change Language",
    changeTheme: "Appearance & Theme",
    themeLight: "Light Mode ☀️",
    themeDark: "Dark Mode 🌙",
    loggedInAs: "Signed in as",
    customizeProfile: "Customize Profile",
    manageOffersReviews: "Offers & Reviews",

    // Auth & Registration
    loginTab: "Sign In",
    registerTab: "Create Account",
    loginTitle: "Sign In to Shaghilni",
    registerTitle: "Create a New Account",
    loginSubtitle: "Select your portal type to continue",
    registerSubtitle: "Register your real account details to get started",
    registerWorkerTab: "Worker Account",
    registerStoreTab: "Store / Business Account",
    fullName: "Full Name (First & Last)",
    businessNameLabel: "Business / Store Name",
    ownerNameLabel: "Owner Full Name",
    crNumberLabel: "Commercial Registration No. (CR No.)",
    businessTypeLabel: "Business Type (Café, Restaurant, Retail...)",
    emailOrPhone: "Email Address",
    phoneNumber: "Mobile Number (07XXXXXXXX)",
    cityArea: "Place of Residence / City & Area (e.g., Irbid — University St)",
    storeAddressLabel: "Store Full Address (City & Street)",
    selectSkills: "Skills You Have (Select one or more)",
    password: "Password",
    confirmPassword: "Confirm Password",
    signIn: "Sign In",
    signUpSubmit: "Create Worker Account 🚀",
    signUpStoreSubmit: "Submit Store Registration for Approval 🏪",
    rememberMe: "Remember me",
    forgotPassword: "Forgot password?",
    noAccount: "Don't have an account?",
    haveAccount: "Already have an account?",
    registerNow: "Create an Account",
    signInNow: "Sign In here",
    roleWorkerDesc: "Find nearby hourly shifts, flexible schedules, and exact earnings",
    roleStoreDesc: "Order verified part-time staff for peak hours or schedule via calendar",
    storePendingSuccessTitle: "Store Registration Submitted! 🎉",
    storePendingSuccessDesc: "Your store account is now pending Commercial Registration approval by the System Administrator. Once approved, you can log in immediately.",

    // Worker View
    availableNow: "Available for Shifts",
    busyNow: "Busy / Unavailable",
    weeklyEarnings: "Total Accrued Earnings",
    currency: "JOD",
    perHour: "JOD / hr",
    shiftsNearYou: "Open Shifts in Irbid",
    radarSubtitle: "Browse and apply to real shifts posted by verified stores",
    applyNow: "Quick Apply",
    applied: "Pending Approval ⏳",
    applicationPending: "Pending Store Approval",
    applicationAccepted: "Approved — Ready to Work ✓",
    applicationDeclined: "Request Declined",
    applicationCompleted: "Completed ✓",
    applicationTerminated: "Ended Early",
    pendingRequestSent: "Job request sent to the store! Wait for approval before scanning the store QR to clock in.",
    pendingRequestsTitle: "Your Pending Job Requests",
    approvedReadyBadge: "Request Approved — Scan Store QR to Clock In",
    awaitingCheckIn: "Approved — Awaiting QR Scan ⏳",
    appliedForShift: "Requested Shift",
    newRequest: "New Request",

    // Overtime & Camera QR
    overtimeBadge: "Overtime Active 🔥",
    overtimeNote: "Clock keeps ticking & counting earnings automatically during overtime",
    scheduledDuration: "Scheduled Duration",
    regularPay: "Regular Time Pay",
    overtimePay: "Overtime Pay",
    qrScanTitle: "Scan Store QR Code to Clock In",
    qrScanDesc: "Grant camera permission and point your camera at the store's live QR code to verify arrival and start working.",
    qrAllowCamera: "Allow Camera & Start Scanning",
    qrScanningActive: "Camera live... point at the store's QR code",
    qrCameraDenied: "Camera permission was denied or no camera is available. You cannot start the shift until the store's QR code is scanned.",
    qrWrongCode: "QR code does not match this store's active check-in code. Please scan the store's current QR code.",
    qrVerifiedStarting: "Store QR verified! Starting your shift clock...",
    storeQrTitle: "Live Random Check-In QR Code",
    storeQrDesc: "Display this QR code for accepted workers to scan with their phone camera to start working. Regenerate anytime.",
    generateNewQr: "Generate Random QR Code",
    fullscreenQr: "Fullscreen Counter Display",

    // Ratings, Favorites & Contact Sharing
    rateShiftTitle: "Rate Shift & Store",
    rateWorkerTitle: "Rate Worker After Shift Completion",
    rateStoreSubtitle: "Share your experience working at this store",
    rateWorkerSubtitle: "This worker finished their shift! Rate their performance and add them to favorites",
    yourRating: "Your Rating (1–5 Stars)",
    reviewComment: "Review Notes (Optional)",
    reviewPlaceholder: "Write a short note about the experience...",
    addStoreToFavorites: "Add this store to Favorites ❤️",
    addWorkerToFavorites: "Add this worker to Store Favorites ❤️",
    submitAndReceipt: "Submit & View Receipt",
    submitRating: "Submit Rating",
    skip: "Skip",
    storesFavoritedYou: "Stores That Favorited You",
    storesFavoritedYouDesc: "Share only your registered account phone number with stores that favorited you for direct shift calls",
    registeredPhoneOnly: "Your Registered Number",
    shareContact: "Share My Registered Number",
    hideContact: "Hide Number",
    contactShared: "Contact Shared",
    contactHidden: "Contact Hidden (Private)",
    storeEarlyDismiss: "Early Dismiss",
    storeEarlyDismissTitle: "Early Dismiss Worker (Legal Record)",
    storeEarlyDismissDesc: "Only actual time worked will be calculated and the dismissal reason permanently locked in the legal audit log.",
    dismissedByStoreNotice: "Your shift was ended early by the store and your earned pay was logged in the legal record.",

    // Worker Details & Permanent Offers + Contracts
    viewSkillsAndReviews: "View Skills & Reviews",
    workerSkills: "Worker Skills",
    otherStoresReviews: "Reviews from Other Stores",
    noReviewsYet: "No reviews recorded yet",
    sendOfferModalTitle: "Send Permanent Offer & Employment Contract",
    offerJobTitle: "Job Title",
    offerSalary: "Monthly Salary (JOD)",
    offerHoursPerWeek: "Hours / Week",
    offerStartDate: "Expected Start Date",
    contractMethod: "Contract Option",
    contractPdfOption: "Upload PDF Contract",
    contractTemplateOption: "Write Contract in App (Template)",
    uploadPdfContract: "Select PDF Contract File",
    contractContentLabel: "Employment Contract Text (Editable)",
    sendOfferBtn: "Send Official Offer & Contract 💼",
    offersPresentTab: "Present (Pending)",
    offersFutureTab: "Future (Accepted)",
    offersPastTab: "Past (Declined / Completed)",
    reviewsTabLabel: "Worker Reviews",
    viewContract: "View Contract",
    downloadPdfContract: "Download PDF Contract",
    acceptOffer: "Accept Offer ✓",
    declineOffer: "Decline Offer",
    withdrawOffer: "Withdraw Offer",

    // Profile Settings
    profileSettingsTitle: "Customize Profile Settings",
    uploadPhoto: "Change Profile Picture",
    uploadLogo: "Change Store Logo",
    addCustomSkill: "Add custom skill",
    addSkillBtn: "Add",
    saveChanges: "Save Changes",
    newPasswordOptional: "New Password (optional — leave blank to keep current)",
    bioLabel: "Bio / Role Title",

    distanceKm: "km",
    walkMin: "min walk",
    slotsLeft: "slots left",
    slots: "slots",
    allCategories: "All",

    // Active Shift
    activeShiftTitle: "Live Active Shift",
    clockedInAt: "Clock-in Time",
    elapsedTime: "Elapsed Time",
    currentEarnings: "Live Earned Pay",
    clockIn: "Scan QR with Camera (Clock In)",
    clockOut: "Clock Out (Complete Shift)",
    endEarly: "End Shift Early",
    endEarlyDesc: "Departure time and reason will be permanently audited and your exact earnings receipt shown immediately",
    confirmEndEarly: "Confirm & View Earnings Receipt",
    cancel: "Cancel",
    reasonRequired: "Select mandatory termination reason",

    // Store View
    orderWizardTitle: "1-Click & Calendar Part-Timer Order",
    orderWizardSubtitle: "Pick required skill and schedule instantly or via calendar for workers in Irbid",
    instantOrderTab: "Instant (Now)",
    calendarOrderTab: "Schedule via Calendar",
    pickShiftDate: "Select Shift Date on Calendar",
    pickStartTime: "Shift Start Time",
    scheduledFor: "Scheduled Shift Slot",
    scheduleOrderBtn: "📅 Schedule & Broadcast Calendar Order",
    scheduledOrdersTitle: "Your Scheduled Calendar Shifts",
    noScheduledOrders: "No calendar shifts scheduled yet",
    quickToday: "Today",
    quickTomorrow: "Tomorrow",
    quickWeekend: "Weekend",
    skillNeeded: "Required Skill",
    staffCount: "Staff Headcount",
    durationHours: "Shift Duration (Hours)",
    hourlyPay: "Hourly Pay (JOD)",
    estimatedTotal: "Estimated Total Cost",
    broadcastOrder: "🚀 Broadcast Order Now",
    orderBroadcasted: "Order published live for nearby workers!",
    activeStaffTitle: "Staff On-Duty at Your Store",
    favoriteWorkers: "My Favorite Roster",
    directCall: "Direct Shift Invite",
    permanentOffer: "Send Permanent Offer 💼",
    permanentOfferSent: "Permanent offer & contract sent successfully!",
    applicantsQueue: "Incoming Shift Applicants",
    accept: "Accept",
    decline: "Decline",

    // Receipt
    receiptTitle: "Digital Shift Completion Receipt",
    earlyReceiptTitle: "Early Termination Earnings Receipt",
    receiptSubtitle: "Exact pro-rated calculation for actual time worked (including overtime)",
    storeName: "Business Name",
    workerName: "Worker Name",
    hoursWorked: "Actual Time Worked",
    totalPayDue: "Exact Payment Due",
    signatureNotice: "This receipt is digitally logged on the Shaghilni platform",
    close: "Close",
    shareReceipt: "Share via WhatsApp"
  }
};

export const earlyTerminationReasons = [
  { id: "emergency", label: { ar: "ظرف طارئ شخصي أو عائلي", en: "Personal or family emergency" } },
  { id: "illness", label: { ar: "تعب أو وعكة صحية مفاجئة", en: "Sudden illness or fatigue" } },
  { id: "discrepancy", label: { ar: "المهام اختلفت عن المتفق عليه في الطلب", en: "Assigned tasks differ from order" } },
  { id: "safety", label: { ar: "بيئة العمل غير آمنة أو غير مناسبة", en: "Unsafe working conditions" } },
  { id: "no_work", label: { ar: "انتهى الشغل في المحل مبكراً (من طرف المحل)", en: "No more work needed (by store)" } }
];
