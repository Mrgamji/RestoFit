import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Flame, Sparkles } from "lucide-react";
import { fetchRecommendations } from "@/services/api";
import { useLocationContext } from "@/context/location-context";
import { formatNaira } from "@/lib/format";
import { Badge } from "@/components/ui/badge";

type Item = {
  id: string;
  name: string;
  price: number;
  restaurant_name?: string;
  restaurant_id?: string;
  tags?: string[];
  category?: string;
};

function ItemRow({ item }: { item: Item }) {
  const rid = item.restaurant_id;
  return (
    <Link
      to={rid ? `/restaurant/${rid}` : "/search"}
      className="flex items-center justify-between gap-3 rounded-xl border bg-card p-3 hover:bg-muted/50 transition-colors"
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
        <p className="text-xs text-muted-foreground truncate">{item.restaurant_name}</p>
        <div className="flex flex-wrap gap-1 mt-1">
          {(item.tags || []).slice(0, 3).map((t) => (
            <Badge key={t} variant="secondary" className="text-[10px] px-1.5 py-0">
              {t}
            </Badge>
          ))}
        </div>
      </div>
      <span className="text-sm font-semibold text-primary shrink-0">{formatNaira(item.price)}</span>
    </Link>
  );
}

function ItemChip({ item }: { item: Item }) {
  const rid = item.restaurant_id;
  return (
    <Link
      to={rid ? `/restaurant/${rid}` : "/search"}
      className="min-w-[148px] max-w-[180px] shrink-0 rounded-lg border bg-card px-2.5 py-2 hover:bg-muted/60 transition-colors"
    >
      <p className="text-xs font-medium text-foreground line-clamp-2 leading-snug">{item.name}</p>
      <p className="text-[10px] text-muted-foreground truncate mt-0.5">{item.restaurant_name}</p>
      <p className="text-xs font-semibold text-primary mt-1">{formatNaira(item.price)}</p>
    </Link>
  );
}

function Rail({
  title,
  icon,
  items,
}: {
  title: string;
  icon: ReactNode;
  items: Item[];
}) {
  if (!items.length) return null;
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1.5">
        {icon}
        <h3 className="text-xs font-semibold text-foreground">{title}</h3>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide -mx-1 px-1">
        {items.map((it) => (
          <ItemChip key={it.id} item={it} />
        ))}
      </div>
    </div>
  );
}

const RecommendationsSection = ({ compact = false }: { compact?: boolean }) => {
  const { location } = useLocationContext();
  const state = location.stateName;
  const lga = location.lgaName;

  const { data, isLoading, isError } = useQuery({
    queryKey: ["recommendations", state, lga],
    queryFn: () => fetchRecommendations(state || undefined, lga || undefined),
    staleTime: 60_000,
  });

  if (isError) return null;

  const trending = (data?.trending || []) as Item[];
  const because = (data?.becauseYouOrdered || []) as Item[];
  const topArea = (data?.topMealsInArea || []) as Item[];

  const showTrending = trending.length > 0;
  const showBecause = because.length > 0;
  const showTop = topArea.length > 0 && state && lga;

  if (isLoading) {
    if (compact) {
      return (
        <section className="container mt-3">
          <div className="h-14 rounded-lg bg-muted animate-pulse" />
        </section>
      );
    }
    return (
      <section className="container mt-6">
        <div className="h-24 rounded-xl bg-muted animate-pulse" />
      </section>
    );
  }

  if (!showTrending && !showBecause && !showTop) return null;

  if (compact) {
    return (
      <section className="container mt-4 space-y-3 border-t pt-3">
        <Rail
          title="Because you ordered"
          icon={<Sparkles className="w-3.5 h-3.5 text-primary" />}
          items={because.slice(0, 8)}
        />
        <Rail
          title="Hot in your area"
          icon={<span className="text-xs" aria-hidden>🔥</span>}
          items={topArea.slice(0, 8)}
        />
        <Rail
          title="Trending"
          icon={<Flame className="w-3.5 h-3.5 text-orange-500" />}
          items={trending.slice(0, 8)}
        />
      </section>
    );
  }

  return (
    <section className="container mt-6 space-y-6">
      {showBecause && (
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Because you ordered…
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">Similar vibes from your past orders</p>
          <div className="mt-3 space-y-2">
            {because.slice(0, 5).map((it) => (
              <ItemRow key={it.id} item={it} />
            ))}
          </div>
        </div>
      )}

      {showTop && (
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <span aria-hidden>🔥</span>
            Top meals in your area
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {lga}, {state} — hot plates people dey order
          </p>
          <div className="mt-3 space-y-2">
            {topArea.slice(0, 6).map((it) => (
              <ItemRow key={it.id} item={it} />
            ))}
          </div>
        </div>
      )}

      {showTrending && (
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-500" />
            Trending now
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Popular plates {state && lga ? `around ${lga}` : "on RestoFit"}
          </p>
          <div className="mt-3 space-y-2">
            {trending.slice(0, 6).map((it) => (
              <ItemRow key={it.id} item={it} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export default RecommendationsSection;
