# شغلني (Shaghelny) — REST API Documentation

* **Backend Developer:** Ahmad (2022902008)
* **Frontend Developer / UI:** Zakaria (2022802011)
* **Base URL:** `http://localhost/shaghelny/backend/api/`
* **Response Format:** `application/json; charset=utf-8` (CORS Enabled)

---

## 1. Response Structure

All API responses follow a uniform JSON structure:

### Success Response:
```json
{
  "success": true,
  "message": "Operation description",
  "data": { ... }
}
```

### Error Response:
```json
{
  "success": false,
  "error": "Error description",
  "details": null
}
```

---

## 2. Authentication & Profiles (`/api/auth.php`)

### 2.1 User Login
* **Method:** `POST`
* **URL:** `/api/auth.php?action=login`
* **Body:**
```json
{
  "email": "contact@albaraka-cafe.jo",
  "password": "password123"
}
```
* **Response (200 OK):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user_id": 2,
    "email": "contact@albaraka-cafe.jo",
    "role": "business",
    "display_name": "Al-Baraka Café",
    "city": "Irbid",
    "rating": 4.8,
    "is_verified": true
  }
}
```

### 2.2 Worker Registration (Age $\ge 18$)
* **Method:** `POST`
* **URL:** `/api/auth.php?action=register_worker`
* **Body:**
```json
{
  "email": "sara.student@ses.yu.edu.jo",
  "password": "SecurePassword123",
  "phone_number": "0795556677",
  "first_name": "Sara",
  "last_name": "Al-Bataineh",
  "date_of_birth": "2004-03-15",
  "gender": "female",
  "city": "Irbid",
  "area": "Al-Rabieh",
  "bio": "Business student at Yarmouk University."
}
```

### 2.3 Business / Store Registration
* **Method:** `POST`
* **URL:** `/api/auth.php?action=register_business`
* **Body:**
```json
{
  "email": "owner@cafe.jo",
  "password": "SecurePassword123",
  "phone_number": "0781112233",
  "business_name": "Downtown Roastery",
  "business_type": "Café",
  "owner_name": "Zaid Al-Omari",
  "city": "Irbid",
  "address": "University Street, Near Gate 3",
  "commercial_registration_no": "CR-IRB-48190"
}
```

---

## 3. Job Orders & Applications (`/api/jobs.php`)

### 3.1 Browse Open Jobs (Filtered by City / Category)
* **Method:** `GET`
* **URL:** `/api/jobs.php?city=Irbid&category_id=1`
* **Response (200 OK):** Returns array of open shift listings in Irbid.

### 3.2 Order a Part-Timer (Store Creates Shift Order)
* **Method:** `POST`
* **URL:** `/api/jobs.php?action=create`
* **Body:**
```json
{
  "business_id": 2,
  "category_id": 1,
  "title": "Weekend Evening Barista Helper",
  "description": "Black shirt required, report to manager.",
  "city": "Irbid",
  "location_address": "University Street, Al-Baraka Café",
  "date": "2026-11-15",
  "start_time": "17:00:00",
  "end_time": "22:00:00",
  "hourly_pay": 3.50,
  "slots_needed": 2,
  "requirements": "Basic customer service"
}
```

### 3.3 Apply to a Job Order (Worker)
* **Method:** `POST`
* **URL:** `/api/jobs.php?action=apply`
* **Body:**
```json
{
  "job_id": 101,
  "worker_id": 4,
  "message": "Available on Thursday afternoon, 5 minutes from campus."
}
```

### 3.4 List Applicants for a Job (Store)
* **Method:** `GET`
* **URL:** `/api/jobs.php?action=applicants&job_id=101&business_id=2`
* **Response:** Returns applicants with age, rating, completed shifts, and contact info.

### 3.5 Accept / Reject Applicant (Store)
* **Method:** `POST`
* **URL:** `/api/jobs.php?action=respond`
* **Body:**
```json
{
  "application_id": 201,
  "business_id": 2,
  "status": "accepted"
}
```
> **Note:** Accepting an applicant automatically creates the confirmed `Shift` record and updates slots!

---

## 4. Shift Lifecycle & Early Dismiss (`/api/shifts.php`)

### 4.1 Get Shifts
* **Worker Shifts:** `GET /api/shifts.php?worker_id=4`
* **Store Shifts:** `GET /api/shifts.php?business_id=2`

### 4.2 Check In (Arrival at Store)
* **Method:** `POST`
* **URL:** `/api/shifts.php?action=check_in`
* **Body:**
```json
{
  "shift_id": 301,
  "user_id": 4
}
```

### 4.3 Normal Check Out (Shift Completion)
* **Method:** `POST`
* **URL:** `/api/shifts.php?action=check_out`
* **Body:**
```json
{
  "shift_id": 301,
  "user_id": 4
}
```
> **Note:** Calculates total hours elapsed and total pay automatically (e.g. 5.0 hrs $\times$ 3.50 JOD = 17.50 JOD).

### 4.4 Early Dismiss Flow (Mandatory Legal Reason)
* **Method:** `POST`
* **URL:** `/api/shifts.php?action=early_dismiss`
* **Body:**
```json
{
  "shift_id": 302,
  "user_id": 2,
  "ended_early_by": "store",
  "early_dismiss_reason": "No more work available / shift slowed down",
  "early_dismiss_notes": "Store closed early due to weather conditions."
}
```
> **Legal Security:** Pro-rates pay for hours worked, sets status to `dismissed_early`, and locks permanent uneditable dispute record into `reports`.

---

## 5. Reviews, Ratings & Offers (`/api/reviews.php`)

### 5.1 Submit Two-Way Review (1 to 5 Stars)
* **Method:** `POST`
* **URL:** `/api/reviews.php?action=submit`
* **Body:**
```json
{
  "shift_id": 301,
  "reviewer_id": 2,
  "reviewee_id": 4,
  "rating": 5,
  "comment": "Sara handled the rush very politely and efficiently!"
}
```
> **Warning Logic:** Automatically recalculates average rating. If user's average drops below 2.0★ with $\ge 5$ shifts, triggers system warning notification.

### 5.2 Add Worker to Store Favorites
* **Method:** `POST`
* **URL:** `/api/reviews.php?action=favorite`
* **Body:**
```json
{
  "business_id": 2,
  "worker_id": 4,
  "allow_direct_call": true
}
```

### 5.3 Send Permanent Offer ("Try Before You Hire")
* **Method:** `POST`
* **URL:** `/api/reviews.php?action=offer`
* **Body:**
```json
{
  "business_id": 2,
  "worker_id": 4,
  "job_title": "Part-Time Shift Lead & Barista",
  "offered_salary": 280.00,
  "description": "Fixed 20 hours/week schedule around university classes."
}
```

### 5.4 Respond to Permanent Offer (Worker)
* **Method:** `POST`
* **URL:** `/api/reviews.php?action=respond_offer`
* **Body:**
```json
{
  "offer_id": 501,
  "worker_id": 4,
  "status": "accepted"
}
```

---

## 6. Admin & Legal Audit (`/api/admin.php`)

* **Platform Stats:** `GET /api/admin.php?action=stats`
* **Early Dismiss Legal Audit Logs:** `GET /api/admin.php?action=dismiss_logs`
* **Low Rating Warnings (< 2.0★):** `GET /api/admin.php?action=warnings`
* **Verify Store:** `POST /api/admin.php?action=verify` with `{"business_id": 2}`
