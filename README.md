# شغلني (Shaghelny) — Setup & Run Guide

**Course:** CIS 499 — Graduation Project (Yarmouk University)  
**Team:** Ahmad (`2022902008@ses.yu.edu.jo`) & Zakaria (`2022802011@ses.yu.edu.jo`)

---

## 1. What Is Inside This Package

| Folder / File | Purpose |
|---|---|
| `prototype/` | **Full-Stack Web Application** (PHP 8 + MySQL + Bootstrap 5) — ready to run |
| `schema_and_samples.sql` | **Database Schema & Seed Data** (creates `shaghelny_db` + all 17 tables + demo accounts) |
| `backend/` | Standalone JSON REST API (`backend/api/*.php`) + `API_DOCUMENTATION.md` + `backend/database/schema_and_samples.sql` |
| `README.md` | Setup and troubleshooting guide |

---

## 2. How to Run the Website (Step-by-Step)

### Step 1: Install XAMPP (PHP 8.0 or higher required)
1. Download and install **XAMPP** (with **PHP 8.0 / 8.1 / 8.2+**).
2. Open **XAMPP Control Panel** and click **Start** on both **Apache** and **MySQL** (both must show green).

### Step 2: Place the Project Folder in `htdocs`
1. Extract this zip file into your XAMPP `htdocs` folder (usually `C:\xampp\htdocs\` or `D:\XAMPP\htdocs\`).
2. Make sure the final path to `index.php` is:
   ```text
   <XAMPP>\htdocs\shaghelny\prototype\index.php
   ```
   *(Important: avoid double nesting like `htdocs\shaghelny\shaghelny\prototype\`.)*

### Step 3: Import the Database (`schema_and_samples.sql`)
1. Open your browser and go to: **`http://localhost/phpmyadmin/`**
2. Click the **Import** tab at the top.
3. Click **Choose File** and select **`schema_and_samples.sql`** from the `shaghelny` folder.
4. Scroll down and click **Import** (or **Go**).
   - You do **not** need to create the database manually — `schema_and_samples.sql` automatically creates `shaghelny_db` and loads all 17 tables and sample Irbid data.

### Step 4: Open the Website
Visit in your browser:
👉 **`http://localhost/shaghelny/prototype/`**

---

## 3. Demo Accounts & Testing

All seeded demo accounts use the password: **`password123`**

| Role | Email | Notes |
|---|---|---|
| **Worker (Student)** | `sara.student@ses.yu.edu.jo` | Yarmouk student, 4.9★ |
| **Worker (Barista)** | `omar.k@gmail.com` | 4.7★ |
| **Store (Verified)** | `contact@albaraka-cafe.jo` | Al-Baraka Café, University St. |
| **Store (Verified)** | `info@irbid-center-retail.jo` | City Center Fashion |
| **Super Admin** | `admin@shaghelny.jo` | Verifies stores, audits early dismiss logs, resolves reports |

* **Quick Login Tip:** On `login.php`, click any button under **Demo Accounts** to auto-fill the email and password, then click **Sign In**.
* **Testing Registration + SMS OTP:** Click **Register**, use a Jordanian mobile format (`079XXXXXXX`, `078XXXXXXX`, or `077XXXXXXX`), and on the verification screen look at the **Simulated SMS Inbox (Demo Mode)** card to read/auto-fill the 6-digit OTP code.

---

## 4. Troubleshooting (If Something Doesn't Work)

| Problem | Cause & Fix |
|---|---|
| **404 Not Found** | Check your folder nesting. The URL `http://localhost/shaghelny/prototype/` expects `htdocs\shaghelny\prototype\index.php`. |
| **Parse error / syntax error** | Your XAMPP PHP version is older than **PHP 8.0** (this project uses PHP 8 `match` expressions and typed properties). Upgrade XAMPP to PHP 8.0+. |
| **Database Connection Error (1049 / 1045 / 2002)** | 1) Make sure **MySQL** is started in XAMPP.<br>2) Make sure `schema_and_samples.sql` was imported.<br>3) If your MySQL uses a non-empty password or port `3307` instead of `3306`, update `DB_PASS` / `DB_PORT` in `prototype/config/db.php` (and `backend/config/Database.php`). |
| **Image upload fails** | Ensure `prototype/uploads/profiles/` and `prototype/uploads/logos/` exist and are writable. |
| **New store cannot post orders** | By design, newly registered stores require Admin approval. Log in as `admin@shaghelny.jo` and click **Approve & Verify** on the store. |
