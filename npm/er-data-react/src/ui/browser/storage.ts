// What a view remembers in the browser. Storage can be missing (private mode, a full quota);
// everything kept here is a convenience, so a read that fails is nothing remembered and a write
// that fails is dropped.

export function loadString(key: string): string | null {
  try {
    return globalThis.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function saveString(key: string, value: string): void {
  try {
    globalThis.localStorage.setItem(key, value);
  } catch {
    // Not remembered: a convenience only.
  }
}
