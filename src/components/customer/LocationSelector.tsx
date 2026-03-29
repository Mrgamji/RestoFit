import { useEffect, useState } from "react";
import { MapPin, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLocationContext } from "@/context/location-context";
import { fetchLgas, fetchStates } from "@/services/api";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const LocationSelector = ({
  compact = false,
  variant = "default",
}: {
  compact?: boolean;
  /** default = card; compact = header dropdown; inline = tight row for home */
  variant?: "default" | "inline";
}) => {
  const { location, setLocation, label } = useLocationContext();
  const [states, setStates] = useState<{ id: number; name: string }[]>([]);
  const [lgas, setLgas] = useState<{ id: number; name: string }[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchStates()
      .then(setStates)
      .catch(() => setStates([]));
  }, []);

  useEffect(() => {
    if (!location.stateId) {
      setLgas([]);
      return;
    }
    setLoading(true);
    fetchLgas(location.stateId)
      .then((rows) => setLgas(rows.map((r) => ({ id: r.id, name: r.name }))))
      .catch(() => setLgas([]))
      .finally(() => setLoading(false));
  }, [location.stateId]);

  const inner = (
    <div className="space-y-3 min-w-[260px]">
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-1">State</p>
        <Select
          value={location.stateId != null ? String(location.stateId) : ""}
          onValueChange={(v) => {
            const id = parseInt(v, 10);
            const st = states.find((s) => s.id === id);
            setLocation({
              stateId: id,
              stateName: st?.name || "",
              lgaId: null,
              lgaName: "",
            });
          }}
        >
          <SelectTrigger className="w-full h-9 text-sm">
            <SelectValue placeholder="Choose state" />
          </SelectTrigger>
          <SelectContent className="max-h-64">
            {states.map((s) => (
              <SelectItem key={s.id} value={String(s.id)}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-1">LGA</p>
        <Select
          value={location.lgaId != null ? String(location.lgaId) : ""}
          onValueChange={(v) => {
            const id = parseInt(v, 10);
            const lg = lgas.find((l) => l.id === id);
            setLocation({
              ...location,
              lgaId: id,
              lgaName: lg?.name || "",
            });
          }}
          disabled={!location.stateId || loading}
        >
          <SelectTrigger className="w-full h-9 text-sm">
            <SelectValue placeholder={loading ? "Loading…" : "Choose LGA"} />
          </SelectTrigger>
          <SelectContent className="max-h-64">
            {lgas.map((l) => (
              <SelectItem key={l.id} value={String(l.id)}>
                {l.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );

  const inlineRow = (
    <div className="grid grid-cols-2 gap-2 w-full min-w-0">
      <div className="min-w-0">
        <p className="text-[10px] font-medium text-muted-foreground mb-0.5">State</p>
        <Select
          value={location.stateId != null ? String(location.stateId) : ""}
          onValueChange={(v) => {
            const id = parseInt(v, 10);
            const st = states.find((s) => s.id === id);
            setLocation({
              stateId: id,
              stateName: st?.name || "",
              lgaId: null,
              lgaName: "",
            });
          }}
        >
          <SelectTrigger className="h-8 w-full text-xs px-2">
            <SelectValue placeholder="State" />
          </SelectTrigger>
          <SelectContent className="max-h-56">
            {states.map((s) => (
              <SelectItem key={s.id} value={String(s.id)} className="text-xs">
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-medium text-muted-foreground mb-0.5">LGA</p>
        <Select
          value={location.lgaId != null ? String(location.lgaId) : ""}
          onValueChange={(v) => {
            const id = parseInt(v, 10);
            const lg = lgas.find((l) => l.id === id);
            setLocation({
              ...location,
              lgaId: id,
              lgaName: lg?.name || "",
            });
          }}
          disabled={!location.stateId || loading}
        >
          <SelectTrigger className="h-8 w-full text-xs px-2">
            <SelectValue placeholder={loading ? "…" : "LGA"} />
          </SelectTrigger>
          <SelectContent className="max-h-56">
            {lgas.map((l) => (
              <SelectItem key={l.id} value={String(l.id)} className="text-xs">
                {l.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );

  if (variant === "inline") {
    return inlineRow;
  }

  if (compact) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-1.5 max-w-[200px] truncate">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-primary" />
            <span className="truncate text-xs font-medium">{label}</span>
            <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-60" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="p-3 w-[min(92vw,320px)]">
          {inner}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <div className="rounded-xl border bg-card p-4 shadow-sm">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
          <MapPin className="w-4 h-4 text-primary" />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">Delivery location</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </div>
      {inner}
    </div>
  );
};

export default LocationSelector;
