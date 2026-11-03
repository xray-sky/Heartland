import type { ImageSourcePropType } from 'react-native';

// Bundled images for the mock data, keyed by the mock photoUri.
const MOCK_PHOTOS: Record<string, ImageSourcePropType> = {
  'mock/hunt-bridge.jpg': require('../../assets/mock/hunt-bridge.jpg'),
  'mock/hunt-lighthouse.jpg': require('../../assets/mock/hunt-lighthouse.jpg'),
  'mock/hunt-lighthouse-park.png': require('../../assets/mock/hunt-lighthouse-park.png'),
  'mock/hunt-mural.png': require('../../assets/mock/hunt-mural.png'),
};

// The one place that turns a hunt's photoUri into an image source.
// When the server serves real URLs (S3), drop MOCK_PHOTOS and return { uri: photoUri }.
export function huntPhoto(photoUri: string): ImageSourcePropType {
  return MOCK_PHOTOS[photoUri] ?? { uri: photoUri };
}
