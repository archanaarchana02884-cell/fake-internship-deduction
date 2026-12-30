# InternShield — Internship Scam Detection & Verification System

A full-stack, responsive, animated web application that helps students and job seekers detect fake or fraudulent internship postings using multi-signal heuristic forensics, recruiter email & live DNS MX checks, community threat intelligence, saved scan history, and downloadable PDF/CSV audit reports.

---

## ✨ Key Features

- **Interactive 6-Signal Fraud Scanner (`/checker`)**
  1. **Financial & Payment Red Flags** (registration fees, security/training deposits, UPI/crypto/gift-card demands, equipment purchase scams)
  2. **Domain & URL Forensics** (HTTPS check, URL shorteners, suspicious TLDs like `.xyz`/`.top`/`.click`, raw IP links, free form hosts, Levenshtein brand typosquatting)
  3. **Recruiter Email Trust & Live DNS** (free/disposable email detection, domain mismatch checks, real-time `node:dns` MX record validation)
  4. **Compensation & Offer Realism** (unrealistic stipends across 6 currencies, daily income hype, "no interview / direct selection" promises)
  5. **Language, Urgency & KYC Tactics** (WhatsApp/Telegram-only hiring, countdown pressure, early requests for Aadhaar/PAN/SSN/bank OTP)
  6. **Community Threat DB Cross-Check** (matches against student-reported scam domains stored in SQLite)
- **One-Click Demo Presets** (Genuine Offer, Training-Fee Scam, Brand Impersonation)
- **Animated UI & Responsive Design** (Dark/Light mode toggle, Framer Motion SVG Trust Gauge, staggered reveals, mobile navigation drawer)
- **User Accounts & History Dashboard (`/history`)** (scrypt + JWT authentication, KPI summary cards, Recharts Verdict Pie & Trust Trend Area charts, search/filter, delete, CSV export)
- **Downloadable Audit Reports** (branded PDF report via `jsPDF` + `jspdf-autotable`, single-scan CSV, full-history CSV, print-friendly layout)
- **Community Scam Alerts (`/alerts`)** (public searchable threat feed + live submission form that feeds straight back into the detection engine)
- **Genuine Internships Catalog (`/genuine-internships`)** — Separate curated catalog of zero-fee verified internships (academic, research, open-source, nonprofit, and corporate) filterable by **Role**, **Education Level**, **Work Mode**, and **Search**, with bookmarking and 1-click **Verify in Scanner**
- **Stipend Internships Catalog (`/stipend-internships`)** — Dedicated paid-only internships portal with **Role**, **Education Level**, **Minimum Stipend**, **INR/USD/EUR display currency toggle**, sorting (Highest Stipend / Soonest Deadline), and a **Recharts Average Monthly Stipend by Role** chart
- **Built-in Tech Stack & Live API Explorer (`/architecture`)** (inspect every library, database table, API endpoint, and ping live endpoints from the UI)

---

## 🧰 Applications & Tools Used

| Application / Tool | Purpose |
| --- | --- |
| **Visual Studio Code / Antigravity IDE** | Source editing, terminal & debugging |
| **Node.js (v24+)** | JavaScript backend runtime, built-in `node:sqlite`, `node:dns`, and `node:crypto` |
| **npm** | Package & dependency management across root, `server/`, and `client/` |
| **Vite 6** | Dev server with HMR, API proxy, and optimized production bundling |
| **SQLite (WAL Mode)** | Zero-config embedded relational database (`server/data/internshield.db`) |
| **Modern Web Browser** | React SPA rendering, charts, client-side PDF generation & printing |

---

## 🎨 Frontend Tech Stack (`client/`)

| Library / Framework | Version | Purpose |
| --- | --- | --- |
| **React** | `^18.3.1` | Component-driven UI architecture |
| **React Router DOM** | `^7.1.5` | Client-side routing (`/`, `/checker`, `/history`, `/alerts`, `/architecture`) |
| **Tailwind CSS** | `^4.0.6` | Responsive styling, utility classes, dark/light theming |
| **Framer Motion** | `^11.18.2` | Entrance animations, SVG Trust Score gauge, modals, mobile menu, pill transitions |
| **Recharts** | `^2.15.1` | Responsive Bar, Pie, and Area analytics charts |
| **Lucide React** | `^0.475.0` | Clean SVG icon set |
| **jsPDF + jspdf-autotable** | `^2.5.2` / `^3.8.4` | Branded downloadable PDF security audit reports |
| **Vite** | `^6.1.0` | Fast bundler and dev server proxy (`/api` → `http://localhost:5000`) |

---

## ⚙️ Backend Tech Stack (`server/`)

| Library / Module | Version / Source | Purpose |
| --- | --- | --- |
| **Express** | `^4.21.2` | REST API routing, middleware pipeline, static production serving |
| **node:sqlite (`DatabaseSync`)** | Built-in Node 24 | Persistent relational database (`users`, `scans`, `reported_scams`) |
| **node:dns/promises** | Built-in Node | Live MX mail-server verification with timeout & offline fallback |
| **node:crypto (`scrypt`)** | Built-in Node | Salted password hashing & `timingSafeEqual` verification |
| **jsonwebtoken (JWT)** | `^9.0.2` | Stateless Bearer token auth (7-day expiry) |
| **Zod** | `^3.24.2` | Strict request schema validation & readable error messages |
| **Helmet** | `^8.0.0` | Secure HTTP headers hardening |
| **express-rate-limit** | `^7.5.0` | Rate limiting protection (300 req / 15 min per IP) |
| **CORS** | `^2.8.5` | Cross-origin resource sharing configuration |
| **dotenv** | `^16.4.7` | Environment variable loading |

---

## 🔌 REST API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server uptime, version & SQLite record counts |
| `GET` | `/api/stats` | Optional JWT | Platform-wide & logged-in user analytics + recent trend |
| `GET` | `/api/samples` | Public | 3 built-in demo internship presets |
| `GET` | `/api/stack` | Public | Live inventory of frontend, backend & APIs |
| `POST` | `/api/auth/register` | Public | Register a new account (scrypt hashed password) |
| `POST` | `/api/auth/login` | Public | Authenticate & receive signed JWT |
| `GET` | `/api/auth/me` | Bearer JWT | Fetch current user profile |
| `POST` | `/api/scans/analyze` | Optional JWT | Run 6-signal detection engine & persist scan |
| `GET` | `/api/scans` | Bearer JWT | List, search (`?q=`), and filter (`?verdict=`) saved scans |
| `GET` | `/api/scans/:id` | Bearer JWT | Fetch a single saved scan report |
| `DELETE` | `/api/scans/:id` | Bearer JWT | Delete a saved scan |
| `GET` | `/api/scans/export/csv` | Bearer JWT | Download full scan history as CSV |
| `GET` | `/api/reports` | Public | List & search community scam alerts |
| `POST` | `/api/reports` | Public | Submit a suspicious internship to the live blacklist |

---

## 🗄️ Database Schema (`server/data/internshield.db`)

- **`users`**: `id`, `name`, `email` (UNIQUE), `password_hash`, `role`, `created_at`
- **`scans`**: `id`, `user_id` (FK), `title`, `company`, `url`, `email`, `stipend_monthly`, `currency`, `duration_months`, `work_mode`, `payment_requested`, `job_description`, `risk_score`, `trust_score`, `verdict`, `verdict_label`, `verdict_summary`, `confidence`, `breakdown_json`, `flags_json`, `positives_json`, `recommendations_json`, `domain_info_json`, `created_at`
- **`reported_scams`**: `id`, `company`, `domain`, `email_domain`, `reason`, `severity`, `reporter_name`, `status`, `created_at`

---

## 🚀 How to Run Locally

```bash
# 1. Start both backend (port 5000) and frontend (port 5173) together
npm run dev

# 2. Or build production frontend & serve everything from Express (port 5000)
npm run build
npm start
```

### Demo Account (Pre-seeded with 3 sample scans)
- **Email:** `demo@internshield.app`
- **Password:** `Demo@1234`
