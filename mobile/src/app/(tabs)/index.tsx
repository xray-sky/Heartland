import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import MapView, { Circle } from 'react-native-maps';
import * as Location from 'expo-location';

import { colors } from '@/constants/theme';

const RADIUS_METERS = 804.67; // 0.5 miles
const METERS_PER_DEGREE_LAT = 111320;

type Coords = { latitude: number; longitude: number };

export default function DiscoverScreen() {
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
    const dLng =
      RADIUS_METERS /
      (METERS_PER_DEGREE_LAT * Math.cos((coords.latitude * Math.PI) / 180));

    mapRef.current?.fitToCoordinates(
      [
        { latitude: coords.latitude + dLat, longitude: coords.longitude },
        { latitude: coords.latitude - dLat, longitude: coords.longitude },
        { latitude: coords.latitude, longitude: coords.longitude + dLng },
        { latitude: coords.latitude, longitude: coords.longitude - dLng },
      ],
      {
        edgePadding: { top: 40, right: 40, bottom: 40, left: 40 },
        animated: false,
      }
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Heartland</Text>
      </View>

      {denied ? (
        <View style={styles.center}>
          <Text style={styles.message}>
            Location access is needed to show what's near you.
          </Text>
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
            latitudeDelta: 0.03,
            longitudeDelta: 0.03,
          }}
          onMapReady={fitToRadius}
          showsUserLocation
          zoomEnabled={false}
          scrollEnabled={false}
          pitchEnabled={false}
          rotateEnabled={false}
        >
          <Circle
            center={coords}
            radius={RADIUS_METERS}
            strokeColor={colors.maroonDark}
            fillColor={`${colors.maroonDark}22`}
            strokeWidth={2}
          />
        </MapView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 16,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: colors.maroonDark,
  },
  map: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  message: {
    fontSize: 16,
    textAlign: 'center',
    color: colors.maroonDark,
  },
});