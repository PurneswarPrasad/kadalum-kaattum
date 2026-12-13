import { useCallback, useEffect, useRef, useState } from "react";
import {
  CURRENT_POSITION_OPTIONS,
  WATCH_POSITION_OPTIONS,
  locationStatusFromError,
  toGeoFix,
  type GeoFix,
  type LocationStatus,
} from "./geo";

interface LiveLocation {
  status: LocationStatus;
  fix: GeoFix | null;
  request: () => void;
}

/**
 * Ask for an exact fix as soon as the app mounts, then follow the rider.
 * A later call to `request` is the user-gesture retry when the first ask
 * was denied, unavailable, or blocked.
 */
export function useLiveLocation(): LiveLocation {
  const [status, setStatus] = useState<LocationStatus>("locating");
  const [fix, setFix] = useState<GeoFix | null>(null);
  const watchId = useRef<number | null>(null);
  const generation = useRef(0);

  const clearWatch = useCallback(() => {
    if (watchId.current === null) return;
    navigator.geolocation?.clearWatch(watchId.current);
    watchId.current = null;
  }, []);

  const request = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus("unavailable");
      return;
    }

    const gen = ++generation.current;
    clearWatch();
    setStatus((current) => (current === "active" ? "active" : "locating"));

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (gen !== generation.current) return;
        setFix(toGeoFix(position));
        setStatus("active");
        clearWatch();
        watchId.current = navigator.geolocation.watchPosition(
          (next) => {
            if (gen !== generation.current) return;
            setFix(toGeoFix(next));
            setStatus("active");
          },
          (error) => {
            if (gen !== generation.current) return;
            if (error.code !== error.PERMISSION_DENIED) return;
            clearWatch();
            setStatus("denied");
          },
          WATCH_POSITION_OPTIONS,
        );
      },
      (error) => {
        if (gen !== generation.current) return;
        setStatus(locationStatusFromError(error));
      },
      CURRENT_POSITION_OPTIONS,
    );
  }, [clearWatch]);

  useEffect(() => {
    request();
    return () => {
      generation.current += 1;
      clearWatch();
    };
  }, [request, clearWatch]);

  return { status, fix, request };
}
