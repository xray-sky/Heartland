// Windows: a shell can start in `c:\...` while paths resolved from disk come back as `C:\...`.
// Jest keys modules by path, so the mismatch loads React twice ("Invalid hook call" in
// renderRouter tests). Use the working directory's real casing so both agree.
process.chdir(require('fs').realpathSync.native(process.cwd()));

// Native-module mocks for gesture handler, reanimated and worklets (official mocks).
require('react-native-gesture-handler/jestSetup');

jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

// react-native-maps needs its native module; render plain Views instead.
// MapView calls onMapReady on mount so the fit-to-radius path runs.
jest.mock('react-native-maps', () => {
  const React = require('react');
  const { View } = require('react-native');

  class MapView extends React.Component {
    fitToCoordinates = jest.fn();
    animateToRegion = jest.fn();
    componentDidMount() {
      this.props.onMapReady?.();
    }
    render() {
      return React.createElement(
        View,
        {
          testID: 'map-view',
          style: this.props.style,
          initialRegion: this.props.initialRegion,
          showsUserLocation: this.props.showsUserLocation,
          scrollEnabled: this.props.scrollEnabled,
        },
        this.props.children,
      );
    }
  }
  const Circle = (props) => React.createElement(View, { testID: 'map-circle', ...props });

  return { __esModule: true, default: MapView, Circle };
});

// Location permission granted, at a fixed position. Tests can override per call.
jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  getCurrentPositionAsync: jest.fn(async () => ({ coords: { latitude: 47.6553, longitude: -122.3035 } })),
  Accuracy: { Lowest: 1, Low: 2, Balanced: 3, High: 4, Highest: 5, BestForNavigation: 6 },
}));
