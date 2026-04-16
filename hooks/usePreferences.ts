import { useState, useEffect, useCallback } from "react";
import {
  getPreferredLane,
  setPreferredLane as storePreferredLane,
  getUserTimezone,
  setUserTimezone as storeTimezone,
  getTemperatureUnit,
  setTemperatureUnit as storeTemperatureUnit,
  type TemperatureUnit,
} from "@/lib/storage";
import type { LaneCode } from "@/lib/shared";

export function usePreferences() {
  const [preferredLane, setPreferredLaneState] =
    useState<LaneCode>("standard_vehicle");
  const [timezone, setTimezoneState] = useState("America/Tijuana");
  const [temperatureUnit, setTemperatureUnitState] =
    useState<TemperatureUnit>("fahrenheit");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [lane, tz, unit] = await Promise.all([
        getPreferredLane(),
        getUserTimezone(),
        getTemperatureUnit(),
      ]);
      setPreferredLaneState(lane as LaneCode);
      setTimezoneState(tz);
      setTemperatureUnitState(unit);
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

  const setTemperatureUnit = useCallback(async (unit: TemperatureUnit) => {
    setTemperatureUnitState(unit);
    await storeTemperatureUnit(unit);
  }, []);

  return {
    preferredLane,
    timezone,
    temperatureUnit,
    loading,
    setPreferredLane,
    setTimezone,
    setTemperatureUnit,
  };
}
