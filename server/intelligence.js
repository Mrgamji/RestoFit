const db = require("./db");

/**
 * After an order is placed, increment per-item and per-restaurant order counts,
 * then refresh popularity flags on menu items.
 */
function recordOrderStats(orderId) {
  const items = db.prepare(
    `SELECT menu_item_id, restaurant_id, quantity FROM order_items WHERE order_id = ?`
  ).all(orderId);
  if (!items.length) return;

  const bumpMenu = db.prepare(
    `UPDATE menu_items SET order_count = COALESCE(order_count, 0) + ? WHERE id = ?`
  );
  const bumpRest = db.prepare(
    `UPDATE restaurants SET order_count = COALESCE(order_count, 0) + ? WHERE id = ?`
  );

  const tx = db.transaction(() => {
    for (const row of items) {
      bumpMenu.run(row.quantity, row.menu_item_id);
      bumpRest.run(row.quantity, row.restaurant_id);
    }
  });
  tx();

  refreshPopularityFlags();
}

/**
 * Mark globally trending items (top by order_count) as popular; clear others first.
 */
function refreshPopularityFlags() {
  db.prepare(`UPDATE menu_items SET popular = 0`).run();

  const top = db
    .prepare(
      `SELECT id FROM menu_items ORDER BY COALESCE(order_count, 0) DESC LIMIT 400`
    )
    .all();
  const mark = db.prepare(`UPDATE menu_items SET popular = 1 WHERE id = ?`);
  const tx = db.transaction(() => {
    for (const r of top) mark.run(r.id);
  });
  tx();
}

module.exports = { recordOrderStats, refreshPopularityFlags };
