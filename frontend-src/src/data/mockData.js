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
    title: { ar: "دوار الساعة والمتاجر في وسط إربد", en: "Clock Square & Local Shops, Downtown Irbid" },
    caption: { ar: "قلب الحركة التجارية والمخابز والمقاهي في مدينة إربد", en: "Heart of downtown Irbid's bakeries, cafés, and local commerce" },
    tag: { ar: "وسط البلد — إربد", en: "Downtown Irbid" }
  },
  {
    id: "irbid-2",
    src: "./images/irbid/irbid-old-street.jpg",
    title: { ar: "شارع البارحة والمحلات التجارية — إربد", en: "Al-Barha Commercial Street, Irbid" },
    caption: { ar: "محلات تجارية يومية تعتمد على موظفين مرنين في أوقات الذروة", en: "Everyday local businesses relying on flexible shift staff" },
    tag: { ar: "البارحة — إربد", en: "Al-Barha, Irbid" }
  },
  {
    id: "irbid-3",
    src: "./images/irbid/jordan-local-market.jpg",
    title: { ar: "سوق شارع الهاشمي — التجارة والمبيعات", en: "Al-Hashemi Street Market & Retail" },
    caption: { ar: "عاملون في المبيعات والأسواق المحلية يخدمون المتسوقين يومياً", en: "Local retail workers serving daily shoppers in Jordan" },
    tag: { ar: "المبيعات والأسواق", en: "Retail & Markets" }
  },
  {
    id: "irbid-4",
    src: "./images/irbid/jordan-market-vendors.jpg",
    title: { ar: "العاملون في الأسواق الشعبية الأردنية", en: "Shopkeepers in Traditional Jordanian Markets" },
    caption: { ar: "أصحاب المتاجر والعاملون يداً بيد لخدمة الزبائن", en: "Store owners and staff working hand-in-hand" },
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
  registrationNo = '',
  crNo = '',
  workerName = '',
  jobTitle = '',
  salary = '',
  hoursPerWeek = '24',
  startDate = ''
}) {
  const regNo = registrationNo || crNo;
  if (lang === 'en') {
    return `PERMANENT EMPLOYMENT CONTRACT — SHAGHILNI PLATFORM

Date: ${new Date().toLocaleDateString()}

1. FIRST PARTY (Employer / Store):
   Business Name: ${storeName || '[Store Name]'}
   Registration No.: ${regNo || '[Registration No.]'}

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
- رقم التسجيل: ${regNo || '[رقم التسجيل]'}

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
// Translations — Standard Modern Arabic (ar) & Clean English (en)
// ============================================================================
const skillLabelsAr = Object.fromEntries(SKILLS_CATALOG.map(s => [s.id, s.ar]));
const skillLabelsEn = Object.fromEntries(SKILLS_CATALOG.map(s => [s.id, s.en]));

export const translations = {
  ar: {
    ...skillLabelsAr,
    appName: "شغلني",
    tagline: "منصة العمل الجزئي والورديات الفورية — إربد، الأردن",
    roleWorker: "باحث عن عمل",
    roleStore: "صاحب متجر / مطعم",
    roleAdmin: "إدارة النظام",
    logout: "تسجيل الخروج",
    backToHome: "الصفحة الرئيسية",

    // Cloud Status
    cloudConnected: "متصل بالسحابة",
    cloudSyncing: "جاري المزامنة...",
    cloudOffline: "وضع محلي",

    // Home Page (Broadcom-inspired)
    homeWelcome: "مرحباً بكم في منصة شغلني",
    homeSearchPlaceholder: "ابحث عن وردية، مهارة، أو متجر في إربد...",
    homeSearchAll: "جميع التخصصات",
    homeSearchBtn: "بحث",
    homeHeroSub: "منصة التوظيف الجزئي والورديات حسب الطلب في إربد — قدّم على عمل أو اطلب موظفاً موثّقاً بضغطة زر",
    homeFindSolutions: "اكتشف خدمات شغلني",
    homeCard1Title: "للباحثين عن عمل",
    homeCard1Desc: "أنشئ حسابك، أضف مهاراتك، قدّم على الورديات القريبة منك في إربد، واحصل على أجرك كاملاً بدقة مع احتساب الوقت الإضافي.",
    homeCard1Cta: "ابدأ البحث عن عمل ←",
    homeCard2Title: "لأصحاب المتاجر والمطاعم",
    homeCard2Desc: "اطلب موظفاً بشكل فوري أو عبر التقويم، اطّلع على مهارات وتقييمات المتقدمين، وولّد رمز QR خاصاً بمتجرك لتسجيل الحضور.",
    homeCard2Cta: "سجّل متجرك الآن ←",
    homeCard3Title: "العقود والتوثيق القانوني",
    homeCard3Desc: "توثيق كامل لأرقام التسجيل عبر سجل غرفة تجارة إربد، عقود توظيف دائم بصيغة PDF أو داخل التطبيق، وإيصالات فورية للإنهاء المبكر لحفظ حقوق الجميع.",
    homeCard3Cta: "تسجيل الدخول ←",
    homeIrbidGalleryTitle: "من قلب سوق العمل في إربد — الأردن",
    homeIrbidGallerySub: "صور حقيقية من شوارع وأسواق ومتاجر مدينة إربد التي نخدمها يومياً",
    homeLiveShiftsTitle: "الورديات المفتوحة حالياً في إربد",
    homeNoLiveShifts: "لا توجد ورديات منشورة حالياً — سجّل كصاحب متجر وانشر أول وردية!",
    homeHelpBtn: "مرحباً! كيف يمكننا مساعدتك؟",

    // Settings Dropdown & Theme
    settings: "الإعدادات",
    changeLanguage: "تغيير اللغة",
    changeTheme: "المظهر",
    themeLight: "الوضع النهاري ☀️",
    themeDark: "الوضع الليلي 🌙",
    loggedInAs: "مسجل الدخول بحساب",
    customizeProfile: "تعديل الملف الشخصي",
    manageOffersReviews: "إدارة العروض والتقييمات",

    // Auth & Registration
    loginTab: "تسجيل الدخول",
    registerTab: "إنشاء حساب جديد",
    loginTitle: "تسجيل الدخول إلى شغلني",
    registerTitle: "أنشئ حسابك الجديد الآن",
    loginSubtitle: "اختر نوع حسابك للمتابعة",
    registerSubtitle: "سجّل بياناتك الصحيحة للبدء باستخدام المنصة فعلياً",
    registerWorkerTab: "حساب باحث عن عمل",
    registerStoreTab: "حساب متجر / منشأة",
    fullName: "الاسم الكامل (الأول والعائلة)",
    businessNameLabel: "اسم المتجر / المنشأة",
    ownerNameLabel: "اسم صاحب المتجر",
    crNumberLabel: "رقم التسجيل (رقم تسجيل الوزارة)",
    businessTypeLabel: "نوع النشاط (مقهى، مطعم، سوبرماركت...)",
    emailOrPhone: "البريد الإلكتروني",
    phoneNumber: "رقم الهاتف (07XXXXXXXX)",
    cityArea: "مكان الإقامة / المدينة والحي (مثلاً: إربد — شارع الجامعة)",
    storeAddressLabel: "عنوان المتجر بالتفصيل (المدينة والشارع)",
    selectSkills: "المهارات التي تتقنها (اختر واحدة أو أكثر)",
    password: "كلمة المرور",
    confirmPassword: "تأكيد كلمة المرور",
    signIn: "تسجيل الدخول",
    signUpSubmit: "إنشاء حساب باحث عن عمل 🚀",
    signUpStoreSubmit: "إرسال طلب تسجيل المتجر للتوثيق 🏪",
    rememberMe: "تذكّر بياناتي",
    forgotPassword: "نسيت كلمة المرور؟",
    noAccount: "ليس لديك حساب؟",
    haveAccount: "لديك حساب بالفعل؟",
    registerNow: "إنشاء حساب جديد الآن",
    signInNow: "سجّل الدخول من هنا",
    roleWorkerDesc: "ابحث عن ورديات يومية وساعات مرنة واستلم أرباحك أولاً بأول",
    roleStoreDesc: "اطلب موظفين موثوقين لساعات الذروة في متجرك بضغطة زر",
    storePendingSuccessTitle: "تم استلام طلب تسجيل متجرك بنجاح! 🎉",
    storePendingSuccessDesc: "حساب متجرك الآن في قائمة انتظار التوثيق لدى إدارة النظام. فور التحقق من رقم التسجيل وحالة المصلحة واعتماده، يمكنك تسجيل الدخول مباشرة والبدء بطلب الموظفين.",

    // Worker View
    availableNow: "متاح للعمل الآن",
    busyNow: "مشغول حالياً",
    weeklyEarnings: "إجمالي أرباحك",
    currency: "د.أ",
    perHour: "د.أ / ساعة",
    shiftsNearYou: "الورديات المتاحة في إربد",
    radarSubtitle: "ابحث وقدّم على الورديات المناسبة لمهاراتك",
    applyNow: "تقديم الآن",
    applied: "بانتظار موافقة المتجر ⏳",
    applicationPending: "بانتظار موافقة المتجر",
    applicationAccepted: "تم القبول — جاهز للعمل ✓",
    applicationDeclined: "اعتذر المتجر عن الطلب",
    applicationCompleted: "مكتملة ✓",
    applicationTerminated: "إنهاء مبكر",
    pendingRequestSent: "تم إرسال طلبك إلى المتجر! يرجى انتظار موافقة صاحب المتجر قبل تسجيل الحضور بالكاميرا.",
    pendingRequestsTitle: "طلباتك قيد المراجعة لدى المتاجر",
    approvedReadyBadge: "تمت الموافقة على طلبك — امسح رمز QR لبدء العمل",
    awaitingCheckIn: "مقبول — بانتظار مسح الرمز ⏳",
    appliedForShift: "الوردية المطلوبة",
    newRequest: "طلب جديد",

    // Overtime & Camera QR
    overtimeBadge: "وقت إضافي (Overtime) 🔥",
    overtimeNote: "يستمر العداد بالعمل واحتساب الأجر تلقائياً لأي وقت إضافي دون توقف",
    scheduledDuration: "المدة المتفق عليها",
    regularPay: "أجر الوقت الأساسي",
    overtimePay: "أجر الوقت الإضافي",
    qrScanTitle: "مسح رمز QR لتسجيل الحضور",
    qrScanDesc: "يرجى السماح بفتح الكاميرا ومسح رمز QR المعروض في صفحة المتجر لبدء عداد العمل.",
    qrAllowCamera: "السماح بفتح الكاميرا ومسح الرمز",
    qrScanningActive: "الكاميرا تعمل الآن... وجّهها نحو رمز QR الخاص بالمتجر",
    qrCameraDenied: "تم رفض إذن الكاميرا أو لا توجد كاميرا متوفرة على جهازك. لا يمكنك بدء الوردية إلا بعد مسح رمز QR بالكاميرا.",
    qrWrongCode: "هذا الرمز غير مطابق أو منتهي الصلاحية! تأكد من مسح رمز QR الحالي المعروض لدى المتجر.",
    qrVerifiedStarting: "تم التحقق من رمز المتجر بنجاح! جاري تشغيل عداد الوردية...",
    storeQrTitle: "رمز QR العشوائي لتسجيل حضور الموظفين",
    storeQrDesc: "اعرض هذا الرمز للموظف ليمسحه بكاميرا هاتفه ويبدأ الوردية. يمكنك توليد رمز عشوائي جديد في أي وقت.",
    generateNewQr: "توليد رمز QR عشوائي جديد",
    fullscreenQr: "عرض مكبّر للكاشير",

    // Ratings, Favorites & Contact Sharing
    rateShiftTitle: "تقييم الوردية والمتجر",
    rateWorkerTitle: "تقييم الموظف بعد انتهاء الوردية",
    rateStoreSubtitle: "شاركنا تجربتك في العمل لدى هذا المتجر",
    rateWorkerSubtitle: "أنهى الموظف ورديته! قيّم أداءه وأضفه إلى المفضلة إذا نال عمله إعجابك",
    yourRating: "تقييمك (من 5 نجوم)",
    reviewComment: "ملاحظات التقييم (اختياري)",
    reviewPlaceholder: "اكتب رأيك بتجربة العمل والتعامل...",
    addStoreToFavorites: "إضافة هذا المتجر إلى المفضلة ❤️",
    addWorkerToFavorites: "إضافة هذا الموظف إلى المفضلة ❤️",
    submitAndReceipt: "حفظ التقييم وعرض الإيصال",
    submitRating: "حفظ التقييم",
    skip: "تخطّي",
    storesFavoritedYou: "المتاجر التي أضافتك إلى المفضلة",
    storesFavoritedYouDesc: "يمكنك مشاركة رقم هاتفك المسجّل في حسابك فقط مع أي متجر أضافك للمفضلة للتواصل المباشر معك",
    registeredPhoneOnly: "رقمك المسجّل في الحساب",
    shareContact: "مشاركة رقمي المسجّل",
    hideContact: "إخفاء الرقم",
    contactShared: "تمت مشاركة الرقم",
    contactHidden: "الرقم مخفي (خاص)",
    storeEarlyDismiss: "إنهاء مبكر",
    storeEarlyDismissTitle: "إنهاء وردية الموظف مبكراً (توثيق قانوني)",
    storeEarlyDismissDesc: "سيتم احتساب الوقت الذي عمله الموظف فعلياً فقط، وتوثيق سبب الإنهاء في السجل القانوني.",
    dismissedByStoreNotice: "قام المتجر بإنهاء ورديتك مبكراً وتم توثيق مستحقاتك في السجل القانوني.",

    // Worker Details & Permanent Offers + Contracts
    viewSkillsAndReviews: "عرض المهارات والتقييمات",
    workerSkills: "مهارات الموظف",
    otherStoresReviews: "تقييمات المتاجر الأخرى",
    noReviewsYet: "لا توجد تقييمات مسجّلة حتى الآن",
    sendOfferModalTitle: "إرسال عرض توظيف دائم وعقد عمل",
    offerJobTitle: "المسمى الوظيفي",
    offerSalary: "الراتب الشهري (د.أ)",
    offerHoursPerWeek: "ساعات العمل أسبوعياً",
    offerStartDate: "تاريخ بدء العمل",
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
    uploadLogo: "تغيير شعار المتجر",
    addCustomSkill: "إضافة مهارة إضافية",
    addSkillBtn: "إضافة",
    saveChanges: "حفظ التعديلات",
    newPasswordOptional: "كلمة مرور جديدة (اختياري — اتركه فارغاً للإبقاء على الحالية)",
    bioLabel: "نبذة عنك / المسمى",

    distanceKm: "كم",
    walkMin: "دقيقة مشياً",
    slotsLeft: "شواغر متبقية",
    slots: "شواغر",
    allCategories: "الكل",

    // Active Shift
    activeShiftTitle: "ورديتك الحالية المباشرة",
    clockedInAt: "وقت الحضور",
    elapsedTime: "الوقت المنقضي",
    currentEarnings: "المبلغ المستحق حتى الآن",
    clockIn: "تسجيل الحضور بالكاميرا (QR)",
    clockOut: "إنهاء الوردية (Check-Out)",
    endEarly: "إنهاء مبكر (ظرف طارئ)",
    endEarlyDesc: "سيتم توثيق وقت الخروج والسبب وعرض إيصال فوري بمستحقاتك عن الوقت الذي عملته",
    confirmEndEarly: "تأكيد الإنهاء وعرض الإيصال",
    cancel: "إلغاء",
    reasonRequired: "اختر سبب الإنهاء الإجباري",

    // Store View
    orderWizardTitle: "طلب موظف جزئي بضغطة زر",
    orderWizardSubtitle: "حدّد المهارة والوقت بشكل فوري أو عبر التقويم، ليتمكن الموظفون في إربد من التقديم مباشرة",
    instantOrderTab: "فوري (الآن)",
    calendarOrderTab: "جدولة بالتقويم",
    pickShiftDate: "اختر يوم الوردية من التقويم",
    pickStartTime: "وقت بداية الوردية",
    scheduledFor: "موعد الوردية المجدول",
    scheduleOrderBtn: "📅 تأكيد الحجز ونشر الطلب بالتقويم",
    scheduledOrdersTitle: "وردياتك المجدولة بالتقويم",
    noScheduledOrders: "لا توجد ورديات مجدولة بالتقويم حتى الآن",
    quickToday: "اليوم",
    quickTomorrow: "غداً",
    quickWeekend: "نهاية الأسبوع",
    skillNeeded: "المهارة المطلوبة",
    staffCount: "عدد الموظفين المطلوبين",
    durationHours: "مدة الوردية (ساعات)",
    hourlyPay: "الأجر بالساعة (د.أ)",
    estimatedTotal: "التكلفة التقديرية",
    broadcastOrder: "🚀 نشر الطلب الآن",
    orderBroadcasted: "تم نشر الطلب بنجاح وأصبح ظاهراً للباحثين عن عمل!",
    activeStaffTitle: "الموظفون العاملون لديك حالياً",
    favoriteWorkers: "الموظفون المفضلون لديك",
    directCall: "دعوة لوردية خاصة",
    permanentOffer: "عرض توظيف دائم 💼",
    permanentOfferSent: "تم إرسال عرض التوظيف الدائم والعقد بنجاح!",
    applicantsQueue: "طلبات المتقدمين للوردية",
    accept: "قبول",
    decline: "اعتذار",

    // Receipt
    receiptTitle: "إيصال إتمام الوردية الرقمي",
    earlyReceiptTitle: "إيصال إنهاء الوردية المبكر",
    receiptSubtitle: "حساب دقيق للوقت الفعلي الذي عملته",
    storeName: "اسم المتجر",
    workerName: "اسم الموظف",
    hoursWorked: "الوقت الفعلي المنقضي",
    totalPayDue: "المبلغ المستحق بدقة",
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
    homeCard3Desc: "Irbid Chamber of Commerce registration verification, permanent employment offers with PDF or in-app contracts, and instant early-dismiss receipts.",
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
    crNumberLabel: "Registration No. (Ministry Reg. No.)",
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
    storePendingSuccessDesc: "Your store account is now pending Registration Number verification by the System Administrator. Once approved, you can log in immediately.",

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
  { id: "no_work", label: { ar: "انتهاء العمل في المتجر مبكراً (من طرف المتجر)", en: "No more work needed (by store)" } }
];
