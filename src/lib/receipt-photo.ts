import { CameraView } from 'expo-camera';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Album, Asset, requestPermissionsAsync } from 'expo-media-library';

/** The album on the phone that receipt photos are saved in. */
export const ALBUM = 'Bloceq';

/** `id` is the photo's id in the gallery. It is null when the photo could only be kept inside the app. */
export type Photo = { id: string | null; uri: string };

/** `pages` are the files just taken, for reading the receipt. The first one is the photo that was saved. */
export type PhotoResult =
  | { status: 'saved'; photo: Photo; inGallery: boolean; pages: string[] }
  | { status: 'canceled' }
  | { status: 'no-camera' };

/** Takes a receipt photo and saves it in the Bloceq album. */
export async function takeReceiptPhoto(): Promise<PhotoResult> {
  let pages = await scanPages();
  if (pages === 'canceled') return { status: 'canceled' };
  if (!pages) {
    const camera = await ImagePicker.requestCameraPermissionsAsync();
    if (!camera.granted) return { status: 'no-camera' };
    const result = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (result.canceled) return { status: 'canceled' };
    pages = [result.assets[0].uri];
  }
  try {
    return { status: 'saved', photo: await saveToAlbum(pages[0]), inGallery: true, pages };
  } catch {
    // No gallery access, for example in Expo Go: the photo is kept in the app's own storage instead.
    return { status: 'saved', photo: await keepInApp(pages[0]), inGallery: false, pages };
  }
}

/**
 * Google's document scanner on Android, the system one on iPhone: it finds the edges of the
 * receipt, then crops and straightens it, which makes it much easier to read. It needs no camera
 * permission. Null when the phone doesn't have it, and Bloceq opens the plain camera instead.
 */
async function scanPages(): Promise<string[] | 'canceled' | null> {
  if (!CameraView.isDocumentScannerAvailable) return null;
  try {
    const result = await CameraView.scanDocumentAsync();
    return result && result.pages.length > 0 ? result.pages : 'canceled';
  } catch {
    return null;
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
