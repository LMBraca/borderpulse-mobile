import { useCallback, useState } from "react";
import * as Location from "expo-location";
import type { LatLon } from "@/lib/shared";

/** "Near me": asks for foreground location once per tap; the position is kept in memory only. */
export function useNearMe() {
  const [here, setHere] = useState<LatLon | null>(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<"denied" | "unavailable" | null>(null);

  const toggle = useCallback(async () => {
    if (here) {
      setHere(null);
      return;
    }
    setLocating(true);
    setError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setError("denied");
        return;
      }
      const recent = await Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 });
      const pos =
        recent ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      setHere({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
    } catch {
      setError("unavailable");
    } finally {
      setLocating(false);
    }
  }, [here]);

  return { here, locating, error, toggle };
}
