import type { KeyboardEvent, ReactNode } from "react";

import type { DataField } from "../../types.js";

export type CellInputProps = {
  readonly field: DataField;
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** Enter, or leaving the box. Unset in a form, where the form's own submit commits. */
  readonly onCommit?: () => void;
  /** Escape. */
  readonly onCancel?: () => void;
  /**
   * Takes the focus as it appears. Only for an editor or a form the user has just opened: that is
   * where they mean to type, and nowhere else may a box pull the focus to itself.
   */
  readonly takesFocus?: boolean;
  /** What is wrong with the value, if anything: the box is marked and says so to a screen reader. */
  readonly error?: string | null;
  readonly id?: string;
  readonly className?: string;
};

const BOX =
  "w-full min-w-0 rounded-md border bg-(--erk-surface) px-2 py-1 font-(family-name:--erk-font-mono) text-[13px] text-(--erk-ink) outline-none focus:border-(--erk-accent) focus:ring-2 focus:ring-(--erk-accent-soft)";

/** The options a column offers instead of a text box: an enum's values, true and false. */
function optionsOf(field: DataField): readonly string[] | null {
  if (field.input === "enum") return field.options ?? [];
  if (field.input === "boolean") return ["true", "false"];
  return null;
}

/** The keyboard a touch screen offers for the field. */
function inputModeOf(field: DataField): "numeric" | "decimal" | "text" {
  if (field.input === "integer") return "numeric";
  return field.input === "number" ? "decimal" : "text";
}

/** What an empty box says the row gets: a generated value, nothing, or NULL. */
function placeholderOf(field: DataField): string {
  if (field.isGenerated === true) return "auto";
  return field.isRequired ? "" : "NULL";
}

/**
 * The box a cell is typed into: a select where the column takes one of a few values, a text box
 * otherwise (with the keyboard a phone shows for numbers). Pure and controlled: the text is the
 * caller's. Every key it sees stops here, so a table around it does not read typing as navigation;
 * only Enter and Escape act.
 */
export function CellInput({
  field,
  value,
  onChange,
  onCommit,
  onCancel,
  takesFocus = false,
  error = null,
  id,
  className = "",
}: CellInputProps): ReactNode {
  const onKeyDown = (event: KeyboardEvent) => {
    event.stopPropagation();
    if (event.key === "Enter" && onCommit !== undefined) onCommit();
    if (event.key === "Escape" && onCancel !== undefined) onCancel();
  };
  const box =
    `${BOX} ${error === null ? "border-(--erk-line-strong)" : "border-red-500"} ${className}`.trimEnd();
  const shared = {
    id,
    className: box,
    value,
    "aria-invalid": error !== null,
    "aria-label": id === undefined ? field.name : undefined,
    onKeyDown,
    onBlur: onCommit,
    autoFocus: takesFocus,
  };
  const options = optionsOf(field);
  if (options !== null) {
    return (
      <select
        {...shared}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      >
        {field.isRequired ? null : <option value="">NULL</option>}
        {field.isRequired && value === "" ? <option value="">—</option> : null}
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    );
  }
  return (
    <input
      {...shared}
      type="text"
      inputMode={inputModeOf(field)}
      placeholder={placeholderOf(field)}
      onChange={(event) => {
        onChange(event.target.value);
      }}
    />
  );
}
