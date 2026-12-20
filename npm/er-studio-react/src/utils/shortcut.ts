// The palette's chord, read and written. Pure.

/** How the platform writes the chord: `⌘K` on Apple's, `Ctrl K` elsewhere. Only the label differs. */
export function shortcutLabel(key: string, platform: string): string {
  return /mac|iphone|ipad/iu.test(platform) ? `⌘${key.toUpperCase()}` : `Ctrl ${key.toUpperCase()}`;
}

/**
 * Whether a key press is the chord: the key with Meta or Control, either on every platform, so a
 * Mac keyboard on Linux is not left out.
 */
export function isChord(
  event: { readonly key: string; readonly metaKey: boolean; readonly ctrlKey: boolean },
  key: string,
): boolean {
  return event.key.toLowerCase() === key.toLowerCase() && (event.metaKey || event.ctrlKey);
}
