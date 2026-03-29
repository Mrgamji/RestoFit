import { useState, useMemo, useCallback, useEffect } from "react";
import { Search, ArrowLeft, List, SlidersHorizontal, X, Map } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { restaurants as mockRestaurants, menuItems } from "@/lib/mock-data";
import RestaurantCard from "@/components/customer/RestaurantCard";
import RestaurantMap from "@/components/customer/RestaurantMap";
import { useLocationContext } from "@/context/location-context";
import { searchFood, normalizeRestaurant } from "@/services/api";
import type { Restaurant } from "@/lib/mock-data";

type SortOption = "relevance" | "rating" | "delivery_time" | "delivery_fee";

interface SearchResult {
  restaurant: Restaurant;
  matchType: "name" | "cuisine" | "location" | "menu";
  matchedItem?: string;
  score: number;
}

function searchMock(query: string): SearchResult[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];

  const results: SearchResult[] = [];
  const seen = new Set<string>();

  for (const r of mockRestaurants) {
    let bestScore = 0;
    let matchType: SearchResult["matchType"] = "name";
    let matchedItem: string | undefined;

    if (r.name.toLowerCase().includes(q)) {
      bestScore = r.name.toLowerCase() === q ? 100 : 80;
      matchType = "name";
    }

    if (r.cuisine.toLowerCase().includes(q)) {
      const s = 60;
      if (s > bestScore) {
        bestScore = s;
        matchType = "cuisine";
      }
    }

    if (r.location.toLowerCase().includes(q)) {
      const s = 50;
      if (s > bestScore) {
        bestScore = s;
        matchType = "location";
      }
    }

    const menu = menuItems[r.id] || [];
    for (const item of menu) {
      if (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      ) {
        const s = item.name.toLowerCase().includes(q) ? 70 : 40;
        if (s > bestScore) {
          bestScore = s;
          matchType = "menu";
          matchedItem = item.name;
        }
      }
    }

    if (bestScore > 0 && !seen.has(r.id)) {
      seen.add(r.id);
      results.push({ restaurant: r, matchType, matchedItem, score: bestScore });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

const sortOptions: { value: SortOption; label: string }[] = [
  { value: "relevance", label: "Relevance" },
  { value: "rating", label: "Top Rated" },
  { value: "delivery_time", label: "Fastest" },
  { value: "delivery_fee", label: "Cheapest Delivery" },
];

const quickFilters = ["Jollof", "Chicken", "Pizza", "Burger", "Suya", "Rice", "spicy", "healthy"];

const SearchPage = () => {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState<SortOption>("relevance");
  const [showMap, setShowMap] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedMapId, setSelectedMapId] = useState<string | null>(null);
  const navigate = useNavigate();
  const { location } = useLocationContext();

  useEffect(() => {
    const q = searchParams.get("q") || "";
    if (q) setQuery(q);
  }, [searchParams]);

  const state = location.stateName || undefined;
  const lga = location.lgaName || undefined;

  const { data: apiSearch } = useQuery({
    queryKey: ["search", query, state, lga],
    queryFn: () => searchFood(query.trim(), state, lga),
    enabled: query.trim().length >= 2,
    staleTime: 20_000,
  });

  const results = useMemo(() => {
    const q = query.trim();
    if (q.length >= 2 && apiSearch?.restaurants?.length) {
      const menuNames = new Map<string, string>();
      for (const m of apiSearch.menuItems || []) {
        const rid = (m as { restaurant_id?: string }).restaurant_id;
        if (rid && m.name && !menuNames.has(rid)) menuNames.set(rid, m.name);
      }
      let fromApi: SearchResult[] = apiSearch.restaurants.map((r) => ({
        restaurant: normalizeRestaurant(r),
        matchType: menuNames.has(r.id) ? ("menu" as const) : ("name" as const),
        matchedItem: menuNames.get(r.id),
        score: menuNames.has(r.id) ? 85 : 90,
      }));
      if (sort === "rating") fromApi.sort((a, b) => b.restaurant.rating - a.restaurant.rating);
      else if (sort === "delivery_fee") fromApi.sort((a, b) => a.restaurant.deliveryFee - b.restaurant.deliveryFee);
      else if (sort === "delivery_time") {
        fromApi.sort((a, b) => {
          const am = parseInt(String(a.restaurant.deliveryTime), 10) || 99;
          const bm = parseInt(String(b.restaurant.deliveryTime), 10) || 99;
          return am - bm;
        });
      }
      return fromApi;
    }
    let res = searchMock(q);
    if (sort === "rating") res.sort((a, b) => b.restaurant.rating - a.restaurant.rating);
    else if (sort === "delivery_fee") res.sort((a, b) => a.restaurant.deliveryFee - b.restaurant.deliveryFee);
    else if (sort === "delivery_time") {
      res.sort((a, b) => {
        const am = parseInt(String(a.restaurant.deliveryTime), 10) || 99;
        const bm = parseInt(String(b.restaurant.deliveryTime), 10) || 99;
        return am - bm;
      });
    }
    return res;
  }, [query, sort, apiSearch]);

  const matchLabel = (r: SearchResult) => {
    if (r.matchType === "menu" && r.matchedItem) return `Has "${r.matchedItem}"`;
    if (r.matchType === "cuisine") return `${r.restaurant.cuisine}`;
    if (r.matchType === "location") return `📍 ${r.restaurant.location}`;
    return null;
  };

  const handleMapSelect = useCallback((id: string) => {
    setSelectedMapId(id);
  }, []);

  const mapRestaurants = useMemo(
    () => (results.length > 0 ? results.map((r) => r.restaurant) : mockRestaurants),
    [results]
  );

  const mapCenter: [number, number] | undefined =
    mapRestaurants.length > 0 ? [mapRestaurants[0].lat, mapRestaurants[0].lng] : undefined;

  return (
    <div className="pb-20 md:pb-6">
      <div className="container py-4">
        <div className="flex items-center gap-2 mb-3">
          <button type="button" onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-muted shrink-0">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search food, restaurants, cuisines…"
              className="w-full pl-9 pr-4 py-2.5 text-sm rounded-lg bg-muted border-0 focus:outline-none focus:ring-2 focus:ring-primary/30"
              autoFocus
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2">
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            )}
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide mb-2">
          {quickFilters.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setQuery(f)}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                query.toLowerCase() === f.toLowerCase()
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg bg-muted text-muted-foreground hover:bg-muted/80"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Sort
            </button>
            {query && (
              <span className="text-xs text-muted-foreground">
                {results.length} result{results.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowMap(!showMap)}
            className={`flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg transition-colors ${
              showMap ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            {showMap ? <List className="w-3.5 h-3.5" /> : <Map className="w-3.5 h-3.5" />}
            {showMap ? "List" : "Map"}
          </button>
        </div>

        {showFilters && (
          <div className="flex gap-2 overflow-x-auto pb-3 scrollbar-hide">
            {sortOptions.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => {
                  setSort(s.value);
                  setShowFilters(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors ${
                  sort === s.value
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}

        {showMap && (
          <div className="mb-4 animate-fade-in">
            <RestaurantMap
              restaurants={mapRestaurants}
              selectedId={selectedMapId}
              onSelect={handleMapSelect}
              className="h-56 md:h-72"
              mapCenter={mapCenter}
            />
            {selectedMapId && (
              <div className="mt-2">
                {(() => {
                  const r = mapRestaurants.find((x) => x.id === selectedMapId);
                  return r ? <RestaurantCard restaurant={r} /> : null;
                })()}
              </div>
            )}
          </div>
        )}

        {!showMap && (
          <>
            {query.trim() === "" ? (
              <div className="text-center py-16">
                <Search className="w-12 h-12 text-muted-foreground/30 mx-auto" />
                <p className="text-sm text-muted-foreground mt-3">Search for food, restaurants, or cuisines</p>
                <p className="text-xs text-muted-foreground mt-1">Try &quot;Jollof&quot;, &quot;Lagos&quot;, or &quot;spicy&quot;</p>
              </div>
            ) : results.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-muted-foreground">No results for &quot;{query}&quot;</p>
                <p className="text-xs text-muted-foreground mt-1">Try a different search term</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {results.map((r) => {
                  const label = matchLabel(r);
                  return (
                    <div key={r.restaurant.id} className="relative">
                      {label && (
                        <div className="absolute top-2 right-2 z-10 bg-card/90 backdrop-blur-sm text-xs text-muted-foreground px-2 py-0.5 rounded-full border">
                          {label}
                        </div>
                      )}
                      <RestaurantCard restaurant={r.restaurant} />
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default SearchPage;
