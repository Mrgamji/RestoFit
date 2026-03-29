export interface Restaurant {
  id: string;
  name: string;
  image: string;
  cuisine: string;
  rating: number;
  reviewCount: number;
  deliveryTime: string;
  deliveryFee: number;
  minOrder: number;
  featured: boolean;
  location: string;
  isOpen: boolean;
  lat: number;
  lng: number;
  /** From API / location-aware listings */
  state?: string;
  lga?: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  available: boolean;
  popular: boolean;
  tags?: string[];
}

export interface ComboItem {
  id: string;
  name: string;
  description: string;
  originalPrice: number;
  comboPrice: number;
  image: string;
  items: { name: string; quantity: number }[];
  savings: number;
  popular: boolean;
}

export interface DrinkItem {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  size: string;
  isAlcoholic: boolean;
  popular: boolean;
}

export interface CartItem extends MenuItem {
  quantity: number;
  restaurantId: string;
  restaurantName: string;
  isCombo?: boolean;
  isDrink?: boolean;
}

export const restaurants: Restaurant[] = [
  {
    id: "1",
    name: "Mama Put Kitchen",
    image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&h=300&fit=crop",
    cuisine: "Nigerian",
    rating: 4.7,
    reviewCount: 234,
    deliveryTime: "25-35 min",
    deliveryFee: 500,
    minOrder: 1500,
    featured: true,
    location: "Wuse 2, Abuja",
    isOpen: true,
    lat: 9.0765,
    lng: 7.4898,
  },
  {
    id: "2",
    name: "Chicken Republic",
    image: "https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?w=400&h=300&fit=crop",
    cuisine: "Fast Food",
    rating: 4.3,
    reviewCount: 567,
    deliveryTime: "20-30 min",
    deliveryFee: 400,
    minOrder: 1000,
    featured: true,
    location: "Garki, Abuja",
    isOpen: true,
    lat: 9.0579,
    lng: 7.4951,
  },
  {
    id: "3",
    name: "The Place",
    image: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400&h=300&fit=crop",
    cuisine: "Nigerian & Continental",
    rating: 4.5,
    reviewCount: 412,
    deliveryTime: "30-45 min",
    deliveryFee: 600,
    minOrder: 2000,
    featured: false,
    location: "Maitama, Abuja",
    isOpen: true,
    lat: 9.0833,
    lng: 7.5000,
  },
  {
    id: "4",
    name: "Kilimanjaro",
    image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&h=300&fit=crop",
    cuisine: "Fast Food",
    rating: 4.1,
    reviewCount: 189,
    deliveryTime: "15-25 min",
    deliveryFee: 350,
    minOrder: 800,
    featured: false,
    location: "Area 11, Abuja",
    isOpen: true,
    lat: 9.0500,
    lng: 7.4800,
  },
  {
    id: "5",
    name: "Jevinik",
    image: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=400&h=300&fit=crop",
    cuisine: "Nigerian",
    rating: 4.8,
    reviewCount: 321,
    deliveryTime: "35-50 min",
    deliveryFee: 700,
    minOrder: 2500,
    featured: true,
    location: "Central Area, Abuja",
    isOpen: false,
    lat: 9.0580,
    lng: 7.4890,
  },
  {
    id: "6",
    name: "Domino's Pizza",
    image: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&h=300&fit=crop",
    cuisine: "Pizza",
    rating: 4.2,
    reviewCount: 456,
    deliveryTime: "25-40 min",
    deliveryFee: 500,
    minOrder: 3000,
    featured: false,
    location: "Wuse 2, Abuja",
    isOpen: true,
    lat: 9.0750,
    lng: 7.4920,
  },
];

export const menuItems: Record<string, MenuItem[]> = {
  "1": [
    { id: "m1", name: "Jollof Rice & Chicken", description: "Smoky party jollof with grilled chicken", price: 2500, image: "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=300&h=200&fit=crop", category: "Rice", available: true, popular: true },
    { id: "m2", name: "Pounded Yam & Egusi", description: "Smooth pounded yam with rich egusi soup", price: 3000, image: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=300&h=200&fit=crop", category: "Swallow", available: true, popular: true },
    { id: "m3", name: "Fried Rice & Turkey", description: "Colorful fried rice with seasoned turkey", price: 2800, image: "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=300&h=200&fit=crop", category: "Rice", available: true, popular: false },
    { id: "m4", name: "Pepper Soup", description: "Spicy goat meat pepper soup", price: 2000, image: "https://images.unsplash.com/photo-1547592166-23ac45744acd?w=300&h=200&fit=crop", category: "Soup", available: true, popular: false },
    { id: "m5", name: "Suya", description: "Spicy grilled beef skewers", price: 1500, image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=300&h=200&fit=crop", category: "Grills", available: true, popular: true },
    { id: "m6", name: "Chapman", description: "Nigerian cocktail drink", price: 800, image: "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=300&h=200&fit=crop", category: "Drinks", available: true, popular: false },
  ],
  "2": [
    { id: "m7", name: "Chicken Meal Box", description: "2pc chicken, fries, coleslaw & drink", price: 3500, image: "https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?w=300&h=200&fit=crop", category: "Combos", available: true, popular: true },
    { id: "m8", name: "Burger & Fries", description: "Classic beef burger with crispy fries", price: 2500, image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=300&h=200&fit=crop", category: "Burgers", available: true, popular: true },
    { id: "m9", name: "Sharwarma", description: "Loaded chicken shawarma wrap", price: 2000, image: "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=300&h=200&fit=crop", category: "Wraps", available: true, popular: false },
  ],
};

export const comboPacks: Record<string, ComboItem[]> = {
  "1": [
    { id: "cb1", name: "Family Feast", description: "Jollof Rice x2, Fried Rice x1, Chicken x3, Chapman x2", originalPrice: 11100, comboPrice: 8500, image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=300&h=200&fit=crop", items: [{ name: "Jollof Rice & Chicken", quantity: 2 }, { name: "Fried Rice & Turkey", quantity: 1 }, { name: "Chapman", quantity: 2 }], savings: 2600, popular: true },
    { id: "cb2", name: "Solo Special", description: "Jollof Rice x1, Suya x1, Chapman x1", originalPrice: 4800, comboPrice: 3800, image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=300&h=200&fit=crop", items: [{ name: "Jollof Rice & Chicken", quantity: 1 }, { name: "Suya", quantity: 1 }, { name: "Chapman", quantity: 1 }], savings: 1000, popular: false },
  ],
  "2": [
    { id: "cb3", name: "Chicken Lovers Box", description: "Chicken Meal Box x2 + Free Drink", originalPrice: 7500, comboPrice: 5900, image: "https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?w=300&h=200&fit=crop", items: [{ name: "Chicken Meal Box", quantity: 2 }, { name: "Drink", quantity: 1 }], savings: 1600, popular: true },
  ],
};

export const drinkItems: Record<string, DrinkItem[]> = {
  "1": [
    { id: "d1", name: "Chapman", description: "Classic Nigerian cocktail — refreshing mix", price: 800, image: "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=300&h=200&fit=crop", size: "500ml", isAlcoholic: false, popular: true },
    { id: "d2", name: "Zobo Drink", description: "Chilled hibiscus drink with ginger & pineapple", price: 500, image: "https://images.unsplash.com/photo-1563227812-0ea4c22e6cc8?w=300&h=200&fit=crop", size: "500ml", isAlcoholic: false, popular: true },
    { id: "d3", name: "Fresh Smoothie", description: "Banana, mango & yogurt blend", price: 1200, image: "https://images.unsplash.com/photo-1505252585461-04db1eb84625?w=300&h=200&fit=crop", size: "400ml", isAlcoholic: false, popular: false },
    { id: "d4", name: "Water (75cl)", description: "Chilled bottled water", price: 200, image: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=300&h=200&fit=crop", size: "75cl", isAlcoholic: false, popular: false },
    { id: "d5", name: "Malt Drink", description: "Chilled malt — Maltina/Amstel Malta", price: 400, image: "https://images.unsplash.com/photo-1527281400683-1aae777175f8?w=300&h=200&fit=crop", size: "330ml", isAlcoholic: false, popular: false },
  ],
  "2": [
    { id: "d6", name: "Coca-Cola", description: "Ice cold Coca-Cola", price: 300, image: "https://images.unsplash.com/photo-1554866585-cd94860890b7?w=300&h=200&fit=crop", size: "500ml", isAlcoholic: false, popular: true },
    { id: "d7", name: "Fanta", description: "Chilled Fanta Orange", price: 300, image: "https://images.unsplash.com/photo-1624517452488-04869289c4ca?w=300&h=200&fit=crop", size: "500ml", isAlcoholic: false, popular: false },
  ],
};

export const cuisineFilters = ["All", "Nigerian", "Fast Food", "Pizza", "Chinese", "Continental", "Grills"];

export const promos = [
  { id: "p1", code: "WELCOME20", discount: 20, type: "percentage" as const, description: "20% off your first order!", minOrder: 2000 },
  { id: "p2", code: "FREESHIP", discount: 0, type: "free_delivery" as const, description: "Free delivery on orders above ₦3,000", minOrder: 3000 },
];
