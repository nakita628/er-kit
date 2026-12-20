import { useCallback, useState } from "react";

/** Runs what the host does with an edit, says while it runs, and reports it if it fails. */
export function useRun(onError: (error: unknown) => void): {
  readonly pending: boolean;
  readonly run: (action: () => void | Promise<void>, done: () => void) => void;
} {
  const [pending, setPending] = useState(false);
  const run = useCallback(
    (action: () => void | Promise<void>, done: () => void) => {
      async function go() {
        setPending(true);
        try {
          await action();
          done();
        } catch (e) {
          onError(e);
        } finally {
          setPending(false);
        }
      }
      void go();
    },
    [onError],
  );
  return { pending, run };
}
