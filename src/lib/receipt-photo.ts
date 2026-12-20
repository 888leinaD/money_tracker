import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Album, Asset, requestPermissionsAsync } from 'expo-media-library';

/** The album on the phone that receipt photos are saved in. */
export const ALBUM = 'money_tracker';

/** `id` is the photo's id in the gallery. It is null when the photo could only be kept inside the app. */
export type Photo = { id: string | null; uri: string };

export type PhotoResult =
  { status: 'saved'; photo: Photo; inGallery: boolean } | { status: 'canceled' } | { status: 'no-camera' };

/** Opens the camera and saves the photo in the money_tracker album. */
export async function takeReceiptPhoto(): Promise<PhotoResult> {
  const camera = await ImagePicker.requestCameraPermissionsAsync();
  if (!camera.granted) return { status: 'no-camera' };
  const result = await ImagePicker.launchCameraAsync({ quality: 0.8 });
  if (result.canceled) return { status: 'canceled' };
  const taken = result.assets[0].uri;
  try {
    return { status: 'saved', photo: await saveToAlbum(taken), inGallery: true };
  } catch {
    // No gallery access, for example in Expo Go: the photo is kept in the app's own storage instead.
    return { status: 'saved', photo: await keepInApp(taken), inGallery: false };
  }
}

async function saveToAlbum(uri: string): Promise<Photo> {
  const permission = await requestPermissionsAsync(true, ['photo']);
  if (!permission.granted) throw new Error('No gallery access');
  const album = await Album.get(ALBUM);
  if (album) {
    const asset = await Asset.create(uri, album);
    return { id: asset.id, uri: await asset.getUri() };
  }
  // The first photo creates the album. Android moves the photo into it, which can give it a new id.
  const asset = await Asset.create(uri);
  const name = await asset.getFilename();
  const created = await Album.create(ALBUM, [asset]);
  const inAlbum = await created.getAssets();
  const names = await Promise.all(inAlbum.map((each) => each.getFilename()));
  const moved = inAlbum[names.indexOf(name)] ?? inAlbum[inAlbum.length - 1] ?? asset;
  return { id: moved.id, uri: await moved.getUri() };
}

async function keepInApp(uri: string): Promise<Photo> {
  const folder = new Directory(Paths.document, 'receipts');
  folder.create({ idempotent: true, intermediates: true });
  const copy = new File(folder, `receipt-${Date.now()}.jpg`);
  await new File(uri).copy(copy);
  return { id: null, uri: copy.uri };
}
