import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { fitWithin, MEDIA_LIMITS, PickedAsset } from './media';

export type PickOutcome = { assets: PickedAsset[]; error?: undefined } | { assets: []; error: string };

/**
 * Re-encodes a photo as a fresh JPEG. This shrinks it for slow networks and, just as
 * important, drops all EXIF metadata, including the GPS location of where it was taken.
 */
async function cleanPhoto(a: ImagePicker.ImagePickerAsset): Promise<PickedAsset> {
  const size = fitWithin(a.width, a.height);
  const actions = size.width !== a.width ? [{ resize: size }] : [];
  const out = await manipulateAsync(a.uri, actions, { compress: MEDIA_LIMITS.photoQuality, format: SaveFormat.JPEG });
  return { uri: out.uri, width: out.width, height: out.height, type: 'image', mimeType: 'image/jpeg' };
}

async function prepare(result: ImagePicker.ImagePickerResult): Promise<PickOutcome> {
  if (result.canceled) return { assets: [] };
  const assets: PickedAsset[] = [];
  for (const a of result.assets) {
    const video = a.type === 'video' || a.type === 'pairedVideo';
    if (video) {
      assets.push({ uri: a.uri, width: a.width, height: a.height, type: 'video', mimeType: a.mimeType, duration: a.duration, fileSize: a.fileSize });
    } else {
      try {
        assets.push(await cleanPhoto(a));
      } catch {
        return { assets: [], error: 'A photo could not be prepared. Try a different one.' };
      }
    }
  }
  return { assets };
}

/** Opens the phone's gallery. Android 13+ and iOS use the system picker, so no permission prompt is needed. */
export async function pickFromLibrary(remaining: number): Promise<PickOutcome> {
  if (remaining <= 0) return { assets: [], error: `A post can have up to ${MEDIA_LIMITS.maxItems} photos and videos.` };
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      orderedSelection: true,
      exif: false,
      quality: 1,
      videoMaxDuration: MEDIA_LIMITS.maxVideoSec,
    });
    return prepare(result);
  } catch {
    return { assets: [], error: 'Could not open your gallery.' };
  }
}

/** Opens the camera to take a photo or record a video. */
export async function captureWithCamera(kind: 'photo' | 'video'): Promise<PickOutcome> {
  try {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return { assets: [], error: 'Camera access is off. Turn it on for this app in your phone settings.' };
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: kind === 'video' ? ['videos'] : ['images'],
      exif: false,
      quality: 1,
      videoMaxDuration: MEDIA_LIMITS.maxVideoSec,
    });
    return prepare(result);
  } catch {
    return { assets: [], error: 'Could not open the camera.' };
  }
}
