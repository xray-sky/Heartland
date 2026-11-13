// Spot titles are stored in Locations.name, a Postgres VARCHAR(32). Postgres counts
// characters as Unicode code points, so we do too: Array.from splits by code point.
// (String.length counts UTF-16 units, and grapheme clusters undercount ZWJ emoji
// like 👨‍👩‍👧, which are several code points.) A title over the limit makes the
// server's insert fail while /submit still replies 200, so this must be enforced here.
export const SPOT_TITLE_MAX = 32;

// For onChangeText: drops leading whitespace and cuts the text to SPOT_TITLE_MAX code points.
export function clampSpotTitle(text: string): string {
  return Array.from(text.trimStart()).slice(0, SPOT_TITLE_MAX).join('');
}

export function spotTitleLength(title: string): number {
  return Array.from(title.trim()).length;
}

// Required in the app even though the backend accepts an empty name.
export function isValidSpotTitle(title: string): boolean {
  const length = spotTitleLength(title);
  return length >= 1 && length <= SPOT_TITLE_MAX;
}
