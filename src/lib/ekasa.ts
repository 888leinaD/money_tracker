/**
 * Slovak receipts from an eKasa register carry a QR code. Online receipts hold the receipt id
 * ("O-" and 32 hex digits), which the Financial Administration's public "Over doklad" service
 * turns into the whole receipt: shop, date, total and every item. Receipts printed while the
 * register was offline hold the date, time and total in the code itself.
 *
 * Only the receipt id is sent, never the photo. The service is not officially documented, so
 * everything here fails quietly and Bloceq falls back to reading the photo.
 */

import { fold } from './text';

const LOOKUP_URL = 'https://ekasa.financnasprava.sk/mdu/api/v1/opd/receipt/find';
const TIMEOUT_MS = 10_000;

export type ReceiptItem = { name: string; cents: number };

/** What Bloceq learned from a receipt. Anything it couldn't find is left out. */
export type ReceiptData = {
  totalCents?: number;
  issuedAt?: Date;
  shop?: string;
  items?: ReceiptItem[];
  /** Where it came from, to tell the user how sure it is. */
  source: 'ekasa' | 'ekasa-offline' | 'photo';
};

const ONLINE_ID = /[O0]-([0-9A-F]{32})(?![0-9A-F])/i;

/** The receipt id from a QR code or from text read off the receipt. OCR often reads the O as a zero. */
export function ekasaId(text: string): string | null {
  for (const line of text.split('\n')) {
    const match = ONLINE_ID.exec(line.replace(/\s+/g, ''));
    if (match) return `O-${match[1].toUpperCase()}`;
  }
  return null;
}

/** "OKP:cash register:YYMMDDHHmmss:number:total", printed while the register was offline. */
export function parseOfflineCode(text: string): ReceiptData | null {
  const parts = text.trim().split(':');
  if (parts.length !== 5) return null;
  const [, register, stamp, , total] = parts;
  if (!/^\d{17}$/.test(register) || !/^\d{12}$/.test(stamp) || !/^-?\d+(\.\d{1,2})?$/.test(total)) return null;
  const n = (from: number) => Number(stamp.slice(from, from + 2));
  const issuedAt = new Date(2000 + n(0), n(2) - 1, n(4), n(6), n(8), n(10));
  if (Number.isNaN(issuedAt.getTime())) return null;
  return { totalCents: Math.round(Number(total) * 100), issuedAt, source: 'ekasa-offline' };
}

/** "30.08.2025 20:02:32" */
function parseIssueDate(text: unknown) {
  const match = typeof text === 'string' ? /^(\d{2})\.(\d{2})\.(\d{4}) (\d{2}):(\d{2}):(\d{2})$/.exec(text) : null;
  if (!match) return undefined;
  const [, day, month, year, hours, minutes, seconds] = match.map(Number);
  return new Date(year, month - 1, day, hours, minutes, seconds);
}

/** Legal forms and country words that don't help recognise a shop: "TESCO STORES SR, a.s." is Tesco. */
const LEGAL =
  /,?\s*(?:\b(?:a\.\s?s|s\.\s?r\.\s?o|spol\.\s*s\s*r\.\s?o|v\.\s?o\.\s?s|k\.\s?s|s\.\s?e)\.?|\b(?:družstvo|SE|SR|Slovakia|Slovensko|Slovenská republika|stores|group|holding)\b)(?=$|[\s,.])/gi;

/** Big chains, so a long company name becomes the name people use. */
export const CHAINS = [
  'Tesco',
  'Lidl',
  'Kaufland',
  'Billa',
  'Coop Jednota',
  'Fresh',
  'Terno',
  'Yeme',
  'Kraj',
  'Metro',
  'Albert',
  'Penny',
  'Globus',
  'Biedronka',
  'Żabka',
  'Rewe',
  'Aldi',
  'Edeka',
  'Netto',
  'Rossmann',
  'dm drogerie',
  'Teta',
  'Dr.Max',
  'Benu',
  'Shell',
  'OMV',
  'Slovnaft',
  'IKEA',
  'Hornbach',
  'Decathlon',
  'Pepco',
  'Action',
  'Alza',
  'McDonald',
  'KFC',
  'Starbucks',
  'Burger King',
];

/** Turns a registered company name into a short shop name. */
export function shopName(company: string) {
  const folded = company.toLowerCase();
  const chain = CHAINS.find((name) => folded.includes(name.toLowerCase()));
  if (chain) return chain === 'dm drogerie' ? 'dm' : chain;
  const short =
    company
      .replace(LEGAL, '')
      .replace(/[,\s]+$/, '')
      .trim() || company.trim();
  // "FRESH MARKET" reads better as "Fresh Market".
  return short === short.toUpperCase()
    ? short.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, gap: string, letter: string) => gap + letter.toUpperCase())
    : short;
}

type Raw = { name?: unknown; price?: unknown; itemType?: unknown };

const words = (name: string) =>
  new Set(
    fold(name)
      .split(/[^\p{L}\p{N}]+/u)
      .filter((word) => word.length >= 3)
  );

/**
 * Lines as the register printed them. Discounts and returns come as negative lines, often further
 * down, so each is taken off the item whose name it shares most words with: "CC Kozel 10ř 0,5l pl −0.25"
 * belongs to "Kozel 10ř 0,5l pl VO 0.79", which becomes 0.54. Without a match, the line before it.
 */
export function toItems(raw: Raw[]): ReceiptItem[] {
  const items: ReceiptItem[] = [];
  for (const line of raw) {
    const name = typeof line.name === 'string' ? line.name.trim().replace(/\s+/g, ' ') : '';
    const cents = typeof line.price === 'number' ? Math.round(line.price * 100) : NaN;
    if (!name || !Number.isFinite(cents) || cents === 0) continue;
    if (cents > 0) {
      items.push({ name, cents });
      continue;
    }
    if (items.length === 0) continue;
    const own = words(name);
    let best = items.length - 1;
    let bestShared = 0;
    items.forEach((item, index) => {
      const shared = [...words(item.name)].filter((word) => own.has(word)).length;
      if (shared > bestShared || (shared === bestShared && shared > 0 && index > best)) {
        best = index;
        bestShared = shared;
      }
    });
    items[best].cents = Math.max(0, items[best].cents + cents);
  }
  return items.filter((item) => item.cents > 0);
}

/** Asks the Financial Administration for the receipt. Null when it isn't found or can't be reached. */
export async function lookUpReceipt(id: string): Promise<ReceiptData | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(LOOKUP_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ receiptId: id }),
      signal: controller.signal,
    });
    if (!response.ok) return null;
    return parseLookup(await response.json());
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** The service's answer, checked field by field: it is not documented, so nothing is taken for granted. */
export function parseLookup(body: unknown): ReceiptData | null {
  const receipt = (body as { receipt?: Record<string, unknown> | null } | null)?.receipt;
  if (!receipt || typeof receipt !== 'object') return null;
  const total = typeof receipt.totalPrice === 'number' ? Math.round(receipt.totalPrice * 100) : undefined;
  const unit = receipt.unit as { name?: unknown } | undefined;
  const organization = receipt.organization as { name?: unknown } | undefined;
  const company =
    typeof unit?.name === 'string' && unit.name.trim()
      ? unit.name
      : typeof organization?.name === 'string'
        ? organization.name
        : undefined;
  const items = Array.isArray(receipt.items) ? toItems(receipt.items as Raw[]) : [];
  return {
    totalCents: total,
    issuedAt: parseIssueDate(receipt.issueDate),
    shop: company ? shopName(company) : undefined,
    items,
    source: 'ekasa',
  };
}
