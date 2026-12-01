import { act, render, screen } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { Text } from 'react-native';

import type { Coords } from '@/lib/activeHunt';

import { AREA_UPDATE_METERS, distanceMeters, FALLBACK_AREA, formatAreaLabel, LOCATION_OFF, useAreaLabel } from './areaLabel';

const udistrict: Coords = { latitude: 47.6553, longitude: -122.3035 };
// About 111m north per 0.001° of latitude.
const north = (meters: number): Coords => ({ ...udistrict, latitude: udistrict.latitude + meters / 111_195 });

describe('formatAreaLabel', () => {
  it('shows the district (neighbourhood) and city', () => {
    expect(formatAreaLabel({ district: 'University District', city: 'Seattle' })).toBe('University District, Seattle');
  });

  it('falls back to the city', () => {
    expect(formatAreaLabel({ district: null, city: 'Seattle' })).toBe('Seattle');
    expect(formatAreaLabel({ district: '  ', city: 'Seattle' })).toBe('Seattle');
  });

  it("doesn't repeat a district that is the city", () => {
    expect(formatAreaLabel({ district: 'seattle', city: 'Seattle' })).toBe('Seattle');
  });

  it('uses the district alone when there is no city', () => {
    expect(formatAreaLabel({ district: 'Fremont', city: null })).toBe('Fremont');
  });

  it('falls back to "Your location"', () => {
    expect(formatAreaLabel({ district: null, city: null })).toBe(FALLBACK_AREA);
    expect(formatAreaLabel(undefined)).toBe(FALLBACK_AREA);
  });
});

describe('distanceMeters', () => {
  it('is zero for the same point and about right for a short hop', () => {
    expect(distanceMeters(udistrict, udistrict)).toBe(0);
    expect(distanceMeters(udistrict, north(250))).toBeCloseTo(250, -1);
  });
});

function Probe({ coords, denied = false }: { coords: Coords | null; denied?: boolean }) {
  const label = useAreaLabel(coords, denied);
  return <Text testID="label">{label ?? 'loading'}</Text>;
}

// The position callback the hook registered with watchPositionAsync.
function moveTo(coords: Coords) {
  const callback = jest.mocked(Location.watchPositionAsync).mock.lastCall?.[1];
  return act(async () => callback?.({ coords, timestamp: 0 } as Location.LocationObject));
}

describe('useAreaLabel', () => {
  beforeEach(() => {
    jest.mocked(Location.reverseGeocodeAsync).mockClear();
    jest.mocked(Location.watchPositionAsync).mockClear();
    jest.mocked(Location.requestForegroundPermissionsAsync).mockClear();
  });

  it('is loading until a position arrives, then labels it without asking for location again', async () => {
    const result = await render(<Probe coords={null} />);
    expect(screen.getByTestId('label')).toHaveTextContent('loading');

    await act(async () => result.rerender(<Probe coords={udistrict} />));
    expect(screen.getByTestId('label')).toHaveTextContent('University District, Seattle');
    expect(Location.reverseGeocodeAsync).toHaveBeenCalledWith(udistrict);
    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
    expect(Location.watchPositionAsync).toHaveBeenCalledWith(
      expect.objectContaining({ distanceInterval: AREA_UPDATE_METERS }),
      expect.any(Function),
    );
  });

  it(`re-labels only after moving more than ${AREA_UPDATE_METERS}m`, async () => {
    await act(async () => render(<Probe coords={udistrict} />));
    expect(Location.reverseGeocodeAsync).toHaveBeenCalledTimes(1);

    await moveTo(north(150));
    expect(Location.reverseGeocodeAsync).toHaveBeenCalledTimes(1);

    jest.mocked(Location.reverseGeocodeAsync).mockResolvedValueOnce([{ district: 'Ravenna', city: 'Seattle' } as Location.LocationGeocodedAddress]);
    await moveTo(north(400));
    expect(Location.reverseGeocodeAsync).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId('label')).toHaveTextContent('Ravenna, Seattle');
  });

  it('falls back to "Your location" when the lookup fails', async () => {
    jest.mocked(Location.reverseGeocodeAsync).mockRejectedValueOnce(new Error('offline'));
    await act(async () => render(<Probe coords={udistrict} />));
    expect(screen.getByTestId('label')).toHaveTextContent(FALLBACK_AREA);
  });

  it('says "Location off" when access is denied, and looks nothing up', async () => {
    await act(async () => render(<Probe coords={null} denied />));
    expect(screen.getByTestId('label')).toHaveTextContent(LOCATION_OFF);
    expect(Location.reverseGeocodeAsync).not.toHaveBeenCalled();
    expect(Location.watchPositionAsync).not.toHaveBeenCalled();
  });

  it('keeps the first label if watching for movement throws', async () => {
    jest.mocked(Location.watchPositionAsync).mockImplementationOnce(() => {
      throw new Error('not available');
    });
    await act(async () => render(<Probe coords={udistrict} />));
    expect(screen.getByTestId('label')).toHaveTextContent('University District, Seattle');
  });

  it('stops watching on unmount', async () => {
    const remove = jest.fn();
    jest.mocked(Location.watchPositionAsync).mockResolvedValueOnce({ remove });
    const result = await act(async () => render(<Probe coords={udistrict} />));
    await act(async () => result.unmount());
    expect(remove).toHaveBeenCalled();
  });
});
