import { useState } from "react";
import type { ReactNode } from "react";

import { ErrorBand, ErrorChip } from "@/components/ui/error-details.js";
import type { FileDiagnostic } from "@/utils/problems.js";

/** A broken schema across the page, with what the page shows meanwhile (`note`). */
export function SchemaErrorBanner(props: {
  readonly error: string;
  readonly diagnostics: readonly FileDiagnostic[];
  readonly note: string;
  readonly action?: ReactNode;
}): ReactNode {
  const [open, setOpen] = useState(false);
  return <ErrorBand {...props} open={open} onOpenChange={setOpen} />;
}

/** A broken schema in a header line; nothing while the schema reads (`error` null). */
export function SchemaErrorStatus({
  error,
  diagnostics,
}: {
  readonly error: string | null;
  readonly diagnostics: readonly FileDiagnostic[];
}): ReactNode {
  const [open, setOpen] = useState(false);
  if (error === null) return null;
  return <ErrorChip error={error} diagnostics={diagnostics} open={open} onOpenChange={setOpen} />;
}
