import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Restaurant } from "@/lib/mock-data";

// Fix Leaflet default marker icon
const defaultIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const selectedIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [30, 49],
  iconAnchor: [15, 49],
  popupAnchor: [1, -40],
  shadowSize: [49, 49],
  className: "selected-marker",
});

interface Props {
  restaurants: Restaurant[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  className?: string;
  /** Override map center [lat, lng], e.g. user LGA */
  mapCenter?: [number, number];
}

const RestaurantMap = ({ restaurants, selectedId, onSelect, className = "", mapCenter }: Props) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const center: L.LatLngExpression = mapCenter
      ? mapCenter
      : restaurants.length > 0
        ? [restaurants[0].lat, restaurants[0].lng]
        : [9.0579, 7.4951]; // Abuja default

    const map = L.map(mapRef.current, {
      zoomControl: false,
    }).setView(center, mapCenter ? 12 : 13);

    L.control.zoom({ position: "bottomright" }).addTo(map);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapCenter) return;
    map.setView(mapCenter, 12);
  }, [mapCenter]);

  // Update markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear old markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current.clear();

    restaurants.forEach((r) => {
      const isSelected = r.id === selectedId;
      const marker = L.marker([r.lat, r.lng], {
        icon: isSelected ? selectedIcon : defaultIcon,
        zIndexOffset: isSelected ? 1000 : 0,
      })
        .addTo(map)
        .bindPopup(
          `<div style="min-width:140px">
            <strong style="font-size:13px">${r.name}</strong><br/>
            <span style="font-size:11px;color:#666">${r.cuisine} • ${r.location}</span><br/>
            <span style="font-size:11px">⭐ ${r.rating} • ${r.deliveryTime}</span>
          </div>`,
          { closeButton: false }
        );

      marker.on("click", () => {
        onSelect?.(r.id);
      });

      if (isSelected) {
        marker.openPopup();
        map.setView([r.lat, r.lng], 15, { animate: true });
      }

      markersRef.current.set(r.id, marker);
    });

    // Fit bounds if no selection
    if (!selectedId && restaurants.length > 1) {
      const bounds = L.latLngBounds(restaurants.map((r) => [r.lat, r.lng]));
      map.fitBounds(bounds, { padding: [30, 30] });
    }
  }, [restaurants, selectedId, onSelect]);

  return <div ref={mapRef} className={`w-full rounded-lg ${className}`} style={{ minHeight: 200 }} />;
};

export default RestaurantMap;
