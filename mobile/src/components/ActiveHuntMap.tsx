import * as Location from 'expo-location';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import MapView, { Circle } from 'react-native-maps';

import { colors, discoverMap, fontSizes, mapPlaceholder, radii, spacing } from '@/constants/theme';

const MAP_RADIUS_METERS = 1609.34;
const METERS_PER_DEGREE_LAT = 111320;

type Coords = { latitude: number; longitude: number };

type Props = {
  startingLocation: Coords | null;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function ActiveHuntMap({ startingLocation, children, style }: Props) {
  const [userLocation, setUserLocation] = useState<Coords | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const locate = async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (permission.status !== 'granted') {
          if (active) setMessage('Location access is needed to show your position.');
          return;
        }

        const position = await Location.getCurrentPositionAsync({});
        if (active) {
          setUserLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        }
      } catch {
        if (active) setMessage("Couldn't determine your current location.");
      }
    };

    void locate();
    return () => {
      active = false;
    };
  }, []);

  const longitudeScale = startingLocation == null
    ? 1
    : Math.max(Math.abs(Math.cos((startingLocation.latitude * Math.PI) / 180)), 0.01);
  const mapRegion = startingLocation == null
    ? undefined
    : {
        ...startingLocation,
        latitudeDelta: (MAP_RADIUS_METERS * 2.5) / METERS_PER_DEGREE_LAT,
        longitudeDelta: (MAP_RADIUS_METERS * 2.5) / (METERS_PER_DEGREE_LAT * longitudeScale),
      };

  return (
    <View style={[styles.container, style]}>
      {startingLocation == null ? (
        <View style={styles.center}>
          <Text style={styles.message}>This hunt&apos;s starting location is unavailable.</Text>
        </View>
      ) : message != null ? (
        <View style={styles.center}>
          <Text style={styles.message}>{message}</Text>
        </View>
      ) : userLocation == null ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.maroonDark} />
        </View>
      ) : (
        <MapView
          style={styles.map}
          initialRegion={mapRegion}
          showsUserLocation
          zoomEnabled={false}
          scrollEnabled={false}
          pitchEnabled={false}
          rotateEnabled={false}>
          <Circle
            center={startingLocation}
            radius={MAP_RADIUS_METERS}
            strokeColor={colors.maroon}
            fillColor={colors.maroonFill}
            strokeWidth={discoverMap.circleStrokeWidth}
            lineDashPattern={[...discoverMap.circleDash]}
          />
        </MapView>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    maxHeight: mapPlaceholder.views.hunt.maxHeight,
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
