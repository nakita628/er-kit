import { afterEach, beforeEach, describe, expect, test } from "vite-plus/test";

import { loadPositions, loadString, savePositions, saveString } from "./storage.js";

const store = new Map<string, string>();
const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");

describe("storage", () => {
  beforeEach(() => {
    store.clear();
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value);
        },
      },
    });
  });

  afterEach(() => {
    if (original === undefined) Reflect.deleteProperty(globalThis, "localStorage");
    else Object.defineProperty(globalThis, "localStorage", original);
  });

  test("remembers a string", () => {
    saveString("k", "v");
    expect([loadString("k"), loadString("missing")]).toStrictEqual(["v", null]);
  });

  test("keeps the positions that read, and drops only the ones that do not", () => {
    store.set("layout", JSON.stringify({ User: { x: 1, y: 2 }, Post: { x: "a" }, Tag: null }));
    expect(loadPositions("layout")).toStrictEqual({ User: { x: 1, y: 2 } });
    savePositions("layout", { A: { x: 3, y: 4 } });
    expect(loadPositions("layout")).toStrictEqual({ A: { x: 3, y: 4 } });
  });

  test("reads nothing from text that is not a layout", () => {
    store.set("bad", "[1, 2]");
    store.set("broken", "{");
    expect([loadPositions("bad"), loadPositions("broken"), loadPositions("none")]).toStrictEqual([
      {},
      {},
      {},
    ]);
  });

  test("goes without when the browser has no storage", () => {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new Error("denied");
      },
    });
    saveString("k", "v");
    expect(loadString("k")).toBeNull();
  });
});
