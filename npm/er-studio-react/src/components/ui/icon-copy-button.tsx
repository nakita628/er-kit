import { Button } from "@heroui/react";
import type { ReactNode } from "react";
import { LuCopy } from "react-icons/lu";

/** A copy button, labelled by what it copies (`Copy email`). Pure: `onCopy` does the copying. */
export function IconCopyButton({
  what,
  onCopy,
  className = "",
  size = 13,
}: {
  readonly what: string;
  readonly onCopy: () => void;
  readonly className?: string;
  readonly size?: number;
}): ReactNode {
  return (
    <Button
      variant="ghost"
      size="sm"
      isIconOnly
      className={`text-(--erk-faint) hover:text-(--erk-accent-text) ${className}`.trimEnd()}
      aria-label={`Copy ${what}`}
      onPress={onCopy}
    >
      <LuCopy size={size} aria-hidden="true" />
    </Button>
  );
}
