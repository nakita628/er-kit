// The engine for the browser: the same functions as the addon `index.js` loads, but for the PNG,
// run by the WebAssembly module of `wasm/`. The module is carried inside `er-diagram-wasm.mjs`
// (built by Bazel, `//npm/er-diagram:wasm_module`, or by `npm run build:wasm`), so there is no file
// for a bundler to find and nothing to configure: importing this is enough.
import encoded from "./er-diagram-wasm.mjs";

// The functions `er_call` runs, by number: the table at the top of `wasm/src/lib.rs`.
const AUTO_LAYOUT = 0;
const RENDER_SVG = 1;
const WITH_RASTER_FONTS = 2;
const LAYOUT_WIRES = 3;
const POLYLINE_PATH = 4;
const EDGE_CAPTION = 5;
const TEXT_UNITS = 6;
const TRUNCATE_LABEL = 7;
const MEASURES = 8;
const FIELD_TYPE_LABEL = 9;
const FIELD_DETAIL = 10;
const DIAGRAM_FIELDS = 11;
const DIAGRAM_CONSTRAINTS = 12;
const UNIQUE_COLUMNS = 13;
const NODE_HEIGHT = 14;
const ENUM_HEIGHT = 15;
const POSITIONS_FOR = 16;

/** How many bytes ahead of a reply say how long it is. */
const HEADER = 4;

const bytes = Uint8Array.from(atob(encoded), (char) => char.codePointAt(0) ?? 0);
const { instance } = await WebAssembly.instantiate(bytes);
const { memory, er_alloc: alloc, er_call: run, er_free: free } = instance.exports;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** One function of the engine: its arguments go over as JSON, and so does what it returns. */
function call(name, ...args) {
  const input = encoder.encode(JSON.stringify(args));
  // A pointer comes back as a signed 32-bit number; past 2 GiB it has to be read as unsigned.
  const room = alloc(input.length) >>> 0;
  new Uint8Array(memory.buffer, room, input.length).set(input);
  const block = run(name, room, input.length) >>> 0;
  free(room, input.length);
  // The memory may have grown during the call, so its buffer is looked up again here.
  const length = new DataView(memory.buffer).getUint32(block, true);
  const reply = JSON.parse(decoder.decode(new Uint8Array(memory.buffer, block + HEADER, length)));
  free(block, HEADER + length);
  if ("err" in reply) throw new Error(reply.err);
  return reply.ok;
}

/** Where each block goes when nobody has placed it. */
export function autoLayout(schema) {
  return call(AUTO_LAYOUT, schema);
}

/** The ER diagram as a standalone SVG document; laid out automatically without `positions`. */
export function renderSvg(input) {
  return call(RENDER_SVG, input);
}

/** A drawing with the font stacks a rasteriser without per-glyph fallback needs. */
export function withRasterFonts(svg) {
  return call(WITH_RASTER_FONTS, svg);
}

/** Every wire laid out and captioned: along the grid and round the cards, or as curves. */
export function layoutWires(wires, cards, style) {
  return call(LAYOUT_WIRES, wires, cards, style ?? null);
}

/** The SVG path through the points, with a rounded corner wherever it turns. */
export function polylinePath(points) {
  return call(POLYLINE_PATH, points);
}

/** What an edge says about itself, a line at a time. */
export function edgeCaption(relation) {
  return call(EDGE_CAPTION, relation);
}

/** A label's width in units of the Latin advance; CJK counts as two. */
export function textUnits(text) {
  return call(TEXT_UNITS, text);
}

/** A label cut to the width it may take, ending in an ellipsis. */
export function truncateLabel(text, maxWidth, advance) {
  return call(TRUNCATE_LABEL, text, maxWidth, advance);
}

/** The measures the cards are drawn with: the constants below, as one object. */
export function measures() {
  return call(MEASURES);
}

export const {
  GRID,
  NODE_WIDTH,
  ENUM_WIDTH,
  NODE_HEADER_HEIGHT,
  NODE_ROW_HEIGHT,
  NODE_DESCRIPTION_HEIGHT,
  NODE_CONSTRAINT_HEIGHT,
  NODE_PADDING,
  EDGE_OFFSET,
  EDGE_BEND_RADIUS,
  SELF_LOOP_GAP,
  MODEL_HANDLE,
} = measures();

/** A field's type as a card shows it: `[]` for a list, `?` when nullable. */
export function fieldTypeLabel(field) {
  return call(FIELD_TYPE_LABEL, field);
}

/** The faint second line of a field row: its notes, then the first line of its documentation. */
export function fieldDetail(field, notePrefixes) {
  return call(FIELD_DETAIL, field, notePrefixes ?? null);
}

/** The fields a model's card shows: everything but the relation fields. */
export function diagramFields(model) {
  return call(DIAGRAM_FIELDS, model);
}

/** The block attributes a card lists under its fields: the key, what is unique, then the indexes. */
export function diagramConstraints(model) {
  return call(DIAGRAM_CONSTRAINTS, model);
}

/** Every column a unique constraint covers, by name. */
export function uniqueColumns(model) {
  return call(UNIQUE_COLUMNS, model);
}

/** The height of a model's card: its header, field rows and constraint rows. */
export function nodeHeight(model, notePrefixes) {
  return call(NODE_HEIGHT, model, notePrefixes ?? null);
}

/** The height of an enum's card: its header and a row per value. */
export function enumHeight(value) {
  return call(ENUM_HEIGHT, value);
}

/** The positions a diagram is drawn at: the stored ones, and a layout for what they leave out. */
export function positionsFor(schema, stored) {
  return call(POSITIONS_FOR, schema, stored);
}
