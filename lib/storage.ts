import AsyncStorage from "@react-native-async-storage/async-storage";

const FAVORITES_KEY = "borderpulse_favorites";
const PREFERRED_LANE_KEY = "borderpulse_preferred_lane";
const TIMEZONE_KEY = "borderpulse_timezone";
const EXCHANGE_CACHE_KEY = "bp_exchange_rate";
const LOCALE_KEY = "borderpulse_locale";
const TEMP_UNIT_KEY = "borderpulse_temp_unit";
const HOME_VIEW_KEY = "borderpulse_home_view";

export type TemperatureUnit = "fahrenheit" | "celsius";

// Favorites
export async function getFavorites(): Promise<number[]> {
  try {
    const raw = await AsyncStorage.getItem(FAVORITES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function isFavorite(crossingId: number): Promise<boolean> {
  const favs = await getFavorites();
  return favs.includes(crossingId);
}

export async function toggleFavorite(crossingId: number): Promise<boolean> {
  const favs = await getFavorites();
  const idx = favs.indexOf(crossingId);
  if (idx >= 0) {
    favs.splice(idx, 1);
    await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
    return false;
  } else {
    favs.push(crossingId);
    await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
    return true;
  }
}

// Preferred lane
export async function getPreferredLane(): Promise<string> {
  try {
    const v = await AsyncStorage.getItem(PREFERRED_LANE_KEY);
    return v ?? "standard_vehicle";
  } catch {
    return "standard_vehicle";
  }
}

export async function setPreferredLane(lane: string): Promise<void> {
  await AsyncStorage.setItem(PREFERRED_LANE_KEY, lane);
}

// Timezone
export async function getUserTimezone(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(TIMEZONE_KEY);
    if (saved) return saved;
  } catch {}
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {}
  return "America/Tijuana";
}

export async function setUserTimezone(tz: string): Promise<void> {
  await AsyncStorage.setItem(TIMEZONE_KEY, tz);
}

// Exchange rate cache
const CACHE_TTL = 60 * 60 * 1000;

export async function getExchangeCache(): Promise<{
  rate: number;
  prevRate: number | null;
} | null> {
  try {
    const raw = await AsyncStorage.getItem(EXCHANGE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - parsed.ts > CACHE_TTL) return null;
    return { rate: parsed.rate, prevRate: parsed.prevRate ?? null };
  } catch {
    return null;
  }
}

export async function setExchangeCache(
  rate: number,
  prevRate: number | null
): Promise<void> {
  await AsyncStorage.setItem(
    EXCHANGE_CACHE_KEY,
    JSON.stringify({ rate, prevRate, ts: Date.now() })
  );
}

// Locale
export async function getSavedLocale(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(LOCALE_KEY);
  } catch {
    return null;
  }
}

export async function setSavedLocale(locale: string): Promise<void> {
  await AsyncStorage.setItem(LOCALE_KEY, locale);
}

// Temperature unit
export async function getTemperatureUnit(): Promise<TemperatureUnit> {
  try {
    const v = await AsyncStorage.getItem(TEMP_UNIT_KEY);
    return v === "celsius" ? "celsius" : "fahrenheit";
  } catch {
    return "fahrenheit";
  }
}

export async function setTemperatureUnit(unit: TemperatureUnit): Promise<void> {
  await AsyncStorage.setItem(TEMP_UNIT_KEY, unit);
}

// Home list layout
export type HomeView = "cards" | "compact";

export async function getHomeView(): Promise<HomeView> {
  try {
    return (await AsyncStorage.getItem(HOME_VIEW_KEY)) === "compact" ? "compact" : "cards";
  } catch {
    return "cards";
  }
}

export async function setHomeView(view: HomeView): Promise<void> {
  await AsyncStorage.setItem(HOME_VIEW_KEY, view);
}
