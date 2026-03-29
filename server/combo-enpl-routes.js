const express = require("express");
const { v4: uuidv4 } = require("uuid");
const jwt = require("jsonwebtoken");
const db = require("./db");

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "restofit-secret-change-me";

function authRequired(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Unauthorized" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch { return res.status(401).json({ error: "Invalid token" }); }
}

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

// ═══════════════════════════════════════════════════════════════
//  COMBO PACKS — Restaurant Management
// ═══════════════════════════════════════════════════════════════

router.post("/combos", restaurantAuth, (req, res) => {
  const restaurant = db.prepare("SELECT id FROM restaurants WHERE owner_id = ?").get(req.user.id);
  if (!restaurant) return res.status(404).json({ error: "No restaurant found" });

  const { name, description, image, original_price, combo_price, items, category } = req.body;
  if (!name || !combo_price || !original_price) return res.status(400).json({ error: "name, original_price, combo_price required" });
  if (combo_price >= original_price) return res.status(400).json({ error: "combo_price must be less than original_price" });

  const id = uuidv4();
  db.prepare("INSERT INTO combo_packs (id, restaurant_id, name, description, image, original_price, combo_price, category) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run(id, restaurant.id, name, description || "", image || "", original_price, combo_price, category || "Combo");

  if (items && Array.isArray(items)) {
    const insert = db.prepare("INSERT INTO combo_pack_items (id, combo_id, menu_item_id, name, quantity) VALUES (?, ?, ?, ?, ?)");
    for (const item of items) {
      insert.run(uuidv4(), id, item.menu_item_id || null, item.name, item.quantity || 1);
    }
  }

  res.status(201).json({ id, name, combo_price, savings: original_price - combo_price });
});

router.get("/combos", restaurantAuth, (req, res) => {
  const restaurant = db.prepare("SELECT id FROM restaurants WHERE owner_id = ?").get(req.user.id);
  if (!restaurant) return res.status(404).json({ error: "No restaurant found" });

  const combos = db.prepare("SELECT * FROM combo_packs WHERE restaurant_id = ?").all(restaurant.id);
  for (const combo of combos) {
    combo.items = db.prepare("SELECT * FROM combo_pack_items WHERE combo_id = ?").all(combo.id);
  }
  res.json(combos);
});

router.put("/combos/:id", restaurantAuth, (req, res) => {
  const restaurant = db.prepare("SELECT id FROM restaurants WHERE owner_id = ?").get(req.user.id);
  if (!restaurant) return res.status(404).json({ error: "No restaurant found" });

  const combo = db.prepare("SELECT * FROM combo_packs WHERE id = ? AND restaurant_id = ?").get(req.params.id, restaurant.id);
  if (!combo) return res.status(404).json({ error: "Combo not found" });

  const { name, description, image, original_price, combo_price, available, category } = req.body;
  db.prepare("UPDATE combo_packs SET name=?, description=?, image=?, original_price=?, combo_price=?, available=?, category=? WHERE id=?")
    .run(name || combo.name, description ?? combo.description, image ?? combo.image,
      original_price ?? combo.original_price, combo_price ?? combo.combo_price,
      available !== undefined ? (available ? 1 : 0) : combo.available, category || combo.category, req.params.id);
  res.json({ success: true });
});

router.delete("/combos/:id", restaurantAuth, (req, res) => {
  const restaurant = db.prepare("SELECT id FROM restaurants WHERE owner_id = ?").get(req.user.id);
  if (!restaurant) return res.status(404).json({ error: "No restaurant found" });
  const result = db.prepare("DELETE FROM combo_packs WHERE id = ? AND restaurant_id = ?").run(req.params.id, restaurant.id);
  if (result.changes === 0) return res.status(404).json({ error: "Combo not found" });
  res.json({ success: true });
});

// ═══════════════════════════════════════════════════════════════
//  DRINKS — Restaurant Management
// ═══════════════════════════════════════════════════════════════

router.post("/drinks", restaurantAuth, (req, res) => {
  const restaurant = db.prepare("SELECT id FROM restaurants WHERE owner_id = ?").get(req.user.id);
  if (!restaurant) return res.status(404).json({ error: "No restaurant found" });

  const { name, description, price, image, size, is_alcoholic } = req.body;
  if (!name || !price) return res.status(400).json({ error: "name and price required" });

  const id = uuidv4();
  db.prepare("INSERT INTO drinks (id, restaurant_id, name, description, price, image, size, is_alcoholic) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run(id, restaurant.id, name, description || "", price, image || "", size || "", is_alcoholic ? 1 : 0);
  res.status(201).json({ id, name, price });
});

router.get("/drinks", restaurantAuth, (req, res) => {
  const restaurant = db.prepare("SELECT id FROM restaurants WHERE owner_id = ?").get(req.user.id);
  if (!restaurant) return res.status(404).json({ error: "No restaurant found" });
  res.json(db.prepare("SELECT * FROM drinks WHERE restaurant_id = ?").all(restaurant.id));
});

router.delete("/drinks/:id", restaurantAuth, (req, res) => {
  const restaurant = db.prepare("SELECT id FROM restaurants WHERE owner_id = ?").get(req.user.id);
  if (!restaurant) return res.status(404).json({ error: "No restaurant found" });
  const result = db.prepare("DELETE FROM drinks WHERE id = ? AND restaurant_id = ?").run(req.params.id, restaurant.id);
  if (result.changes === 0) return res.status(404).json({ error: "Drink not found" });
  res.json({ success: true });
});

// ═══════════════════════════════════════════════════════════════
//  PUBLIC: Get combos & drinks for a restaurant
// ═══════════════════════════════════════════════════════════════

router.get("/restaurants/:id/combos", (req, res) => {
  const combos = db.prepare("SELECT * FROM combo_packs WHERE restaurant_id = ? AND available = 1").all(req.params.id);
  for (const combo of combos) {
    combo.items = db.prepare("SELECT * FROM combo_pack_items WHERE combo_id = ?").all(combo.id);
  }
  res.json(combos);
});

router.get("/restaurants/:id/drinks", (req, res) => {
  const drinks = db.prepare("SELECT * FROM drinks WHERE restaurant_id = ? AND available = 1").all(req.params.id);
  res.json(drinks);
});

// ═══════════════════════════════════════════════════════════════
//  EAT NOW PAY LATER (ENPL)
// ═══════════════════════════════════════════════════════════════

// Check eligibility
router.get("/enpl/eligibility", authRequired, (req, res) => {
  const deliveredCount = db.prepare("SELECT COUNT(*) as count FROM orders WHERE user_id = ? AND status = 'delivered'").get(req.user.id);
  const activeEnpl = db.prepare("SELECT * FROM enpl_orders WHERE user_id = ? AND status = 'active'").get(req.user.id);

  const totalOrders = deliveredCount?.count || 0;
  const eligible = totalOrders >= 15 && !activeEnpl;
  const maxAmount = Math.min(totalOrders * 500, 15000); // Cap at ₦15,000

  res.json({
    eligible,
    total_delivered_orders: totalOrders,
    required_orders: 15,
    orders_remaining: Math.max(0, 15 - totalOrders),
    has_active_enpl: !!activeEnpl,
    active_enpl: activeEnpl || null,
    max_amount: eligible ? maxAmount : 0,
    repayment_days: 7,
  });
});

// Place ENPL order
router.post("/enpl/place", authRequired, (req, res) => {
  // Re-check eligibility
  const deliveredCount = db.prepare("SELECT COUNT(*) as count FROM orders WHERE user_id = ? AND status = 'delivered'").get(req.user.id);
  const activeEnpl = db.prepare("SELECT * FROM enpl_orders WHERE user_id = ? AND status = 'active'").get(req.user.id);

  if ((deliveredCount?.count || 0) < 15) {
    return res.status(403).json({ error: "You need at least 15 delivered orders to use Eat Now Pay Later" });
  }
  if (activeEnpl) {
    return res.status(403).json({ error: "You already have an active Pay Later order. Please settle it first.", active_order: activeEnpl });
  }

  const maxAmount = Math.min((deliveredCount?.count || 0) * 500, 15000);
  const { order_id } = req.body;
  if (!order_id) return res.status(400).json({ error: "order_id required" });

  const order = db.prepare("SELECT * FROM orders WHERE id = ? AND user_id = ?").get(order_id, req.user.id);
  if (!order) return res.status(404).json({ error: "Order not found" });
  if (order.total > maxAmount) {
    return res.status(400).json({ error: `Order exceeds your ENPL limit of ₦${maxAmount.toLocaleString()}`, max_amount: maxAmount });
  }

  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 7);

  const id = uuidv4();
  db.prepare("INSERT INTO enpl_orders (id, user_id, order_id, amount, due_date) VALUES (?, ?, ?, ?, ?)")
    .run(id, req.user.id, order_id, order.total, dueDate.toISOString());

  // Update order payment method
  db.prepare("UPDATE orders SET payment_method = 'enpl', updated_at = datetime('now') WHERE id = ?").run(order_id);

  res.status(201).json({
    id,
    amount: order.total,
    due_date: dueDate.toISOString(),
    status: "active",
    message: `Pay ₦${order.total.toLocaleString()} by ${dueDate.toLocaleDateString("en-NG")}`,
  });
});

// Settle ENPL
router.post("/enpl/:id/settle", authRequired, (req, res) => {
  const enpl = db.prepare("SELECT * FROM enpl_orders WHERE id = ? AND user_id = ? AND status = 'active'").get(req.params.id, req.user.id);
  if (!enpl) return res.status(404).json({ error: "Active ENPL order not found" });

  db.prepare("UPDATE enpl_orders SET status = 'settled', paid_at = datetime('now') WHERE id = ?").run(req.params.id);
  res.json({ success: true, message: "ENPL order settled. Thank you!" });
});

// ENPL history
router.get("/enpl/history", authRequired, (req, res) => {
  const orders = db.prepare(`SELECT e.*, o.confirmation_code, o.total as order_total
    FROM enpl_orders e JOIN orders o ON e.order_id = o.id
    WHERE e.user_id = ? ORDER BY e.created_at DESC`).all(req.user.id);
  res.json(orders);
});

module.exports = router;
