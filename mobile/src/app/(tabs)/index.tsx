import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, Image, Pressable, ScrollView } from 'react-native';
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
    <Screen>
      <ScreenTitle title="Heartland" />

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

        <View style={styles.body}>
          <View style={styles.mapContainer}>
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
                  strokeColor={colors.maroon}
                  fillColor={`${colors.maroon}22`}
                  strokeWidth={2}
                  lineDashPattern={[6, 6]}
                />
              </MapView>
            )}
          </View>

          <View>
            <Text style={styles.sectionTitle}>Hunts nearby</Text>
    
            {/* Hunts card */}
            <View style={styles.huntCard}>
              <View>
                <Text>Photo Stack</Text>
              </View>
              <View style={styles.huntInfo}>
                <Text style={styles.huntCount}>
                  4 hunts nearby
                </Text>
                <Text style={styles.huntMeta}>
                  Closest: Hidden mural, 1.2 mi
                </Text>
                <Pressable
                  onPress={() => {}}
                  style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
                  accessibilityRole="button"
                >
                  <Text style={styles.ctaText}>Open hunts</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: 16
  },
  body: {
    flex: 1
  },
  nearbyContainer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.cream,
    gap: 5
  },
  header: {
    paddingTop: 36,
    paddingBottom: 16
  },
  title: {
    fontFamily: 'YoungSerif_400Regular',
    fontSize: 28,
    color: colors.maroonDark,
  },
  map: {
    flex: 1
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
  pressed: { 
    opacity: 0.85 
  },
  mapContainer: {
    height: 400,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.line,
  },
  sectionTitle: {
    fontFamily: 'YoungSerif_400Regular',
    fontSize: 18,
    color: colors.maroonDark,
    marginTop: 32,
    marginBottom: 12,
  },
  huntCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.creamDeep,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    gap: 16,
  },
  huntInfo: { 
    flex: 1 
  },
  huntCount: { 
    fontFamily: 'YoungSerif_400Regular', 
    fontSize: 18, 
    color: colors.maroonDark 
  },
  huntMeta: { 
    fontFamily: 'Inter_400Regular', 
    fontSize: 12, 
    color: colors.muted, 
    marginTop: 4, 
    marginBottom: 12 
  },
  cta: {
    backgroundColor: colors.maroon, 
    height: 44, 
    borderRadius: 12,
    alignItems: 'center', 
    justifyContent: 'center',
  },
  ctaText: { 
    fontFamily: 'Inter_600SemiBold', 
    color: '#fff', 
    fontSize: 15, 
    fontWeight: '600' 
  },
});
