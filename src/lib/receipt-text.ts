import { CHAINS, ekasaId, shopName, type ReceiptData } from './ekasa';
import { fold } from './text';

/** Words before the amount to pay. These are never used for subtotals or tax lines. */
const STRONG =
  /(na\s*[uú]hradu|k\s*[uú]hrad[eě]|k\s*zaplacen[ií]|zu\s*zahlen|do\s*zap[lł]aty|suma\s*pln|celkem\s*k|total)/i;
/** Weaker: "SPOLU" also starts the VAT table on Slovak receipts, so these come last. */
const WEAK = /(spolu|celkom|celkem|suma|summe|gesamt|razem|betrag)/i;

/** An amount like 13,68 or 1 234.50, not part of a date (30.08.2025) or a time. */
const AMOUNT = /(^|[^\d.,:])(-?\d{1,3}(?:[ .]\d{3})*|-?\d+)[.,](\d{2})(?![.,]?\d)/g;
const DATE = /(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{2,4})(?:\D{1,3}(\d{1,2}):(\d{2})(?::(\d{2}))?)?/;

function amounts(line: string) {
  // Dates and times first, so "30.08.2025 20:02" doesn't give 30.08 or 20.02.
  const clean = line.replace(/\d{1,2}[.\-/]\d{1,2}[.\-/]\d{2,4}/g, ' ').replace(/\d{1,2}:\d{2}(:\d{2})?/g, ' ');
  return [...clean.matchAll(AMOUNT)].map((match) => {
    const whole = Number(match[2].replace(/[ .]/g, ''));
    const cents = Math.abs(whole) * 100 + Number(match[3]);
    return whole < 0 || match[2].startsWith('-') ? -cents : cents;
  });
}

function findTotal(lines: string[]) {
  const all = lines.flatMap(amounts).filter((cents) => cents > 0);
  if (all.length === 0) return undefined;
  for (const [index, line] of lines.entries()) {
    if (!STRONG.test(line)) continue;
    // On the same line, or the line after when the register prints it below.
    const here = amounts(line).filter((cents) => cents > 0);
    const next = amounts(lines[index + 1] ?? '').filter((cents) => cents > 0);
    const found = here.length > 0 ? here : next;
    if (found.length > 0) return Math.max(...found);
  }
  // The total is usually printed more than once: to pay, paid by card, on the card slip.
  const counts = new Map<number, number>();
  for (const cents of all) counts.set(cents, (counts.get(cents) ?? 0) + 1);
  const repeated = [...counts].filter(([, count]) => count >= 2).map(([cents]) => cents);
  if (repeated.length > 0) return Math.max(...repeated);
  const weak = lines
    .filter((line) => WEAK.test(line))
    .flatMap(amounts)
    .filter((cents) => cents > 0);
  return Math.max(...(weak.length > 0 ? weak : all));
}

function findDate(lines: string[]) {
  for (const line of lines) {
    const match = DATE.exec(line);
    if (!match) continue;
    const [, day, month, rawYear, hours, minutes, seconds] = match;
    const year = Number(rawYear) < 100 ? 2000 + Number(rawYear) : Number(rawYear);
    const date = new Date(
      year,
      Number(month) - 1,
      Number(day),
      Number(hours ?? 12),
      Number(minutes ?? 0),
      Number(seconds ?? 0)
    );
    // Rejects 31.02 and other misreadings, which Date would quietly roll over.
    if (date.getDate() !== Number(day) || date.getMonth() !== Number(month) - 1) continue;
    if (year < 2000 || date.getTime() > Date.now() + 86_400_000) continue;
    return date;
  }
  return undefined;
}

/** A known chain near the top, or else the first line there that reads like a name. */
function findShop(lines: string[]) {
  const header = lines.slice(0, 8);
  const text = fold(header.join(' '));
  const chain = CHAINS.find((name) =>
    new RegExp(`(^|[^\\p{L}])${fold(name).replace('.', '\\.')}($|[^\\p{L}])`, 'u').test(text)
  );
  if (chain) return shopName(chain);
  const name = header.find((line) => {
    const letters = line.replace(/[^\p{L}]/gu, '').length;
    return (
      letters >= 3 && letters >= line.replace(/\s/g, '').length / 2 && !/(i[cč]o|di[cč]|dph|nip|ust|tel)/i.test(line)
    );
  });
  return name ? shopName(name) : undefined;
}

/** Reads what it can from the text blocks found in a receipt photo. */
export function parseReceiptText(blocks: string[]): ReceiptData & { ekasaId: string | null } {
  const lines = blocks
    .flatMap((block) => block.split('\n'))
    .map((line) => line.trim())
    .filter(Boolean);
  return {
    ekasaId: ekasaId(lines.join('\n')),
    totalCents: findTotal(lines),
    issuedAt: findDate(lines),
    shop: findShop(lines),
    source: 'photo',
  };
}
