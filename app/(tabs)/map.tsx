import { useState, useMemo, useCallback } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import MapView, { Marker, Callout, PROVIDER_DEFAULT } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useRouter } from "expo-router";
import { useMapMarkers } from "@/hooks/useApi";
import { STATUS_COLORS } from "@/lib/shared";
import { colors } from "@/theme/colors";
import SkeletonLoader from "@/components/ui/SkeletonLoader";

const INITIAL_REGION = {
  latitude: 31.0,
  longitude: -108.0,
  latitudeDelta: 8,
  longitudeDelta: 8,
};

function markerRadius(worstWait: number | null): number {
  if (worstWait === null) return 5;
  return Math.max(6, Math.min(14, worstWait / 5));
}

export default function MapScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { data: markers, isLoading, error } = useMapMarkers();
  const [mapReady, setMapReady] = useState(false);

  const handleCalloutPress = useCallback(
    (id: number) => {
      router.navigate(`/crossing/${id}`);
    },
    [router]
  );

  const customMapStyle = useMemo(
    () => [
      { elementType: "geometry", stylers: [{ color: "#0A1628" }] },
      { elementType: "labels.text.fill", stylers: [{ color: "#64748B" }] },
      { elementType: "labels.text.stroke", stylers: [{ color: "#060E1A" }] },
      {
        featureType: "road",
        elementType: "geometry",
        stylers: [{ color: "#152A4A" }],
      },
      {
        featureType: "water",
        elementType: "geometry",
        stylers: [{ color: "#0F1F38" }],
      },
      {
        featureType: "poi",
        stylers: [{ visibility: "off" }],
      },
      {
        featureType: "transit",
        stylers: [{ visibility: "off" }],
      },
    ],
    []
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>{t("map.title")}</Text>
        <Text style={styles.hint}>{t("map.tapHint")}</Text>
      </View>

      {isLoading && !markers ? (
        <View style={styles.loadingContainer}>
          <SkeletonLoader height={400} borderRadius={12} />
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{t("map.loadError")}</Text>
        </View>
      ) : (
        <View style={styles.mapContainer}>
          <MapView
            provider={PROVIDER_DEFAULT}
            style={styles.map}
            initialRegion={INITIAL_REGION}
            customMapStyle={customMapStyle}
            onMapReady={() => setMapReady(true)}
            showsUserLocation={false}
            showsPointsOfInterest={false}
            showsTraffic={false}
          >
            {mapReady &&
              markers?.map((marker) => {
                const statusColor = STATUS_COLORS[marker.status];
                const size = markerRadius(marker.worstWait) * 2;

                return (
                  <Marker
                    key={marker.id}
                    coordinate={{
                      latitude: marker.latitude,
                      longitude: marker.longitude,
                    }}
                    onCalloutPress={() => handleCalloutPress(marker.id)}
                  >
                    <View
                      style={[
                        styles.markerOuter,
                        {
                          width: size + 4,
                          height: size + 4,
                          borderRadius: (size + 4) / 2,
                          backgroundColor: statusColor + "33",
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.markerInner,
                          {
                            width: size,
                            height: size,
                            borderRadius: size / 2,
                            backgroundColor: statusColor,
                          },
                        ]}
                      />
                    </View>

                    <Callout
                      tooltip
                      onPress={() => handleCalloutPress(marker.id)}
                    >
                      <View style={styles.callout}>
                        <Text style={styles.calloutName}>{marker.name}</Text>
                        {marker.worstWait !== null ? (
                          <View style={styles.calloutWaitRow}>
                            <Text
                              style={[
                                styles.calloutWait,
                                { color: statusColor },
                              ]}
                            >
                              {marker.worstWait}
                            </Text>
                            <Text style={styles.calloutUnit}>
                              {t("common.min")}
                            </Text>
                          </View>
                        ) : (
                          <Text style={styles.calloutNoData}>
                            {t("map.noData")}
                          </Text>
                        )}
                        <Text style={styles.calloutTap}>
                          {t("map.tapForDetails")}
                        </Text>
                      </View>
                    </Callout>
                  </Marker>
                );
              })}
          </MapView>

          {/* Legend overlay */}
          <View style={[styles.legend, { bottom: 16 }]}>
            <View style={styles.legendItem}>
              <View
                style={[
                  styles.legendDot,
                  { backgroundColor: colors.status.green },
                ]}
              />
              <Text style={styles.legendText}>{t("map.legendGreen")}</Text>
            </View>
            <View style={styles.legendItem}>
              <View
                style={[
                  styles.legendDot,
                  { backgroundColor: colors.status.yellow },
                ]}
              />
              <Text style={styles.legendText}>{t("map.legendYellow")}</Text>
            </View>
            <View style={styles.legendItem}>
              <View
                style={[
                  styles.legendDot,
                  { backgroundColor: colors.status.red },
                ]}
              />
              <Text style={styles.legendText}>{t("map.legendRed")}</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.navy[950],
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  title: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 18,
    color: colors.white,
  },
  hint: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.slate[500],
    marginTop: 2,
  },
  mapContainer: {
    flex: 1,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    overflow: "hidden",
  },
  map: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    padding: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    fontFamily: "DMSans-Regular",
    fontSize: 14,
    color: colors.slate[600],
  },
  markerOuter: {
    justifyContent: "center",
    alignItems: "center",
  },
  markerInner: {
    opacity: 0.8,
  },
  callout: {
    backgroundColor: colors.navy[800],
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minWidth: 120,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  calloutName: {
    fontFamily: "SpaceGrotesk-SemiBold",
    fontSize: 13,
    color: colors.white,
    textAlign: "center",
  },
  calloutWaitRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
    marginTop: 4,
  },
  calloutWait: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 20,
    fontVariant: ["tabular-nums"],
  },
  calloutUnit: {
    fontFamily: "DMSans-Regular",
    fontSize: 11,
    color: colors.slate[400],
  },
  calloutNoData: {
    fontFamily: "DMSans-Regular",
    fontSize: 11,
    color: colors.slate[500],
    marginTop: 4,
  },
  calloutTap: {
    fontFamily: "DMSans-Regular",
    fontSize: 10,
    color: colors.slate[600],
    marginTop: 4,
  },
  legend: {
    position: "absolute",
    left: 16,
    flexDirection: "row",
    gap: 12,
    padding: 10,
    backgroundColor: "rgba(6, 14, 26, 0.9)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontFamily: "DMSans-Regular",
    fontSize: 11,
    color: colors.slate[400],
  },
});
