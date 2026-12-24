// Recipient name: reading it safely from the URL and building share links.
// The name is untrusted. It is only ever used via textContent or canvas text.

export const MAX_NAME = 24;

/** Splits into user-perceived characters, so emoji are never cut in half. */
function graphemes(text) {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    return [...new Intl.Segmenter('pl', { granularity: 'grapheme' }).segment(text)].map((s) => s.segment);
  }
  return Array.from(text);
}

export function cleanName(raw) {
  const text = String(raw ?? '')
    .normalize('NFC')
    // Control characters and bidi overrides could garble the surrounding text.
    .replace(/[\p{Cc}\u202A-\u202E\u2066-\u2069\u200E\u200F]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const parts = graphemes(text);
  // One "character" can hold many combining marks, so limit those as well.
  const kept = parts.filter((p) => p.length <= 16).slice(0, MAX_NAME).join('').trim();
  // Only invisible characters (zero-width spaces, lone accents) is no name at all
  return /[^\p{Default_Ignorable_Code_Point}\p{M}\p{C}\s]/u.test(kept) ? kept : '';
}

/** The recipient's name, or '' when the link has no usable one. */
export function nameFromUrl() {
  return cleanName(new URLSearchParams(location.search).get('dla'));
}

export function shareLink(name) {
  const url = new URL(location.pathname, location.href);
  const clean = cleanName(name);
  if (clean) url.searchParams.set('dla', clean);
  return url.href;
}
