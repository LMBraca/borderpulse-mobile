import { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import Mapbox, {
  MapView,
  Camera,
  PointAnnotation,
  VectorSource,
  LineLayer,
} from "@rnmapbox/maps";
import * as Sentry from "@sentry/react-native";
import { colors } from "@/theme/colors";

const mapboxToken = process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? "";

const STALL_WATCHDOG_MS = 15000;

type LoadState = "init" | "loading" | "ready" | "stalled";

interface TrafficMapViewProps {
  latitude: number;
  longitude: number;
}

const TRAFFIC_COLOR = [
  "match",
  ["get", "congestion"],
  "low",
  "#34D399",
  "moderate",
  "#FBBF24",
  "heavy",
  "#FB923C",
  "severe",
  "#F87171",
  "#475569",
] as const;

/** False when the build has no Mapbox key, so screens can leave the traffic section out entirely. */
export const trafficMapAvailable = mapboxToken.length > 0;

export default function TrafficMapView({
  latitude,
  longitude,
}: TrafficMapViewProps) {
  const [loadState, setLoadState] = useState<LoadState>("init");
  const watchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    watchdogRef.current = setTimeout(() => {
      setLoadState((prev) => {
        if (prev === "ready") return prev;
        console.warn("[mapbox] stalled, previousState:", prev);
        Sentry.captureMessage("Mapbox load stalled (watchdog)", {
          level: "warning",
          tags: { component: "TrafficMapView" },
          extra: { previousState: prev, latitude, longitude },
        });
        return "stalled";
      });
    }, STALL_WATCHDOG_MS);

    return () => {
      if (watchdogRef.current) clearTimeout(watchdogRef.current);
    };
  }, [latitude, longitude]);

  const clearWatchdog = () => {
    if (watchdogRef.current) {
      clearTimeout(watchdogRef.current);
      watchdogRef.current = null;
    }
  };

  // Without a key there is no map to show; the crossing screen hides the whole section (see trafficMapAvailable)
  if (!mapboxToken) return null;

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        styleURL="mapbox://styles/mapbox/dark-v11"
        scaleBarEnabled={false}
        attributionEnabled={false}
        logoEnabled={false}
        compassEnabled={false}
        onWillStartLoadingMap={() => {
          console.log("[mapbox] onWillStartLoadingMap");
          setLoadState("loading");
          Sentry.addBreadcrumb({
            category: "mapbox",
            level: "info",
            message: "onWillStartLoadingMap",
          });
        }}
        onDidFinishLoadingMap={() => {
          console.log("[mapbox] onDidFinishLoadingMap");
          clearWatchdog();
          setLoadState("ready");
          Sentry.addBreadcrumb({
            category: "mapbox",
            level: "info",
            message: "onDidFinishLoadingMap",
          });
        }}
        onMapLoadingError={() => {
          console.error("[mapbox] onMapLoadingError");
          Sentry.captureMessage("Mapbox onMapLoadingError", {
            level: "warning",
            tags: { component: "TrafficMapView" },
            extra: { latitude, longitude },
          });
        }}
      >
        <Camera
          defaultSettings={{
            centerCoordinate: [longitude, latitude],
            zoomLevel: 14,
            pitch: 45,
          }}
          centerCoordinate={[longitude, latitude]}
          zoomLevel={14}
          pitch={45}
          minZoomLevel={11}
          maxZoomLevel={20}
          animationMode="none"
        />
        <VectorSource
          id="mapbox-traffic"
          url="mapbox://mapbox.mapbox-traffic-v1"
        >
          <LineLayer
            id="traffic-flow"
            sourceID="mapbox-traffic"
            sourceLayerID="traffic"
            style={{
              lineColor: TRAFFIC_COLOR as unknown as string,
              lineWidth: [
                "match",
                ["get", "class"],
                "motorway",
                5,
                "motorway_link",
                4,
                "trunk",
                4.5,
                "trunk_link",
                3.5,
                "primary",
                4,
                "primary_link",
                3,
                "secondary",
                3.5,
                "tertiary",
                3,
                "street",
                2.5,
                2.5,
              ] as unknown as number,
              lineOpacity: 0.95,
              lineCap: "round",
              lineJoin: "round",
            }}
          />
        </VectorSource>
        <PointAnnotation id="origin" coordinate={[longitude, latitude]}>
          <View style={styles.markerOuter}>
            <View style={styles.markerInner} />
          </View>
        </PointAnnotation>
      </MapView>

      {loadState !== "ready" && (
        <View style={styles.overlay} pointerEvents="none">
          {loadState === "stalled" ? (
            <Text style={styles.errorText}>
              Map taking longer than usual…{"\n"}check connection
            </Text>
          ) : (
            <>
              <ActivityIndicator color={colors.text.muted} />
              <Text style={styles.loadingText}>
                {loadState === "loading" ? "Loading map…" : "Probing token…"}
              </Text>
            </>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 300,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
  },
  map: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.navy[900],
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
    gap: 8,
  },
  loadingText: {
    fontFamily: "DMSans-Regular",
    fontSize: 13,
    color: colors.text.muted,
    textAlign: "center",
  },
  errorText: {
    fontFamily: "DMSans-Regular",
    fontSize: 13,
    color: colors.text.muted,
    textAlign: "center",
  },
  fallback: {
    height: 300,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.navy[900],
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  fallbackText: {
    fontFamily: "DMSans-Regular",
    fontSize: 13,
    color: colors.slate[600],
    textAlign: "center",
  },
  markerOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(96,165,250,0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  markerInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#60A5FA",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
});
