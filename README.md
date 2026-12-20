# SmartSplit — AI-Powered Expense Management Platform

SmartSplit is a full-stack expense-sharing and settlement platform built with **React + Vite + Tailwind CSS**, **Node.js + Express + MongoDB**, and **Google Gemini AI**. It combines exact integer-paise accounting, minimum-transaction debt simplification, and natural-language AI expense entry with mandatory user confirmation.

---

## Key Features

- **Secure Authentication:** Registration, login, bcrypt password hashing (12 rounds), JWT-based authentication, protected routes, and password change in Settings.
- **Strict Authorization:** Every group, expense, settlement, activity, and AI parse route verifies group membership/ownership server-side so users can never access another user's private data.
- **Group Management:** Create, edit, and delete groups; add registered members by email; remove/leave members (guarded by zero-balance check); view group-specific expenses, balances, settlements, and audit activity logs.
- **4 Exact Split Modes (Integer Paise):**
  - **Equal** — deterministic remainder allocation (`₹100.00 / 3 → ₹33.34, ₹33.33, ₹33.33`)
  - **Exact Amount** — explicit INR amounts validated to match total exactly
  - **Percentage** — basis points summing to `100.00%` using the largest-remainder method
  - **Weighted Shares (Unequal)** — proportional ratio splits (e.g., `2 : 1 : 1`)
- **Balance & Debt Simplification:** Real-time net balances across all expenses and settlements plus a greedy **minimum-transaction algorithm** (`≤ N - 1` transfers) and settlement history with revert support.
- **Gemini AI Integration (Backend Only):**
  - **Natural-language expense entry** → parses text into a structured draft. **Never auto-saves**; always opens the editable review modal so the user explicitly confirms before persisting.
  - **AI category suggestion** inside the expense form.
  - **AI spending insights** generated from aggregated spending figures (no emails, passwords, or tokens sent).
- **Analytics & UX:** Deep navy + emerald green fintech dashboard with Recharts visualizations (monthly trend, category donut, group comparison, payer breakdown), live notification bell, toast alerts, confirmation dialogs for destructive actions, loading skeletons, error banners, and empty states.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, Tailwind CSS 3, React Router 6, Axios, Recharts, Lucide React |
| **Backend** | Node.js (ESM), Express 4, Zod validation, JWT, bcryptjs, Helmet, CORS, Express Rate Limit |
| **Database** | MongoDB + Mongoose 8 (`User`, `Group`, `Expense`, `Settlement`, `Notification`, `Activity`) |
| **AI** | Google Gemini API (server-side REST integration, configurable model) |
| **Testing** | Node built-in test runner (`node:test`), `mongodb-memory-server` |

---

## Folder Structure

```text
REA project/
├── .env.example                 # Reference for all frontend & backend environment variables
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js                # Entry point
│   └── src/
│       ├── app.js               # Express app factory
│       ├── config/              # env.js, db.js, gemini.js
│       ├── models/              # User, Group, Expense, Settlement, Notification, Activity
│       ├── middleware/          # auth, authorize, validate, rateLimiter, errorHandler
│       ├── services/            # moneyService, balanceService, aiService, domain services
│       ├── controllers/         # Thin HTTP handlers
│       ├── routes/              # REST routes mounted under /api/v1
│       ├── seed/seedDemo.js     # Optional MongoDB demo seed script
│       ├── tests/               # Unit & integration tests
│       └── utils/               # ApiError, asyncHandler, constants, validators
└── frontend/
    ├── .env.example
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    └── src/
        ├── App.jsx
        ├── config/constants.js
        ├── context/             # AuthContext, ToastContext
        ├── hooks/               # useAsync, useDebounce
        ├── services/            # Axios client & API modules
        ├── utils/               # money.js (integer paise), date.js, error.js
        ├── components/          # layout/, ui/, expenses/, groups/, charts/
        └── pages/               # Login, Register, Dashboard, Groups, GroupDetails, Expenses, Analytics, Settings
```

---

## Getting Started

### Prerequisites
- **Node.js** 18+ (tested with v26.15.1)
- **MongoDB** (either a [MongoDB Atlas](https://www.mongodb.com/atlas) URI or a local MongoDB instance)
- *(Optional)* **Google Gemini API key** for AI expense parsing, category suggestions, and spending insights

### 1. Configure Environment Variables

Copy the example env files:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Edit `backend/.env`:
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/smartsplit   # or your MongoDB Atlas SRV string
JWT_SECRET=replace-with-a-long-random-secret-key-at-least-32-chars
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:5173
GEMINI_API_KEY=                                   # optional; leave blank to disable AI features
GEMINI_MODEL=gemini-3.5-flash-lite
```

Edit `frontend/.env` (only public API URL — **never** add API keys here):
```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

### 2. Install Dependencies

```powershell
npm --prefix backend install
npm --prefix frontend install
```

### 3. (Optional) Seed Demo Data

To populate your MongoDB database with sample users, groups, expenses, and a settlement:

```powershell
npm --prefix backend run seed
```

Demo credentials (all users):
- `aarav@smartsplit.dev` / `SmartSplit@123`
- `priya@smartsplit.dev` / `SmartSplit@123`
- `rohan@smartsplit.dev` / `SmartSplit@123`
- `ananya@smartsplit.dev` / `SmartSplit@123`

### 4. Run the Application

In terminal 1 (Backend API):
```powershell
npm --prefix backend run dev
```

In terminal 2 (Frontend Vite dev server):
```powershell
npm --prefix frontend run dev
```

Open **http://localhost:5173** in your browser.

---

## Scripts & Verification

```powershell
# Run backend unit + real MongoDB integration tests
npm --prefix backend test

# Build frontend production bundle
npm --prefix frontend run build
```

---

## REST API Overview (`/api/v1`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | API & MongoDB readiness check |
| `POST` | `/auth/register` | Public | Register new user |
| `POST` | `/auth/login` | Public | Authenticate & receive JWT |
| `GET` | `/auth/me` | JWT | Current user profile |
| `PATCH` | `/users/me` | JWT | Update profile & notification/budget preferences |
| `PATCH` | `/users/me/password` | JWT | Change password |
| `GET` | `/dashboard` | JWT | Net balance, totals, recent expenses, charts |
| `GET` | `/groups` | JWT | List user's groups with net balance |
| `POST` | `/groups` | JWT | Create group |
| `GET` | `/groups/:groupId` | Member | Details, balances, simplified debts, activity |
| `PATCH` / `DELETE` | `/groups/:groupId` | Admin | Update or delete group |
| `POST` | `/groups/:groupId/members` | Member | Add registered user by email |
| `DELETE` | `/groups/:groupId/members/:userId` | Admin/Self | Remove/leave (requires zero balance) |
| `GET` / `POST` | `/expenses` | JWT/Member | List filtered expenses or create expense |
| `GET` / `PATCH` / `DELETE` | `/expenses/:expenseId` | Member | Fetch, update, or delete expense |
| `GET` / `POST` | `/settlements` | JWT/Member | Settlement history & record payment |
| `DELETE` | `/settlements/:settlementId` | Admin/Recorder | Revert settlement |
| `GET` | `/analytics?range=&groupId=` | JWT | Aggregated spend analytics |
| `GET` / `PATCH` | `/notifications/*` | JWT | List notifications & mark read |
| `POST` | `/ai/parse-expense` | Member | Natural-language draft (never auto-saved) |
| `POST` | `/ai/suggest-category` | JWT | Suggest expense category |
| `POST` | `/ai/insights` | JWT | Generate spending insights from aggregates |

---

## Security Notes

- All monetary math uses **integer paise** (`₹1.00 = 100 paise`) to prevent floating-point drift.
- Passwords are stored strictly as bcrypt hashes (`select: false`).
- `GEMINI_API_KEY` is never exposed to the browser or client bundle.
- Auth and AI endpoints are rate-limited (`express-rate-limit`).
- When `GEMINI_API_KEY` is not set, AI endpoints return `503 AI_NOT_CONFIGURED` cleanly without affecting the core app.
