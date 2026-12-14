// The schema's error state, summed up for one line. Pure.

/** One problem in a schema file, as a language server places it (0-based, end exclusive). */
export type FileDiagnostic = {
  readonly path: string;
  readonly range: {
    readonly start: { readonly line: number; readonly character: number };
    readonly end: { readonly line: number; readonly character: number };
  };
  readonly message: string;
  readonly severity: "error" | "warning" | "information" | "hint";
};

/**
 * How many errors the language server placed, and the first one as the summary. A failure it
 * placed nothing for (a file that could not be read) counts once, summed up by the first line of
 * the error.
 */
export function schemaProblems(input: {
  readonly error: string;
  readonly diagnostics: readonly FileDiagnostic[];
}): { readonly count: number; readonly summary: string } {
  const errors = input.diagnostics.filter((diagnostic) => diagnostic.severity === "error");
  const [first] = errors;
  return {
    count: Math.max(errors.length, 1),
    summary:
      first === undefined
        ? (input.error.split("\n")[0] ?? "").trim()
        : `${first.message} (${first.path}:${first.range.start.line + 1})`,
  };
}

/** `1 error`, `3 errors`. */
export function errorCount(count: number): string {
  return `${count} ${count === 1 ? "error" : "errors"}`;
}
