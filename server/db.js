const Database = require("better-sqlite3");
const path = require("path");

const db = new Database(path.join(__dirname, "restofit.db"));

// Enable WAL mode for better concurrency
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    is_guest INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS addresses (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    address TEXT NOT NULL,
    landmark TEXT DEFAULT '',
    is_default INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS restaurant_owners (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    business_name TEXT DEFAULT '',
    owner_name TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    kyc_status TEXT DEFAULT 'not_started',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS restaurant_kyc (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES restaurant_owners(id) ON DELETE CASCADE,
    -- Business
    business_name TEXT DEFAULT '',
    business_type TEXT DEFAULT '',
    cac_number TEXT DEFAULT '',
    tin_number TEXT DEFAULT '',
    cuisine_type TEXT DEFAULT '',
    description TEXT DEFAULT '',
    opening_time TEXT DEFAULT '',
    closing_time TEXT DEFAULT '',
    -- Owner KYC
    owner_full_name TEXT DEFAULT '',
    owner_phone TEXT DEFAULT '',
    owner_alt_phone TEXT DEFAULT '',
    owner_email TEXT DEFAULT '',
    bvn TEXT DEFAULT '',
    nin TEXT DEFAULT '',
    date_of_birth TEXT DEFAULT '',
    gender TEXT DEFAULT '',
    -- Bank
    bank_name TEXT DEFAULT '',
    account_number TEXT DEFAULT '',
    account_name TEXT DEFAULT '',
    -- Location
    state TEXT DEFAULT '',
    lga TEXT DEFAULT '',
    address TEXT DEFAULT '',
    landmark TEXT DEFAULT '',
    lat REAL DEFAULT 0,
    lng REAL DEFAULT 0,
    -- Documents (file paths)
    cac_doc TEXT DEFAULT '',
    food_license TEXT DEFAULT '',
    owner_id_doc TEXT DEFAULT '',
    utility_bill TEXT DEFAULT '',
    restaurant_photo TEXT DEFAULT '',
    -- Meta
    status TEXT DEFAULT 'pending_review',
    admin_notes TEXT DEFAULT '',
    reviewed_by TEXT DEFAULT '',
    submitted_at TEXT DEFAULT (datetime('now')),
    reviewed_at TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS admins (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT DEFAULT '',
    role TEXT DEFAULT 'admin',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS restaurants (
    id TEXT PRIMARY KEY,
    owner_id TEXT REFERENCES restaurant_owners(id),
    name TEXT NOT NULL,
    image TEXT DEFAULT '',
    cuisine TEXT DEFAULT '',
    rating REAL DEFAULT 0,
    review_count INTEGER DEFAULT 0,
    delivery_time TEXT DEFAULT '',
    delivery_fee INTEGER DEFAULT 0,
    min_order INTEGER DEFAULT 0,
    featured INTEGER DEFAULT 0,
    location TEXT DEFAULT '',
    is_open INTEGER DEFAULT 1,
    lat REAL DEFAULT 0,
    lng REAL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS menu_items (
    id TEXT PRIMARY KEY,
    restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    price INTEGER NOT NULL,
    image TEXT DEFAULT '',
    category TEXT DEFAULT '',
    available INTEGER DEFAULT 1,
    popular INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    confirmation_code TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    payment_method TEXT NOT NULL,
    delivery_address TEXT NOT NULL,
    phone TEXT NOT NULL,
    delivery_note TEXT DEFAULT '',
    subtotal INTEGER NOT NULL,
    delivery_fee INTEGER NOT NULL,
    total INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id TEXT NOT NULL,
    restaurant_id TEXT NOT NULL,
    restaurant_name TEXT NOT NULL,
    name TEXT NOT NULL,
    price INTEGER NOT NULL,
    quantity INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    restaurant_id TEXT NOT NULL REFERENCES restaurants(id),
    order_id TEXT REFERENCES orders(id),
    rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
    comment TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS combo_packs (
    id TEXT PRIMARY KEY,
    restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    image TEXT DEFAULT '',
    original_price INTEGER NOT NULL,
    combo_price INTEGER NOT NULL,
    category TEXT DEFAULT 'Combo',
    available INTEGER DEFAULT 1,
    popular INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS combo_pack_items (
    id TEXT PRIMARY KEY,
    combo_id TEXT NOT NULL REFERENCES combo_packs(id) ON DELETE CASCADE,
    menu_item_id TEXT REFERENCES menu_items(id),
    name TEXT NOT NULL,
    quantity INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS drinks (
    id TEXT PRIMARY KEY,
    restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    price INTEGER NOT NULL,
    image TEXT DEFAULT '',
    size TEXT DEFAULT '',
    is_alcoholic INTEGER DEFAULT 0,
    available INTEGER DEFAULT 1,
    popular INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS enpl_orders (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    order_id TEXT NOT NULL REFERENCES orders(id),
    amount INTEGER NOT NULL,
    due_date TEXT NOT NULL,
    status TEXT DEFAULT 'active',
    paid_at TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS referrals (
    id TEXT PRIMARY KEY,
    referrer_id TEXT NOT NULL REFERENCES users(id),
    referred_id TEXT REFERENCES users(id),
    code TEXT UNIQUE NOT NULL,
    status TEXT DEFAULT 'pending',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS api_keys (
    id TEXT PRIMARY KEY,
    restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    key_hash TEXT NOT NULL,
    key_prefix TEXT NOT NULL,
    label TEXT DEFAULT 'Default',
    scopes TEXT DEFAULT 'read',
    rate_limit INTEGER DEFAULT 100,
    is_active INTEGER DEFAULT 1,
    last_used_at TEXT DEFAULT '',
    requests_today INTEGER DEFAULT 0,
    requests_reset_at TEXT DEFAULT (datetime('now')),
    created_at TEXT DEFAULT (datetime('now')),
    revoked_at TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS api_request_logs (
    id TEXT PRIMARY KEY,
    api_key_id TEXT NOT NULL REFERENCES api_keys(id),
    restaurant_id TEXT NOT NULL,
    method TEXT NOT NULL,
    path TEXT NOT NULL,
    status_code INTEGER NOT NULL,
    ip_address TEXT DEFAULT '',
    user_agent TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS webhook_subscriptions (
    id TEXT PRIMARY KEY,
    restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    api_key_id TEXT NOT NULL REFERENCES api_keys(id),
    event_type TEXT NOT NULL,
    url TEXT NOT NULL,
    secret TEXT NOT NULL,
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
  CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
  CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant ON menu_items(restaurant_id);
  CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
  CREATE INDEX IF NOT EXISTS idx_api_keys_restaurant ON api_keys(restaurant_id);
  CREATE INDEX IF NOT EXISTS idx_api_keys_prefix ON api_keys(key_prefix);
  CREATE INDEX IF NOT EXISTS idx_api_request_logs_key ON api_request_logs(api_key_id);

  CREATE TABLE IF NOT EXISTS states (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS lgas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    state_id INTEGER NOT NULL REFERENCES states(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    UNIQUE(state_id, name)
  );

  CREATE INDEX IF NOT EXISTS idx_lgas_state ON lgas(state_id);
`);

// ─── Safe migrations for existing databases ─────────────────────
function columnExists(table, col) {
  const rows = db.prepare(`PRAGMA table_info(${table})`).all();
  return rows.some((r) => r.name === col);
}

function migrate() {
  if (!columnExists("restaurants", "state")) {
    db.exec(`ALTER TABLE restaurants ADD COLUMN state TEXT DEFAULT ''`);
  }
  if (!columnExists("restaurants", "lga")) {
    db.exec(`ALTER TABLE restaurants ADD COLUMN lga TEXT DEFAULT ''`);
  }
  if (!columnExists("restaurants", "lga_id")) {
    db.exec(`ALTER TABLE restaurants ADD COLUMN lga_id INTEGER REFERENCES lgas(id)`);
  }
  if (!columnExists("restaurants", "order_count")) {
    db.exec(`ALTER TABLE restaurants ADD COLUMN order_count INTEGER DEFAULT 0`);
  }
  if (!columnExists("menu_items", "tags")) {
    db.exec(`ALTER TABLE menu_items ADD COLUMN tags TEXT DEFAULT '[]'`);
  }
  if (!columnExists("menu_items", "order_count")) {
    db.exec(`ALTER TABLE menu_items ADD COLUMN order_count INTEGER DEFAULT 0`);
  }
}

migrate();

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_restaurants_state_lga ON restaurants(state, lga);
  CREATE INDEX IF NOT EXISTS idx_restaurants_lga_id ON restaurants(lga_id);
  CREATE INDEX IF NOT EXISTS idx_menu_items_popular ON menu_items(popular);
`);

module.exports = db;
