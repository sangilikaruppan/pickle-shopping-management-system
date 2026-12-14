# PONPICKLE — Premium Indian Pickles E-Commerce Platform

A complete, production-ready full-stack e-commerce website and Owner Admin Dashboard for **PONPICKLE**, built with **React + Vite + Tailwind CSS**, **Node.js + Express.js**, and **MongoDB Atlas (Mongoose)**, featuring **Razorpay Online Payments**, **Cash on Delivery (COD)**, **Cloudinary Image Uploads**, and **Official WhatsApp Business Cloud API** owner order notifications.

---

## Project Structure

```text
ponpickle/
├── backend/                  # Express.js REST API + Mongoose Models + Integrations
│   ├── public/images/seed/   # Artisanal pickle photography assets
│   ├── src/
│   │   ├── config/           # env, MongoDB, Cloudinary config
│   │   ├── controllers/      # auth, categories, products, upload, orders, payments, admin
│   │   ├── middleware/       # JWT auth, Multer upload validation, error handler
│   │   ├── models/           # Admin, Category, Product, Customer, Order, Payment, Notification
│   │   ├── routes/           # REST API endpoints
│   │   ├── services/         # Inventory atomic stock, Razorpay HMAC, WhatsApp Cloud API
│   │   ├── utils/            # slugify, orderId generator, Zod validators
│   │   ├── app.js            # Express app setup (Helmet, CORS, Rate Limiting)
│   │   ├── seed.js           # Seeds owner admin, 6 categories & starter products
│   │   └── server.js         # Entry point
│   ├── tests/api.test.js     # Full integration test suite
│   ├── render.yaml           # Render deployment blueprint
│   └── .env.example
├── frontend/                 # React + Vite + Tailwind CSS Storefront & Owner Dashboard
│   ├── public/               # Official PONPICKLE logo & seed images
│   ├── src/
│   │   ├── components/       # Navbar, Footer, CartDrawer, ProductCard
│   │   ├── context/          # AuthContext, CartContext (localStorage), ToastContext
│   │   ├── pages/            # Home, Shop, ProductDetails, Cart, Checkout, OrderSuccess, OrderTracking
│   │   ├── pages/admin/      # AdminLogin, Dashboard, Products, Categories, Orders, Customers, Reports, WhatsApp Logs
│   │   ├── services/api.js   # Axios client with JWT interceptor
│   │   └── utils/format.js   # INR currency, dates, image URL resolver
│   ├── vercel.json           # Vercel SPA routing rewrites
│   └── .env.example
└── README.md
```

---

## Brand & Design System

- **Official Logo**: Uses the uploaded `PONPICKLE` circular crest (`frontend/public/ponpickle-logo.jpg`).
- **Colour Palette Derived from Logo**:
  - Forest Emerald (`#0B2517`, `#071A10`, `#103322`)
  - Heritage Metallic Gold (`#D4AF37`, `#E5C158`, `#B58923`)
  - Warm Parchment (`#FCF9F2`, `#F6EFE0`, `#EADEC6`)
  - Spice Crimson (`#B8291E`, `#991F16`)
- **Typography**: `Cormorant Garamond` display serif + `Plus Jakarta Sans` UI sans-serif.

---

## Local Development Setup

### 1. Prerequisites
- Node.js 20+
- MongoDB Atlas URI (or local MongoDB instance)

### 2. Configure Backend
```bash
cd backend
cp .env.example .env
npm install
```
Edit `backend/.env` with your **MongoDB Atlas URI**, **JWT_SECRET**, **Cloudinary**, **Razorpay Test Keys**, and **WhatsApp Business Cloud API** credentials.

Seed initial owner account, 6 categories (`Fish Pickle`, `Prawn Pickle`, `Chicken Pickle`, `Garlic Pickle`, `Mango Pickle`, `Other Pickles`), and starter products:
```bash
npm run seed
```

Start the backend server:
```bash
npm run dev
```

### 3. Configure Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## Owner Admin Setup & Access

- **Admin Login URL**: `/admin/login`
- **Default Seed Credentials** (set in `backend/.env` before running `npm run seed`):
  - `ADMIN_EMAIL`: `owner@ponpickle.in`
  - `ADMIN_PASSWORD`: value from `ADMIN_PASSWORD` in `.env` (change immediately after first login or before seeding in production).
- **Capabilities**:
  - KPI Overview (Total Orders, Today's Orders, Total Products, Total Customers, Pending/Completed Orders, Total Revenue, Monthly Sales, Chart, Low/Out-of-Stock Alerts).
  - Dynamic Category Management (Add / Edit / Delete).
  - Full Product Management (Multi-image Cloudinary upload, Weights `100g`/`250g`/`500g`/`1kg` with individual prices & stock, Ingredients, Enable/Disable, Featured, Best Seller, Out of Stock).
  - Order Management (Search by Order ID or Mobile, Filter by Status/Date, Accept/Reject/Processing/Shipped/Delivered/Cancel with automatic stock restoration, Retry WhatsApp).
  - Customer Directory & Order History.
  - Sales Reports (Daily, Weekly, Monthly, Best-Selling Products, 1-Click CSV Export).

---

## Third-Party Credentials Required from Business Owner

Before going live in production, obtain and configure the following in `backend/.env`:

1. **MongoDB Atlas (`MONGODB_URI`)**:
   - Create a cluster at [cloud.mongodb.com](https://cloud.mongodb.com), create a database user, allow network access, and paste the `mongodb+srv://...` connection string.
2. **Cloudinary (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`)**:
   - Required for uploading product images from the Admin Dashboard.
3. **Razorpay (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`)**:
   - Use Razorpay Test Mode keys (`rzp_test_...`) during testing and switch to Live keys after KYC approval.
   - Server verifies every online payment using HMAC-SHA256 (`razorpay_order_id|razorpay_payment_id`) before marking the order Paid/Confirmed and deducting stock.
4. **WhatsApp Business Cloud API (`WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `OWNER_WHATSAPP_NUMBER`)**:
   - Register an app in Meta for Developers -> WhatsApp Business Cloud API.
   - Generate a permanent System User Access Token and Phone Number ID.
   - Set `OWNER_WHATSAPP_NUMBER=919361490993`.
   - For business-initiated messages outside the 24-hour customer care window, create and get Meta approval for a utility template (e.g., `ponpickle_new_order`) and set `WHATSAPP_USE_TEMPLATE=true`.
   - Note: Order creation never fails if the WhatsApp API encounters an error — failures are logged in the `Notification` collection and can be retried from `/admin/notifications` or `/admin/orders`.

---

## Automated Testing

Run the full backend API integration suite (uses isolated in-memory MongoDB):
```bash
cd backend
npm test
```

Build frontend for production verification:
```bash
cd frontend
npm run build
```

---

## Production Deployment

### Backend (Render / Railway / VPS)
1. Deploy the `backend/` folder (a `render.yaml` blueprint is included).
2. Set all environment variables from `backend/.env.example` (never commit `.env`).
3. Set `CORS_ORIGINS=https://your-domain.com,https://www.your-domain.com` and `FRONTEND_URL=https://your-domain.com`.
4. Run `npm run seed` once against production MongoDB Atlas to create the owner admin account and categories.

### Frontend (Vercel)
1. Import the repository into Vercel and set **Root Directory** to `frontend`.
2. Add environment variables:
   - `VITE_API_BASE_URL=https://api.your-domain.com/api`
   - `VITE_RAZORPAY_KEY_ID=rzp_live_...`
   - `VITE_BRAND_PHONE=9361490993`
3. `frontend/vercel.json` handles SPA client-side routing automatically.
4. Attach your custom domain in Vercel & Render to enable automatic HTTPS.
