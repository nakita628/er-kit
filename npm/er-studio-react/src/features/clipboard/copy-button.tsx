import type { ReactNode } from "react";

import { IconCopyButton } from "../../components/ui/icon-copy-button.js";
import { copyText } from "./copy-text.js";

/** The one way anything is put on the clipboard: a cell, a row, a field name. */
export function CopyButton({
  text,
  what,
  className,
  size,
}: {
  readonly text: string;
  readonly what: string;
  readonly className?: string;
  readonly size?: number;
}): ReactNode {
  return (
    <IconCopyButton
      what={what}
      {...(className === undefined ? {} : { className })}
      {...(size === undefined ? {} : { size })}
      onCopy={() => {
        copyText(text, what);
      }}
    />
  );
}
