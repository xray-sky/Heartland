import { render, screen } from '@testing-library/react-native';
import * as Location from 'expo-location';

import { colors } from '@/constants/theme';

import { DiscoverMap } from './DiscoverMap';

// react-native-maps and expo-location are mocked in jest.setup.js.
const requestPermission = jest.mocked(Location.requestForegroundPermissionsAsync);

describe('DiscoverMap', () => {
  it('shows a dashed 0.5 mile circle around your position once location is granted', async () => {
    await render(<DiscoverMap />);

    const circle = await screen.findByTestId('map-circle');
    expect(circle.props.center).toEqual({ latitude: 47.6553, longitude: -122.3035 });
    expect(circle.props.radius).toBeCloseTo(804.67);
    expect(circle.props.strokeColor).toBe(colors.maroon);
    expect(circle.props.lineDashPattern).toEqual([6, 6]);
  });

  it('explains why when location access is denied', async () => {
    requestPermission.mockResolvedValueOnce({ status: 'denied' } as Location.LocationPermissionResponse);
    await render(<DiscoverMap />);

    expect(await screen.findByText("Location access is needed to show what's near you.")).toBeOnTheScreen();
    expect(screen.queryByTestId('map-view')).toBeNull();
  });
});
