import { getVisibleHunts, huntDisplayName, mockNearbyResponse } from './mockHunts';

describe('getVisibleHunts', () => {
  it('drops hunts listed in completed', () => {
    const ids = getVisibleHunts(mockNearbyResponse).map((hunt) => hunt.id);

    expect(ids).toHaveLength(mockNearbyResponse.count - mockNearbyResponse.completed_count);
    for (const id of mockNearbyResponse.completed) {
      expect(ids).not.toContain(id);
    }
  });
});

describe('huntDisplayName', () => {
  it('falls back to "Untitled spot" for an empty name', () => {
    const hunt = { ...mockNearbyResponse.locations[0], name: '' };
    expect(huntDisplayName(hunt)).toBe('Untitled spot');
  });
});
