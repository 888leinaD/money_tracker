import { normalizeTag } from './text';

/** Quotes a cell only when it needs it, so the file stays readable in a text editor. */
const cell = (value: string) => (/[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

export const toCsv = (rows: string[][]) => rows.map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';

/** Reads CSV with quoted cells, commas or semicolons, and any line ending. Blank lines are skipped. */
export function parseCsv(text: string): string[][] {
  const body = text.replace(/^\uFEFF/, '');
  const firstLine = body.slice(0, body.search(/\r?\n|$/));
  // Spreadsheets in much of Europe save with semicolons.
  const separator = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;
  for (let i = 0; i < body.length; i++) {
    const char = body[i];
    if (quoted) {
      if (char === '"' && body[i + 1] === '"') {
        value += '"';
        i++;
      } else if (char === '"') quoted = false;
      else value += char;
    } else if (char === '"') quoted = true;
    else if (char === separator) {
      row.push(value);
      value = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && body[i + 1] === '\n') i++;
      row.push(value);
      if (row.some((each) => each.trim() !== '')) rows.push(row);
      row = [];
      value = '';
    } else value += char;
  }
  row.push(value);
  if (row.some((each) => each.trim() !== '')) rows.push(row);
  return rows;
}

export const CSV_COLUMNS = ['Date', 'Type', 'Amount', 'Category', 'Place', 'Note', 'Tags', 'Items'] as const;

export type CsvItem = { name: string; amountCents: number; category: string };

export type CsvTransaction = {
  occurredAt: Date;
  kind: 'expense' | 'income';
  /** Always positive. */
  amountCents: number;
  category: string;
  place: string | null;
  note: string | null;
  tags: string[];
  items: CsvItem[];
};

const pad = (n: number) => String(n).padStart(2, '0');
const centsText = (cents: number) => (cents / 100).toFixed(2);

/** Local time, "2026-12-20 14:05", which every spreadsheet understands. */
export const csvDate = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;

/** Items are one cell: "Beer=9.00@Alcohol | Chips=2.50@Food". */
const itemsText = (items: CsvItem[]) =>
  items
    .map((item) => `${item.name.replace(/[|=@]/g, ' ')}=${centsText(item.amountCents)}@${item.category}`)
    .join(' | ');

export function transactionsToCsv(items: CsvTransaction[]) {
  return toCsv([
    [...CSV_COLUMNS],
    ...items.map((t) => [
      csvDate(t.occurredAt),
      t.kind,
      centsText(t.amountCents),
      t.category,
      t.place ?? '',
      t.note ?? '',
      t.tags.join(' '),
      itemsText(t.items),
    ]),
  ]);
}

/** "12", "-12.50", "1,234.56", "1.234,56" and "12,5" are all read; returns signed cents. */
export function parseCsvAmount(input: string): number | null {
  let text = input.replace(/[^\d.,-]/g, '');
  const negative = text.startsWith('-') || /^\s*\(.*\)\s*$/.test(input);
  text = text.replace(/-/g, '');
  const lastComma = text.lastIndexOf(',');
  const lastDot = text.lastIndexOf('.');
  const decimal = lastComma > lastDot && text.length - lastComma <= 3 ? ',' : '.';
  const thousands = decimal === ',' ? '.' : ',';
  text = text.split(thousands).join('').replace(decimal, '.');
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const cents = Math.round(Number(text) * 100);
  return negative ? -cents : cents;
}

/** "2026-12-20", "2026-12-20 14:05", ISO, and "20.12.2026" or "20/12/2026" (day first). */
export function parseCsvDate(input: string): Date | null {
  const text = input.trim();
  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/.exec(text);
  if (match) {
    const [, y, m, d, h = '12', min = '0'] = match;
    return valid(new Date(+y, +m - 1, +d, +h, +min));
  }
  match = /^(\d{1,2})[./](\d{1,2})[./](\d{4})(?:\s+(\d{1,2}):(\d{2}))?/.exec(text);
  if (match) {
    const [, d, m, y, h = '12', min = '0'] = match;
    return valid(new Date(+y, +m - 1, +d, +h, +min));
  }
  return null;
}

const valid = (date: Date) => (Number.isNaN(date.getTime()) ? null : date);

function parseItems(text: string): CsvItem[] {
  if (!text.trim()) return [];
  return text.split('|').flatMap((part) => {
    const match = /^(.*)=([\d.,]+)@(.*)$/.exec(part.trim());
    const cents = match && parseCsvAmount(match[2]);
    return match && cents && cents > 0
      ? [{ name: match[1].trim(), amountCents: cents, category: match[3].trim() }]
      : [];
  });
}

export type ParsedImport = { rows: CsvTransaction[]; badLines: number[]; missingColumns: string[] };

/** Reads a file in the format `transactionsToCsv` writes. Column names may be in any order and case. */
export function parseTransactionsCsv(text: string): ParsedImport {
  const [header = [], ...lines] = parseCsv(text);
  const names = header.map((name) => name.trim().toLowerCase());
  const column = (name: string) => names.indexOf(name.toLowerCase());
  const missingColumns = ['Date', 'Amount', 'Category'].filter((name) => column(name) === -1);
  if (missingColumns.length > 0) return { rows: [], badLines: [], missingColumns };

  const rows: CsvTransaction[] = [];
  const badLines: number[] = [];
  const get = (line: string[], name: string) => (column(name) === -1 ? '' : (line[column(name)] ?? '').trim());

  lines.forEach((line, index) => {
    const occurredAt = parseCsvDate(get(line, 'Date'));
    const signed = parseCsvAmount(get(line, 'Amount'));
    const category = get(line, 'Category');
    if (!occurredAt || !signed || !category) {
      // +2: the header is line 1, and people count lines from 1.
      badLines.push(index + 2);
      return;
    }
    const type = get(line, 'Type').toLowerCase();
    // Without a known type, the sign decides: negative is spending, positive is income.
    const kind = type === 'income' || type === 'expense' ? type : signed < 0 ? 'expense' : 'income';
    rows.push({
      occurredAt,
      kind,
      amountCents: Math.abs(signed),
      category,
      place: get(line, 'Place') || null,
      note: get(line, 'Note') || null,
      tags: [
        ...new Set(
          get(line, 'Tags')
            .split(/[\s,;]+/)
            .map(normalizeTag)
            .filter(Boolean)
        ),
      ],
      items: parseItems(get(line, 'Items')),
    });
  });
  return { rows, badLines, missingColumns };
}
