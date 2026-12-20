// The two overlays the analysis draws over the text: the clause of the picked node, and the
// problems found. Set with an effect, replaced whole each time, and moved with every edit between.
import { StateEffect, StateField } from "@codemirror/state";
import type { Extension, Range, StateEffectType } from "@codemirror/state";
import { Decoration, EditorView } from "@codemirror/view";
import type { DecorationSet } from "@codemirror/view";
import type { Diagnostic } from "er-sql";

import { clamp } from "@/utils/text-range.js";
import type { TextRange } from "@/utils/text-range.js";

/** Marks a stretch of the text (the picked node's clause), or clears the mark (null). */
export const setHighlight: StateEffectType<TextRange | null> =
  StateEffect.define<TextRange | null>();

/** Underlines what the analysis found, replacing what was underlined before. */
export const setDiagnostics: StateEffectType<readonly Diagnostic[]> =
  StateEffect.define<readonly Diagnostic[]>();

const highlightMark = Decoration.mark({ class: "erk-node-range" });

const diagnosticMarks = {
  error: Decoration.mark({ class: "erk-diagnostic-error" }),
  warning: Decoration.mark({ class: "erk-diagnostic-warning" }),
  info: Decoration.mark({ class: "erk-diagnostic-info" }),
} as const;

const highlightField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(value, transaction) {
    const effect = transaction.effects.find((candidate) => candidate.is(setHighlight));
    // RangeSet#map moves the marks along with the edit; it is not Array#map.
    // oxlint-disable-next-line unicorn/no-array-callback-reference
    if (effect === undefined) return value.map(transaction.changes);
    if (effect.value === null) return Decoration.none;
    const { start, end } = clamp(effect.value, transaction.newDoc.length);
    return start === end ? Decoration.none : Decoration.set([highlightMark.range(start, end)]);
  },
  provide: (field) => EditorView.decorations.from(field),
});

const diagnosticsField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(value, transaction) {
    const effect = transaction.effects.find((candidate) => candidate.is(setDiagnostics));
    // RangeSet#map moves the marks along with the edit; it is not Array#map.
    // oxlint-disable-next-line unicorn/no-array-callback-reference
    if (effect === undefined) return value.map(transaction.changes);
    const marks = effect.value
      .flatMap((diagnostic): Range<Decoration>[] => {
        if (diagnostic.range === null) return [];
        const { start, end } = clamp(diagnostic.range, transaction.newDoc.length);
        return start === end ? [] : [diagnosticMarks[diagnostic.severity].range(start, end)];
      })
      .toSorted((a, b) => a.from - b.from || a.to - b.to);
    return Decoration.set(marks, true);
  },
  provide: (field) => EditorView.decorations.from(field),
});

/** Both overlays, for the editor's extensions. */
export const analysisMarks: Extension = [highlightField, diagnosticsField];
