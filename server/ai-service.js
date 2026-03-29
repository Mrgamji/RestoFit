const db = require("./db");

function parseTags(tags) {
  try {
    const t = JSON.parse(tags || "[]");
    return Array.isArray(t) ? t : [];
  } catch {
    return [];
  }
}

function rowMenuItem(row) {
  return {
    id: row.id,
    restaurant_id: row.restaurant_id,
    restaurant_name: row.restaurant_name,
    name: row.name,
    description: row.description,
    price: row.price,
    image: row.image,
    category: row.category,
    available: row.available,
    popular: row.popular,
    tags: parseTags(row.tags),
    cuisine: row.cuisine,
    state: row.state,
    lga: row.lga,
  };
}

/**
 * Rule-based assistant with Nigerian tone. Uses DB for restaurants/items when relevant.
 */
function chatReply(message, userId) {
  const m = (message || "").toLowerCase().trim();
  const suggestions = [];

  if (!m) {
    return {
      reply: "How far! Wetin you wan chop today? Tell me spicy, healthy, or your area.",
      suggestions,
    };
  }

  // Greetings
  if (/^(hi|hello|hey|good\s*(morning|afternoon|evening)|how far)/i.test(m)) {
    return {
      reply: "How far! Welcome to RestoFit — food wey go sweet your belle. Ask me for jollof, suya, or food for your LGA.",
      suggestions,
    };
  }

  // Spicy
  if (/spicy|pepper|hot|suya|ofada/i.test(m)) {
    const items = db
      .prepare(
        `SELECT mi.*, r.name as restaurant_name, r.cuisine, r.state, r.lga
         FROM menu_items mi
         JOIN restaurants r ON r.id = mi.restaurant_id
         WHERE mi.available = 1 AND (mi.tags LIKE '%spicy%' OR mi.name LIKE '%Suya%' OR mi.name LIKE '%Pepper%')
         ORDER BY mi.popular DESC, RANDOM()
         LIMIT 5`
      )
      .all();
    items.forEach((r) => suggestions.push(rowMenuItem(r)));
    return {
      reply: "Omo, you want pepper? Try suya, pepper soup, or ofada with ayamase — I don pick some hot options below.",
      suggestions,
    };
  }

  // Location: Lagos / Abuja / state name
  const stateMatch = m.match(
    /\b(lagos|abuja|kano|port harcourt|rivers|enugu|kaduna|ibadan|oyo|delta|anambra|imo|ogun|akwa ibom|benue|jos|plateau|fct)\b/i
  );
  if (stateMatch || /recommend.*(in|for)|food in|restaurant in/i.test(m)) {
    let stateName = stateMatch ? stateMatch[1] : "";
    if (/fct|abuja/i.test(m)) stateName = "FCT";
    if (/port harcourt|rivers/i.test(m)) stateName = "Rivers";
    if (!stateName && /lagos/i.test(m)) stateName = "Lagos";

    const params = [];
    let where = "r.is_open = 1";
    if (stateName) {
      const canonical = stateName.charAt(0).toUpperCase() + stateName.slice(1).toLowerCase();
      where += " AND (LOWER(r.state) = LOWER(?) OR LOWER(r.location) LIKE ?)";
      params.push(canonical, `%${canonical}%`);
    }
    const rests = db
      .prepare(
        `SELECT r.id, r.name, r.cuisine, r.rating, r.delivery_time, r.state, r.lga, r.location
         FROM restaurants r WHERE ${where}
         ORDER BY r.rating DESC, RANDOM() LIMIT 6`
      )
      .all(...params);
    rests.forEach((r) =>
      suggestions.push({
        type: "restaurant",
        id: r.id,
        name: r.name,
        cuisine: r.cuisine,
        rating: r.rating,
        delivery_time: r.delivery_time,
        state: r.state,
        lga: r.lga,
        location: r.location,
      })
    );
    const place = stateName || "Naija";
    return {
      reply: `Sharp! For ${place}, these restaurants dey deliver well-well. Pick one and no dull yourself.`,
      suggestions,
    };
  }

  // Healthy / light
  if (/healthy|light|salad|grill|fit/i.test(m)) {
    const items = db
      .prepare(
        `SELECT mi.*, r.name as restaurant_name, r.cuisine, r.state, r.lga
         FROM menu_items mi
         JOIN restaurants r ON r.id = mi.restaurant_id
         WHERE mi.available = 1 AND (mi.tags LIKE '%healthy%' OR mi.category LIKE '%Salad%' OR mi.name LIKE '%Grilled%')
         ORDER BY RANDOM() LIMIT 5`
      )
      .all();
    items.forEach((r) => suggestions.push(rowMenuItem(r)));
    return {
      reply: "You want something wey no go heavy? Check these grilled and healthy-style picks.",
      suggestions,
    };
  }

  // Hungry / heavy
  if (/hungry|heavy|fill|belly|jollof|amala|pounded/i.test(m)) {
    const items = db
      .prepare(
        `SELECT mi.*, r.name as restaurant_name, r.cuisine, r.state, r.lga
         FROM menu_items mi
         JOIN restaurants r ON r.id = mi.restaurant_id
         WHERE mi.available = 1 AND (mi.category LIKE '%Local%' OR mi.category LIKE '%Combo%' OR mi.name LIKE '%Jollof%' OR mi.name LIKE '%Amala%')
         ORDER BY mi.popular DESC, RANDOM() LIMIT 5`
      )
      .all();
    items.forEach((r) => suggestions.push(rowMenuItem(r)));
    return {
      reply: "You dey hungry proper? Na these plates go settle you — jollof, amala, combos and more.",
      suggestions,
    };
  }

  // Order history
  if (userId && /(last order|ordered before|again|my order)/i.test(m)) {
    const last = db
      .prepare(
        `SELECT oi.name, oi.restaurant_name FROM order_items oi
         JOIN orders o ON o.id = oi.order_id WHERE o.user_id = ?
         ORDER BY o.created_at DESC LIMIT 5`
      )
      .all(userId);
    if (last.length) {
      const names = last.map((x) => x.name).join(", ");
      return {
        reply: `You sabi wetin you like! You bin order: ${names}. Want make I find similar for you?`,
        suggestions,
      };
    }
  }

  // Default: search menu names
  const term = m.split(/\s+/).slice(0, 4).join(" ");
  const items = db
    .prepare(
      `SELECT mi.*, r.name as restaurant_name, r.cuisine, r.state, r.lga
       FROM menu_items mi
       JOIN restaurants r ON r.id = mi.restaurant_id
       WHERE mi.available = 1 AND (LOWER(mi.name) LIKE ? OR LOWER(mi.description) LIKE ? OR LOWER(r.name) LIKE ?)
       ORDER BY mi.popular DESC LIMIT 5`
    )
    .all(`%${term}%`, `%${term}%`, `%${term}%`);
  items.forEach((r) => suggestions.push(rowMenuItem(r)));
  if (suggestions.length) {
    return {
      reply: "See wetin I find for you — try these meals and restaurants.",
      suggestions,
    };
  }

  return {
    reply: "No wahala — browse restaurants for your area or try “spicy”, “Lagos”, or “something light”. I dey here!",
    suggestions,
  };
}

function getRecommendations({ userId, state, lga }) {
  const st = (state || "").trim();
  const lg = (lga || "").trim();

  const recommended = [];
  const trending = [];
  const becauseYouOrdered = [];
  let topMealsInArea = [];
  let repeatLastOrder = null;

  // Trending in LGA: popular + order_count in area
  let trendRows = [];
  if (st && lg) {
    trendRows = db
      .prepare(
        `SELECT mi.*, r.name as restaurant_name, r.cuisine, r.state, r.lga
         FROM menu_items mi
         JOIN restaurants r ON r.id = mi.restaurant_id
         WHERE r.state = ? AND r.lga = ? AND mi.available = 1
         ORDER BY mi.popular DESC, mi.order_count DESC, r.rating DESC
         LIMIT 12`
      )
      .all(st, lg);
  } else if (st) {
    trendRows = db
      .prepare(
        `SELECT mi.*, r.name as restaurant_name, r.cuisine, r.state, r.lga
         FROM menu_items mi
         JOIN restaurants r ON r.id = mi.restaurant_id
         WHERE r.state = ? AND mi.available = 1
         ORDER BY mi.popular DESC, mi.order_count DESC
         LIMIT 12`
      )
      .all(st);
  } else {
    trendRows = db
      .prepare(
        `SELECT mi.*, r.name as restaurant_name, r.cuisine, r.state, r.lga
         FROM menu_items mi
         JOIN restaurants r ON r.id = mi.restaurant_id
         WHERE mi.available = 1
         ORDER BY mi.popular DESC, mi.order_count DESC
         LIMIT 12`
      )
      .all();
  }
  trendRows.forEach((r) => trending.push(rowMenuItem(r)));
  topMealsInArea = trending.slice(0, 8);

  // Because you ordered: last cuisines → similar items
  if (userId) {
    const cuisines = db
      .prepare(
        `SELECT DISTINCT r.cuisine FROM order_items oi
         JOIN restaurants r ON r.id = oi.restaurant_id
         JOIN orders o ON o.id = oi.order_id
         WHERE o.user_id = ?
         ORDER BY o.created_at DESC LIMIT 8`
      )
      .all(userId)
      .map((x) => x.cuisine)
      .filter(Boolean);

    const lastOrder = db
      .prepare(
        `SELECT o.id, o.created_at FROM orders o WHERE o.user_id = ? ORDER BY o.created_at DESC LIMIT 1`
      )
      .get(userId);

    if (lastOrder) {
      const lastItems = db
        .prepare(`SELECT * FROM order_items WHERE order_id = ?`)
        .all(lastOrder.id);
      repeatLastOrder = {
        order_id: lastOrder.id,
        created_at: lastOrder.created_at,
        items: lastItems.map((i) => ({
          menu_item_id: i.menu_item_id,
          restaurant_id: i.restaurant_id,
          restaurant_name: i.restaurant_name,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
        })),
      };
    }

    for (const c of cuisines.slice(0, 3)) {
      const like = `%${c.split(/[,&]/)[0].trim()}%`;
      let rows;
      if (st && lg) {
        rows = db
          .prepare(
            `SELECT mi.*, r.name as restaurant_name, r.cuisine, r.state, r.lga
             FROM menu_items mi
             JOIN restaurants r ON r.id = mi.restaurant_id
             WHERE mi.available = 1 AND (r.cuisine LIKE ? OR r.cuisine LIKE ?)
             AND r.state = ? AND r.lga = ?
             ORDER BY mi.popular DESC, RANDOM() LIMIT 4`
          )
          .all(like, `%${c}%`, st, lg);
      } else if (st) {
        rows = db
          .prepare(
            `SELECT mi.*, r.name as restaurant_name, r.cuisine, r.state, r.lga
             FROM menu_items mi
             JOIN restaurants r ON r.id = mi.restaurant_id
             WHERE mi.available = 1 AND (r.cuisine LIKE ? OR r.cuisine LIKE ?)
             AND r.state = ?
             ORDER BY mi.popular DESC, RANDOM() LIMIT 4`
          )
          .all(like, `%${c}%`, st);
      } else {
        rows = db
          .prepare(
            `SELECT mi.*, r.name as restaurant_name, r.cuisine, r.state, r.lga
             FROM menu_items mi
             JOIN restaurants r ON r.id = mi.restaurant_id
             WHERE mi.available = 1 AND (r.cuisine LIKE ? OR r.cuisine LIKE ?)
             ORDER BY mi.popular DESC, RANDOM() LIMIT 4`
          )
          .all(like, `%${c}%`);
      }

      rows.forEach((row) => {
        if (!becauseYouOrdered.find((x) => x.id === row.id)) becauseYouOrdered.push(rowMenuItem(row));
      });
    }
  }

  // Recommended: merge trending + similar cuisines + boost popular
  const seen = new Set();
  for (const r of [...becauseYouOrdered, ...trendRows]) {
    if (!seen.has(r.id)) {
      seen.add(r.id);
      recommended.push(rowMenuItem(r));
    }
    if (recommended.length >= 15) break;
  }

  return {
    recommended: recommended.slice(0, 15),
    trending: trending.slice(0, 12),
    becauseYouOrdered: becauseYouOrdered.slice(0, 10),
    topMealsInArea,
    repeatLastOrder,
  };
}

module.exports = { chatReply, getRecommendations, parseTags };
