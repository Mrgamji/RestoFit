import { Star, Clock, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import type { Restaurant } from "@/lib/mock-data";
import { formatNaira } from "@/lib/format";

const RestaurantCard = ({ restaurant }: { restaurant: Restaurant }) => {
  return (
    <Link
      to={`/restaurant/${restaurant.id}`}
      className="block bg-card rounded-lg border overflow-hidden hover:shadow-md transition-shadow animate-fade-in"
    >
      <div className="relative aspect-[16/10] overflow-hidden">
        <img
          src={restaurant.image}
          alt={restaurant.name}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        {!restaurant.isOpen && (
          <div className="absolute inset-0 bg-foreground/60 flex items-center justify-center">
            <span className="text-primary-foreground font-semibold text-sm bg-destructive px-3 py-1 rounded-full">Closed</span>
          </div>
        )}
        {restaurant.featured && restaurant.isOpen && (
          <span className="absolute top-2 left-2 bg-secondary text-secondary-foreground text-xs font-semibold px-2 py-1 rounded-full">
            Featured
          </span>
        )}
      </div>
      <div className="p-3">
        <h3 className="font-semibold text-foreground truncate">{restaurant.name}</h3>
        <p className="text-xs text-muted-foreground mt-0.5">{restaurant.cuisine}</p>
        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Star className="w-3.5 h-3.5 fill-warning text-warning" />
            <span className="font-medium text-foreground">{restaurant.rating}</span>
            <span>({restaurant.reviewCount})</span>
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {restaurant.deliveryTime}
          </span>
        </div>
        <div className="flex items-center justify-between mt-2 text-xs">
          <span className="flex items-center gap-1 text-muted-foreground">
            <MapPin className="w-3 h-3" />
            {restaurant.location}
          </span>
          <span className="text-primary font-medium">
            Delivery {formatNaira(restaurant.deliveryFee)}
          </span>
        </div>
      </div>
    </Link>
  );
};

export default RestaurantCard;
