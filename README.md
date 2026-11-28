# Ghar Ka Khana — Home Business E-Commerce & Order Management Platform (MERN)

A complete, warm, responsive full-stack MERN platform built for an apartment-community home kitchen. Residents can browse homemade dishes, place same-day or advance orders without creating an account, choose **Owner Home Delivery** or **Self Pickup**, pay via **UPI or Cash**, and track their order status. The business owner gets a mobile-friendly **Admin Dashboard** with a **Daily Preparation Planner**, **Today's Deliveries** queue, **Pickup Orders**, **UPI Payment Verification**, **Product & Advance-Order Rules**, and **Business Settings**.

> **Zero Third-Party Delivery Integrations:** All deliveries are personally managed by the business owner within configured apartment communities and towers.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS v4, React Router, React Hook Form + Zod, Lucide React, Recharts, React Hot Toast, `qrcode.react`
- **Backend:** Node.js, Express.js, Mongoose (MongoDB), JWT, bcryptjs, Multer, Cloudinary (with local `/uploads` fallback), Zod, Helmet, Express Rate Limit

---

## Project Structure

```text
├── client/
│   └── src/
│       ├── admin/          # Overview, Orders, Deliveries, Pickups, Planner, Products, Customers, Payments, Calendar, Reports, Settings
│       ├── components/     # ProductCard, UpiPaymentBox, OrderTimeline, StatusBadge, ProtectedAdminRoute
│       ├── context/        # AuthContext, CartContext, SettingsContext
│       ├── customer/       # HomePage, ProductsPage, ProductDetailsPage, CartPage, CheckoutPage, OrderConfirmationPage, TrackOrderPage
│       ├── layouts/        # CustomerLayout, AdminLayout
│       ├── services/       # Axios API client & image URL resolver
│       └── utils/          # Currency, date, WhatsApp/tel & UPI link formatters
├── server/
│   ├── config/             # MongoDB & Cloudinary setup
│   ├── controllers/        # Auth, Products, Orders, Dashboard/Planner, Customers, Settings
│   ├── middleware/         # JWT admin protection, Multer/Cloudinary image upload, error handling
│   ├── models/             # Admin, Product, Customer, Order, BusinessSettings
│   ├── routes/             # REST API endpoints
│   ├── services/           # Authoritative backend order pricing, advance-date & limit validation
│   ├── tests/              # Integration tests (node:test + supertest + mongodb-memory-server)
│   └── utils/              # Seed script, initial admin script, date & Zod validation helpers
└── package.json            # Root scripts to run/build/test both apps
```

---

## Local Development Setup

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment Variables

Copy the example files:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Edit `server/.env`:
- `MONGODB_URI`: Your local MongoDB URI (`mongodb://127.0.0.1:27017/ghar_ka_khana`) or MongoDB Atlas connection string.
  - *Tip:* If you do not have MongoDB installed locally and want to preview quickly, set `USE_MEMORY_DB=true` in `server/.env` (data resets when the server stops).
- `JWT_SECRET`: Set a strong random secret string (32+ characters).
- `CLOUDINARY_*` (optional): Leave blank to automatically save uploaded product/QR/payment-proof images to `server/uploads/`.

### 3. Create Initial Admin & Seed Sample Data

Public admin registration is intentionally disabled for security. Create your initial admin account and sample products/orders with:

```bash
npm run seed
```

Or create only the admin user (using `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_PHONE` from `server/.env`):

```bash
npm --prefix server run create-admin
```

Default development seed credentials (override via `server/.env` before running in production):
- **URL:** `http://localhost:5173/admin/login`
- **Email:** `admin@gharkakhana.local` (or your `ADMIN_EMAIL`)
- **Password:** `ChangeMe123!` (or your `ADMIN_PASSWORD`)

> **Important:** Log in and change your password immediately via **Business Settings → Update Owner Password** in production.

### 4. Start Development Servers

```bash
npm run dev
```

- Customer Storefront: `http://localhost:5173`
- Admin Dashboard: `http://localhost:5173/admin`
- Backend API: `http://localhost:5000/api`

---

## Testing & Production Build

Run the backend integration test suite:

```bash
npm test
```

Build the frontend for production:

```bash
npm run build
```

---

## Deployment Guide

1. **Database:** Create a free cluster on MongoDB Atlas and copy the connection string into `MONGODB_URI`.
2. **Backend (Render / Railway / VPS):**
   - Root directory: `server`
   - Build command: `npm install`
   - Start command: `npm start`
   - Set environment variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL` (your deployed frontend URL), and `CLOUDINARY_*` credentials for persistent cloud image storage.
   - Run `node utils/createAdmin.js` once via the host shell to provision your admin login.
3. **Frontend (Vercel / Netlify):**
   - Root directory: `client`
   - Build command: `npm run build`
   - Output directory: `dist`
   - Set environment variable: `VITE_API_URL=https://your-backend-domain.com/api`
