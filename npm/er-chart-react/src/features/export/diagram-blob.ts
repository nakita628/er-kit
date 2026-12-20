// The diagram as a file, in the browser: the same SVG `renderDiagramSvg` writes for a generator,
// and a PNG drawn from it through a canvas. This is where the package touches the DOM; nothing here
// knows React. Saving the file is `downloadBlob` (`download.ts`); Node-side PNGs are er-chart's
// `renderPng`.
import type { DiagramInput } from "../../schema.js";
import { renderDiagramSvg } from "../engine/engine.js";

const SVG_TYPE = "image/svg+xml;charset=utf-8";

/** The diagram as an SVG file. */
export function diagramSvgBlob(input: DiagramInput): Blob {
  return new Blob([renderDiagramSvg(input)], { type: SVG_TYPE });
}

async function loadImage(svg: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(svg);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  const { promise, resolve, reject } = Promise.withResolvers<Blob>();
  canvas.toBlob((blob) => {
    if (blob === null) reject(new Error("The diagram could not be encoded as PNG."));
    else resolve(blob);
  }, "image/png");
  return promise;
}

/** The diagram as a PNG file, `scale` times the size it is drawn at (2 = crisp on a high-density display). */
export async function diagramPngBlob(input: DiagramInput, scale = 2): Promise<Blob> {
  const image = await loadImage(diagramSvgBlob(input));
  const canvas = document.createElement("canvas");
  canvas.width = image.width * scale;
  canvas.height = image.height * scale;
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("Canvas is not available in this browser.");
  context.scale(scale, scale);
  context.drawImage(image, 0, 0);
  return canvasBlob(canvas);
}
