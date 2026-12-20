import { toast } from "@heroui/react";

import { writeClipboard } from "./clipboard.js";

/**
 * Puts text on the clipboard and says so, in the words of what was copied (`email copied`): the
 * clipboard gives no feedback of its own, and a button that seems to do nothing is pressed twice.
 */
export function copyText(text: string, what: string): void {
  async function write() {
    try {
      await writeClipboard(text);
      toast.success(`${what} copied`);
    } catch {
      toast.danger(`${what} could not be copied — the browser refused the clipboard.`);
    }
  }
  void write();
}
