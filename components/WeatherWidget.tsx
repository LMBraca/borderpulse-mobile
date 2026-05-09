import { useState, useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import { usePreferences } from "@/hooks/usePreferences";
import { colors } from "@/theme/colors";

interface WeatherData {
  temperature: number;
  weatherCode: number;
}

interface WeatherWidgetProps {
  latitude: number;
  longitude: number;
}

export default function WeatherWidget({
  latitude,
  longitude,
}: WeatherWidgetProps) {
  const { t } = useTranslation();
  const { temperatureUnit } = usePreferences();
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&temperature_unit=${temperatureUnit}`;

    fetch(url)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) {
          if (data.current) {
            setWeather({
              temperature: Math.round(data.current.temperature_2m),
              weatherCode: data.current.weather_code,
            });
          } else {
            setFailed(true);
          }
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [latitude, longitude, temperatureUnit]);

  if (failed) {
    return <Text style={styles.desc}>{t("common.na")}</Text>;
  }

  if (!weather) return null;

  const desc = t(`weather.${weather.weatherCode}`, {
    defaultValue: t("weather.unknown"),
  });
  const unitLabel = temperatureUnit === "celsius" ? "°C" : "°F";

  return (
    <View>
      <Text style={styles.temp}>
        {weather.temperature}
        {unitLabel}
      </Text>
      <Text style={styles.desc}>{desc}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  temp: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 18,
    color: colors.white,
    lineHeight: 22,
  },
  desc: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.slate[500],
    marginTop: 2,
  },
});
