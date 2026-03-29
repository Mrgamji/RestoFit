const express = require("express");
const crypto = require("crypto");
const { v4: uuidv4 } = require("uuid");
const bcrypt = require("bcryptjs");
const db = require("./db");

const router = express.Router();

// ═══════════════════════════════════════════════════════════════
//  API KEY UTILITIES
// ═══════════════════════════════════════════════════════════════

function generateApiKey() {
  const prefix = "rf_live_";
  const secret = crypto.randomBytes(32).toString("hex");
  return { raw: prefix + secret, prefix: prefix + secret.slice(0, 8), hash: bcrypt.hashSync(prefix + secret, 10) };
}

function hashKey(raw) {
  return bcrypt.hashSync(raw, 10);
}

// ═══════════════════════════════════════════════════════════════
//  API KEY AUTH MIDDLEWARE
// ═══════════════════════════════════════════════════════════════

function apiKeyAuth(requiredScope = "read") {
  return (req, res, next) => {
    const key = req.headers["x-api-key"] || req.query.api_key;
    if (!key) return res.status(401).json({ error: "Missing API key", code: "NO_API_KEY" });

    const prefix = key.slice(0, 16);
    const candidates = db.prepare("SELECT * FROM api_keys WHERE key_prefix = ? AND is_active = 1").all(prefix);

    let matched = null;
    for (const c of candidates) {
      if (bcrypt.compareSync(key, c.key_hash)) { matched = c; break; }
    }

    if (!matched) return res.status(403).json({ error: "Invalid API key", code: "INVALID_KEY" });

    // Check scope
    const scopes = matched.scopes.split(",").map(s => s.trim());
    if (!scopes.includes(requiredScope) && !scopes.includes("full")) {
      return res.status(403).json({ error: `Insufficient scope. Required: ${requiredScope}`, code: "SCOPE_DENIED" });
    }

    // Rate limiting (per day)
    const now = new Date();
    const resetAt = new Date(matched.requests_reset_at);
    if (now - resetAt > 86400000) {
      db.prepare("UPDATE api_keys SET requests_today = 1, requests_reset_at = datetime('now'), last_used_at = datetime('now') WHERE id = ?").run(matched.id);
    } else {
      if (matched.requests_today >= matched.rate_limit) {
        return res.status(429).json({ error: "Rate limit exceeded", code: "RATE_LIMITED", limit: matched.rate_limit, resets_at: matched.requests_reset_at });
      }
      db.prepare("UPDATE api_keys SET requests_today = requests_today + 1, last_used_at = datetime('now') WHERE id = ?").run(matched.id);
    }

    // Log request
    db.prepare("INSERT INTO api_request_logs (id, api_key_id, restaurant_id, method, path, status_code, ip_address, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .run(uuidv4(), matched.id, matched.restaurant_id, req.method, req.path, 200, req.ip || "", (req.headers["user-agent"] || "").slice(0, 200));

    req.apiKey = matched;
    req.restaurantId = matched.restaurant_id;
    next();
  };
}

// ═══════════════════════════════════════════════════════════════
//  RESTAURANT: MANAGE API KEYS (JWT auth — restaurant owner)
// ═══════════════════════════════════════════════════════════════

const jwt = require("jsonwebtoken");
const JWT_SECRET = process.env.JWT_SECRET || "restofit-secret-change-me";

function restaurantAuth(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Unauthorized" });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== "restaurant") return res.status(403).json({ error: "Restaurant access only" });
    req.user = decoded;
    next();
  } catch { return res.status(401).json({ error: "Invalid token" }); }
}

// Generate new API key for restaurant
router.post("/keys", restaurantAuth, (req, res) => {
  const { label, scopes, rate_limit } = req.body;
  const restaurant = db.prepare("SELECT id FROM restaurants WHERE owner_id = ?").get(req.user.id);
  if (!restaurant) return res.status(404).json({ error: "No restaurant found for this account" });

  const validScopes = ["read", "orders", "menu", "webhooks", "full"];
  const requestedScopes = (scopes || "read").split(",").map(s => s.trim());
  if (!requestedScopes.every(s => validScopes.includes(s))) {
    return res.status(400).json({ error: "Invalid scopes", valid: validScopes });
  }

  const { raw, prefix, hash } = generateApiKey();
  const id = uuidv4();

  db.prepare("INSERT INTO api_keys (id, restaurant_id, key_hash, key_prefix, label, scopes, rate_limit) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(id, restaurant.id, hash, prefix, label || "Default", requestedScopes.join(","), rate_limit || 100);

  res.status(201).json({
    id,
    key: raw,
    prefix,
    label: label || "Default",
    scopes: requestedScopes,
    rate_limit: rate_limit || 100,
    warning: "Store this key securely. It will not be shown again."
  });
});

// List API keys
router.get("/keys", restaurantAuth, (req, res) => {
  const restaurant = db.prepare("SELECT id FROM restaurants WHERE owner_id = ?").get(req.user.id);
  if (!restaurant) return res.status(404).json({ error: "No restaurant found" });

  const keys = db.prepare("SELECT id, key_prefix, label, scopes, rate_limit, is_active, requests_today, last_used_at, created_at FROM api_keys WHERE restaurant_id = ?").all(restaurant.id);
  res.json(keys);
});

// Revoke API key
router.delete("/keys/:keyId", restaurantAuth, (req, res) => {
  const restaurant = db.prepare("SELECT id FROM restaurants WHERE owner_id = ?").get(req.user.id);
  if (!restaurant) return res.status(404).json({ error: "No restaurant found" });

  const result = db.prepare("UPDATE api_keys SET is_active = 0, revoked_at = datetime('now') WHERE id = ? AND restaurant_id = ?").run(req.params.keyId, restaurant.id);
  if (result.changes === 0) return res.status(404).json({ error: "Key not found" });
  res.json({ success: true });
});

// ═══════════════════════════════════════════════════════════════
//  PUBLIC EXTERNAL API — READ (scope: read)
// ═══════════════════════════════════════════════════════════════

// GET /v1/restaurant — Restaurant profile
router.get("/v1/restaurant", apiKeyAuth("read"), (req, res) => {
  const r = db.prepare("SELECT id, name, image, cuisine, rating, review_count, delivery_time, delivery_fee, min_order, location, is_open, lat, lng FROM restaurants WHERE id = ?").get(req.restaurantId);
  if (!r) return res.status(404).json({ error: "Restaurant not found" });
  res.json({ restaurant: r });
});

// GET /v1/menu — Full menu
router.get("/v1/menu", apiKeyAuth("read"), (req, res) => {
  const items = db.prepare("SELECT id, name, description, price, image, category, available, popular FROM menu_items WHERE restaurant_id = ?").all(req.restaurantId);
  const categories = [...new Set(items.map(i => i.category).filter(Boolean))];
  res.json({ menu: items, categories, total: items.length });
});

// GET /v1/menu/:itemId — Single menu item
router.get("/v1/menu/:itemId", apiKeyAuth("read"), (req, res) => {
  const item = db.prepare("SELECT * FROM menu_items WHERE id = ? AND restaurant_id = ?").get(req.params.itemId, req.restaurantId);
  if (!item) return res.status(404).json({ error: "Menu item not found" });
  res.json({ item });
});

// GET /v1/reviews — Restaurant reviews
router.get("/v1/reviews", apiKeyAuth("read"), (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const offset = parseInt(req.query.offset) || 0;
  const reviews = db.prepare(`SELECT r.id, r.rating, r.comment, r.created_at, u.full_name as customer_name
    FROM reviews r LEFT JOIN users u ON r.user_id = u.id
    WHERE r.restaurant_id = ? ORDER BY r.created_at DESC LIMIT ? OFFSET ?`).all(req.restaurantId, limit, offset);
  const stats = db.prepare("SELECT AVG(rating) as avg_rating, COUNT(*) as total FROM reviews WHERE restaurant_id = ?").get(req.restaurantId);
  res.json({ reviews, stats: { average_rating: Math.round((stats.avg_rating || 0) * 10) / 10, total_reviews: stats.total } });
});

// ═══════════════════════════════════════════════════════════════
//  MENU MANAGEMENT (scope: menu)
// ═══════════════════════════════════════════════════════════════

// POST /v1/menu — Add menu item
router.post("/v1/menu", apiKeyAuth("menu"), (req, res) => {
  const { name, description, price, image, category, available, popular } = req.body;
  if (!name || !price) return res.status(400).json({ error: "name and price are required" });
  if (typeof price !== "number" || price < 0) return res.status(400).json({ error: "price must be a positive number" });

  const id = uuidv4();
  db.prepare("INSERT INTO menu_items (id, restaurant_id, name, description, price, image, category, available, popular) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .run(id, req.restaurantId, name, description || "", price, image || "", category || "", available !== undefined ? (available ? 1 : 0) : 1, popular ? 1 : 0);
  res.status(201).json({ id, name, price, category });
});

// PUT /v1/menu/:itemId — Update menu item
router.put("/v1/menu/:itemId", apiKeyAuth("menu"), (req, res) => {
  const item = db.prepare("SELECT * FROM menu_items WHERE id = ? AND restaurant_id = ?").get(req.params.itemId, req.restaurantId);
  if (!item) return res.status(404).json({ error: "Menu item not found" });

  const { name, description, price, image, category, available, popular } = req.body;
  db.prepare(`UPDATE menu_items SET name = ?, description = ?, price = ?, image = ?, category = ?, available = ?, popular = ? WHERE id = ?`)
    .run(name || item.name, description ?? item.description, price ?? item.price, image ?? item.image, category ?? item.category,
      available !== undefined ? (available ? 1 : 0) : item.available, popular !== undefined ? (popular ? 1 : 0) : item.popular, req.params.itemId);
  res.json({ success: true });
});

// DELETE /v1/menu/:itemId — Remove menu item
router.delete("/v1/menu/:itemId", apiKeyAuth("menu"), (req, res) => {
  const result = db.prepare("DELETE FROM menu_items WHERE id = ? AND restaurant_id = ?").run(req.params.itemId, req.restaurantId);
  if (result.changes === 0) return res.status(404).json({ error: "Menu item not found" });
  res.json({ success: true });
});

// PATCH /v1/menu/:itemId/availability — Toggle availability
router.patch("/v1/menu/:itemId/availability", apiKeyAuth("menu"), (req, res) => {
  const { available } = req.body;
  if (typeof available !== "boolean") return res.status(400).json({ error: "available must be a boolean" });
  const result = db.prepare("UPDATE menu_items SET available = ? WHERE id = ? AND restaurant_id = ?").run(available ? 1 : 0, req.params.itemId, req.restaurantId);
  if (result.changes === 0) return res.status(404).json({ error: "Menu item not found" });
  res.json({ success: true });
});

// ═══════════════════════════════════════════════════════════════
//  ORDER MANAGEMENT (scope: orders)
// ═══════════════════════════════════════════════════════════════

// GET /v1/orders — List orders for this restaurant
router.get("/v1/orders", apiKeyAuth("orders"), (req, res) => {
  const status = req.query.status;
  const limit = Math.min(parseInt(req.query.limit) || 50, 200);
  const offset = parseInt(req.query.offset) || 0;

  let query = `SELECT o.id, o.confirmation_code, o.status, o.payment_method, o.delivery_address, o.phone, o.delivery_note, o.subtotal, o.delivery_fee, o.total, o.created_at
    FROM orders o INNER JOIN order_items oi ON o.id = oi.order_id
    WHERE oi.restaurant_id = ?`;
  const params = [req.restaurantId];

  if (status) { query += " AND o.status = ?"; params.push(status); }
  query += " GROUP BY o.id ORDER BY o.created_at DESC LIMIT ? OFFSET ?";
  params.push(limit, offset);

  const orders = db.prepare(query).all(...params);

  for (const order of orders) {
    order.items = db.prepare("SELECT id, name, price, quantity FROM order_items WHERE order_id = ? AND restaurant_id = ?").all(order.id, req.restaurantId);
  }

  res.json({ orders, total: orders.length });
});

// GET /v1/orders/:orderId — Single order detail
router.get("/v1/orders/:orderId", apiKeyAuth("orders"), (req, res) => {
  const order = db.prepare(`SELECT o.* FROM orders o INNER JOIN order_items oi ON o.id = oi.order_id
    WHERE o.id = ? AND oi.restaurant_id = ? LIMIT 1`).get(req.params.orderId, req.restaurantId);
  if (!order) return res.status(404).json({ error: "Order not found" });
  order.items = db.prepare("SELECT * FROM order_items WHERE order_id = ? AND restaurant_id = ?").all(order.id, req.restaurantId);
  res.json({ order });
});

// PATCH /v1/orders/:orderId/status — Update order status (accept/reject/prepare/deliver)
router.patch("/v1/orders/:orderId/status", apiKeyAuth("orders"), (req, res) => {
  const { status, reason } = req.body;
  const validStatuses = ["confirmed", "preparing", "ready_for_pickup", "out_for_delivery", "delivered", "cancelled", "rejected"];
  if (!validStatuses.includes(status)) return res.status(400).json({ error: "Invalid status", valid: validStatuses });

  // Verify order belongs to this restaurant
  const check = db.prepare("SELECT 1 FROM order_items WHERE order_id = ? AND restaurant_id = ? LIMIT 1").get(req.params.orderId, req.restaurantId);
  if (!check) return res.status(404).json({ error: "Order not found" });

  db.prepare("UPDATE orders SET status = ?, delivery_note = CASE WHEN ? != '' THEN ? ELSE delivery_note END, updated_at = datetime('now') WHERE id = ?")
    .run(status, reason || "", reason || "", req.params.orderId);

  // Fire webhooks
  fireWebhooks(req.restaurantId, "order.status_changed", { order_id: req.params.orderId, status, reason });

  res.json({ success: true, order_id: req.params.orderId, new_status: status });
});

// POST /v1/orders/:orderId/accept — Quick accept
router.post("/v1/orders/:orderId/accept", apiKeyAuth("orders"), (req, res) => {
  const check = db.prepare("SELECT 1 FROM order_items WHERE order_id = ? AND restaurant_id = ? LIMIT 1").get(req.params.orderId, req.restaurantId);
  if (!check) return res.status(404).json({ error: "Order not found" });
  db.prepare("UPDATE orders SET status = 'confirmed', updated_at = datetime('now') WHERE id = ? AND status = 'pending'").run(req.params.orderId);
  fireWebhooks(req.restaurantId, "order.accepted", { order_id: req.params.orderId });
  res.json({ success: true, status: "confirmed" });
});

// POST /v1/orders/:orderId/reject — Quick reject
router.post("/v1/orders/:orderId/reject", apiKeyAuth("orders"), (req, res) => {
  const { reason } = req.body;
  const check = db.prepare("SELECT 1 FROM order_items WHERE order_id = ? AND restaurant_id = ? LIMIT 1").get(req.params.orderId, req.restaurantId);
  if (!check) return res.status(404).json({ error: "Order not found" });
  db.prepare("UPDATE orders SET status = 'rejected', delivery_note = ?, updated_at = datetime('now') WHERE id = ?").run(reason || "Rejected by restaurant", req.params.orderId);
  fireWebhooks(req.restaurantId, "order.rejected", { order_id: req.params.orderId, reason });
  res.json({ success: true, status: "rejected" });
});

// ═══════════════════════════════════════════════════════════════
//  THIRD-PARTY: PLACE ORDER (scope: orders)
// ═══════════════════════════════════════════════════════════════

router.post("/v1/orders", apiKeyAuth("orders"), (req, res) => {
  const { customer_email, customer_phone, delivery_address, delivery_note, payment_method, items } = req.body;
  if (!customer_email || !customer_phone || !delivery_address || !items?.length) {
    return res.status(400).json({ error: "Missing required fields: customer_email, customer_phone, delivery_address, items" });
  }

  // Validate items exist and belong to this restaurant
  const menuItems = [];
  for (const item of items) {
    const mi = db.prepare("SELECT * FROM menu_items WHERE id = ? AND restaurant_id = ? AND available = 1").get(item.id, req.restaurantId);
    if (!mi) return res.status(400).json({ error: `Menu item ${item.id} not found or unavailable` });
    menuItems.push({ ...mi, quantity: item.quantity || 1 });
  }

  const subtotal = menuItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const delivery_fee = 1000; // Base fee, can be enhanced
  const total = subtotal + delivery_fee;
  const confirmationCode = "RF-" + uuidv4().slice(0, 6).toUpperCase();
  const orderId = uuidv4();

  // Find or create user
  let user = db.prepare("SELECT * FROM users WHERE email = ?").get(customer_email);
  if (!user) {
    const userId = uuidv4();
    const tempPw = uuidv4().slice(0, 10);
    db.prepare("INSERT INTO users (id, email, password_hash, phone, is_guest) VALUES (?, ?, ?, ?, 1)")
      .run(userId, customer_email, bcrypt.hashSync(tempPw, 10), customer_phone);
    user = { id: userId, email: customer_email };
  }

  db.prepare(`INSERT INTO orders (id, user_id, confirmation_code, status, payment_method, delivery_address, phone, delivery_note, subtotal, delivery_fee, total)
    VALUES (?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?)`)
    .run(orderId, user.id, confirmationCode, payment_method || "api", delivery_address, customer_phone, delivery_note || "", subtotal, delivery_fee, total);

  const insertItem = db.prepare("INSERT INTO order_items (id, order_id, menu_item_id, restaurant_id, restaurant_name, name, price, quantity) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  const restaurant = db.prepare("SELECT name FROM restaurants WHERE id = ?").get(req.restaurantId);

  for (const mi of menuItems) {
    insertItem.run(uuidv4(), orderId, mi.id, req.restaurantId, restaurant?.name || "", mi.name, mi.price, mi.quantity);
  }

  fireWebhooks(req.restaurantId, "order.created", { order_id: orderId, confirmation_code: confirmationCode, total });

  res.status(201).json({
    order: { id: orderId, confirmation_code: confirmationCode, status: "pending", subtotal, delivery_fee, total },
    items: menuItems.map(i => ({ id: i.id, name: i.name, price: i.price, quantity: i.quantity }))
  });
});

// ═══════════════════════════════════════════════════════════════
//  WEBHOOK SUBSCRIPTIONS (scope: webhooks)
// ═══════════════════════════════════════════════════════════════

const VALID_EVENTS = ["order.created", "order.accepted", "order.rejected", "order.status_changed", "review.created"];

router.post("/v1/webhooks", apiKeyAuth("webhooks"), (req, res) => {
  const { event_type, url } = req.body;
  if (!event_type || !url) return res.status(400).json({ error: "event_type and url required" });
  if (!VALID_EVENTS.includes(event_type)) return res.status(400).json({ error: "Invalid event_type", valid: VALID_EVENTS });

  const id = uuidv4();
  const secret = "whsec_" + crypto.randomBytes(24).toString("hex");

  db.prepare("INSERT INTO webhook_subscriptions (id, restaurant_id, api_key_id, event_type, url, secret) VALUES (?, ?, ?, ?, ?, ?)")
    .run(id, req.restaurantId, req.apiKey.id, event_type, url, secret);

  res.status(201).json({ id, event_type, url, secret, warning: "Store the secret securely for signature verification." });
});

router.get("/v1/webhooks", apiKeyAuth("webhooks"), (req, res) => {
  const hooks = db.prepare("SELECT id, event_type, url, is_active, created_at FROM webhook_subscriptions WHERE restaurant_id = ? AND api_key_id = ?").all(req.restaurantId, req.apiKey.id);
  res.json(hooks);
});

router.delete("/v1/webhooks/:hookId", apiKeyAuth("webhooks"), (req, res) => {
  const result = db.prepare("DELETE FROM webhook_subscriptions WHERE id = ? AND restaurant_id = ?").run(req.params.hookId, req.restaurantId);
  if (result.changes === 0) return res.status(404).json({ error: "Webhook not found" });
  res.json({ success: true });
});

// ═══════════════════════════════════════════════════════════════
//  WEBHOOK DISPATCH (internal)
// ═══════════════════════════════════════════════════════════════

function fireWebhooks(restaurantId, eventType, payload) {
  const hooks = db.prepare("SELECT * FROM webhook_subscriptions WHERE restaurant_id = ? AND event_type = ? AND is_active = 1").all(restaurantId, eventType);
  for (const hook of hooks) {
    const body = JSON.stringify({ event: eventType, data: payload, timestamp: new Date().toISOString() });
    const signature = crypto.createHmac("sha256", hook.secret).update(body).digest("hex");
    fetch(hook.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Restofit-Signature": signature, "X-Restofit-Event": eventType },
      body,
    }).catch(err => console.error(`Webhook ${hook.id} failed:`, err.message));
  }
}

// ═══════════════════════════════════════════════════════════════
//  PUBLIC DISCOVERY API (no auth — for marketplace listing)
// ═══════════════════════════════════════════════════════════════

router.get("/v1/public/restaurants", (req, res) => {
  const { cuisine, location, search, limit: rawLimit, offset: rawOffset } = req.query;
  let query = "SELECT id, name, image, cuisine, rating, review_count, delivery_time, delivery_fee, min_order, location, is_open, lat, lng FROM restaurants WHERE 1=1";
  const params = [];

  if (cuisine) { query += " AND cuisine LIKE ?"; params.push(`%${cuisine}%`); }
  if (location) { query += " AND location LIKE ?"; params.push(`%${location}%`); }
  if (search) { query += " AND (name LIKE ? OR cuisine LIKE ?)"; params.push(`%${search}%`, `%${search}%`); }

  const limit = Math.min(parseInt(rawLimit) || 50, 100);
  const offset = parseInt(rawOffset) || 0;
  query += " ORDER BY rating DESC LIMIT ? OFFSET ?";
  params.push(limit, offset);

  const restaurants = db.prepare(query).all(...params);
  res.json({ restaurants, total: restaurants.length });
});

router.get("/v1/public/restaurants/:id", (req, res) => {
  const r = db.prepare("SELECT id, name, image, cuisine, rating, review_count, delivery_time, delivery_fee, min_order, location, is_open, lat, lng FROM restaurants WHERE id = ?").get(req.params.id);
  if (!r) return res.status(404).json({ error: "Restaurant not found" });
  r.menu = db.prepare("SELECT id, name, description, price, image, category, available, popular FROM menu_items WHERE restaurant_id = ? AND available = 1").all(r.id);
  res.json({ restaurant: r });
});

// ═══════════════════════════════════════════════════════════════
//  API USAGE STATS (JWT auth — restaurant owner)
// ═══════════════════════════════════════════════════════════════

router.get("/usage", restaurantAuth, (req, res) => {
  const restaurant = db.prepare("SELECT id FROM restaurants WHERE owner_id = ?").get(req.user.id);
  if (!restaurant) return res.status(404).json({ error: "No restaurant found" });

  const keys = db.prepare("SELECT id, key_prefix, label, requests_today, last_used_at FROM api_keys WHERE restaurant_id = ? AND is_active = 1").all(restaurant.id);
  const totalRequests = db.prepare("SELECT COUNT(*) as count FROM api_request_logs WHERE restaurant_id = ?").get(restaurant.id);
  const last7days = db.prepare("SELECT DATE(created_at) as date, COUNT(*) as count FROM api_request_logs WHERE restaurant_id = ? AND created_at >= datetime('now', '-7 days') GROUP BY DATE(created_at)").all(restaurant.id);

  res.json({ keys, total_requests: totalRequests.count, last_7_days: last7days });
});

module.exports = router;
