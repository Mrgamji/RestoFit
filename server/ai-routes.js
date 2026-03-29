const express = require("express");
const jwt = require("jsonwebtoken");
const db = require("./db");
const { chatReply, getRecommendations } = require("./ai-service");

const JWT_SECRET = process.env.JWT_SECRET || "restofit-secret-change-me";
const router = express.Router();

router.get("/states", (req, res) => {
  const rows = db.prepare(`SELECT id, name FROM states ORDER BY name`).all();
  res.json(rows);
});

router.get("/lgas/:stateId", (req, res) => {
  const stateId = parseInt(req.params.stateId, 10);
  if (Number.isNaN(stateId)) return res.status(400).json({ error: "Invalid state id" });
  const rows = db.prepare(`SELECT id, state_id, name FROM lgas WHERE state_id = ? ORDER BY name`).all(stateId);
  res.json(rows);
});

router.post("/ai/chat", (req, res) => {
  try {
    const { message, userId } = req.body || {};
    const out = chatReply(String(message || ""), userId || null);
    res.json({ reply: out.reply, suggestions: out.suggestions });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Chat failed" });
  }
});

router.get("/ai/recommendations", (req, res) => {
  try {
    const state = (req.query.state || "").trim();
    const lga = (req.query.lga || "").trim();
    let userId = (req.query.userId || "").trim() || null;
    const token = req.headers.authorization?.replace("Bearer ", "");
    if (token) {
      try {
        const u = jwt.verify(token, JWT_SECRET);
        if (u?.id) userId = u.id;
      } catch {
        /* ignore */
      }
    }
    const data = getRecommendations({ userId, state, lga });
    res.json(data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Recommendations failed" });
  }
});

/** Search restaurants + menu items (for smart search bar) */
router.get("/search", (req, res) => {
  const q = (req.query.q || "").trim().toLowerCase();
  const state = (req.query.state || "").trim();
  const lga = (req.query.lga || "").trim();
  if (!q || q.length < 2) {
    return res.json({ restaurants: [], menuItems: [] });
  }

  const like = `%${q}%`;
  let restSql = `
    SELECT * FROM restaurants WHERE is_open = 1
    AND (LOWER(name) LIKE ? OR LOWER(cuisine) LIKE ? OR LOWER(location) LIKE ? OR LOWER(state) LIKE ? OR LOWER(lga) LIKE ?)
  `;
  const rParams = [like, like, like, like, like];
  if (state) {
    restSql += ` AND state = ?`;
    rParams.push(state);
  }
  if (lga) {
    restSql += ` AND lga = ?`;
    rParams.push(lga);
  }
  restSql += ` ORDER BY rating DESC LIMIT 30`;
  const restaurants = db.prepare(restSql).all(...rParams);

  let menuSql = `
    SELECT mi.*, r.name as restaurant_name, r.cuisine, r.state, r.lga, r.delivery_time, r.rating as restaurant_rating
    FROM menu_items mi
    JOIN restaurants r ON r.id = mi.restaurant_id
    WHERE mi.available = 1 AND r.is_open = 1
    AND (LOWER(mi.name) LIKE ? OR LOWER(mi.description) LIKE ? OR LOWER(mi.category) LIKE ? OR LOWER(r.name) LIKE ?)
  `;
  const mParams = [like, like, like, like];
  if (state) {
    menuSql += ` AND r.state = ?`;
    mParams.push(state);
  }
  if (lga) {
    menuSql += ` AND r.lga = ?`;
    mParams.push(lga);
  }
  menuSql += ` ORDER BY mi.popular DESC LIMIT 40`;
  const menuItems = db.prepare(menuSql).all(...mParams);

  const byId = new Map();
  for (const r of restaurants) byId.set(r.id, r);
  for (const row of menuItems) {
    const rid = row.restaurant_id;
    if (rid && !byId.has(rid)) {
      const full = db.prepare(`SELECT * FROM restaurants WHERE id = ?`).get(rid);
      if (full) byId.set(rid, full);
    }
  }

  res.json({ restaurants: Array.from(byId.values()), menuItems });
});

module.exports = router;
