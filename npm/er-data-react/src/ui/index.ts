// What the views share: the width a view turns narrow at and the hook that
// measures it, downloads, the clipboard, and search highlighting. Nothing ER- or data-specific.
export { downloadBlob } from "./browser/download.js";
export { writeClipboard } from "./browser/clipboard.js";
export { MarkedText } from "./components/marked-text.js";
export { useWidth } from "./hooks/use-width.js";
export { NARROW_WIDTH } from "./lib/breakpoints.js";
