import { Button, Kbd } from "@heroui/react";
import type { ReactNode } from "react";
import { LuSearch } from "react-icons/lu";

/** The button that says the palette exists: full width in a sidebar, an icon on the rail it folds to. */
export function PaletteButton({
  onPress,
  shortcut,
  compact = false,
  label = "Search the schema",
}: {
  readonly onPress: () => void;
  /** The chord as the platform writes it (`shortcutLabel`). */
  readonly shortcut: string;
  readonly compact?: boolean;
  readonly label?: string;
}): ReactNode {
  if (compact) {
    return (
      <Button variant="ghost" isIconOnly aria-label={`${label} (${shortcut})`} onPress={onPress}>
        <LuSearch aria-hidden="true" />
      </Button>
    );
  }
  return (
    <Button
      variant="ghost"
      fullWidth
      className="justify-start text-(--erk-muted)"
      onPress={onPress}
    >
      <LuSearch size={15} aria-hidden="true" />
      <span>{label}</span>
      <Kbd className="ml-auto">{shortcut}</Kbd>
    </Button>
  );
}
