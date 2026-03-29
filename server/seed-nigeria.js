/**
 * Seeds all Nigerian states + LGAs (via nigeria-state-lga-data),
 * at least 10 restaurants per LGA, 15–25 menu items each.
 *
 * Run: node seed-nigeria.js [--clear]
 */
const { v4: uuidv4 } = require("uuid");
const db = require("./db");
const { getStatesData } = require("nigeria-state-lga-data");

/** Approximate state centroids for map offsets (lat, lng) */
const STATE_GEO = {
  Abia: [5.532, 7.486],
  Adamawa: [9.2035, 12.4954],
  "Akwa Ibom": [4.9057, 8.0975],
  Anambra: [6.2209, 7.0721],
  Bauchi: [10.3158, 9.8442],
  Bayelsa: [4.7719, 6.0699],
  Benue: [7.3369, 8.7404],
  Borno: [11.8333, 13.15],
  "Cross River": [5.8702, 8.5988],
  Delta: [5.532, 5.75],
  Ebonyi: [6.325, 8.1206],
  Edo: [6.5438, 5.8983],
  Ekiti: [7.6233, 5.221],
  Enugu: [6.4584, 7.5464],
  FCT: [9.0579, 7.4951],
  Gombe: [10.2833, 11.1667],
  Imo: [5.492, 7.026],
  Jigawa: [12.2285, 9.5616],
  Kaduna: [10.5105, 7.4165],
  Kano: [12.0022, 8.592],
  Katsina: [12.9855, 7.6177],
  Kebbi: [12.4486, 4.2043],
  Kogi: [7.5619, 6.5784],
  Kwara: [8.9848, 4.5624],
  Lagos: [6.5244, 3.3792],
  Nasarawa: [8.4998, 8.1997],
  Niger: [9.6007, 6.5583],
  Ogun: [7.1604, 3.35],
  Ondo: [7.1, 4.84],
  Osun: [7.7713, 4.556],
  Oyo: [7.85, 3.95],
  Plateau: [9.8965, 8.8583],
  Rivers: [4.8156, 7.0498],
  Sokoto: [13.0627, 5.2439],
  Taraba: [8.8833, 11.3667],
  Yobe: [12.2939, 11.439],
  Zamfara: [12.1222, 6.6596],
};

const REST_NAMES = [
  "Mama Put Kitchen",
  "Chicken Republic",
  "The Place",
  "Sweet Sensation",
  "Kilimanjaro Restaurant",
  "Tantalizers",
  "Nkoyo Express",
  "Bukka Hut",
  "Suya Spot & Grill",
  "Ofada Rice Hub",
  "Amala Skye",
  "Jollof City",
  "Pepper Soup Yard",
  "Iya Basira Kitchen",
  "Calabar Kitchen",
  "Abuja Bites",
  "Lagos Flavour House",
  "Naija Chop House",
  "Ekaette's Pot",
  "Obi's Grill",
  "Afro Fusion Bistro",
  "Small Chops Corner",
  "Sharwarma & Co",
  "Plantain Republic",
  "Egusi Masters",
  "Suya & Things",
  "Fish Pepper Soup Point",
  "Rice & Stew HQ",
  "Boli & Fish Stand",
  "Ewa Agoyin Palace",
];

const CUISINES = [
  "Nigerian",
  "Continental",
  "Fast Food",
  "Swallow & Soup",
  "Grill & BBQ",
  "Seafood",
  "Fusion",
  "Street Food",
];

const MENU_TEMPLATES = [
  { cat: "Local — Jollof & Rice", name: "Party Jollof Rice", desc: "Smoky party-style jollof with fried plantain.", priceBand: "local", tags: ["spicy", "fast"] },
  { cat: "Local — Jollof & Rice", name: "Fried Rice & Chicken", desc: "Golden fried rice with grilled chicken.", priceBand: "local", tags: ["fast"] },
  { cat: "Local — Egusi & Swallow", name: "Egusi & Pounded Yam", desc: "Rich egusi with assorted and smooth pounded yam.", priceBand: "local", tags: ["spicy"] },
  { cat: "Local — Egusi & Swallow", name: "Vegetable Soup & Eba", desc: "Fresh vegetable soup with garri eba.", priceBand: "local", tags: ["healthy"] },
  { cat: "Local — Amala", name: "Amala & Gbegiri", desc: "Soft amala with gbegiri, ewedu and beef.", priceBand: "local", tags: ["spicy"] },
  { cat: "Local — Suya", name: "Beef Suya Platter", desc: "Northern-style spiced beef suya with onions.", priceBand: "local", tags: ["spicy", "fast"] },
  { cat: "Local — Suya", name: "Chicken Suya", desc: "Skewered grilled chicken with yaji spice.", priceBand: "local", tags: ["spicy", "fast"] },
  { cat: "Fast Food", name: "Crunchy Chicken Burger", desc: "Crispy chicken fillet, cheese, secret sauce.", priceBand: "premium", tags: ["fast"] },
  { cat: "Fast Food", name: "Shawarma Wrap", desc: "Chicken shawarma with creamy dressing.", priceBand: "local", tags: ["fast"] },
  { cat: "Fast Food", name: "Meat Pie & Coke Combo", desc: "Fresh meat pie with chilled drink.", priceBand: "drink", tags: ["fast"] },
  { cat: "Drinks", name: "Chapman", desc: "Classic Nigerian chapman mocktail.", priceBand: "drink", tags: ["healthy"] },
  { cat: "Drinks", name: "Zobo Drink", desc: "Hibiscus drink with ginger punch.", priceBand: "drink", tags: ["healthy"] },
  { cat: "Drinks", name: "Fresh Orange Juice", desc: "Chilled freshly squeezed orange.", priceBand: "drink", tags: ["healthy"] },
  { cat: "Drinks", name: "Malt & Small Chop", desc: "Maltina with puff-puff mix.", priceBand: "drink", tags: ["fast"] },
  { cat: "Combos", name: "Jollof + Chicken + Drink", desc: "Full plate combo with protein and drink.", priceBand: "premium", tags: ["spicy", "fast"] },
  { cat: "Combos", name: "Family Rice Bowl", desc: "Large jollof tray with 8pcs chicken.", priceBand: "premium", tags: ["fast"] },
  { cat: "Local — Soups", name: "Catfish Pepper Soup", desc: "Hot pepper soup with fresh catfish.", priceBand: "local", tags: ["spicy"] },
  { cat: "Local — Soups", name: "Goat Meat Pepper Soup", desc: "Slow-simmered goat pepper soup.", priceBand: "premium", tags: ["spicy"] },
  { cat: "Healthy", name: "Grilled Turkey & Veg", desc: "Grilled turkey breast with sautéed veggies.", priceBand: "premium", tags: ["healthy", "fast"] },
  { cat: "Healthy", name: "Garden Salad Bowl", desc: "Mixed greens with grilled chicken strips.", priceBand: "local", tags: ["healthy"] },
  { cat: "Fast Food", name: "Spicy Wings (6pcs)", desc: "Crispy wings tossed in hot sauce.", priceBand: "local", tags: ["spicy", "fast"] },
  { cat: "Local — Breakfast", name: "Beans & Plantain", desc: "Slow-cooked beans with fried plantain.", priceBand: "local", tags: ["healthy"] },
  { cat: "Local — Rice", name: "Native Rice (Ofada)", desc: "Ofada rice with ayamase sauce and egg.", priceBand: "premium", tags: ["spicy"] },
  { cat: "Combos", name: "Small Chops Tray", desc: "Puff-puff, samosa, spring rolls, gizzard.", priceBand: "local", tags: ["fast"] },
  { cat: "Local — Swallow", name: "Afang & Fufu", desc: "Afang soup with beef and fufu.", priceBand: "local", tags: ["spicy"] },
];

function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function priceFor(band) {
  if (band === "drink") return randInt(500, 3000);
  if (band === "premium") return randInt(8000, 25000);
  return randInt(2000, 8000);
}

function deliveryTime() {
  const opts = ["15-25 min", "20-35 min", "25-40 min", "30-45 min", "35-50 min"];
  return opts[randInt(0, opts.length - 1)];
}

function clearSeedData() {
  db.exec(`
    DELETE FROM menu_items WHERE restaurant_id IN (SELECT id FROM restaurants WHERE owner_id IS NULL);
    DELETE FROM restaurants WHERE owner_id IS NULL;
    DELETE FROM lgas;
    DELETE FROM states;
  `);
}

function seed() {
  const clear = process.argv.includes("--clear");
  if (clear) clearSeedData();

  const existing = db.prepare(`SELECT COUNT(*) as c FROM states`).get();
  if (existing.c > 0 && !clear) {
    console.log("States already seeded. Use --clear to re-seed.");
    return;
  }

  const insertState = db.prepare(`INSERT INTO states (id, name) VALUES (?, ?)`);
  const insertLga = db.prepare(`INSERT INTO lgas (id, state_id, name) VALUES (?, ?, ?)`);
  const insertRest = db.prepare(`
    INSERT INTO restaurants (
      id, owner_id, name, image, cuisine, rating, review_count, delivery_time,
      delivery_fee, min_order, featured, location, is_open, lat, lng,
      state, lga, lga_id, order_count
    ) VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, 0)
  `);
  const insertMenu = db.prepare(`
    INSERT INTO menu_items (
      id, restaurant_id, name, description, price, image, category, available, popular, tags, order_count
    ) VALUES (?, ?, ?, ?, ?, '', ?, 1, ?, ?, 0)
  `);

  const data = getStatesData();
  const tx = db.transaction(() => {
    let stateNum = 0;
    for (const st of data) {
      stateNum += 1;
      const stateId = stateNum;
      insertState.run(stateId, st.name);

      const geo = STATE_GEO[st.name] || [9.082, 8.6753];
      let lgaNum = 0;

      for (const lgaName of st.lgas) {
        lgaNum += 1;
        const lgaId = stateId * 10000 + lgaNum;
        insertLga.run(lgaId, stateId, lgaName);

        const latBase = geo[0] + (lgaNum % 5) * 0.04 - 0.08;
        const lngBase = geo[1] + ((lgaNum * 7) % 5) * 0.04 - 0.08;

        const usedNames = new Set();
        for (let i = 0; i < 10; i++) {
          const baseName = REST_NAMES[(i + lgaNum + stateNum) % REST_NAMES.length];
          let name = `${baseName} — ${lgaName}`;
          if (usedNames.has(name)) name = `${baseName} (${i + 1})`;
          usedNames.add(name);

          const cuisine = CUISINES[(i + stateNum) % CUISINES.length];
          const rating = Math.round((3.5 + Math.random() * 1.5) * 10) / 10;
          const restId = uuidv4();
          const featured = i < 2 ? 1 : 0;
          const location = `${lgaName}, ${st.name}`;

          insertRest.run(
            restId,
            name,
            `https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&h=300&fit=crop&q=80`,
            cuisine,
            rating,
            randInt(12, 120),
            deliveryTime(),
            randInt(400, 1200),
            randInt(1000, 2500),
            featured,
            location,
            latBase + Math.random() * 0.06,
            lngBase + Math.random() * 0.06,
            st.name,
            lgaName,
            lgaId
          );

          const nItems = randInt(15, 25);
          const templates = [...MENU_TEMPLATES].sort(() => Math.random() - 0.5);
          for (let j = 0; j < nItems; j++) {
            const tpl = templates[j % templates.length];
            const popular = j < 3 || Math.random() > 0.75 ? 1 : 0;
            const itemName = j < MENU_TEMPLATES.length ? tpl.name : `${tpl.name} (${j + 1})`;
            insertMenu.run(
              uuidv4(),
              restId,
              itemName,
              tpl.desc,
              priceFor(tpl.priceBand),
              tpl.cat,
              popular,
              JSON.stringify(tpl.tags)
            );
          }
        }
      }
    }
  });

  console.log("Seeding Nigeria…");
  tx();
  console.log("Done.");
}

seed();
