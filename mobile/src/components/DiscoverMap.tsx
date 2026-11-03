import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import MapView, { Circle } from 'react-native-maps';

import { colors, discoverMap, fontSizes, radii, spacing } from '@/constants/theme';

// Map behaviour from Luca and Jason's maps work (main, 2abc241), moved out of the Discover screen.

const RADIUS_METERS = 804.67; // 0.5 miles
const METERS_PER_DEGREE_LAT = 111320;
const INITIAL_DELTA = 0.03;

type Coords = { latitude: number; longitude: number };

type Props = {
  style?: StyleProp<ViewStyle>;
};

// Asks for location permission, then shows a fixed (non-interactive) map of your position
// with a dashed 0.5 mile search circle.
export function DiscoverMap({ style }: Props) {
  const mapRef = useRef<MapView>(null);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setDenied(true);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({});
      setCoords({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });
    })();
  }, []);

  // Zoom the map so the 0.5 mile circle fits the view exactly
  const fitToRadius = () => {
    if (!coords) return;
    const dLat = RADIUS_METERS / METERS_PER_DEGREE_LAT;
    const dLng = RADIUS_METERS / (METERS_PER_DEGREE_LAT * Math.cos((coords.latitude * Math.PI) / 180));
    const padding = discoverMap.edgePadding;

    mapRef.current?.fitToCoordinates(
      [
        { latitude: coords.latitude + dLat, longitude: coords.longitude },
        { latitude: coords.latitude - dLat, longitude: coords.longitude },
        { latitude: coords.latitude, longitude: coords.longitude + dLng },
        { latitude: coords.latitude, longitude: coords.longitude - dLng },
      ],
      {
        edgePadding: { top: padding, right: padding, bottom: padding, left: padding },
        animated: false,
      },
    );
  };

  return (
    <View style={[styles.container, style]}>
      {denied ? (
        <View style={styles.center}>
          <Text style={styles.message}>Location access is needed to show what's near you.</Text>
        </View>
      ) : !coords ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.maroonDark} />
        </View>
      ) : (
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={{
            ...coords,
            latitudeDelta: INITIAL_DELTA,
            longitudeDelta: INITIAL_DELTA,
          }}
          onMapReady={fitToRadius}
          showsUserLocation
          zoomEnabled={false}
          scrollEnabled={false}
          pitchEnabled={false}
          rotateEnabled={false}>
          <Circle
            center={coords}
            radius={RADIUS_METERS}
            strokeColor={colors.maroon}
            fillColor={colors.maroonFill}
            strokeWidth={discoverMap.circleStrokeWidth}
            lineDashPattern={[...discoverMap.circleDash]}
          />
        </MapView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    maxHeight: discoverMap.maxHeight,
    overflow: 'hidden',
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.cream,
  },
  map: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  message: {
    fontSize: fontSizes.message,
    textAlign: 'center',
    color: colors.maroonDark,
  },
});
