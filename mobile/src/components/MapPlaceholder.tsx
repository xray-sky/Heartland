import { useState, type ReactNode } from 'react';
import { Image, StyleSheet, Text, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fontSizes, fontWeights, mapPlaceholder, pill, radii } from '@/constants/theme';

type Props = {
  // search: Discover's search radius around you. hunt: Active Hunt's zoomed-in hunt area.
  view?: keyof typeof mapPlaceholder.views;
  // Radius label on the circle, e.g. "5 mi". Omit for no label.
  radiusLabel?: string;
  // Drawn over the map, e.g. cards or buttons positioned by the screen.
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

const circleImages = {
  search: require('../../assets/mock/search-radius.png'),
  hunt: require('../../assets/mock/hunt-area.png'),
};

// Static map image with the circle and "You are here" drawn on top.
// Swap this for a real map component later; keep the same props.
export function MapPlaceholder({ view = 'search', radiusLabel, children, style }: Props) {
  const config = mapPlaceholder.views[view];
  // Shrink the circle on short screens so it stays inside the map.
  const [height, setHeight] = useState<number>(config.maxHeight);
  const scale = Math.min(1, height / config.maxHeight);
  const circle = {
    width: config.circle.width * scale,
    height: config.circle.height * scale,
  };
  // Moves something from your position to the circle's centre.
  const toCircle = {
    transform: [{ translateX: config.circleOffset.x * scale }, { translateY: config.circleOffset.y * scale }],
  };

  const onLayout = (event: LayoutChangeEvent) => setHeight(event.nativeEvent.layout.height);

  return (
    <View style={[styles.map, { maxHeight: config.maxHeight }, style]} onLayout={onLayout}>
      <Image source={require('../../assets/mock/map.png')} style={[styles.image, config.image]} />
      {/* Centred on you: the dot sits in the middle; everything else is offset from it. */}
      <View
        style={[
          styles.overlay,
          { transform: [{ translateX: config.youOffset.x }, { translateY: config.youOffset.y }] },
        ]}
        pointerEvents="none">
        <Image source={circleImages[view]} style={[circle, toCircle]} />
        <Image source={require('../../assets/mock/you-dot.png')} style={styles.youDot} />
        <View style={[styles.pill, styles.youLabel]}>
          <Text style={styles.youText}>You are here</Text>
        </View>
        {radiusLabel != null && (
          <View
            style={[
              styles.pill,
              styles.radiusPill,
              { bottom: (height - circle.height) / 2 + mapPlaceholder.radiusLabelInset * scale },
              toCircle,
            ]}>
            <Text style={styles.radiusText}>{radiusLabel}</Text>
          </View>
        )}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  map: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.cream,
  },
  image: {
    position: 'absolute',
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
