/**
 * Runs a React Flow viewport move and lets it fail quietly: the card it was after can be gone
 * between renders when the schema changes, and then there is nothing to bring into view.
 */
export async function settle(run: () => Promise<unknown>): Promise<void> {
  try {
    await run();
  } catch {
    // Nothing to fit or focus.
  }
}
