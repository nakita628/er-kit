// The fields a search keeps. Pure.
import type { StudioField } from "@/types.js";

/** The fields a search keeps: by name, type, attribute or documentation, ignoring case. */
export function filterFields<F extends StudioField>(
  fields: readonly F[],
  query: string,
): readonly F[] {
  const needle = query.trim().toLowerCase();
  if (needle === "") return fields;
  return fields.filter(
    (field) =>
      field.name.toLowerCase().includes(needle) ||
      field.type.toLowerCase().includes(needle) ||
      field.attributes.some((attribute) => attribute.toLowerCase().includes(needle)) ||
      (field.documentation ?? "").toLowerCase().includes(needle),
  );
}
