// Irbid Chamber of Commerce (2027icc) Official Registry Verification Service
// Data source: 2027icc-غرفة تجارة اربد.xlsx (10,094 Irbid business records)
// Key fields per compact record:
//   r  = رقم تسجيل الوزاره (رقم التسجيل)
//   id = الرقم (عضوية الغرفة)
//   n  = الاسم
//   t  = الاسم التجاري (optional)
//   p  = المهنه
//   a  = العنوان
//   c  = القطاع
//   e  = الرقم الوطني للمنشأه
//   y  = اخر سنة ترخيص
//   s  = حالة المصلحه (must be "عامله" to be active)

export const REGISTRY_DATA_URL = './data/irbid-registry.json';

export const STATUS_DISSOLVED_MESSAGE = 'السجل التجاري الخاص بك حالته "مفسوخ"';
export const RECORD_NOT_FOUND_MESSAGE = 'لا يوجد سجل لمحل بهذا الأسم او السجل';

let cachedRegistryPromise = null;
let cachedRegistryData = null;

/**
 * Convert Arabic-Indic / Eastern Arabic digits to Western ASCII digits (0-9).
 */
export function normalizeDigits(value = '') {
  return String(value ?? '')
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
    .trim();
}

/**
 * Normalize Arabic & Latin strings for reliable comparison
 * (handles أ/إ/آ -> ا, ة -> ه, ى -> ي, strips tashkeel & tatweel).
 */
export function normalizeArabic(value = '') {
  return normalizeDigits(value)
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Clean a registration number string for exact comparison against رقم تسجيل الوزاره.
 */
export function normalizeRegNo(value = '') {
  return normalizeDigits(value).replace(/\s+/g, '').toUpperCase();
}

/**
 * Returns true ONLY when حالة المصلحه is "عامله" (also accepting "عاملة").
 */
export function isEstablishmentActive(statusValue = '') {
  return normalizeArabic(statusValue) === 'عامله';
}

/**
 * Load the bundled Irbid Chamber of Commerce registry JSON (cached in memory).
 */
export async function loadIrbidRegistry(forceReload = false) {
  if (!forceReload && cachedRegistryData) {
    return cachedRegistryData;
  }
  if (!forceReload && cachedRegistryPromise) {
    return cachedRegistryPromise;
  }
  cachedRegistryPromise = fetch(REGISTRY_DATA_URL)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => {
      cachedRegistryData = Array.isArray(data) ? data : [];
      return cachedRegistryData;
    })
    .catch((err) => {
      cachedRegistryPromise = null;
      throw err;
    });
  return cachedRegistryPromise;
}

/**
 * Look up a registering store in the Irbid Chamber of Commerce registry by
 * رقم التسجيل (رقم تسجيل الوزاره) and validate حالة المصلحه === "عامله".
 */
export function verifyStoreInRegistry({ registrationNo = '', storeName = '' } = {}, registry = []) {
  const normReg = normalizeRegNo(registrationNo);
  const normName = normalizeArabic(storeName);

  if (!Array.isArray(registry) || registry.length === 0) {
    return {
      found: false,
      active: false,
      status: 'not_found',
      record: null,
      allMatches: [],
      message: RECORD_NOT_FOUND_MESSAGE
    };
  }

  let matches = [];
  if (normReg) {
    matches = registry.filter((rec) => normalizeRegNo(rec.r) === normReg);
  } else if (normName) {
    matches = registry.filter(
      (rec) =>
        normalizeArabic(rec.n) === normName ||
        (rec.t && normalizeArabic(rec.t) === normName)
    );
  }

  if (matches.length === 0) {
    return {
      found: false,
      active: false,
      status: 'not_found',
      record: null,
      allMatches: [],
      message: RECORD_NOT_FOUND_MESSAGE
    };
  }

  // If multiple branches share the same رقم تسجيل الوزاره, prefer best name match
  let best = matches[0];
  if (matches.length > 1 && normName) {
    const exactOrSub = matches.find(
      (rec) =>
        normalizeArabic(rec.n).includes(normName) ||
        normName.includes(normalizeArabic(rec.n)) ||
        (rec.t && (normalizeArabic(rec.t).includes(normName) || normName.includes(normalizeArabic(rec.t))))
    );
    if (exactOrSub) best = exactOrSub;
  }

  const active = isEstablishmentActive(best.s);
  if (!active) {
    return {
      found: true,
      active: false,
      status: 'dissolved',
      record: best,
      allMatches: matches,
      message: STATUS_DISSOLVED_MESSAGE
    };
  }

  return {
    found: true,
    active: true,
    status: 'active',
    record: best,
    allMatches: matches,
    message: null
  };
}

/**
 * Manual lookup in Admin panel by رقم التسجيل OR اسم المحل / الاسم التجاري.
 */
export function searchIrbidRegistry(query = '', registry = [], maxResults = 15) {
  const raw = String(query ?? '').trim();
  if (!raw) {
    return { found: false, emptyQuery: true, matches: [], message: null };
  }

  const normReg = normalizeRegNo(raw);
  const normQuery = normalizeArabic(raw);

  // 1. Exact match on رقم التسجيل (رقم تسجيل الوزاره)
  const exactRegMatches = registry.filter((rec) => normalizeRegNo(rec.r) === normReg);
  if (exactRegMatches.length > 0) {
    const enriched = exactRegMatches.slice(0, maxResults).map((rec) => {
      const active = isEstablishmentActive(rec.s);
      return {
        record: rec,
        active,
        status: active ? 'active' : 'dissolved',
        message: active ? null : STATUS_DISSOLVED_MESSAGE
      };
    });
    return { found: true, emptyQuery: false, matches: enriched, message: null };
  }

  // 2. Name / Trade Name / National Entity ID search
  const nameMatches = [];
  for (let i = 0; i < registry.length; i++) {
    const rec = registry[i];
    const nNorm = normalizeArabic(rec.n);
    const tNorm = rec.t ? normalizeArabic(rec.t) : '';
    if (
      nNorm.includes(normQuery) ||
      (tNorm && tNorm.includes(normQuery)) ||
      normalizeRegNo(rec.e) === normReg
    ) {
      const active = isEstablishmentActive(rec.s);
      nameMatches.push({
        record: rec,
        active,
        status: active ? 'active' : 'dissolved',
        message: active ? null : STATUS_DISSOLVED_MESSAGE
      });
      if (nameMatches.length >= maxResults) break;
    }
  }

  if (nameMatches.length === 0) {
    return {
      found: false,
      emptyQuery: false,
      matches: [],
      message: RECORD_NOT_FOUND_MESSAGE
    };
  }

  return { found: true, emptyQuery: false, matches: nameMatches, message: null };
}
