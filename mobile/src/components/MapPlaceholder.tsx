import { useState } from 'react';
import { Image, StyleSheet, Text, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fontSizes, fontWeights, mapPlaceholder, pill, radii } from '@/constants/theme';

type Props = {
  // Search radius label, e.g. "5 mi".
  radiusLabel: string;
  style?: StyleProp<ViewStyle>;
};

// Static map image with the search radius drawn on top.
// Swap this for a real map component later; keep the same props.
export function MapPlaceholder({ radiusLabel, style }: Props) {
  // Shrink the circle on short screens so it stays inside the map.
  const [height, setHeight] = useState<number>(mapPlaceholder.maxHeight);
  const scale = Math.min(1, height / mapPlaceholder.maxHeight);
  const circle = {
    width: mapPlaceholder.radiusCircle.width * scale,
    height: mapPlaceholder.radiusCircle.height * scale,
  };

  const onLayout = (event: LayoutChangeEvent) => setHeight(event.nativeEvent.layout.height);

  return (
    <View style={[styles.map, style]} onLayout={onLayout}>
      <Image source={require('../../assets/mock/map.png')} style={styles.image} />
      <View style={styles.overlay} pointerEvents="none">
        <Image source={require('../../assets/mock/search-radius.png')} style={circle} />
        <Image source={require('../../assets/mock/you-dot.png')} style={styles.youDot} />
        <View style={[styles.pill, styles.youLabel]}>
          <Text style={styles.youText}>You are here</Text>
        </View>
        <View
          style={[
            styles.pill,
            styles.radiusPill,
            { bottom: (height - circle.height) / 2 + mapPlaceholder.radiusLabelInset * scale },
          ]}>
          <Text style={styles.radiusText}>{radiusLabel}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  map: {
    flex: 1,
    maxHeight: mapPlaceholder.maxHeight,
    overflow: 'hidden',
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.cream,
  },
  image: {
    position: 'absolute',
    ...mapPlaceholder.image,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  youDot: {
    position: 'absolute',
    width: mapPlaceholder.youDot,
    height: mapPlaceholder.youDot,
  },
  pill: {
    position: 'absolute',
    paddingHorizontal: pill.paddingX,
    paddingVertical: pill.paddingY,
    borderRadius: radii.pill,
  },
  youLabel: {
    top: '50%',
    marginTop: mapPlaceholder.youLabelOffset,
    backgroundColor: colors.white,
  },
  youText: {
    fontSize: fontSizes.caption,
    fontWeight: fontWeights.semibold,
    color: colors.maroonDark,
  },
  radiusPill: {
    backgroundColor: colors.maroon,
  },
  radiusText: {
    fontSize: fontSizes.caption,
    fontWeight: fontWeights.semibold,
    color: colors.white,
  },
});
