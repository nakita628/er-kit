import type { ReactNode } from "react";
import { LuKeyRound, LuLink } from "react-icons/lu";

/** What a field is, as a mark before its name: a key for the primary key, a link for a foreign key. */
export function FieldMark({
  field,
  primaryKey,
  size = 13,
}: {
  readonly field: { readonly name: string; readonly isId: boolean; readonly isForeignKey: boolean };
  /** The model's composite key, whose fields are keys too. */
  readonly primaryKey: ReadonlySet<string>;
  readonly size?: number;
}): ReactNode {
  const box = "inline-block shrink-0 align-middle";
  if (field.isId || primaryKey.has(field.name)) {
    return (
      <LuKeyRound size={size} className={`${box} text-(--erk-key)`} aria-label="Primary key" />
    );
  }
  if (field.isForeignKey) {
    return <LuLink size={size} className={`${box} text-(--erk-muted)`} aria-label="Foreign key" />;
  }
  return <span className={box} style={{ width: size, height: size }} />;
}
