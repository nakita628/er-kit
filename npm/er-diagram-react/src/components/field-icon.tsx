import type { ReactNode } from "react";
import { LuKey, LuLink } from "react-icons/lu";

/**
 * The mark a field wears on its card: a key on the primary key, whether its own id or a column of
 * a composite key, a link on a foreign key, and a blank of the same width on the rest, so the
 * names line up.
 */
export function FieldIcon({
  field,
  primaryKey,
}: {
  readonly field: {
    readonly name: string;
    readonly isId: boolean;
    readonly isForeignKey: boolean;
  };
  readonly primaryKey: ReadonlySet<string>;
}): ReactNode {
  if (field.isId || primaryKey.has(field.name)) {
    return <LuKey size={11} className="shrink-0 text-(--erk-key)" aria-hidden="true" />;
  }
  if (field.isForeignKey) {
    return <LuLink size={11} className="shrink-0 text-(--erk-accent)" aria-hidden="true" />;
  }
  return <span className="inline-block size-[11px] shrink-0" />;
}
