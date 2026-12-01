import { render, screen } from '@testing-library/react-native';
import * as Location from 'expo-location';

import { colors } from '@/constants/theme';

import { ActiveHuntMap } from './ActiveHuntMap';

const requestPermission = jest.mocked(Location.requestForegroundPermissionsAsync);

describe('ActiveHuntMap', () => {
  it('keeps the circle at the starting location and shows the current user location', async () => {
    await render(
      <ActiveHuntMap startingLocation={{ latitude: 47.66, longitude: -122.31 }} />,
    );

    const circle = await screen.findByTestId('map-circle');
    expect(circle.props.center).toEqual({ latitude: 47.66, longitude: -122.31 });
    expect(circle.props.center).not.toEqual({ latitude: 47.6553, longitude: -122.3035 });
    expect(circle.props.radius).toBeCloseTo(1609.34);
    expect(circle.props.strokeColor).toBe(colors.maroon);

    expect(screen.getByTestId('map-view').props.showsUserLocation).toBe(true);
    expect(screen.getByTestId('map-view').props.scrollEnabled).toBe(true);
    expect(screen.getByTestId('map-view').props.zoomEnabled).toBe(true);
    expect(screen.getByTestId('map-view').props.pitchEnabled).toBe(true);
    expect(screen.getByTestId('map-view').props.rotateEnabled).toBe(true);
    const region = screen.getByTestId('map-view').props.initialRegion;
    expect(region.latitude).toBe(47.66);
    expect(region.longitude).toBe(-122.31);
    expect(region.latitudeDelta).toBeCloseTo((1609.34 * 2.5) / 111320);
    expect(region.latitudeDelta).toBeGreaterThan((1609.34 * 2) / 111320);
  });

  it('explains why when location access is denied', async () => {
    requestPermission.mockResolvedValueOnce({ status: 'denied' } as Location.LocationPermissionResponse);
    await render(
      <ActiveHuntMap startingLocation={{ latitude: 47.66, longitude: -122.31 }} />,
    );

    expect(await screen.findByText('Location access is needed to show your position.')).toBeOnTheScreen();
    expect(screen.queryByTestId('map-view')).toBeNull();
  });

  it('explains when the starting location is not available', async () => {
    await render(<ActiveHuntMap startingLocation={null} />);

    expect(await screen.findByText("This hunt's starting location is unavailable.")).toBeOnTheScreen();
    expect(screen.queryByTestId('map-view')).toBeNull();
  });
});
