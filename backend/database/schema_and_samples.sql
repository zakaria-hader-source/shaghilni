-- ============================================================================
-- شغلني (Shaghelny) — Database Schema & Sample Seed Data
-- Course: CIS 499 - Graduation Project (Yarmouk University)
-- Team Members: Ahmad (2022902008) & Zakaria (2022802011)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS shaghelny_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
USE shaghelny_db;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS reports;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS permanent_offers;
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS store_favorites;
DROP TABLE IF EXISTS shifts;
DROP TABLE IF EXISTS applications;
DROP TABLE IF EXISTS job_skills;
DROP TABLE IF EXISTS job_posts;
DROP TABLE IF EXISTS worker_skills;
DROP TABLE IF EXISTS skills;
DROP TABLE IF EXISTS job_categories;
DROP TABLE IF EXISTS admins;
DROP TABLE IF EXISTS businesses;
DROP TABLE IF EXISTS workers;
DROP TABLE IF EXISTS phone_otps;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- 1. USERS (Base Authentication Table)
-- ============================================================================
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone_number VARCHAR(20) NOT NULL,
    is_phone_verified BOOLEAN DEFAULT FALSE,
    role ENUM('worker', 'business', 'admin') NOT NULL,
    profile_picture VARCHAR(500) NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 1B. PHONE_OTPS (SMS Text Verification Codes for Registration)
-- ============================================================================
CREATE TABLE phone_otps (
    otp_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    phone_number VARCHAR(20) NOT NULL,
    otp_code VARCHAR(6) NOT NULL,
    expires_at DATETIME NOT NULL,
    attempts INT NOT NULL DEFAULT 0,
    is_used BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_otp_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 2. WORKERS (Profile for Part-Timers / Job Seekers)
-- ============================================================================
CREATE TABLE workers (
    worker_id INT PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    date_of_birth DATE NOT NULL,
    gender ENUM('male', 'female') NOT NULL,
    marital_status ENUM('single', 'married', 'other') NULL,
    is_studying BOOLEAN DEFAULT FALSE,
    education_level VARCHAR(100) NULL,
    university VARCHAR(150) NULL,
    national_id VARCHAR(30) NULL,
    city VARCHAR(100) NOT NULL DEFAULT 'Irbid',
    area VARCHAR(150) NULL,
    bio TEXT NULL,
    work_experience TEXT NULL,
    languages VARCHAR(200) NULL,
    availability_status ENUM('available', 'busy', 'unavailable') DEFAULT 'available',
    availability_schedule VARCHAR(300) NULL,
    max_travel_distance_km INT DEFAULT 10,
    emergency_contact VARCHAR(150) NULL,
    preferred_payment_method ENUM('cash', 'bank', 'wallet') DEFAULT 'cash',
    average_rating DECIMAL(2, 1) DEFAULT 0.0,
    total_completed_shifts INT DEFAULT 0,
    CONSTRAINT fk_worker_user FOREIGN KEY (worker_id) 
        REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3. BUSINESSES (Profile for Stores, Cafes, Restaurants, etc.)
-- ============================================================================
CREATE TABLE businesses (
    business_id INT PRIMARY KEY,
    business_name VARCHAR(200) NOT NULL,
    business_type VARCHAR(100) NOT NULL,
    owner_name VARCHAR(150) NOT NULL,
    city VARCHAR(100) NOT NULL DEFAULT 'Irbid',
    address VARCHAR(300) NOT NULL,
    latitude DECIMAL(10, 7) NULL,
    longitude DECIMAL(10, 7) NULL,
    description TEXT NULL,
    commercial_registration_no VARCHAR(50) NULL, -- Ministry Registration No. (رقم التسجيل) verified against 2027 Irbid Chamber registry
    store_logo VARCHAR(500) NULL,
    opening_hours VARCHAR(150) NULL,
    arrival_instructions TEXT NULL,
    default_hourly_pay DECIMAL(6, 2) DEFAULT 3.50,
    default_slots_needed INT DEFAULT 1,
    qr_token VARCHAR(64) NULL,
    average_rating DECIMAL(2, 1) DEFAULT 0.0,
    is_verified BOOLEAN DEFAULT FALSE,
    rejection_reason VARCHAR(255) NULL,
    CONSTRAINT fk_business_user FOREIGN KEY (business_id) 
        REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 4. ADMINS (System Administrators)
-- ============================================================================
CREATE TABLE admins (
    admin_id INT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    admin_level ENUM('super', 'moderator') DEFAULT 'moderator',
    CONSTRAINT fk_admin_user FOREIGN KEY (admin_id) 
        REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 5. JOB CATEGORIES
-- ============================================================================
CREATE TABLE job_categories (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    name_en VARCHAR(100) NOT NULL UNIQUE,
    name_ar VARCHAR(100) NOT NULL UNIQUE,
    icon VARCHAR(255) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 6. SKILLS
-- ============================================================================
CREATE TABLE skills (
    skill_id INT AUTO_INCREMENT PRIMARY KEY,
    name_en VARCHAR(100) NOT NULL UNIQUE,
    name_ar VARCHAR(100) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 7. WORKER_SKILLS (Junction: Worker <-> Skill)
-- ============================================================================
CREATE TABLE worker_skills (
    worker_id INT NOT NULL,
    skill_id INT NOT NULL,
    PRIMARY KEY (worker_id, skill_id),
    CONSTRAINT fk_ws_worker FOREIGN KEY (worker_id) 
        REFERENCES workers(worker_id) ON DELETE CASCADE,
    CONSTRAINT fk_ws_skill FOREIGN KEY (skill_id) 
        REFERENCES skills(skill_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 8. JOB POSTS (Orders / Shift Requests by Stores)
-- ============================================================================
CREATE TABLE job_posts (
    job_id INT AUTO_INCREMENT PRIMARY KEY,
    business_id INT NOT NULL,
    category_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    city VARCHAR(100) NOT NULL DEFAULT 'Irbid',
    location_address VARCHAR(300) NOT NULL,
    date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    order_mode ENUM('instant', 'calendar') NOT NULL DEFAULT 'instant',
    hourly_pay DECIMAL(6, 2) NOT NULL,
    slots_needed INT NOT NULL DEFAULT 1,
    slots_filled INT NOT NULL DEFAULT 0,
    status ENUM('open', 'filled', 'in_progress', 'completed', 'cancelled') DEFAULT 'open',
    requirements TEXT NULL,
    gender_preference ENUM('any', 'male', 'female') DEFAULT 'any',
    language_preference VARCHAR(100) NULL,
    dress_code VARCHAR(200) NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_job_business FOREIGN KEY (business_id) 
        REFERENCES businesses(business_id) ON DELETE CASCADE,
    CONSTRAINT fk_job_category FOREIGN KEY (category_id) 
        REFERENCES job_categories(category_id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 8B. JOB_SKILLS (Junction: Job Post <-> Required Skills)
-- ============================================================================
CREATE TABLE job_skills (
    job_id INT NOT NULL,
    skill_id INT NOT NULL,
    PRIMARY KEY (job_id, skill_id),
    CONSTRAINT fk_js_job FOREIGN KEY (job_id) 
        REFERENCES job_posts(job_id) ON DELETE CASCADE,
    CONSTRAINT fk_js_skill FOREIGN KEY (skill_id) 
        REFERENCES skills(skill_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 9. APPLICATIONS (Worker Applications to Job Posts)
-- ============================================================================
CREATE TABLE applications (
    application_id INT AUTO_INCREMENT PRIMARY KEY,
    job_id INT NOT NULL,
    worker_id INT NOT NULL,
    status ENUM('pending', 'accepted', 'rejected', 'withdrawn') DEFAULT 'pending',
    message TEXT NULL,
    applied_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    responded_at DATETIME NULL,
    UNIQUE KEY uq_job_worker (job_id, worker_id),
    CONSTRAINT fk_app_job FOREIGN KEY (job_id) 
        REFERENCES job_posts(job_id) ON DELETE CASCADE,
    CONSTRAINT fk_app_worker FOREIGN KEY (worker_id) 
        REFERENCES workers(worker_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 10. SHIFTS (Work Assignments, Time Tracking & Early Dismissal Logging)
-- ============================================================================
CREATE TABLE shifts (
    shift_id INT AUTO_INCREMENT PRIMARY KEY,
    job_id INT NOT NULL,
    worker_id INT NOT NULL,
    check_in_time DATETIME NULL,
    check_out_time DATETIME NULL,
    qr_verified BOOLEAN DEFAULT FALSE,
    status ENUM('upcoming', 'in_progress', 'completed', 'no_show', 'cancelled', 'dismissed_early') DEFAULT 'upcoming',
    total_hours DECIMAL(4, 2) NULL,
    total_pay DECIMAL(8, 2) NULL,
    ended_early_by ENUM('store', 'worker') NULL,
    early_dismiss_reason VARCHAR(255) NULL,
    early_dismiss_notes TEXT NULL,
    UNIQUE KEY uq_shift_job_worker (job_id, worker_id),
    CONSTRAINT fk_shift_job FOREIGN KEY (job_id) 
        REFERENCES job_posts(job_id) ON DELETE CASCADE,
    CONSTRAINT fk_shift_worker FOREIGN KEY (worker_id) 
        REFERENCES workers(worker_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 11. STORE_FAVORITES (Stores saving favorite workers with direct call pref)
-- ============================================================================
CREATE TABLE store_favorites (
    business_id INT NOT NULL,
    worker_id INT NOT NULL,
    allow_direct_call BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (business_id, worker_id),
    CONSTRAINT fk_fav_business FOREIGN KEY (business_id) 
        REFERENCES businesses(business_id) ON DELETE CASCADE,
    CONSTRAINT fk_fav_worker FOREIGN KEY (worker_id) 
        REFERENCES workers(worker_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 12. REVIEWS (Bidirectional Ratings & Feedback)
-- ============================================================================
CREATE TABLE reviews (
    review_id INT AUTO_INCREMENT PRIMARY KEY,
    shift_id INT NOT NULL,
    reviewer_id INT NOT NULL,
    reviewee_id INT NOT NULL,
    rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_shift_reviewer (shift_id, reviewer_id),
    CONSTRAINT fk_rev_shift FOREIGN KEY (shift_id) 
        REFERENCES shifts(shift_id) ON DELETE CASCADE,
    CONSTRAINT fk_rev_reviewer FOREIGN KEY (reviewer_id) 
        REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_rev_reviewee FOREIGN KEY (reviewee_id) 
        REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 13. PERMANENT OFFERS ("Try Before You Hire" Conversion to Ongoing Job)
-- ============================================================================
CREATE TABLE permanent_offers (
    offer_id INT AUTO_INCREMENT PRIMARY KEY,
    business_id INT NOT NULL,
    worker_id INT NOT NULL,
    job_title VARCHAR(200) NOT NULL,
    description TEXT NULL,
    offered_salary DECIMAL(8, 2) NULL,
    contract_method ENUM('template', 'pdf') DEFAULT 'template',
    contract_text LONGTEXT NULL,
    pdf_data LONGTEXT NULL,
    status ENUM('pending', 'accepted', 'declined', 'withdrawn') DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    responded_at DATETIME NULL,
    CONSTRAINT fk_po_business FOREIGN KEY (business_id) 
        REFERENCES businesses(business_id) ON DELETE CASCADE,
    CONSTRAINT fk_po_worker FOREIGN KEY (worker_id) 
        REFERENCES workers(worker_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 14. NOTIFICATIONS (System & Activity Alerts)
-- ============================================================================
CREATE TABLE notifications (
    notification_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    type ENUM('application_update', 'shift_reminder', 'new_review', 'permanent_offer', 'early_dismiss', 'warning', 'system') NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_user FOREIGN KEY (user_id) 
        REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 15. REPORTS (Disputes, Violations & Complaints)
-- ============================================================================
CREATE TABLE reports (
    report_id INT AUTO_INCREMENT PRIMARY KEY,
    reporter_id INT NOT NULL,
    reported_id INT NOT NULL,
    shift_id INT NULL,
    reason VARCHAR(200) NOT NULL,
    details TEXT NULL,
    status ENUM('pending', 'reviewed', 'resolved', 'dismissed') DEFAULT 'pending',
    admin_notes TEXT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_rep_reporter FOREIGN KEY (reporter_id) 
        REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_rep_reported FOREIGN KEY (reported_id) 
        REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_rep_shift FOREIGN KEY (shift_id) 
        REFERENCES shifts(shift_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================================
-- SEED DATA (Realistic Irbid Context)
-- ============================================================================

INSERT INTO job_categories (category_id, name_en, name_ar, icon) VALUES
(1, 'Food & Beverage', 'مطاعم ومقاهي', 'utensils'),
(2, 'Retail & Cashier', 'محلات تجارية وكاشير', 'shopping-cart'),
(3, 'Event Staff', 'تنظيم فعاليات ومناسبات', 'calendar-star'),
(4, 'Hospitality & Cleaning', 'ضيافة ونظافة', 'sparkles');

INSERT INTO skills (skill_id, name_en, name_ar) VALUES
(1, 'Waiter / Waitress', 'نادل / ويتر'),
(2, 'Barista', 'باريستا وإعداد قهوة'),
(3, 'Cashier & POS Handling', 'محاسب / كاشير'),
(4, 'Customer Service', 'خدمة عملاء'),
(5, 'Food Prep & Kitchen Help', 'مساعد مطبخ وتجهيز'),
(6, 'Event Ushering & Organization', 'تنظيم واستقبال فعاليات');

-- Users & Profiles (Default demo password for all seeded accounts: password123)
INSERT INTO users (user_id, email, password_hash, phone_number, is_phone_verified, role, is_active) VALUES
(1, 'admin@shaghelny.jo', '$2y$10$E99fbAvZXtvLU762VcyIIOqGnD/vr9c2zvtCKaQU69xsD651lGCx6', '0790000001', TRUE, 'admin', TRUE),
(2, 'contact@albaraka-cafe.jo', '$2y$10$E99fbAvZXtvLU762VcyIIOqGnD/vr9c2zvtCKaQU69xsD651lGCx6', '0781112233', TRUE, 'business', TRUE),
(3, 'info@irbid-center-retail.jo', '$2y$10$E99fbAvZXtvLU762VcyIIOqGnD/vr9c2zvtCKaQU69xsD651lGCx6', '0772223344', TRUE, 'business', TRUE),
(4, 'sara.student@ses.yu.edu.jo', '$2y$10$E99fbAvZXtvLU762VcyIIOqGnD/vr9c2zvtCKaQU69xsD651lGCx6', '0795556677', TRUE, 'worker', TRUE),
(5, 'omar.k@gmail.com', '$2y$10$E99fbAvZXtvLU762VcyIIOqGnD/vr9c2zvtCKaQU69xsD651lGCx6', '0786667788', TRUE, 'worker', TRUE),
(6, 'noor.h@gmail.com', '$2y$10$E99fbAvZXtvLU762VcyIIOqGnD/vr9c2zvtCKaQU69xsD651lGCx6', '0777778899', TRUE, 'worker', TRUE);

INSERT INTO admins (admin_id, full_name, admin_level) VALUES
(1, 'Ahmad & Zakaria Admin', 'super');

INSERT INTO businesses (business_id, business_name, business_type, owner_name, city, address, latitude, longitude, description, commercial_registration_no, opening_hours, arrival_instructions, default_hourly_pay, default_slots_needed, average_rating, is_verified) VALUES
(2, 'Al-Baraka Café', 'Café & Restaurant', 'Abu Khaled Al-Omari', 'Irbid', 'University Street, Near Gate 3 of Yarmouk University', 32.5364000, 35.8550000, 'Popular café with high foot traffic from university students.', 'CR-IRB-48190', '08:00 - 00:00', 'Use main University St entrance and ask for Abu Khaled at the counter.', 3.50, 2, 4.8, TRUE),
(3, 'City Center Fashion', 'Retail Store', 'Mahmoud Al-Zoubi', 'Irbid', 'Baghdad Street, City Center Mall, Floor 2', 32.5512000, 35.8511000, 'Boutique clothing store needing extra staff on seasonal sales.', 'CR-IRB-90211', '10:00 - 22:00', 'Go to 2nd Floor store desk and ask for Shift Manager Mahmoud.', 4.00, 1, 4.5, TRUE);

INSERT INTO workers (worker_id, first_name, last_name, date_of_birth, gender, marital_status, is_studying, education_level, university, national_id, city, area, bio, work_experience, languages, availability_status, availability_schedule, max_travel_distance_km, emergency_contact, preferred_payment_method, average_rating, total_completed_shifts) VALUES
(4, 'Sara', 'Al-Bataineh', '2004-03-15', 'female', 'single', TRUE, 'Bachelor', 'Yarmouk University', '2000451234', 'Irbid', 'Al-Rabieh', 'Business student at Yarmouk University looking for flexible afternoon shifts.', '1 year cafe server & cashier', 'Arabic, English', 'available', 'Sun, Tue, Thu, Fri (14:00 - 22:00)', 8, '0791110001 (Mother)', 'cash', 4.9, 8),
(5, 'Omar', 'Khasawneh', '2003-08-20', 'male', 'single', TRUE, 'Bachelor', 'JUST', '2000389123', 'Irbid', 'University District', 'Experienced barista and cashier seeking evening shifts.', '2 years specialty barista', 'Arabic, English', 'available', 'Thu, Fri, Sat (16:00 - 23:00)', 12, '0782220002 (Father)', 'wallet', 4.7, 5),
(6, 'Noor', 'Haddad', '2002-11-05', 'female', 'single', FALSE, 'Bachelor', 'Yarmouk University', '2000277456', 'Irbid', 'Aidoun', 'Recent graduate interested in customer service and event staffing.', 'Event ushering & customer desk', 'Arabic, English', 'busy', 'Sat, Sun, Mon, Tue, Wed (09:00 - 18:00)', 15, '0773330003 (Brother)', 'bank', 4.2, 3);

INSERT INTO worker_skills (worker_id, skill_id) VALUES
(4, 1), (4, 4),
(5, 2), (5, 3),
(6, 4), (6, 6);

-- Job Posts
INSERT INTO job_posts (job_id, business_id, category_id, title, description, city, location_address, date, start_time, end_time, hourly_pay, slots_needed, slots_filled, status, requirements, gender_preference, language_preference, dress_code) VALUES
(101, 2, 1, 'Weekend Evening Barista & Waiter', 'Need 2 energetic helpers to cover the busy Thursday night rush.', 'Irbid', 'University Street, Al-Baraka Café', '2026-11-12', '17:00:00', '22:00:00', 3.50, 2, 2, 'filled', 'Previous café experience preferred.', 'any', 'Arabic, English', 'Black pants and white shirt'),
(102, 3, 2, 'Seasonal Sale Cashier Assistant', 'Support cashier operations during November discount weekend.', 'Irbid', 'City Center Mall, 2nd Floor', '2026-11-15', '14:00:00', '20:00:00', 4.00, 1, 1, 'in_progress', 'Basic POS / counter experience preferred.', 'female', 'Arabic', 'Smart casual');

INSERT INTO job_skills (job_id, skill_id) VALUES
(101, 1), (101, 2),
(102, 3), (102, 4);

-- Applications
INSERT INTO applications (application_id, job_id, worker_id, status, message, applied_at, responded_at) VALUES
(201, 101, 4, 'accepted', 'Available on Thursday afternoon, lives 5 mins away from campus.', '2026-11-08 10:15:00', '2026-11-08 11:00:00'),
(202, 101, 5, 'accepted', 'Experienced barista, ready to start immediately.', '2026-11-08 10:30:00', '2026-11-08 11:05:00'),
(203, 102, 6, 'accepted', 'Skilled with customer desk and checkout.', '2026-11-09 09:00:00', '2026-11-09 10:00:00');

-- Shifts (completed, dismissed early, and in-progress)
INSERT INTO shifts (shift_id, job_id, worker_id, check_in_time, check_out_time, status, total_hours, total_pay, ended_early_by, early_dismiss_reason, early_dismiss_notes) VALUES
(301, 101, 4, '2026-11-12 17:00:00', '2026-11-12 22:00:00', 'completed', 5.00, 17.50, NULL, NULL, NULL),
(302, 101, 5, '2026-11-12 17:00:00', '2026-11-12 19:00:00', 'dismissed_early', 2.00, 7.00, 'worker', 'Personal or family emergency / Illness', 'Worker had a sudden migraine and asked store manager to leave early.'),
(303, 102, 6, '2026-11-15 14:00:00', NULL, 'in_progress', NULL, NULL, NULL, NULL, NULL);

-- Store Favorites
INSERT INTO store_favorites (business_id, worker_id, allow_direct_call, created_at) VALUES
(2, 4, TRUE, '2026-11-13 10:00:00');

-- Reviews
INSERT INTO reviews (review_id, shift_id, reviewer_id, reviewee_id, rating, comment, created_at) VALUES
(401, 301, 2, 4, 5, 'Sara was punctual, very friendly with customers, and handled the rush expertly!', '2026-11-12 22:30:00'),
(402, 301, 4, 2, 5, 'Great management, polite team, and payment was settled right after the shift.', '2026-11-12 22:35:00');

-- Permanent Offers
INSERT INTO permanent_offers (offer_id, business_id, worker_id, job_title, description, offered_salary, status, created_at, responded_at) VALUES
(501, 2, 4, 'Part-Time Shift Lead & Barista', 'Ongoing 20 hours/week position with fixed afternoon schedule around classes.', 280.00, 'accepted', '2026-11-13 11:00:00', '2026-11-13 14:30:00');

-- Notifications
INSERT INTO notifications (notification_id, user_id, title, message, type, is_read, created_at) VALUES
(601, 4, 'Shift Accepted', 'Your application for Al-Baraka Café has been accepted!', 'application_update', TRUE, '2026-11-08 11:00:00'),
(602, 4, 'Permanent Offer Received', 'Al-Baraka Café has sent you a permanent job offer!', 'permanent_offer', TRUE, '2026-11-13 11:00:00'),
(603, 5, 'Shift Dismissed Early Logged', 'Your shift on Nov 12 was logged as dismissed early due to illness.', 'early_dismiss', TRUE, '2026-11-12 19:05:00');

-- Reports
INSERT INTO reports (report_id, reporter_id, reported_id, shift_id, reason, details, status, admin_notes, created_at) VALUES
(701, 2, 5, 302, 'Early departure due to sickness', 'Logged for record keeping as mutually agreed early leave.', 'resolved', 'Reviewed by admin; no penalty applied as reason was genuine.', '2026-11-12 19:15:00');
