// A release ships one addon per platform, `er-chart.<platform>-<arch>.node` (release.yml builds
// each on its own runner). Bazel (`//npm/er-chart:addon`) and `npm run build` leave the one they
// build beside this file as `er-chart.node`, which is what a checkout loads.
function loadAddon() {
  const built = `./er-chart.${process.platform}-${process.arch}.node`;
  try {
    return require(built);
  } catch (error) {
    if (error.code !== "MODULE_NOT_FOUND") throw error;
  }
  try {
    return require("./er-chart.node");
  } catch (error) {
    if (error.code !== "MODULE_NOT_FOUND") throw error;
    throw new Error(
      `er-chart has no native addon for ${process.platform}-${process.arch}. In a browser or a bundler, import "er-chart/wasm".`,
      { cause: error },
    );
  }
}

// Every export is named one by one, so that Node.js can tell an ES module which names
// `import { ... } from "er-chart"` may ask for.
const addon = loadAddon();

exports.autoLayout = addon.autoLayout;
exports.renderSvg = addon.renderSvg;
exports.renderPng = addon.renderPng;
exports.svgToPng = addon.svgToPng;
exports.withRasterFonts = addon.withRasterFonts;
exports.layoutWires = addon.layoutWires;
exports.polylinePath = addon.polylinePath;
exports.edgeCaption = addon.edgeCaption;
exports.textUnits = addon.textUnits;
exports.truncateLabel = addon.truncateLabel;
exports.measures = addon.measures;
exports.fieldTypeLabel = addon.fieldTypeLabel;
exports.fieldDetail = addon.fieldDetail;
exports.diagramFields = addon.diagramFields;
exports.diagramConstraints = addon.diagramConstraints;
exports.uniqueColumns = addon.uniqueColumns;
exports.nodeHeight = addon.nodeHeight;
exports.enumHeight = addon.enumHeight;
exports.positionsFor = addon.positionsFor;

// The measures are constants of the core; they are read out of it once, under their own names.
const measures = addon.measures();

exports.GRID = measures.GRID;
exports.NODE_WIDTH = measures.NODE_WIDTH;
exports.ENUM_WIDTH = measures.ENUM_WIDTH;
exports.NODE_HEADER_HEIGHT = measures.NODE_HEADER_HEIGHT;
exports.NODE_ROW_HEIGHT = measures.NODE_ROW_HEIGHT;
exports.NODE_DESCRIPTION_HEIGHT = measures.NODE_DESCRIPTION_HEIGHT;
exports.NODE_CONSTRAINT_HEIGHT = measures.NODE_CONSTRAINT_HEIGHT;
exports.NODE_PADDING = measures.NODE_PADDING;
exports.EDGE_OFFSET = measures.EDGE_OFFSET;
exports.EDGE_BEND_RADIUS = measures.EDGE_BEND_RADIUS;
exports.SELF_LOOP_GAP = measures.SELF_LOOP_GAP;
exports.MODEL_HANDLE = measures.MODEL_HANDLE;
