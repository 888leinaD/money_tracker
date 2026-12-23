/**
 * Reads a receipt photo on the phone: first its QR code, then its printed text.
 *
 * 1. A Slovak eKasa code is looked up at the Financial Administration, if the user allows it.
 *    That gives the whole receipt, every item included. Only the receipt id is sent.
 * 2. Otherwise ML Kit reads the text and Bloceq picks out the total, the date and the shop.
 *    The printed text also holds the eKasa id, so a QR code that couldn't be read still gets looked up.
 */

import { scanFromURLAsync } from 'expo-camera';
import { Alert } from 'react-native';
import { create } from 'zustand';

import { ekasaId, lookUpReceipt, parseOfflineCode, type ReceiptData } from './ekasa';
import { t } from './i18n';
import { parseReceiptText } from './receipt-text';
import { useSettings } from './settings';

export type Reading = { status: 'reading' } | { status: 'done'; receipt: ReceiptData | null };

/** Receipts being read, by id. The camera button starts one and the add screen shows how it went. */
export const useReadings = create<Record<string, Reading>>(() => ({}));

let lastId = 0;

/** Starts reading in the background and returns the id to follow it with. */
export function startReading(pages: string[]): string {
  const id = String(++lastId);
  useReadings.setState({ [id]: { status: 'reading' } });
  void readReceipt(pages)
    .catch(() => null)
    .then((receipt) => useReadings.setState({ [id]: { status: 'done', receipt } }));
  return id;
}

export function forgetReading(id: string) {
  useReadings.setState((all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== id)), true);
}

/** Null when nothing useful was found. */
export async function readReceipt(pages: string[]): Promise<ReceiptData | null> {
  const codes = await scanCodes(pages);
  const offline = firstOf(codes, parseOfflineCode);
  let id = firstOf(codes, ekasaId);
  let text: Awaited<ReturnType<typeof readText>> | undefined;
  if (!id && !offline) {
    text = await readText(pages);
    id = text?.ekasaId ?? null;
  }
  if (id && (await mayLookUp())) {
    const found = await lookUpReceipt(id);
    if (found) return found;
  }
  text ??= await readText(pages);
  const fromText: ReceiptData | null = text && {
    totalCents: text.totalCents,
    issuedAt: text.issuedAt,
    shop: text.shop,
    source: 'photo',
  };
  // An offline code is exact about the total and the time. The text can still add the shop.
  if (offline) return { ...fromText, ...offline, shop: fromText?.shop };
  return fromText && (fromText.totalCents !== undefined || fromText.shop) ? fromText : null;
}

function firstOf<T>(codes: string[], read: (code: string) => T | null): T | null {
  for (const code of codes) {
    const found = read(code);
    if (found) return found;
  }
  return null;
}

async function scanCodes(pages: string[]): Promise<string[]> {
  const codes: string[] = [];
  for (const page of pages) {
    const found = await scanFromURLAsync(page, ['qr']).catch(() => []);
    codes.push(...found.map((code) => code.data));
  }
  return codes;
}

/** ML Kit text recognition. Null on phones without it, and in Expo Go, which doesn't include it. */
async function readText(pages: string[]) {
  try {
    const { extractTextFromImage, isSupported } = await import('expo-text-extractor');
    if (!isSupported) return null;
    const blocks: string[] = [];
    for (const page of pages) blocks.push(...(await extractTextFromImage(page)));
    return blocks.length > 0 ? parseReceiptText(blocks) : null;
  } catch {
    return null;
  }
}

/** Asks the first time, and remembers the answer. It can be changed in Profile. */
async function mayLookUp(): Promise<boolean> {
  const { receiptLookup, setReceiptLookup } = useSettings.getState();
  if (receiptLookup !== null) return receiptLookup;
  return new Promise((resolve) => {
    const answer = (allowed: boolean) => {
      setReceiptLookup(allowed);
      resolve(allowed);
    };
    Alert.alert(
      t('Look up this receipt?'),
      t(
        'It has a Slovak eKasa code. Bloceq can get the shop, the total and every item from the Financial Administration (Finančná správa). Only the receipt code is sent, never the photo. You can change this in Profile.'
      ),
      [
        { text: t('No'), style: 'cancel', onPress: () => answer(false) },
        { text: t('Look it up'), onPress: () => answer(true) },
      ],
      // Closed without an answer: not this time, and ask again next time.
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}
