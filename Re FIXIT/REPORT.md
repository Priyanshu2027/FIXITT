# FIXIT (HelperHub) — Project Report

**Generated:** June 12, 2026
**Project Root:** `C:\Users\Priyanshu\Downloads\vs\Re FIXIT`

---

## 1. Overview

FIXIT (also called HelperHub) is a full-stack web application that connects customers with local service professionals (plumbers, electricians, cleaners, carpenters, technicians). It features user registration, service booking, admin management, and a worker approval workflow.

| Component | Technology |
|-----------|-----------|
| Backend | Node.js + Express 5 |
| Database | MongoDB Atlas (Mongoose ODM) |
| Frontend | Pure HTML + CSS + Vanilla JS (SPA-like) |
| Authentication | bcryptjs + localStorage/sessionStorage (no JWT) |
| CSV Parsing | PapaParse |
| Server Port | 5000 |

---

## 2. Project Structure

```
Re FIXIT/
├── server.js                          # Main entry point — Express app
├── package.json                       # Project config (name: "helperhub")
├── Fixit(Responses) - Form responses 1.csv  # 35 worker records from Google Form
│
├── models/
│   ├── User.js                        # User accounts (name, email, password, phone, role, adminId)
│   ├── Helper.js                      # Service providers (name, service, price, location, approved)
│   ├── Booking.js                     # Service bookings (customer, helper, date, status, statusHistory)
│   └── Review.js                      # Reviews (bookingId, helperName, rating, comment)
│
├── routes/
│   ├── auth.js                        # POST /signup, POST /login
│   └── admin.js                       # All admin CRUD + stats + CSV workers
│
├── images/                            # 7 images (plumber.jpg, electrician.jpg, etc.)
│
├── Frontend Pages:
│   ├── index (5).html                 # Main landing page — services, worker cards, bookings
│   ├── main.html                      # Alternate marketing landing page
│   ├── login_page1.html               # Login + Signup (dual-panel)
│   ├── admin-login.html               # Admin login + first-time setup
│   ├── admin-dashboard.html           # Full admin panel (stats, users, bookings, helpers, requests, workers)
│   ├── booking.html                   # Booking form (reads query params: helper, service, location)
│   ├── my-bookings.html               # Booking management — lookup by phone, cancel, reschedule, review
│   ├── join-helper.html               # Worker registration form (pending admin approval)
│   ├── faq.html                       # FAQ page with dark mode toggle
│   └── helpers.html                   # Empty file (placeholder)
│
└── Public/
    └── login_page_old.html            # Legacy login page (unused backup)
```

---

## 3. Database Schema

### 3.1 User (`models/User.js`)
| Field | Type | Notes |
|-------|------|-------|
| `name` | String | |
| `email` | String | Unique (checked on signup) |
| `password` | String | bcrypt-hashed |
| `phone` | String | |
| `role` | String | `"user"` or `"admin"` (default: `"user"`) |
| `adminId` | String | Only for admin users; `sparse: true` |
| `createdAt` | Date | Auto (timestamps) |
| `updatedAt` | Date | Auto (timestamps) |

### 3.2 Helper (`models/Helper.js`)
| Field | Type | Notes |
|-------|------|-------|
| `name` | String | |
| `service` | String | e.g. Plumber, Electrician |
| `price` | Number | |
| `location` | String | |
| `phone` | String | |
| `experience` | String | e.g. "5 years" |
| `image` | String | URL or path |
| `approved` | Boolean | Default: `false` — requires admin approval |
| `createdAt` | Date | |

### 3.3 Booking (`models/Booking.js`)
| Field | Type | Notes |
|-------|------|-------|
| `helperName` | String | |
| `service` | String | |
| `location` | String | |
| `customerName` | String | |
| `phone` | String | Used for booking lookup |
| `address` | String | |
| `issue` | String | |
| `bookingDate` | String | |
| `bookingTime` | String | |
| `servicePrice` | Number | |
| `platformFee` | Number | |
| `totalAmount` | Number | |
| `status` | String | `"Pending"`, `"Confirmed"`, `"In Progress"`, `"Completed"`, `"Cancelled"` |
| `statusHistory` | Array | `[{status, timestamp}]` |
| `createdAt` | Date | |

### 3.4 Review (`models/Review.js`)
| Field | Type | Notes |
|-------|------|-------|
| `bookingId` | ObjectId | Ref: Booking, prevents duplicate reviews |
| `helperName` | String | |
| `customerName` | String | |
| `rating` | Number | 1–5 |
| `comment` | String | |
| `createdAt` | Date | |

---

## 4. API Endpoints

### 4.1 Public Endpoints (server.js)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/bookings` | Create a new booking |
| GET | `/bookings?phone=` | Look up bookings by phone |
| PUT | `/bookings/:id/cancel` | Cancel a booking |
| PUT | `/bookings/:id/reschedule` | Reschedule date/time |
| POST | `/helpers` | Register as a helper (sets `approved: false`) |
| GET | `/helpers` | List all approved helpers |
| POST | `/reviews` | Submit a review |
| GET | `/reviews/:helperName` | Get reviews + average rating for a helper |
| POST | `/signup` | Create a user account |
| POST | `/login` | User login (email + password) |

### 4.2 Admin Endpoints (routes/admin.js)

All admin endpoints (except `/admin/login` and `/admin/setup`) require `x-admin-id` and `x-admin-token` headers.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/admin/login` | Admin login (adminId + password) |
| POST | `/admin/setup` | One-time admin account creation |
| GET | `/admin/stats` | Dashboard statistics |
| GET | `/admin/users` | List all users |
| DELETE | `/admin/users/:id` | Delete a user |
| GET | `/admin/bookings` | List all bookings |
| PUT | `/admin/bookings/:id/status` | Update booking status |
| DELETE | `/admin/bookings/:id` | Delete a booking |
| GET | `/admin/helpers` | List all helpers |
| POST | `/admin/helpers` | Add helper (auto-approved) |
| DELETE | `/admin/helpers/:id` | Delete a helper |
| GET | `/admin/helpers/pending` | List helpers awaiting approval |
| PUT | `/admin/helpers/:id/approve` | Approve a helper |
| DELETE | `/admin/helpers/:id/reject` | Reject a helper request |
| GET | `/admin/workers` | Read worker CSV data |

---

## 5. Authentication Flow

### 5.1 User Authentication
1. User signs up via `POST /signup` — password hashed with bcryptjs (10 rounds)
2. User data stored in `localStorage` under key `fixit_user`
3. User logs in via `POST /login` — same data returned + role field
4. No session tokens — purely localStorage-based

### 5.2 Admin Authentication
1. Admin logs in via `POST /admin/login` with `adminId` + `password`
2. Admin data stored in `localStorage` under key `fixit_admin`
3. Raw password stored in `sessionStorage` under key `fixit_admin_token`
4. Every admin API call sends `x-admin-id` and `x-admin-token` headers
5. Server validates via `requireAdmin` middleware (bcrypt.compare on every request)

### 5.3 Worker Approval Flow
1. Worker fills `join-helper.html` form → `POST /helpers`
2. Helper saved in DB with `approved: false`
3. Admin sees pending request in dashboard **"Requests"** tab
4. Admin clicks **Approve** → `PUT /admin/helpers/:id/approve` → `approved: true`
5. Admin clicks **Reject** → `DELETE /admin/helpers/:id/reject` → removed from DB
6. Public `GET /helpers` only returns helpers with `approved: true`

---

## 6. Frontend Pages Summary

| Page | Purpose | API Calls | Storage Keys |
|------|---------|-----------|--------------|
| `index (5).html` | Main landing page — services, workers, bookings | `GET /bookings`, CSV (client-side) | `fixit_user`, `fixit_last_phone`, `theme` |
| `main.html` | Marketing landing page | None | None |
| `login_page1.html` | User login + signup | `POST /login`, `POST /signup` | `fixit_user`, `fixit_admin` |
| `admin-login.html` | Admin login + first-time setup | `POST /admin/login`, `POST /admin/setup` | `fixit_admin`, `fixit_admin_token` |
| `admin-dashboard.html` | Full admin panel | All `/admin/*` endpoints | `fixit_admin`, `fixit_admin_token` |
| `booking.html` | Service booking form | `POST /bookings` | `fixit_user`, `fixit_last_phone` |
| `my-bookings.html` | Booking tracking + reviews | `GET /bookings`, cancel, reschedule, reviews | `fixit_user` |
| `join-helper.html` | Worker registration | `POST /helpers` | None |
| `faq.html` | FAQ page | None | `faq_theme`, `theme` |
| `helpers.html` | Empty placeholder | None | None |

---

## 7. Worker CSV Data

**Source:** Google Form responses
**File:** `Fixit(Responses) - Form responses 1.csv`
**Records:** 35 workers

| Column | Description |
|--------|-------------|
| Column 1 | Timestamp |
| Name | Worker name |
| Locality | City/area |
| Profession | Job type |
| Address | Full address |
| Email-ID | Email |
| Contact No. | Phone |
| Experience | Years of experience |
| Rating | Float rating (1-5) |
| JobsCompleted | Number of jobs |
| Verified | "Yes" or "No" |

---

## 8. Known Issues & Notes

1. **No JWT:** Authentication uses plaintext password stored in `sessionStorage` and sent as a header. Not production-secure.
2. **No `express.static()`:** HTML files are opened directly via `file://` protocol. The CSV is also loaded client-side rather than served statically.
3. **No email verification:** Signup is immediate with no email confirmation.
4. **No email notification:** When a helper is approved, there's no notification system — the worker is simply visible on the site.
5. **Route order sensitivity:** Admin routes and public routes with similar patterns could conflict if not carefully ordered.
6. **Admin password in sessionStorage:** Lost on tab close — user is prompted to re-enter.
7. **No role for helpers:** Service providers don't have user accounts; they're just entries in the Helper collection.
