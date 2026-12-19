import { useState, useEffect } from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { useTranslation } from "react-i18next";
import { getExchangeCache, setExchangeCache } from "@/lib/storage";
import { colors } from "@/theme/colors";

async function fetchFromFrankfurter(): Promise<{
  rate: number;
  prev: number | null;
} | null> {
  const today = new Date();
  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 7);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);

  const res = await fetch(
    `https://api.frankfurter.dev/v1/${fmt(weekAgo)}..${fmt(today)}?from=USD&to=MXN`
  );
  if (!res.ok) return null;
  const data = await res.json();
  if (!data.rates) return null;

  const entries = Object.entries(data.rates) as [
    string,
    Record<string, number>,
  ][];
  const latest = entries[entries.length - 1]?.[1]?.MXN ?? null;
  const prev =
    entries.length >= 2
      ? (entries[entries.length - 2]?.[1]?.MXN ?? null)
      : null;
  return latest ? { rate: latest, prev } : null;
}

async function fetchFromOpenER(): Promise<{
  rate: number;
  prev: number | null;
} | null> {
  const res = await fetch("https://open.er-api.com/v6/latest/USD");
  if (!res.ok) return null;
  const data = await res.json();
  const rate = data?.rates?.MXN;
  return rate ? { rate, prev: null } : null;
}

async function fetchRate(): Promise<{
  rate: number;
  prev: number | null;
} | null> {
  try {
    const result = await fetchFromFrankfurter();
    if (result) return result;
  } catch {
    // Frankfurter unavailable, try fallback
  }
  try {
    return await fetchFromOpenER();
  } catch {
    return null;
  }
}

export default function ExchangeRate() {
  const { t } = useTranslation();
  const [rate, setRate] = useState<number | null>(null);
  const [prevRate, setPrevRate] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      // Try cache first
      const cached = await getExchangeCache();
      if (cached && !cancelled) {
        setRate(cached.rate);
        setPrevRate(cached.prevRate);
        setLoading(false);
        return;
      }

      const result = await fetchRate();
      if (result && !cancelled) {
        setRate(result.rate);
        setPrevRate(result.prev);
        await setExchangeCache(result.rate, result.prev);
      }
      if (!cancelled) setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const change = prevRate && rate ? rate - prevRate : null;
  const isUp = change !== null && change > 0;

  return (
    <View>
      <Text style={styles.label}>{t("exchange.title")}</Text>
      {loading ? (
        <ActivityIndicator
          size="small"
          color={colors.slate[500]}
          style={{ marginTop: 6 }}
        />
      ) : rate !== null ? (
        <>
          {/* "19.91 MXN per 1 US dollar": a rate, not a price; the change is neutral since up is good for some and bad for others */}
          <Text style={styles.rate}>
            {rate.toFixed(2)} <Text style={styles.unit}>MXN</Text>
          </Text>
          <Text style={styles.per}>{t("exchange.perUsd")}</Text>
          {change !== null && Math.abs(change) >= 0.005 && (
            <Text style={[styles.change, { color: colors.text.secondary }]}>
              {isUp ? "▲" : "▼"} {Math.abs(change).toFixed(2)} {t("exchange.today")}
            </Text>
          )}
        </>
      ) : (
        <Text style={styles.unavailable}>{t("common.na")}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  unit: { fontFamily: "DMSans-Medium", fontSize: 13, color: colors.text.secondary },
  per: { fontFamily: "DMSans-Regular", fontSize: 12, color: colors.text.muted, marginTop: 1 },
  label: {
    fontFamily: "DMSans-Medium",
    fontSize: 11,
    color: colors.slate[600],
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 6,
  },
  rate: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 16,
    color: colors.white,
    lineHeight: 22,
  },
  change: {
    fontFamily: "DMSans-Regular",
    fontSize: 13,
    marginTop: 2,
  },
  unavailable: {
    fontFamily: "DMSans-Regular",
    fontSize: 14,
    color: colors.slate[600],
  },
});
