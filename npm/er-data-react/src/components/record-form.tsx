import { Button, Modal } from "@heroui/react";
import type { ReactNode } from "react";
import { LuKey } from "react-icons/lu";

import { CellInput } from "@/components/ui/cell-input.js";
import type { DataField, Draft } from "@/types.js";

export type RecordFormProps = {
  readonly isOpen: boolean;
  readonly title: string;
  readonly fields: readonly DataField[];
  readonly draft: Draft;
  /** What is wrong with each column, shown once the user has tried to save. */
  readonly errors: Readonly<Record<string, string>>;
  readonly submitLabel: string;
  readonly isPending: boolean;
  readonly onDraftChange: (draft: Draft) => void;
  readonly onSubmit: () => void;
  readonly onClose: () => void;
};

/** What a column is typed as, beside its name: the type, NULL allowed, filled in by the database. */
function hintOf(field: DataField) {
  return [
    field.input === "enum" ? (field.options ?? []).join(" | ") : field.input,
    field.isRequired ? null : "nullable",
    field.isGenerated === true ? "auto" : null,
  ]
    .filter((part) => part !== null)
    .join(" · ");
}

function FormField({
  field,
  draft,
  error,
  takesFocus,
  onDraftChange,
}: {
  readonly field: DataField;
  readonly draft: Draft;
  readonly error: string | null;
  readonly takesFocus: boolean;
  readonly onDraftChange: (draft: Draft) => void;
}) {
  const id = `erk-field-${field.name}`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="flex items-center gap-1.5 text-[13px]">
        {field.isId ? <LuKey size={12} aria-hidden="true" className="text-(--erk-key)" /> : null}
        <span className="font-(family-name:--erk-font-mono) font-semibold">{field.name}</span>
        <span className="text-[11px] text-(--erk-faint)">{hintOf(field)}</span>
      </label>
      <CellInput
        id={id}
        field={field}
        value={draft[field.name] ?? ""}
        error={error}
        takesFocus={takesFocus}
        className="min-h-10"
        onChange={(value) => {
          onDraftChange({ ...draft, [field.name]: value });
        }}
      />
      {error === null ? null : <span className="text-[12px] text-red-600">{error}</span>}
      {field.documentation === undefined || field.documentation === null ? null : (
        <span className="text-[11px] text-(--erk-faint)">{field.documentation}</span>
      )}
    </div>
  );
}

/**
 * A row as a form, a box per column: how a row is added, and how one is edited where a table is too
 * narrow to edit cell by cell (a phone). Pure: the draft and its errors are the caller's.
 */
export function RecordForm({
  isOpen,
  title,
  fields,
  draft,
  errors,
  submitLabel,
  isPending,
  onDraftChange,
  onSubmit,
  onClose,
}: RecordFormProps): ReactNode {
  return (
    <Modal.Backdrop
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Modal.Container size="md" scroll="inside">
        <Modal.Dialog aria-label={title}>
          <form
            className="flex min-h-0 flex-col"
            onSubmit={(event) => {
              event.preventDefault();
              onSubmit();
            }}
          >
            <Modal.Header>
              <Modal.Heading>{title}</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-3">
              {fields.map((field, index) => (
                <FormField
                  key={field.name}
                  field={field}
                  draft={draft}
                  error={errors[field.name] ?? null}
                  takesFocus={index === 0}
                  onDraftChange={onDraftChange}
                />
              ))}
            </Modal.Body>
            <Modal.Footer>
              <Button variant="ghost" onPress={onClose}>
                Cancel
              </Button>
              <Button type="submit" isDisabled={isPending}>
                {submitLabel}
              </Button>
            </Modal.Footer>
          </form>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
