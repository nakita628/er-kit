// The addon against the fixtures, and the PNG only it makes.
import { describe, expect, test } from "vite-plus/test";

import * as core from "../index.js";
import { firstDrawn, holdsToTheFixtures } from "./parity.mjs";

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

holdsToTheFixtures(core);

describe("png", () => {
  const drawn = firstDrawn();

  test("renderPng makes a PNG at twice the drawing's size", () => {
    const png = core.renderPng(drawn.schema);
    expect(png.subarray(0, 8)).toStrictEqual(PNG_SIGNATURE);
    const width = /width="(\d+)"/u.exec(drawn.svgLight)?.[1];
    expect(png.readUInt32BE(16)).toBe(Number(width) * 2);
  });

  test("svgToPng rasterises a document at the scale it is given", () => {
    const png = core.svgToPng(core.withRasterFonts(drawn.svgLight), 1);
    expect(png.subarray(0, 8)).toStrictEqual(PNG_SIGNATURE);
    expect(png.readUInt32BE(16)).toBe(Number(/width="(\d+)"/u.exec(drawn.svgLight)?.[1]));
  });

  test("svgToPng refuses what is not SVG", () => {
    expect(() => core.svgToPng("not a drawing")).toThrow(/could not be read/u);
  });
});
