import type { ImageSourcePropType } from 'react-native';
import { API_BASE_URL } from '@/lib/api';

// Bundled images for the mock data, keyed by the mock photoUri.
const MOCK_PHOTOS: Record<string, ImageSourcePropType> = {
  'mock/hunt-bridge.jpg': require('../../assets/figma/home-down-under.png'),
  'mock/hunt-lighthouse.jpg': require('../../assets/mock/hunt-lighthouse.jpg'),
  'mock/hunt-lighthouse-park.png': require('../../assets/mock/hunt-lighthouse-park.png'),
  'mock/hunt-mural.png': require('../../assets/mock/hunt-mural.png'),
  'mock/hunt-shoreline.jpg': require('../../assets/mock/hunt-shoreline.jpg'),
};

// The one place that turns a hunt's photoUri into an image source.
// When the server serves real URLs (S3), drop MOCK_PHOTOS and return { uri: photoUri }.
export function huntPhoto(photoUri: string): ImageSourcePropType {
  if (MOCK_PHOTOS[photoUri]) {
    return MOCK_PHOTOS[photoUri];
  }

  const uri = photoUri.trim();
  if (/^(https?:\/\/|data:)/i.test(uri)) {
    return { uri };
  }

  const relativePath = uri.replace(/^\.?\/*/, '');
  return { uri: `${API_BASE_URL}/${relativePath}` };
}
