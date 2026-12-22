# VELORA — Professional Event Decoration & Management Platform

> *We Design Moments. You Create Memories.*

Full-stack MERN event decoration & management platform featuring separate **Customer** and **Admin** portals, occasion-specific dynamic booking forms, Razorpay advance & balance payments, PDF tax invoices, real-time Socket.IO chat & notifications, Cloudinary gallery management, and **Velora AI Assistant** powered by OpenAI and live MongoDB pricing.

---

## Project Architecture

```text
velora/
├── client/                  # React + Vite + Tailwind CSS + Framer Motion + Recharts
│   └── src/
│       ├── components/      # AI Assistant, Dynamic Occasion Forms, Razorpay Checkout, Chat, UI
│       ├── context/         # AuthContext, SocketContext, ToastContext
│       ├── layouts/         # PublicLayout, CustomerLayout, AdminLayout (15-item sidebar)
│       ├── pages/
│       │   ├── public/      # Home, About, Services, Packages, Gallery, Contact
│       │   ├── auth/        # Customer Login (Password/OTP/Google), Register + OTP, Admin Login
│       │   ├── customer/    # Overview, New Booking, My Bookings (9 statuses), History, Transactions, Messages, Profile
│       │   └── admin/       # Dashboard (6 charts), Customers, Bookings, Decisions/Budget Negotiation, Pending Payments, Calendar, Reports, Settings
│       ├── routes/          # Role-based ProtectedRoute guards
│       └── utils/           # INR/paise formatting, asset URL resolution
└── server/                  # Node.js + Express + Mongoose + Socket.IO
    ├── config/              # env, db, cloudinary, razorpay, mailer, openai, socket
    ├── controllers/         # Clean HTTP controllers
    ├── middleware/          # JWT protect/authorize RBAC, rate limiters, Multer upload, error handler
    ├── models/              # 16 Mongoose collections (User, OtpToken, Occasion, Package, Customization, Booking, BookingStatusHistory, Transaction, Invoice, Message, Notification, Gallery, Reminder, ContactInquiry, Settings, NewsletterSubscriber)
    ├── routes/              # REST API routes
    ├── services/            # Business logic (auth, otp, booking, payment, pdfkit invoice, ai, email, notifications, reminders)
    ├── templates/           # Luxury HTML email templates
    ├── tests/               # End-to-end API & security integration tests
    └── utils/               # AppError, asyncHandler, currency (paise), idempotent seedData
```

---

## Environment Setup

1. Copy environment examples:
   - `server/.env.example` → `server/.env`
   - `client/.env.example` → `client/.env`
2. Set `MONGO_URI` in `server/.env` to your MongoDB Atlas connection string. The backend requires this URI and will not fall back to a local or in-memory database.
   - If Node.js reports `querySrv ECONNREFUSED`, set `MONGO_DNS_SERVERS` to a reachable DNS server IP (comma-separated if using more than one). This overrides Node's DNS resolver for the backend process.
3. Configure optional third-party keys in `server/.env` & `client/.env`:
   - **Razorpay Test Mode**: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `VITE_RAZORPAY_KEY_ID` (when omitted in dev, a local HMAC-verified Razorpay Sandbox modal runs automatically).
   - **Google OAuth**: `GOOGLE_CLIENT_ID`, `VITE_GOOGLE_CLIENT_ID`
   - **OpenAI API**: `OPENAI_API_KEY` (when omitted, a grounded catalog fallback responds from live MongoDB packages/prices).
   - **Cloudinary**: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (falls back to `server/uploads/` locally).
   - **Nodemailer SMTP**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`

---

## Running Locally

```bash
# 1. Install all dependencies
npm run install:all

# 2. Seed initial occasions, 33 packages, customizations, gallery, settings & admin account
npm run seed

# 3. Start backend API & Socket.IO server (http://localhost:5000)
npm run dev:server

# 4. Start frontend Vite dev server (http://localhost:5173)
npm run dev:client
```

### Default Seeded Admin Credentials
- **Admin Portal URL**: `http://localhost:5173/admin/login`
- **Email**: `admin@veloraevents.com` (or `ADMIN_EMAIL` in `server/.env`)
- **Password**: `VeloraAdmin@2026` (or `ADMIN_PASSWORD` in `server/.env`)

---

## Running Tests & Production Build

```bash
# Run backend API, payment security, OTP & RBAC integration tests
npm run test:server

# Build production frontend bundle
npm run build:client
```
