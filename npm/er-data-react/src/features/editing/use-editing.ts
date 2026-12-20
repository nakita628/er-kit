import { useState } from "react";

import type { CellEdit } from "@/components/data-grid-view.js";
import type { DataField, DataRow, Draft } from "@/types.js";
import { editableText } from "@/utils/cell-text.js";
import { draftOf } from "@/utils/draft.js";
import { planCell, planForm } from "@/utils/editing.js";
import type { EditPlan } from "@/utils/editing.js";
import { inputError } from "@/utils/input.js";
import { keyOf, rowId } from "@/utils/row-key.js";

import { useRun } from "./use-run.js";

/** What the host does with an edit; each may return a promise, which the views wait for. */
export type EditHandlers = {
  readonly onInsert?: ((values: DataRow) => void | Promise<void>) | undefined;
  /** `key` names the row (its primary key, or every column); `values` are the columns that changed. */
  readonly onUpdate?: ((key: DataRow, values: DataRow) => void | Promise<void>) | undefined;
  readonly onDelete?: ((keys: readonly DataRow[]) => void | Promise<void>) | undefined;
  /** Called when one of the above fails. */
  readonly onError: (error: unknown) => void;
};

/** The form open over the table: a new row (`row` null), or a row being edited whole. */
type RecordDraft = {
  readonly row: DataRow | null;
  readonly draft: Draft;
  /** Whether the user has tried to save: the errors are shown from then on. */
  readonly tried: boolean;
};

type Table = {
  readonly fields: readonly DataField[];
  readonly rows: readonly DataRow[];
  readonly rowKey: readonly string[];
};

type Run = ReturnType<typeof useRun>["run"];

/** The edits under way, and what can be done with them. */
export type Editing = {
  readonly pending: boolean;
  readonly cell: CellEdit | null;
  readonly startCell: (row: DataRow, field: DataField) => void;
  readonly changeCell: (text: string) => void;
  readonly commitCell: () => void;
  readonly cancelCell: () => void;
  readonly form: RecordDraft | null;
  readonly openForm: (row: DataRow | null) => void;
  readonly changeForm: (draft: Draft) => void;
  readonly submitForm: () => void;
  readonly closeForm: () => void;
  readonly confirming: readonly DataRow[] | null;
  readonly requestDelete: (rows: readonly DataRow[]) => void;
  readonly confirmDelete: () => void;
  readonly cancelDelete: () => void;
};

/** Sends what a plan says to send, through the host; closes the editor once it is done. */
function carryOut(plan: EditPlan, handlers: EditHandlers, run: Run, close: () => void): boolean {
  const { onInsert, onUpdate } = handlers;
  if (plan.kind === "invalid") return false;
  if (plan.kind === "insert" && onInsert !== undefined) {
    run(() => onInsert(plan.values), close);
  } else if (plan.kind === "update" && onUpdate !== undefined) {
    run(() => onUpdate(plan.key, plan.values), close);
  } else {
    close();
  }
  return true;
}

/** A cell typed into in place. */
function useCellEditing(table: Table, handlers: EditHandlers, run: Run) {
  const [cell, setCell] = useState<CellEdit | null>(null);
  const fieldOf = (name: string) => table.fields.find((field) => field.name === name);
  const close = () => {
    setCell(null);
  };
  return {
    cell,
    startCell: (row: DataRow, field: DataField) => {
      const text = editableText(row[field.name] ?? null);
      setCell({ id: rowId(row, table.rowKey), field: field.name, text, error: null });
    },
    changeCell: (text: string) => {
      const field = cell === null ? undefined : fieldOf(cell.field);
      if (cell !== null && field !== undefined) {
        setCell({ ...cell, text, error: inputError(field, text) });
      }
    },
    commitCell: () => {
      if (cell === null) return;
      const row = table.rows.find((candidate) => rowId(candidate, table.rowKey) === cell.id);
      const field = fieldOf(cell.field);
      if (row === undefined || field === undefined) {
        close();
        return;
      }
      carryOut(planCell(field, row, table.rowKey, cell.text, cell.error), handlers, run, close);
    },
    cancelCell: close,
  };
}

/** A row in a form: a new one, or one edited whole. */
function useFormEditing(table: Table, handlers: EditHandlers, run: Run) {
  const [form, setForm] = useState<RecordDraft | null>(null);
  const close = () => {
    setForm(null);
  };
  return {
    form,
    openForm: (row: DataRow | null) => {
      setForm({ row, draft: draftOf(table.fields, row), tried: false });
    },
    changeForm: (draft: Draft) => {
      if (form !== null) setForm({ ...form, draft });
    },
    submitForm: () => {
      if (form === null) return;
      const plan = planForm(table.fields, table.rowKey, form.row, form.draft);
      if (!carryOut(plan, handlers, run, close)) setForm({ ...form, tried: true });
    },
    closeForm: close,
  };
}

/** Rows asked to be deleted, waiting for the user to say so. */
function useDeleting(table: Table, handlers: EditHandlers, run: Run, onDeleted: () => void) {
  const [confirming, setConfirming] = useState<readonly DataRow[] | null>(null);
  return {
    confirming,
    requestDelete: setConfirming,
    confirmDelete: () => {
      const { onDelete } = handlers;
      if (confirming === null || onDelete === undefined) return;
      run(
        () => onDelete(confirming.map((row) => keyOf(row, table.rowKey))),
        () => {
          setConfirming(null);
          onDeleted();
        },
      );
    },
    cancelDelete: () => {
      setConfirming(null);
    },
  };
}

/**
 * The edits made to a table: a cell typed into, a row in a form, rows about to be deleted, and
 * whether the host is still saving. What each edit comes to is decided by `editing.ts`.
 */
export function useEditing(table: Table, handlers: EditHandlers, onDeleted: () => void): Editing {
  const { pending, run } = useRun(handlers.onError);
  return {
    pending,
    ...useCellEditing(table, handlers, run),
    ...useFormEditing(table, handlers, run),
    ...useDeleting(table, handlers, run, onDeleted),
  };
}
