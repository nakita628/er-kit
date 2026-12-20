import {
  acceptCompletion,
  autocompletion,
  closeBrackets,
  closeBracketsKeymap,
  completionKeymap,
} from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { bracketMatching, foldGutter, foldKeymap, indentOnInput } from "@codemirror/language";
import { highlightSelectionMatches, searchKeymap } from "@codemirror/search";
import { Compartment, EditorState } from "@codemirror/state";
import type { Extension } from "@codemirror/state";
import {
  crosshairCursor,
  drawSelection,
  dropCursor,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  highlightSpecialChars,
  keymap,
  lineNumbers,
  placeholder as placeholderText,
  rectangularSelection,
} from "@codemirror/view";
import type { Diagnostic, Dialect } from "er-sql";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";

import { schemaHover } from "@/features/editor/codemirror/hover.js";
import { sqlLanguage } from "@/features/editor/codemirror/language.js";
import { analysisMarks, setDiagnostics, setHighlight } from "@/features/editor/codemirror/marks.js";
import { sqlEditorTheme } from "@/features/editor/codemirror/theme.js";
import type { EditorTable } from "@/types.js";
import { clamp } from "@/utils/text-range.js";
import type { TextRange } from "@/utils/text-range.js";
import { resolvePalette, themeVariables } from "@/utils/theme/index.js";
import type { Palette, Theme } from "@/utils/theme/index.js";

const NO_PALETTE: Partial<Palette> = {};
const NO_DIAGNOSTICS: readonly Diagnostic[] = [];

export type SqlEditorProps = {
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** ⌘/Ctrl+Enter. */
  readonly onRun?: () => void;
  /** The grammar and the keywords to complete; SQLite when unknown. */
  readonly dialect: Dialect | null;
  /** The schema to complete and to explain on hover. */
  readonly tables: readonly EditorTable[];
  /** A stretch of the text to mark: the clause of the node picked in the flow view. */
  readonly highlight?: TextRange | null;
  /** What the analysis found, underlined where it is. */
  readonly diagnostics?: readonly Diagnostic[];
  readonly placeholder?: string;
  readonly theme?: Theme;
  readonly palette?: Partial<Palette>;
  readonly className?: string;
};

type Callbacks = {
  readonly onChange: (value: string) => void;
  readonly onRun: (() => void) | undefined;
};

/** Everything an IDE's editor has: folding, search, multiple cursors, matching brackets, history. */
function editing(callbacks: { readonly current: Callbacks }, placeholder: string): Extension {
  return [
    lineNumbers(),
    highlightActiveLineGutter(),
    highlightSpecialChars(),
    history(),
    foldGutter(),
    drawSelection(),
    dropCursor(),
    EditorState.allowMultipleSelections.of(true),
    EditorState.tabSize.of(2),
    indentOnInput(),
    bracketMatching(),
    closeBrackets(),
    autocompletion({ activateOnTyping: true, icons: true }),
    rectangularSelection(),
    crosshairCursor(),
    highlightActiveLine(),
    highlightSelectionMatches(),
    placeholderText(placeholder),
    keymap.of([
      {
        key: "Mod-Enter",
        run: () => {
          callbacks.current.onRun?.();
          return true;
        },
      },
      // Tab takes the picked completion, as it does in an IDE; otherwise it indents.
      { key: "Tab", run: acceptCompletion },
      indentWithTab,
      ...closeBracketsKeymap,
      ...defaultKeymap,
      ...searchKeymap,
      ...historyKeymap,
      ...foldKeymap,
      ...completionKeymap,
    ]),
    EditorView.updateListener.of((update) => {
      if (update.docChanged) callbacks.current.onChange(update.state.doc.toString());
    }),
    EditorView.lineWrapping,
  ];
}

/**
 * A click on the empty space under a short document, or on the gutter, still lands the cursor in
 * the text, at its end, so typing can start. Returns what undoes it.
 */
function focusOnClick(element: HTMLElement, editor: EditorView): () => void {
  const listener = (event: MouseEvent) => {
    const target = event.target instanceof Node ? event.target : null;
    if (target !== null && editor.contentDOM.contains(target)) return;
    if (target !== null && editor.dom.querySelector(".cm-gutters")?.contains(target) === true) {
      return;
    }
    event.preventDefault();
    editor.dispatch({ selection: { anchor: editor.state.doc.length } });
    editor.focus();
  };
  element.addEventListener("mousedown", listener);
  return () => {
    element.removeEventListener("mousedown", listener);
  };
}

/** Creates the editor once over `host`, and pushes what changes afterwards into it. */
function useCodeMirror(
  props: Required<Omit<SqlEditorProps, "theme" | "palette" | "className" | "onRun">> & Callbacks,
) {
  const host = useRef<HTMLDivElement | null>(null);
  const view = useRef<EditorView | null>(null);
  const language = useRef(new Compartment());
  const hover = useRef(new Compartment());
  // The callbacks as they are now, read by the editor's listeners; brought up to date after every
  // render, never during one.
  const callbacks = useRef<Callbacks>({ onChange: props.onChange, onRun: props.onRun });
  useLayoutEffect(() => {
    callbacks.current = { onChange: props.onChange, onRun: props.onRun };
  });
  const initial = useRef({
    value: props.value,
    dialect: props.dialect,
    tables: props.tables,
    placeholder: props.placeholder,
  });
  useEffect(() => {
    const element = host.current;
    if (element === null) return undefined;
    const first = initial.current;
    const editor = new EditorView({
      parent: element,
      state: EditorState.create({
        doc: first.value,
        extensions: [
          editing(callbacks, first.placeholder),
          sqlEditorTheme,
          language.current.of(sqlLanguage(first.dialect, first.tables)),
          hover.current.of(schemaHover(first.tables)),
          analysisMarks,
        ],
      }),
    });
    view.current = editor;
    const undo = focusOnClick(element, editor);
    return () => {
      undo();
      editor.destroy();
      view.current = null;
    };
  }, []);
  useEffect(() => {
    const editor = view.current;
    if (editor === null) return;
    const current = editor.state.doc.toString();
    if (current !== props.value) {
      editor.dispatch({ changes: { from: 0, to: current.length, insert: props.value } });
    }
  }, [props.value]);
  useEffect(() => {
    view.current?.dispatch({
      effects: [
        language.current.reconfigure(sqlLanguage(props.dialect, props.tables)),
        hover.current.reconfigure(schemaHover(props.tables)),
      ],
    });
  }, [props.dialect, props.tables]);
  useEffect(() => {
    const editor = view.current;
    if (editor === null) return;
    editor.dispatch({ effects: setHighlight.of(props.highlight) });
    if (props.highlight !== null) {
      const { start } = clamp(props.highlight, editor.state.doc.length);
      editor.dispatch({ effects: EditorView.scrollIntoView(start, { y: "nearest" }) });
    }
  }, [props.highlight]);
  useEffect(() => {
    view.current?.dispatch({ effects: setDiagnostics.of(props.diagnostics) });
  }, [props.diagnostics]);
  return host;
}

/**
 * The SQL editor: CodeMirror with the dialect's grammar and an IDE's editing, the schema's tables
 * and columns completed with their types, a hover over any name, and two overlays — the clause of
 * the node picked in the flow view, and the problems the analysis found. Fills its parent.
 */
export function SqlEditor({
  highlight = null,
  diagnostics = NO_DIAGNOSTICS,
  placeholder = "Type a statement — table and column names complete as you go",
  theme = "light",
  palette = NO_PALETTE,
  className = "",
  ...props
}: SqlEditorProps): ReactNode {
  const host = useCodeMirror({ ...props, onRun: props.onRun, highlight, diagnostics, placeholder });
  const variables = useMemo(() => themeVariables(resolvePalette(theme, palette)), [theme, palette]);
  return (
    <div
      ref={host}
      className={`h-full min-h-0 overflow-hidden ${className}`.trimEnd()}
      style={variables}
    />
  );
}
