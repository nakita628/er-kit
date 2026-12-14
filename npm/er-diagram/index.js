// The addon is built by Bazel (`//npm/er-diagram:addon`) or by `npm run build`, and sits beside this
// file as `er-diagram.node`. Every export is named one by one, so that Node.js can tell an ES module
// which names `import { ... } from "er-diagram"` may ask for.
const addon = require("./er-diagram.node");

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
