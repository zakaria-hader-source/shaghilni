# شغلني (Shaghelny) — Full-Stack Web App Prototype (PHP & MySQL)

### Course Information
* **Course:** CIS 499 — Graduation Project (1st Semester, 2026-2027)
* **University:** Yarmouk University
* **Supervisors:** Dr. Rami Malkawi & Dr. Abrar Alabed Alhaq
* **Team Members:** 
  * Ahmad (2022902008) — Database, Backend & Full-Stack Prototype
  * Zakaria (2022802011) — UI Design & Frontend

---

## 1. Quick Setup Guide

1. Start **Apache** and **MySQL** in **XAMPP Control Panel** (**PHP 8.0+** required).
2. Open phpMyAdmin (`http://localhost/phpmyadmin/`), go to **Import**, and select:
   `schema_and_samples.sql` (it creates `shaghelny_db` and all tables automatically).
3. Access the site at:
   `http://localhost/shaghelny/prototype/`

---

## 2. Authentication & Demo Credentials

Real password hashing (`password_hash` / `password_verify`) and PHP session management are active across all accounts.

* **Register New Account:** Click **Register** in the top bar to register a new **Part-Timer (Age >= 18)** or **Store (Business)** directly in MySQL.
* **Seeded Demo Accounts (Password for all: `password123`):**
  * **Worker (Sara Al-Bataineh):** `sara.student@ses.yu.edu.jo`
  * **Worker (Omar Khasawneh):** `omar.k@gmail.com`
  * **Store (Al-Baraka Café):** `contact@albaraka-cafe.jo`
  * **Store (City Center Fashion):** `info@irbid-center-retail.jo`
  * **Super Admin:** `admin@shaghelny.jo`

---

## 3. Covered Functional Requirements

1. **Real Authentication & Profile Management:** Login, Logout, Worker Registration (age >= 18 + skills), Business Registration (pending verification), Edit Profile & Change Password.
2. **1-Click Job Orders & Matching:** Verified stores post part-timer orders; workers search/filter by city, category, and keywords with profile matching.
3. **Applications Workflow:** Apply with cover note, withdraw pending application, accept/reject applicants (auto-creates `Shift` & updates slots), cascading cancellation.
4. **Shift Time Tracking & Earnings:** Check-in, Check-out, No-Show, automatic calculation of hours worked and earnings (JOD).
5. **Early Dismiss Legal Record:** Either party can trigger Early Dismiss with mandatory reason & notes; pro-rates pay and locks permanent audit entry in `reports`.
6. **Two-Way Ratings & Warnings:** Bidirectional 1–5 star ratings, automatic profile average updates, and system warning alerts when average drops below 2.0★ after 5+ ratings.
7. **Store Favorites & Direct Call Consent:** Stores save favorite workers; workers toggle Direct Call consent ON/OFF or remove themselves anytime.
8. **Permanent Offers ("Try Before You Hire"):** Stores send permanent employment offers (enforced only after >= 1 completed shift), withdraw pending offers, and workers accept/decline.
9. **Notifications & Admin Oversight:** Real-time unread notification center, store verification, user activate/suspend controls, Early Dismiss legal audit log, and dispute/report resolution.
