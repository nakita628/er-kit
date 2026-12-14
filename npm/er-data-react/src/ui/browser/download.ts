// Handing a file to the browser to save: the one download every view goes through.

/**
 * How long the object URL of a download outlives the click. The click only starts the download;
 * some browsers (Firefox, Safari) read the URL after it returns, and revoking it at once can cancel
 * the save. FileSaver.js waits 40 seconds, for the same reason.
 */
const REVOKE_DELAY = 40_000;

/** Hands a file to the browser to save. */
export function downloadBlob(fileName: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  // In the document while it is clicked: an anchor that is not is ignored by older Firefox.
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, REVOKE_DELAY);
}
