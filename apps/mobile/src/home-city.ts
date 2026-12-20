import { useCallback, useEffect, useRef, useState } from "react";
import * as Location from "expo-location";
import { CITIES, nearestCity, type City } from "./cities";
import type { MapPoint } from "./data";

/**
 * Which town the app is centred on. Follows the phone's location until the user picks a town,
 * and never asks for permission by itself: it only reads a fix the phone already has.
 */
export function useHomeCity() {
  const [city, setCityState] = useState<City | null>(null);
  const [fix, setFix] = useState<MapPoint | null>(null);
  const chosen = useRef(false);

  const noteFix = useCallback((point: MapPoint) => {
    setFix(point);
    if (!chosen.current) setCityState(nearestCity(point));
  }, []);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const permission = await Location.getForegroundPermissionsAsync();
        if (!permission.granted) return;
        const last = await Location.getLastKnownPositionAsync();
        if (live && last) noteFix({ lat: last.coords.latitude, lng: last.coords.longitude });
      } catch {
        // No fix yet: the picker and "Use current location" still work.
      }
    })();
    return () => {
      live = false;
    };
  }, [noteFix]);

  const setCity = useCallback((next: City) => {
    chosen.current = true;
    setCityState(next);
  }, []);

  return { city, fix, point: city?.point ?? fix ?? CITIES[0].point, setCity, noteFix };
}
