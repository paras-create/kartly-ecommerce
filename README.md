# Kartly — E-commerce Store with Admin Dashboard

A full-stack e-commerce platform: customers browse and buy products with
real Razorpay payments (test mode), admins manage the catalog and view
sales analytics.

## Tech stack

- **Frontend:** React (Vite), React Router, Axios, Recharts (analytics chart), plain CSS
- **Backend:** Node.js, Express
- **Databases:**
  - **MySQL** — users, addresses, orders, order_items. Orders are transactional
    data: placing one must either fully succeed or fully fail, which is
    exactly what SQL transactions are built for. We wrap the order + all its
    order_items in one transaction (`connection.beginTransaction()` /
    `commit()` / `rollback()`), so a crash mid-order never leaves a half-saved
    purchase.
  - **MongoDB** — the product catalog. A T-shirt has size/color, a phone has
    storage/RAM — every category needs different fields, which fits a
    flexible document schema far better than dozens of mostly-empty SQL
    columns.
- **Payments:** Razorpay (test mode) — real checkout flow with server-side
  signature verification, so a tampered "success" response from the browser
  can't fake a paid order.
- **Auth:** JWT + bcrypt. Only two roles: `customer` and `admin`. There's no
  "register as admin" option in the UI on purpose — admins are created
  directly in the database, not self-assigned.

## Folder structure

```
ecommerce-store/
├── backend/
│   ├── config/         # MySQL pool + MongoDB connection
│   ├── controllers/     # business logic (auth, products, orders, payments, analytics)
│   ├── middleware/       # JWT auth + role checks
│   ├── models/           # Mongoose schema (Product, with embedded reviews)
│   ├── routes/           # Express route definitions
│   ├── sql/schema.sql    # run this to create MySQL tables
│   └── server.js
└── frontend/
    └── src/
        ├── api/axios.js        # axios instance, auto-attaches JWT
        ├── context/            # AuthContext, CartContext (cart persists in localStorage)
        ├── components/          # Navbar, ProtectedRoute
        └── pages/                # Home, ProductDetail, Cart, Checkout, Orders, AdminDashboard
```

## Setup

### 1. MySQL
```bash
mysql -u root -p < backend/sql/schema.sql
```

### 2. MongoDB
Local install or MongoDB Atlas — either works, same as before.

### 3. Razorpay test account
1. Sign up free at https://dashboard.razorpay.com/signup
2. Go to **Settings → API Keys**, generate a **Test Mode** key pair
3. Copy the Key ID and Key Secret into your `.env`

Razorpay's test mode lets you "pay" with fake card numbers (e.g.
`4111 1111 1111 1111`, any future expiry, any CVV) — no real money moves.

### 4. Backend
```bash
cd backend
npm install
cp .env.example .env
# fill in your real MySQL password, Mongo URI, JWT secret, and Razorpay test keys
npm run dev
```
Runs on `http://localhost:5001` (deliberately different from the hospital
project's port 5000, so you can run both at once if you ever want to).

### 5. Frontend
```bash
cd frontend
npm install
npm run dev
```
Runs on `http://localhost:5173`.

## How to demo it (and explain it in an interview)

1. **Register as a customer.**
2. Register an **admin** account the same way you did for the hospital
   project — directly via `/api/auth/register` won't work here since this
   endpoint hardcodes `role: 'customer'` (see below), so instead run this SQL
   after registering normally:
   ```sql
   UPDATE users SET role = 'admin' WHERE email = 'your-admin-email@example.com';
   ```
3. Log in as admin, go to **Admin panel → Products**, and add a few
   products (name, description, price, category, stock, optionally an
   image URL).
4. Log in as the customer, browse/search/filter products on the home page,
   add a few to cart.
5. Go to **Cart → Checkout**, add a shipping address, click **Pay**.
   Razorpay's popup opens — use test card `4111 1111 1111 1111`, any future
   expiry, any CVV, any OTP screen that appears.
6. After "payment," you're redirected to **My orders** — the order should
   appear with status "placed."
7. Back in the admin panel, go to **Orders**, find that order, and update
   its status to "shipped" or "delivered."
8. Check **Admin panel → Analytics** — you'll see total orders, total
   revenue, and a 7-day revenue chart.

## Things you should be ready to explain

- **Why is `role` hardcoded to `'customer'` in the register endpoint?**
  So nobody can send `{"role": "admin"}` in a signup request and grant
  themselves admin access. Admins are only created by directly updating the
  database — a deliberate security boundary, not an oversight.
- **Why two databases?** Transactional integrity (orders/payments need
  all-or-nothing writes) vs. flexible catalog data (every product category
  has different attributes) — not "using both because two is better than
  one."
- **How do you know a payment wasn't faked?** The frontend receives a
  Razorpay signature after payment. The backend recomputes that same
  signature using the secret key (which never leaves the server) and
  compares it — only a genuine payment produces a matching signature.
- **What happens if the server crashes mid-order?** The SQL transaction
  ensures the order and its order_items are saved together or not at all.
  Stock is only decremented in MongoDB *after* that transaction commits
  successfully, so a failed order never falsely reduces inventory.
- **What would you add next?** Order cancellation with refunds, low-stock
  alerts for admins, wishlist, product image upload instead of pasting
  URLs, and pagination on the admin product table once the catalog grows.
