// What the studio remembers in the browser: a pane's share, the theme, a diagram's layout. Storage
// can be missing (private mode, a full quota); everything kept here is a convenience, so a read
// that fails is nothing remembered and a write that fails is dropped.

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

/** Where each node of a diagram was left, by name. */
export type Positions = Readonly<Record<string, { readonly x: number; readonly y: number }>>;

function isPosition(value: unknown): value is { readonly x: number; readonly y: number } {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof Reflect.get(value, "x") === "number" &&
    typeof Reflect.get(value, "y") === "number"
  );
}

/** A remembered layout; an entry that does not read as a position is left out, not the whole layout. */
export function loadPositions(key: string): Positions {
  try {
    const parsed: unknown = JSON.parse(loadString(key) ?? "{}");
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed).flatMap(([name, position]: [string, unknown]) =>
        isPosition(position) ? [[name, { x: position.x, y: position.y }]] : [],
      ),
    );
  } catch {
    return {};
  }
}

export function savePositions(key: string, positions: Positions): void {
  saveString(key, JSON.stringify(positions));
}
