# شغلني (Shaghilni) — Production Documentation

**Live Permanent URL:** https://zakaria-hader-source.github.io/shaghilni/  
**GitHub Repository:** https://github.com/zakaria-hader-source/shaghilni  
**Course:** CIS 499 — Graduation Project (Yarmouk University, Irbid, Jordan)  
**Team:** Zakaria Hader & Ahmad Shobash

---

## 1. Architecture & Free Cloud Server

- **Frontend Hosting:** Static React 18 + Vite + Tailwind CSS app hosted 24/7 on **GitHub Pages** (`gh-pages` branch), completely independent of any local PC or XAMPP installation.
- **Global Free Cloud Database (`src/services/cloudDb.js`):**
  - Connected by default to `https://textdb.dev/api/data/shaghilni-prod-irbid-2026-v5` (free HTTPS CORS-enabled cloud storage, synced every 4 seconds and immediately on every mutation across all devices worldwide).
  - Also includes native **Firebase Firestore** (`firebase/firestore`) support — the System Administrator can optionally paste a custom `firebaseConfig` JSON directly inside the Admin Dashboard without editing code.
- **Clean Real-World Production State:**
  - All fake/demo workers, fake stores, sample shifts, and demo reports have been deleted.
  - Only the real System Administrator account (`zakariahader278@gmail.com`) is seeded.

---

## 2. Feature Summary

### 2.1 Home Page (`src/components/HomePage.jsx`)
- Enterprise portal layout inspired by Broadcom Support: clean white navigation bar, sub-nav strip, full-width navy-to-crimson gradient hero banner with unified search + category dropdown, horizontal-divider **Find Solutions** 3-card section, floating quick-help widget, and live cloud-synced open shifts preview.
- **Real Irbid, Jordan Workplace Gallery (`public/images/irbid/`):** Displays real photographs from Downtown Irbid (Clock Square & Al-Basha Pastries), Al-Barha Street shops, Al-Hashemi Street market, Jordanian souq vendors, and local maintenance workshops.

### 2.2 Authentication & Masked Admin (`src/components/LoginScreen.jsx`)
- Only two portals are visible on Login: **Looking for Work (`أدور على شغل`)** and **Shop Owner (`صاحب محل / مطعم`)**.
- **Masked System Administrator:** No Admin card or option is visible. Signing in with `zakariahader278@gmail.com` inside the **Looking for Work** tab silently routes to `AdminView`.
- **Worker & Store Registration:**
  - **Workers** register with validated Jordanian mobile (`07XXXXXXXX`), residence, optional compressed profile photo, and selection from **24 skills**.
  - **Stores** register with Business Name, Owner Name, Commercial Registration Number (`CR No.`), Business Type, phone, address, and optional store logo. New stores are created with `verificationStatus: 'pending'` and **cannot sign in** until approved by the System Administrator in the CR Verification Queue.

### 2.3 Language — Standard Modern Arabic & English (`src/data/mockData.js`)
- Clean, natural RTL **Modern Standard Arabic** across all pages, modals, toasts, and contract templates, with 1-click toggle to English.

### 2.4 Expanded Skills Catalog (24 Skills + Custom Skills)
- Available consistently in:
  1. Worker Registration (`LoginScreen.jsx`)
  2. Store Shift Ordering (`StoreView.jsx`)
  3. Profile Customization (`ProfileSettingsModal.jsx` — also supports adding custom skills)

### 2.5 Profile Customization (`src/components/ProfileSettingsModal.jsx`)
- Available on both **Worker** and **Store** dashboards to upload/change profile photo or store logo (client-side compressed JPEG), update name, registered phone number (`07XXXXXXXX`), city/residence/address, bio/business type, skills, and password.

### 2.6 Camera QR Check-In & Store Random QR Generator
- **Store (`StoreView.jsx`):** Uses `qrcode` to generate a scannable **random QR code** (`SHAGHILNI|STORE:<email>|CODE:<8-char>`), synced to the cloud, with **Generate Random QR Code** and **Fullscreen Counter Display** buttons.
- **Worker (`WorkerView.jsx`):** Clicking Clock In opens a **real camera QR scanner** (`navigator.mediaDevices.getUserMedia` + `jsQR`) with explicit camera permission prompt and a **Close (`✕` / إغلاق)** button. There is **no bypass button** — the shift clock will not start unless the worker scans the store's active QR code.

### 2.7 Persistent Shift Timer, Overtime & Exact Pro-Rated Receipts
- Shift elapsed time is computed from persisted `clockInTimestamp` so it never resets on logout/reload.
- **Overtime:** The clock **never auto-stops** when `durationHours` is reached; it keeps ticking and counting exact earnings continuously while displaying a live **Overtime 🔥** badge and overtime duration.
- **Exact Pay & Early Dismiss Receipts:** Both normal Clock-Out and Worker Early Dismiss calculate strictly pro-rated pay (`(elapsedSeconds / 3600) * hourlyPay`) and immediately present a **Digital Earnings Receipt** (for Early Dismiss, marked as Early Termination Earnings Receipt with the logged reason).

### 2.8 Store Calendar Ordering, Worker Reviews Viewer & Favorites Consent
- **Store Calendar Picker:** Supports both Instant and Calendar-scheduled orders with monthly calendar grid, time presets, and scheduled shifts list.
- **Employee Skills & Reviews Modal:** Stores can inspect any applicant, on-duty worker, or favorite worker to see all their skills and every review left by other stores.
- **Worker Favorites (Registered Number Only):** Workers can only share/hide their **registered account phone number** with stores that favorited them (custom number input removed).

### 2.9 Permanent Offers, Contracts (PDF or In-App Template) & Offers/Reviews Manager
- **Send Permanent Offer Modal (`StoreView.jsx`):** Stores can either **upload a PDF contract** OR **write a contract inside the app** starting from an auto-filled employment contract template (`buildDefaultContractTemplate`).
- **Offers & Reviews Manager (`src/components/OffersAndReviewsModal.jsx`):** Accessible via a dedicated button on both Worker and Store dashboards, organizing offers into **Present (Pending)**, **Future (Accepted)**, and **Past (Declined / Withdrawn / Completed)** — with contract viewing/PDF download, Accept/Decline/Withdraw controls, and a full **Worker Reviews** tab.
