import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/PressableScale';
import { ApiError, submitSpot } from '@/lib/api';
import { handleUnauthorized } from '@/lib/authRedirect';
import { getSession } from '@/lib/session';
import { clampSpotTitle, isValidSpotTitle, SPOT_TITLE_MAX, spotTitleLength } from '@/lib/spotTitle';
import { refreshProfile } from '@/lib/useProfile';
import { colors, fontSizes, fontWeights, radii, spacing, tabBar } from '@/constants/theme';

// While the keyboard is up it covers the floating tab bar, so the sheet doesn't need
// to reserve space for it. iOS has "will" events (smoother); Android only "did".
function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, () => setVisible(true));
    const hide = Keyboard.addListener(hideEvent, () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

type Coordinates = {
  latitude: number;
  longitude: number;
};

export default function PostScreen() {
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraView>(null);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [posted, setPosted] = useState(false);
  const [title, setTitle] = useState('');
  const keyboardVisible = useKeyboardVisible();
  const titleValid = isValidSpotTitle(title);

  const handleCameraPermission = async () => {
    try {
      if (cameraPermission != null && !cameraPermission.canAskAgain) {
        await Linking.openSettings();
      } else {
        await requestCameraPermission();
      }
    } catch {
      setError('Could not open camera settings.');
    }
  };

  const handleCapture = async () => {
    if (!cameraPermission?.granted) {
      await handleCameraPermission();
      return;
    }

    const camera = cameraRef.current;
    if (!camera || !cameraReady) {
      setError('The camera is still starting. Please try again.');
      return;
    }

    setCapturing(true);
    setError(null);
    setPosted(false);

    try {
      const locationPermission = await Location.requestForegroundPermissionsAsync();
      if (locationPermission.status !== 'granted') {
        throw new Error(
          locationPermission.canAskAgain
            ? 'Allow location access to tag this photo.'
            : 'Enable location access in Settings to tag this photo.',
        );
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const nextCoordinates = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      const picture = await camera.takePictureAsync({
        quality: 0.9,
        exif: true,
        additionalExif: {
          GPSLatitude: nextCoordinates.latitude,
          GPSLongitude: nextCoordinates.longitude,
        },
      });

      setCoordinates(nextCoordinates);
      setCapturedPhoto(picture.uri);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not capture this photo.');
    } finally {
      setCapturing(false);
    }
  };

  const handleRetake = () => {
    setCapturedPhoto(null);
    setCoordinates(null);
    setCameraReady(false);
    setError(null);
    setPosted(false);
  };

  const handleSubmit = async () => {
    if (!capturedPhoto) {
      setError('Capture a photo before posting.');
      return;
    }

    if (!isValidSpotTitle(title)) {
      setError('Name this spot before posting.');
      return;
    }

    const session = getSession();
    if (!session) {
      setError('Sign in again to post a spot.');
      return;
    }

    Keyboard.dismiss();
    setSubmitting(true);
    setError(null);
    try {
      await submitSpot(session, capturedPhoto, title.trim());
      // So Your Spots on the Me tab includes the new spot.
      refreshProfile();
      setCapturedPhoto(null);
      setCoordinates(null);
      setCameraReady(false);
      setTitle('');
      setPosted(true);
    } catch (caught) {
      if (handleUnauthorized(caught)) {
        return;
      }
      setError(caught instanceof ApiError ? caught.message : 'Could not post this spot. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const statusMessage = error
    ?? (posted
      ? 'Your spot was posted.'
      : capturedPhoto
        ? titleValid
          ? 'Ready to share this spot with explorers.'
          : 'Give your spot a name to post it.'
        : 'Capture a photo to continue.');

  const postDisabled = !capturedPhoto || !titleValid || submitting || capturing;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.screen}>
      {/* Tapping anywhere outside the input closes the keyboard. Buttons inside still get their taps. */}
      <Pressable accessible={false} onPress={Keyboard.dismiss} style={styles.screen}>
        <View style={[styles.cameraArea, { paddingTop: insets.top + spacing.sm }]}>
          <View style={styles.header}>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel="Close camera"
              onPress={() => router.replace('/(tabs)')}
              style={styles.closeButton}>
              <Text style={styles.closeLabel}>×</Text>
            </PressableScale>
            <Text style={styles.headerTitle}>New spot</Text>
          </View>

          <View style={styles.locationPill}>
            <Text style={styles.locationLabel}>
              {coordinates
                ? `Location · ${coordinates.latitude.toFixed(3)}, ${coordinates.longitude.toFixed(3)}`
                : 'Location added when you capture'}
            </Text>
          </View>

          <View style={styles.viewfinder}>
            {capturedPhoto ? (
              <Image source={{ uri: capturedPhoto }} style={styles.preview} resizeMode="cover" />
            ) : cameraPermission?.granted ? (
              <CameraView
                ref={cameraRef}
                style={StyleSheet.absoluteFill}
                facing="back"
                onCameraReady={() => setCameraReady(true)}
              />
            ) : (
              <View style={styles.permissionPrompt}>
                <Text style={styles.promptText}>Camera access is needed to photograph a spot.</Text>
                <PressableScale
                  accessibilityRole="button"
                  haptic="impact"
                  onPress={() => void handleCameraPermission()}
                  style={styles.permissionButton}>
                  <Text style={styles.permissionButtonLabel}>Enable camera</Text>
                </PressableScale>
              </View>
            )}
          </View>

          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Capture spot photo"
            haptic="impact"
            accessibilityState={{ disabled: !cameraPermission?.granted || !cameraReady || capturing }}
            disabled={!cameraPermission?.granted || !cameraReady || capturing}
            onPress={() => void handleCapture()}
            style={({ pressed }) => [
              styles.shutter,
              pressed && styles.pressed,
              (!cameraPermission?.granted || !cameraReady || capturing) && styles.disabled,
            ]}>
            <View style={styles.shutterInner} />
          </PressableScale>
        </View>

        <View
          style={[
            styles.bottomSheet,
            {
              paddingBottom: keyboardVisible
                ? spacing.md
                : insets.bottom + tabBar.height + tabBar.inset + spacing.sm,
            },
          ]}>
          <Text style={styles.sheetTitle}>Post this spot?</Text>
          <Text accessibilityLiveRegion="polite" style={[styles.helper, error != null && styles.error]}>
            {statusMessage}
          </Text>
          {capturedPhoto != null && (
            <View style={styles.titleField}>
              <Text style={styles.titleLabel}>Name this spot</Text>
              <TextInput
                accessibilityLabel="Name this spot"
                testID="spot-title-input"
                value={title}
                // Clamp by code points to match Postgres; maxLength would count UTF-16 units.
                onChangeText={(text) => setTitle(clampSpotTitle(text))}
                placeholder="e.g. Hidden bench by Drumheller"
                placeholderTextColor={colors.muted}
                returnKeyType="done"
                onSubmitEditing={Keyboard.dismiss}
                autoCapitalize="sentences"
                editable={!submitting}
                style={styles.titleInput}
              />
              <Text testID="spot-title-count" style={styles.titleCount}>
                {spotTitleLength(title)}/{SPOT_TITLE_MAX}
              </Text>
            </View>
          )}
          <View style={styles.actions}>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel="Retake photo"
              disabled={!capturedPhoto || submitting || capturing}
              onPress={handleRetake}
              style={({ pressed }) => [
                styles.actionButton,
                styles.secondaryButton,
                pressed && styles.pressed,
                (!capturedPhoto || submitting || capturing) && styles.disabled,
              ]}>
              <Text style={styles.secondaryLabel}>Retake</Text>
            </PressableScale>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel="Post spot"
              haptic="impact"
              accessibilityState={{ disabled: postDisabled }}
              disabled={postDisabled}
              onPress={() => void handleSubmit()}
              style={({ pressed }) => [
                styles.actionButton,
                styles.primaryButton,
                pressed && styles.pressed,
                postDisabled && styles.disabled,
              ]}>
              <Text style={styles.primaryLabel}>{submitting ? 'Posting…' : 'Post spot'}</Text>
            </PressableScale>
          </View>
        </View>
      </Pressable>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.maroonDark,
  },
  cameraArea: {
    flex: 1,
    position: 'relative',
  },
  header: {
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    left: spacing.lg,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeLabel: {
    color: colors.white,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '300',
  },
  headerTitle: {
    color: colors.white,
    fontSize: fontSizes.section,
    fontWeight: fontWeights.semibold,
  },
  locationPill: {
    alignSelf: 'center',
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.white,
  },
  locationLabel: {
    color: colors.maroonDark,
    fontSize: fontSizes.small,
    fontWeight: fontWeights.medium,
  },
  viewfinder: {
    flex: 1,
    marginHorizontal: 40,
    marginTop: spacing.lg,
    marginBottom: 44,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#B8A6A7',
    borderRadius: radii.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  preview: {
    ...StyleSheet.absoluteFill,
  },
  permissionPrompt: {
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
  },
  promptText: {
    color: colors.white,
    fontSize: fontSizes.body,
    textAlign: 'center',
  },
  permissionButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  permissionButtonLabel: {
    color: colors.maroonDark,
    fontSize: fontSizes.small,
    fontWeight: fontWeights.semibold,
  },
  shutter: {
    position: 'absolute',
    zIndex: 1,
    bottom: -38,
    alignSelf: 'center',
    width: 78,
    height: 78,
    borderRadius: radii.pill,
    borderWidth: 5,
    borderColor: '#A99FA0',
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 58,
    height: 58,
    borderRadius: radii.pill,
    backgroundColor: colors.white,
  },
  // Sized by its content (it grows when the title field appears); the camera area takes the rest.
  bottomSheet: {
    minHeight: 240,
    paddingTop: 32,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.white,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
  },
  sheetTitle: {
    color: colors.maroonDark,
    fontSize: fontSizes.section,
    fontWeight: fontWeights.bold,
  },
  helper: {
    marginTop: spacing.sm,
    color: colors.muted,
    fontSize: fontSizes.small,
    minHeight: 18,
  },
  error: {
    color: colors.maroon,
  },
  titleField: {
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  titleLabel: {
    color: colors.maroonDark,
    fontSize: fontSizes.small,
    fontWeight: fontWeights.semibold,
  },
  // System font (no fontFamily), per the design system.
  titleInput: {
    height: 48,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    backgroundColor: colors.cream,
    color: colors.maroonDark,
    fontSize: fontSizes.message,
  },
  titleCount: {
    alignSelf: 'flex-end',
    color: colors.muted,
    fontSize: fontSizes.meta,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  actionButton: {
    flex: 1,
    height: 48,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButton: {
    backgroundColor: colors.maroon,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.cream,
  },
  primaryLabel: {
    color: colors.white,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.semibold,
  },
  secondaryLabel: {
    color: colors.maroon,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.semibold,
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.45,
  },
});
