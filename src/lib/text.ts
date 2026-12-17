/** For comparing and searching: ignores case and accents, so "caj" finds "Čaj". */
export const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

/** "#Summer Trip " becomes "summer-trip", so the same tag is never stored twice. */
export const normalizeTag = (input: string) =>
  input.trim().replace(/^#+/, '').trim().toLowerCase().replace(/\s+/g, '-');
