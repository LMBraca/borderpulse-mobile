import { useState, useEffect, useCallback } from "react";
import {
  getPreferredLane,
  setPreferredLane as storePreferredLane,
  getUserTimezone,
  setUserTimezone as storeTimezone,
} from "@/lib/storage";
import type { LaneCode } from "@/lib/shared";

export function usePreferences() {
  const [preferredLane, setPreferredLaneState] =
    useState<LaneCode>("standard_vehicle");
  const [timezone, setTimezoneState] = useState("America/Tijuana");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [lane, tz] = await Promise.all([
        getPreferredLane(),
        getUserTimezone(),
      ]);
      setPreferredLaneState(lane as LaneCode);
      setTimezoneState(tz);
      setLoading(false);
    })();
  }, []);

  const setPreferredLane = useCallback(async (lane: LaneCode) => {
    setPreferredLaneState(lane);
    await storePreferredLane(lane);
  }, []);

  const setTimezone = useCallback(async (tz: string) => {
    setTimezoneState(tz);
    await storeTimezone(tz);
  }, []);

  return { preferredLane, timezone, loading, setPreferredLane, setTimezone };
}
