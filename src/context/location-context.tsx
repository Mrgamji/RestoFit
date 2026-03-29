import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

const STORAGE_KEY = "restofit_location";

export interface LocationSelection {
  stateId: number | null;
  stateName: string;
  lgaId: number | null;
  lgaName: string;
}

const defaultSelection: LocationSelection = {
  stateId: null,
  stateName: "",
  lgaId: null,
  lgaName: "",
};

function loadFromStorage(): LocationSelection {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSelection;
    const p = JSON.parse(raw) as LocationSelection;
    return {
      stateId: p.stateId ?? null,
      stateName: p.stateName ?? "",
      lgaId: p.lgaId ?? null,
      lgaName: p.lgaName ?? "",
    };
  } catch {
    return defaultSelection;
  }
}

interface LocationContextType {
  location: LocationSelection;
  setLocation: (l: LocationSelection) => void;
  label: string;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [location, setLocationState] = useState<LocationSelection>(() =>
    typeof window !== "undefined" ? loadFromStorage() : defaultSelection
  );

  const setLocation = useCallback((l: LocationSelection) => {
    setLocationState(l);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(l));
    } catch {
      /* ignore */
    }
  }, []);

  const label = useMemo(() => {
    if (location.lgaName && location.stateName) return `${location.lgaName}, ${location.stateName}`;
    if (location.stateName) return location.stateName;
    return "Select location";
  }, [location]);

  const value = useMemo(
    () => ({ location, setLocation, label }),
    [location, setLocation, label]
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
};

export function useLocationContext() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error("useLocationContext must be used within LocationProvider");
  return ctx;
}
