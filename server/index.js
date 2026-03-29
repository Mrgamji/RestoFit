const express = require("express");
const cors = require("cors");
const { v4: uuidv4 } = require("uuid");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("./db");
const { sendCredentialsEmail } = require("./mailer");
const { recordOrderStats } = require("./intelligence");
const aiRoutes = require("./ai-routes");

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || "restofit-secret-change-me";

app.use(cors());
app.use(express.json());

// Mount external API routes
const externalApi = require("./external-api");
app.use("/api/external", externalApi);

// Mount combo/drinks/ENPL routes
const comboEnplRoutes = require("./combo-enpl-routes");
app.use("/api", comboEnplRoutes);

// States, LGAs, AI chat, recommendations, search
app.use("/api", aiRoutes);

// ─── Auth Middleware ──────────────────────────────────────────
function authOptional(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (token) {
    try {
      req.user = jwt.verify(token, JWT_SECRET);
    } catch {}
  }
  next();
}

function authRequired(req, res, next) {
  authOptional(req, res, () => {
    if (!req.user) return res.status(401).json({ error: "Unauthorized" });
    next();
  });
}

// ─── Auth Routes ──────────────────────────────────────────────
app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: "30d" });
  res.json({ token, user: { id: user.id, email: user.email, full_name: user.full_name, phone: user.phone } });
});

app.post("/api/auth/register", (req, res) => {
  const { email, password, full_name, phone } = req.body;
  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) return res.status(409).json({ error: "Email already in use" });

  const id = uuidv4();
  const password_hash = bcrypt.hashSync(password, 10);
  db.prepare("INSERT INTO users (id, email, password_hash, full_name, phone) VALUES (?, ?, ?, ?, ?)")
    .run(id, email, password_hash, full_name || "", phone || "");

  const token = jwt.sign({ id, email }, JWT_SECRET, { expiresIn: "30d" });
  res.status(201).json({ token, user: { id, email, full_name, phone } });
});

// ─── Restaurant Owner Auth ───────────────────────────────────
app.post("/api/restaurant/auth/register", (req, res) => {
  const { email, password, business_name, owner_name, phone } = req.body;
  if (!email || !password || !business_name) return res.status(400).json({ error: "Missing required fields" });

  const existing = db.prepare("SELECT id FROM restaurant_owners WHERE email = ?").get(email);
  if (existing) return res.status(409).json({ error: "Email already registered" });

  const id = uuidv4();
  const password_hash = bcrypt.hashSync(password, 10);
  db.prepare("INSERT INTO restaurant_owners (id, email, password_hash, business_name, owner_name, phone) VALUES (?, ?, ?, ?, ?, ?)")
    .run(id, email, password_hash, business_name, owner_name || "", phone || "");

  const token = jwt.sign({ id, email, role: "restaurant" }, JWT_SECRET, { expiresIn: "30d" });
  res.status(201).json({ token, kyc_status: "not_started" });
});

app.post("/api/restaurant/auth/login", (req, res) => {
  const { email, password } = req.body;
  const owner = db.prepare("SELECT * FROM restaurant_owners WHERE email = ?").get(email);
  if (!owner || !bcrypt.compareSync(password, owner.password_hash)) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const token = jwt.sign({ id: owner.id, email: owner.email, role: "restaurant" }, JWT_SECRET, { expiresIn: "30d" });
  res.json({ token, kyc_status: owner.kyc_status, business_name: owner.business_name });
});

// ─── Restaurant KYC Submission ───────────────────────────────
app.post("/api/restaurant/kyc", authRequired, (req, res) => {
  const kycId = uuidv4();
  const d = req.body;

  db.prepare(`INSERT INTO restaurant_kyc (
    id, owner_id, business_name, business_type, cac_number, tin_number,
    cuisine_type, description, opening_time, closing_time,
    owner_full_name, owner_phone, owner_alt_phone, owner_email,
    bvn, nin, date_of_birth, gender,
    bank_name, account_number, account_name,
    state, lga, address, landmark, lat, lng,
    cac_doc, food_license, owner_id_doc, utility_bill, restaurant_photo
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(
      kycId, req.user.id,
      d.business_name || "", d.business_type || "", d.cac_number || "", d.tin_number || "",
      d.cuisine_type || "", d.description || "", d.opening_time || "", d.closing_time || "",
      d.owner_full_name || "", d.owner_phone || "", d.owner_alt_phone || "", d.owner_email || "",
      d.bvn || "", d.nin || "", d.date_of_birth || "", d.gender || "",
      d.bank_name || "", d.account_number || "", d.account_name || "",
      d.state || "", d.lga || "", d.address || "", d.landmark || "",
      parseFloat(d.lat) || 0, parseFloat(d.lng) || 0,
      d.cac_doc || "", d.food_license || "", d.owner_id || "", d.utility_bill || "", d.restaurant_photo || ""
    );

  db.prepare("UPDATE restaurant_owners SET kyc_status = 'pending_review', updated_at = datetime('now') WHERE id = ?")
    .run(req.user.id);

  res.status(201).json({ id: kycId, status: "pending_review" });
});

app.get("/api/restaurant/kyc/status", authRequired, (req, res) => {
  const owner = db.prepare("SELECT kyc_status FROM restaurant_owners WHERE id = ?").get(req.user.id);
  const kyc = db.prepare("SELECT * FROM restaurant_kyc WHERE owner_id = ? ORDER BY submitted_at DESC LIMIT 1").get(req.user.id);
  res.json({ kyc_status: owner?.kyc_status || "not_started", kyc: kyc || null });
});

// ─── Admin Auth ──────────────────────────────────────────────
app.post("/api/admin/auth/login", (req, res) => {
  const { email, password } = req.body;
  const admin = db.prepare("SELECT * FROM admins WHERE email = ?").get(email);
  if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
    return res.status(401).json({ error: "Invalid admin credentials" });
  }
  const token = jwt.sign({ id: admin.id, email: admin.email, role: "admin" }, JWT_SECRET, { expiresIn: "7d" });
  res.json({ token, admin: { id: admin.id, email: admin.email, full_name: admin.full_name } });
});

// ─── Admin: KYC Review ───────────────────────────────────────
app.get("/api/admin/kyc/pending", authRequired, (req, res) => {
  const applications = db.prepare(`
    SELECT k.*, o.email as owner_email, o.business_name as registered_name
    FROM restaurant_kyc k
    JOIN restaurant_owners o ON k.owner_id = o.id
    WHERE k.status = 'pending_review'
    ORDER BY k.submitted_at DESC
  `).all();
  res.json(applications);
});

app.patch("/api/admin/kyc/:id/review", authRequired, (req, res) => {
  const { status, admin_notes } = req.body;
  const validStatuses = ["approved", "rejected", "more_info"];
  if (!validStatuses.includes(status)) return res.status(400).json({ error: "Invalid status" });

  const kyc = db.prepare("SELECT * FROM restaurant_kyc WHERE id = ?").get(req.params.id);
  if (!kyc) return res.status(404).json({ error: "KYC not found" });

  db.prepare("UPDATE restaurant_kyc SET status = ?, admin_notes = ?, reviewed_by = ?, reviewed_at = datetime('now') WHERE id = ?")
    .run(status, admin_notes || "", req.user.id, req.params.id);

  db.prepare("UPDATE restaurant_owners SET kyc_status = ?, updated_at = datetime('now') WHERE id = ?")
    .run(status === "approved" ? "approved" : status === "rejected" ? "rejected" : "more_info", kyc.owner_id);

  // If approved, auto-create restaurant entry
  if (status === "approved") {
    const restId = uuidv4();
    db.prepare(`INSERT INTO restaurants (id, owner_id, name, cuisine, location, lat, lng, delivery_time, delivery_fee, min_order, state, lga)
      VALUES (?, ?, ?, ?, ?, ?, ?, '30-45 min', 500, 1500, ?, ?)`)
      .run(restId, kyc.owner_id, kyc.business_name, kyc.cuisine_type,
        `${kyc.lga || kyc.state}, ${kyc.state}`, kyc.lat || 0, kyc.lng || 0,
        kyc.state || "", kyc.lga || "");
  }

  res.json({ success: true });
});

// ─── Guest Checkout + Auto-Account ───────────────────────────
app.post("/api/orders/guest", async (req, res) => {
  try {
    const { email, phone, address, delivery_note, payment_method, items, subtotal, delivery_fee } = req.body;

    if (!email || !phone || !address || !items?.length) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const total = subtotal + delivery_fee;
    const confirmationCode = "RF-" + uuidv4().slice(0, 6).toUpperCase();
    const orderId = uuidv4();

    // Find or create user
    let user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    let tempPassword = null;
    let isNewUser = false;

    if (!user) {
      // Auto-create account with random password
      tempPassword = uuidv4().slice(0, 10);
      const userId = uuidv4();
      const password_hash = bcrypt.hashSync(tempPassword, 10);

      db.prepare("INSERT INTO users (id, email, password_hash, phone, is_guest) VALUES (?, ?, ?, ?, 1)")
        .run(userId, email, password_hash, phone);

      user = { id: userId, email };
      isNewUser = true;
    }

    // Create order
    db.prepare(`INSERT INTO orders (id, user_id, confirmation_code, status, payment_method, delivery_address, phone, delivery_note, subtotal, delivery_fee, total)
      VALUES (?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?)`)
      .run(orderId, user.id, confirmationCode, payment_method, address, phone, delivery_note || "", subtotal, delivery_fee, total);

    // Insert order items
    const insertItem = db.prepare(`INSERT INTO order_items (id, order_id, menu_item_id, restaurant_id, restaurant_name, name, price, quantity)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);

    for (const item of items) {
      insertItem.run(uuidv4(), orderId, item.id, item.restaurantId, item.restaurantName, item.name, item.price, item.quantity);
    }

    try {
      recordOrderStats(orderId);
    } catch (e) {
      console.error("Order stats:", e.message);
    }

    // Send email (fire and forget)
    sendCredentialsEmail({
      to: email,
      confirmationCode,
      items,
      total,
      delivery_fee,
      subtotal,
      address,
      tempPassword,
      isNewUser,
    }).catch(err => console.error("Email send failed:", err.message));

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: "30d" });

    res.status(201).json({
      order: { id: orderId, confirmationCode, status: "pending", total },
      token,
      isNewUser,
    });
  } catch (err) {
    console.error("Guest order error:", err);
    res.status(500).json({ error: "Failed to place order" });
  }
});

// ─── Orders (authenticated) ─────────────────────────────────
app.get("/api/orders", authRequired, (req, res) => {
  const orders = db.prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC").all(req.user.id);
  const orderIds = orders.map(o => o.id);

  for (const order of orders) {
    order.items = db.prepare("SELECT * FROM order_items WHERE order_id = ?").all(order.id);
  }

  res.json(orders);
});

app.get("/api/orders/:id", authRequired, (req, res) => {
  const order = db.prepare("SELECT * FROM orders WHERE id = ? AND user_id = ?").get(req.params.id, req.user.id);
  if (!order) return res.status(404).json({ error: "Order not found" });
  order.items = db.prepare("SELECT * FROM order_items WHERE order_id = ?").all(order.id);
  res.json(order);
});

// ─── Restaurants ─────────────────────────────────────────────
app.get("/api/restaurants", (req, res) => {
  const { state, lga, sort } = req.query;
  let sql = "SELECT * FROM restaurants WHERE 1=1";
  const params = [];
  if (state) {
    sql += " AND state = ?";
    params.push(state);
  }
  if (lga) {
    sql += " AND lga = ?";
    params.push(lga);
  }
  if (sort === "rating") {
    sql += " ORDER BY rating DESC, review_count DESC";
  } else if (sort === "delivery_time") {
    sql += ` ORDER BY 
      CASE 
        WHEN delivery_time LIKE '_5-%' OR delivery_time LIKE '15-%' THEN 1
        WHEN delivery_time LIKE '2_%' THEN 2
        WHEN delivery_time LIKE '3_%' THEN 3
        ELSE 4
      END,
      rating DESC`;
  } else {
    sql += " ORDER BY featured DESC, rating DESC";
  }
  const restaurants = db.prepare(sql).all(...params);
  res.json(restaurants);
});

app.get("/api/restaurants/:id", (req, res) => {
  const restaurant = db.prepare("SELECT * FROM restaurants WHERE id = ?").get(req.params.id);
  if (!restaurant) return res.status(404).json({ error: "Restaurant not found" });
  restaurant.menu = db.prepare("SELECT * FROM menu_items WHERE restaurant_id = ?").all(req.params.id);
  res.json(restaurant);
});

// ─── User Profile ────────────────────────────────────────────
app.get("/api/me", authRequired, (req, res) => {
  const user = db.prepare("SELECT id, email, full_name, phone, is_guest, created_at FROM users WHERE id = ?").get(req.user.id);
  res.json(user);
});

app.put("/api/me", authRequired, (req, res) => {
  const { full_name, phone, password } = req.body;
  if (password) {
    const hash = bcrypt.hashSync(password, 10);
    db.prepare("UPDATE users SET full_name = ?, phone = ?, password_hash = ?, is_guest = 0, updated_at = datetime('now') WHERE id = ?")
      .run(full_name || "", phone || "", hash, req.user.id);
  } else {
    db.prepare("UPDATE users SET full_name = ?, phone = ?, updated_at = datetime('now') WHERE id = ?")
      .run(full_name || "", phone || "", req.user.id);
  }
  res.json({ success: true });
});

// ─── Admin: Update order status ──────────────────────────────
app.patch("/api/admin/orders/:id/status", authRequired, (req, res) => {
  const { status } = req.body;
  const validStatuses = ["pending", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"];
  if (!validStatuses.includes(status)) return res.status(400).json({ error: "Invalid status" });

  db.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, req.params.id);
  res.json({ success: true });
});

// ─── Admin: Update restaurant coordinates ────────────────────
app.patch("/api/admin/restaurants/:id/coordinates", authRequired, (req, res) => {
  const { lat, lng } = req.body;
  if (typeof lat !== "number" || typeof lng !== "number" || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return res.status(400).json({ error: "Invalid coordinates" });
  }
  db.prepare("UPDATE restaurants SET lat = ?, lng = ? WHERE id = ?").run(lat, lng, req.params.id);
  res.json({ success: true });
});

// ─── Reviews ─────────────────────────────────────────────────
app.get("/api/restaurants/:id/reviews", (req, res) => {
  const reviews = db.prepare(`
    SELECT r.*, u.full_name as user_name FROM reviews r
    LEFT JOIN users u ON r.user_id = u.id
    WHERE r.restaurant_id = ? ORDER BY r.created_at DESC
  `).all(req.params.id);
  res.json(reviews);
});

app.post("/api/restaurants/:id/reviews", authRequired, (req, res) => {
  const { rating, comment, order_id } = req.body;
  if (!rating || rating < 1 || rating > 5) return res.status(400).json({ error: "Rating must be 1-5" });

  const id = require("uuid").v4();
  db.prepare("INSERT INTO reviews (id, user_id, restaurant_id, order_id, rating, comment) VALUES (?, ?, ?, ?, ?, ?)")
    .run(id, req.user.id, req.params.id, order_id || null, rating, comment || "");

  // Update restaurant average rating
  const avg = db.prepare("SELECT AVG(rating) as avg, COUNT(*) as count FROM reviews WHERE restaurant_id = ?").get(req.params.id);
  if (avg) {
    db.prepare("UPDATE restaurants SET rating = ?, review_count = ? WHERE id = ?")
      .run(Math.round(avg.avg * 10) / 10, avg.count, req.params.id);
  }

  res.status(201).json({ id, success: true });
});

app.listen(PORT, () => {
  console.log(`🚀 Restofit API running on http://localhost:${PORT}`);
});
