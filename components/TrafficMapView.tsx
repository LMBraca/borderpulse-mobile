import { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { WebView } from "react-native-webview";
import Constants from "expo-constants";
import { colors } from "@/theme/colors";

interface TrafficMapViewProps {
  latitude: number;
  longitude: number;
}

const BOUNDS_PAD = 0.04;

export default function TrafficMapView({
  latitude,
  longitude,
}: TrafficMapViewProps) {
  const mapboxToken =
    Constants.expoConfig?.extra?.mapboxToken ??
    process.env.EXPO_PUBLIC_MAPBOX_TOKEN ??
    "";

  const html = useMemo(() => {
    if (!mapboxToken) return null;

    const boundsStr = JSON.stringify([
      [longitude - BOUNDS_PAD, latitude - BOUNDS_PAD],
      [longitude + BOUNDS_PAD, latitude + BOUNDS_PAD],
    ]);

    return `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <script src="https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.js"></script>
  <link href="https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.css" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; }
    body { background: #0A1628; }
    #map { width: 100%; height: 100vh; }
    .mapboxgl-ctrl-attrib { display: none !important; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    mapboxgl.accessToken = '${mapboxToken}';
    const map = new mapboxgl.Map({
      container: 'map',
      style: 'mapbox://styles/mapbox/standard',
      config: { basemap: { lightPreset: 'dawn' } },
      center: [${longitude}, ${latitude}],
      zoom: 16,
      pitch: 45,
      bearing: 0,
      minZoom: 12,
      maxZoom: 22,
      maxBounds: ${boundsStr},
      attributionControl: false,
    });

    map.addControl(new mapboxgl.NavigationControl(), 'bottom-right');

    new mapboxgl.Marker({ color: '#60A5FA' })
      .setLngLat([${longitude}, ${latitude}])
      .addTo(map);

    map.on('load', function() {
      if (!map.getSource('mapbox-traffic')) {
        map.addSource('mapbox-traffic', {
          type: 'vector',
          url: 'mapbox://mapbox.mapbox-traffic-v1',
        });
      }

      var layers = map.getStyle().layers || [];
      var firstLabelId;
      for (var i = 0; i < layers.length; i++) {
        if (layers[i].type === 'symbol' && layers[i].layout && layers[i].layout['text-field']) {
          firstLabelId = layers[i].id;
          break;
        }
      }

      if (!map.getLayer('traffic-flow')) {
        map.addLayer({
          id: 'traffic-flow',
          type: 'line',
          source: 'mapbox-traffic',
          'source-layer': 'traffic',
          filter: ['in', ['get', 'class'], ['literal', [
            'motorway', 'motorway_link', 'trunk', 'trunk_link',
            'primary', 'primary_link', 'secondary', 'tertiary', 'street'
          ]]],
          paint: {
            'line-width': [
              'match', ['get', 'class'],
              'motorway', 5, 'motorway_link', 4,
              'trunk', 4.5, 'trunk_link', 3.5,
              'primary', 4, 'primary_link', 3,
              'secondary', 3.5, 'tertiary', 3, 'street', 2.5,
              2.5
            ],
            'line-color': [
              'match', ['get', 'congestion'],
              'low', '#34D399',
              'moderate', '#FBBF24',
              'heavy', '#FB923C',
              'severe', '#F87171',
              '#475569'
            ],
            'line-opacity': 0.95,
            'line-offset': 1.5,
          }
        }, firstLabelId);
      }
    });
  </script>
</body>
</html>`;
  }, [latitude, longitude, mapboxToken]);

  if (!mapboxToken) {
    return (
      <View style={styles.noToken}>
        <Text style={styles.noTokenText}>
          Set EXPO_PUBLIC_MAPBOX_TOKEN to enable traffic map
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <WebView
        source={{ html: html!, baseUrl: "https://api.mapbox.com" }}
        style={styles.webview}
        scrollEnabled={false}
        javaScriptEnabled
        domStorageEnabled
        originWhitelist={["*"]}
        mixedContentMode="always"
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
      />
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
  webview: {
    flex: 1,
    backgroundColor: colors.navy[900],
  },
  noToken: {
    height: 300,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.navy[900],
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  noTokenText: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.slate[600],
    textAlign: "center",
  },
});
