// ============================================================================
// شغلني (Shaghilni) — Global Free Cloud Database Service
// Connects all users globally via free HTTPS cloud storage (textdb.dev)
// with optional Firebase Firestore support (firebase/firestore).
// ============================================================================

import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';
import { ADMIN_ACCOUNT } from '../data/mockData';

export const CLOUD_BUCKET_ID = 'shaghilni-prod-irbid-2026-v5';
export const CLOUD_API_URL = `https://textdb.dev/api/data/${CLOUD_BUCKET_ID}`;
const LOCAL_CACHE_KEY = 'shaghilni_cloud_cache_v5';
const FIREBASE_CFG_KEY = 'shaghilni_firebase_config_v5';

export function createCleanProductionState() {
  return {
    version: 5,
    updatedAt: Date.now(),
    accounts: [ADMIN_ACCOUNT],
    jobs: [],
    applications: [],
    activeStaff: [],
    favoriteWorkers: [],
    storesFavoritingWorker: [],
    workerFavoriteStores: [],
    pendingStoreReviews: [],
    reviews: [],
    permanentOffers: [],
    storeQrCodes: {},
    workerDismissNotices: [],
    earlyTerminations: []
  };
}

function ensureAdminPresent(state) {
  const clean = { ...createCleanProductionState(), ...(state || {}) };
  const accounts = Array.isArray(clean.accounts) ? clean.accounts : [];
  const hasAdmin = accounts.some(
    a => a.email && a.email.toLowerCase() === ADMIN_ACCOUNT.email.toLowerCase()
  );
  clean.accounts = hasAdmin
    ? accounts.map(a =>
        a.email.toLowerCase() === ADMIN_ACCOUNT.email.toLowerCase()
          ? { ...a, role: 'admin', password: ADMIN_ACCOUNT.password, verified: true, verificationStatus: 'approved' }
          : a
      )
    : [ADMIN_ACCOUNT, ...accounts];
  return clean;
}

export function getSavedFirebaseConfig() {
  try {
    const raw = localStorage.getItem(FIREBASE_CFG_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveFirebaseConfig(configObj) {
  try {
    if (!configObj) {
      localStorage.removeItem(FIREBASE_CFG_KEY);
    } else {
      localStorage.setItem(FIREBASE_CFG_KEY, JSON.stringify(configObj));
    }
  } catch {}
}

function getFirestoreDb() {
  const cfg = getSavedFirebaseConfig();
  if (!cfg || !cfg.apiKey || !cfg.projectId) return null;
  try {
    const app = getApps().length ? getApps()[0] : initializeApp(cfg);
    return getFirestore(app);
  } catch {
    return null;
  }
}

export function loadLocalCache() {
  try {
    const raw = localStorage.getItem(LOCAL_CACHE_KEY);
    if (!raw) return createCleanProductionState();
    return ensureAdminPresent(JSON.parse(raw));
  } catch {
    return createCleanProductionState();
  }
}

export function saveLocalCache(state) {
  try {
    localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(state));
  } catch {}
}

export async function fetchCloudState() {
  // 1. Optional Firebase Firestore mode (if Admin configured a custom Firebase project)
  const fsDb = getFirestoreDb();
  if (fsDb) {
    try {
      const ref = doc(fsDb, 'shaghilni', 'state_v5');
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = ensureAdminPresent(snap.data());
        saveLocalCache(data);
        return { ok: true, provider: 'firebase', data };
      }
      const fresh = createCleanProductionState();
      await setDoc(ref, fresh);
      saveLocalCache(fresh);
      return { ok: true, provider: 'firebase', data: fresh };
    } catch (err) {
      return { ok: false, provider: 'firebase', error: err.message, data: loadLocalCache() };
    }
  }

  // 2. Default Global Free Cloud Server (textdb.dev HTTPS CORS API)
  try {
    const res = await fetch(`${CLOUD_API_URL}?_t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store'
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const text = await res.text();
    if (!text || !text.trim()) {
      const fresh = createCleanProductionState();
      await pushCloudState(fresh);
      return { ok: true, provider: 'cloud', data: fresh };
    }
    const parsed = JSON.parse(text);
    const data = ensureAdminPresent(parsed);
    saveLocalCache(data);
    return { ok: true, provider: 'cloud', data };
  } catch (err) {
    return { ok: false, provider: 'local', error: err.message, data: loadLocalCache() };
  }
}

export async function pushCloudState(state) {
  const payload = ensureAdminPresent({ ...state, updatedAt: Date.now() });
  saveLocalCache(payload);

  // 1. Optional Firebase Firestore mode
  const fsDb = getFirestoreDb();
  if (fsDb) {
    try {
      const ref = doc(fsDb, 'shaghilni', 'state_v5');
      await setDoc(ref, payload);
      return { ok: true, provider: 'firebase', data: payload };
    } catch (err) {
      return { ok: false, provider: 'firebase', error: err.message, data: payload };
    }
  }

  // 2. Default Global Free Cloud Server (textdb.dev HTTPS CORS API)
  try {
    const res = await fetch(CLOUD_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return { ok: true, provider: 'cloud', data: payload };
  } catch (err) {
    return { ok: false, provider: 'local', error: err.message, data: payload };
  }
}
