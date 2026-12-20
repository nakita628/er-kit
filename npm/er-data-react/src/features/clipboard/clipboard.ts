// Writing to the clipboard: the browser's, and the one place the package asks for it.

/** Puts `text` on the clipboard; rejects when the browser refuses (no permission, no focus). */
export async function writeClipboard(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
}
