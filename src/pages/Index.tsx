import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { restaurants as mockRestaurants, cuisineFilters } from "@/lib/mock-data";
import RestaurantCard from "@/components/customer/RestaurantCard";
import { Zap, CalendarClock, ChevronRight, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import LocationSelector from "@/components/customer/LocationSelector";
import RecommendationsSection from "@/components/customer/RecommendationsSection";
import RestaurantMap from "@/components/customer/RestaurantMap";
import { useLocationContext } from "@/context/location-context";
import { fetchRestaurants } from "@/services/api";
import type { Restaurant } from "@/lib/mock-data";

const Index = () => {
  const [activeFilter, setActiveFilter] = useState("All");
  const [sort, setSort] = useState<"rating" | "delivery_time" | undefined>(undefined);
  const { location, label } = useLocationContext();

  const { data: apiList, isLoading, isError } = useQuery({
    queryKey: ["restaurants", location.stateName, location.lgaName, sort],
    queryFn: () =>
      fetchRestaurants({
        state: location.stateName || undefined,
        lga: location.lgaName || undefined,
        sort: sort || undefined,
      }),
    staleTime: 30_000,
  });

  const baseList: Restaurant[] = !isError && apiList?.length ? apiList : mockRestaurants;

  const filtered = useMemo(() => {
    if (activeFilter === "All") return baseList;
    return baseList.filter((r) => r.cuisine.toLowerCase().includes(activeFilter.toLowerCase()));
  }, [baseList, activeFilter]);

  const featured = filtered.filter((r) => r.featured && r.isOpen);
  const mapCenter: [number, number] | undefined =
    filtered.length > 0 ? [filtered[0].lat, filtered[0].lng] : undefined;

  return (
    <div className="pb-20 md:pb-6">
      {/* Compact top: tagline + location + optional map — single shallow strip */}
      <section className="border-b bg-muted/40">
        <div className="container py-2 md:py-2.5">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3">
            <div className="flex items-start gap-2 min-w-0 shrink-0 md:max-w-[200px]">
              <MapPin className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
              <div className="min-w-0">
                <h1 className="text-sm font-bold text-foreground leading-tight">
                  We go bring am 🍛
                </h1>
                <p className="text-[10px] text-muted-foreground leading-tight mt-0.5 truncate" title={label}>
                  {label}
                </p>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <LocationSelector variant="inline" />
            </div>
            <div className="hidden md:block w-36 lg:w-40 h-[68px] rounded-md overflow-hidden border bg-card shrink-0">
              <RestaurantMap
                restaurants={filtered.slice(0, 12)}
                className="h-full min-h-[68px]"
                mapCenter={mapCenter}
              />
            </div>
          </div>
        </div>
      </section>

      {/* One-line perks — no big banners */}
      <section className="container py-1.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-muted-foreground">
          <span className="inline-flex items-center gap-1 rounded-full border bg-card px-2 py-0.5">
            <Zap className="w-3 h-3 text-secondary shrink-0" />
            <span>
              <span className="font-mono font-semibold text-foreground">WELCOME20</span>
              <span className="hidden sm:inline"> · 20% off 1st order</span>
            </span>
          </span>
          <Link
            to="/account"
            className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/5 px-2 py-0.5 text-foreground hover:bg-primary/10"
          >
            <CalendarClock className="w-3 h-3 shrink-0" />
            <span>ENPL · pay in 7 days</span>
            <ChevronRight className="w-3 h-3 opacity-60" />
          </Link>
        </div>
      </section>

      {/* Cuisine + heading + sort — then restaurants first */}
      <section className="container pt-1">
        <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-hide">
          {cuisineFilters.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setActiveFilter(f)}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                activeFilter === f
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h2 className="text-base font-bold text-foreground">
            {location.lgaName ? `Near you · ${location.lgaName}` : "Restaurants"}
          </h2>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setSort(undefined)}
              className={`text-[10px] px-2 py-1 rounded-full border ${!sort ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground"}`}
            >
              Default
            </button>
            <button
              type="button"
              onClick={() => setSort("rating")}
              className={`text-[10px] px-2 py-1 rounded-full border ${sort === "rating" ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground"}`}
            >
              Top rated
            </button>
            <button
              type="button"
              onClick={() => setSort("delivery_time")}
              className={`text-[10px] px-2 py-1 rounded-full border ${sort === "delivery_time" ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground"}`}
            >
              Fastest
            </button>
          </div>
        </div>
      </section>

      {/* Restaurant grid — primary content, above the fold */}
      <section className="container">
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-48 rounded-lg bg-muted animate-pulse" />
            ))}
          </div>
        )}
        {!isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filtered.map((r) => (
              <RestaurantCard key={r.id} restaurant={r} />
            ))}
          </div>
        )}
        {!isLoading && filtered.length === 0 && (
          <p className="text-center text-muted-foreground text-sm py-8">
            No restaurants for &quot;{activeFilter}&quot;
            {location.stateName ? ` in ${location.stateName}` : ""}. Try another filter or location.
          </p>
        )}
      </section>

      {/* Featured — slim horizontal strip after main grid */}
      {featured.length > 0 && (
        <section className="mt-4">
          <div className="container flex items-center justify-between gap-2 mb-2">
            <h2 className="text-sm font-bold text-foreground">Featured</h2>
          </div>
          <div className="container flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {featured.map((r) => (
              <div key={r.id} className="min-w-[220px] max-w-[240px] shrink-0">
                <RestaurantCard restaurant={r} />
              </div>
            ))}
          </div>
        </section>
      )}

      <RecommendationsSection compact />
    </div>
  );
};

export default Index;
