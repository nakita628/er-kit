import { useNodesInitialized, useReactFlow, useStoreApi } from "@xyflow/react";
import { useEffect, useState } from "react";

import { settle } from "@/utils/settle.js";

/** A card to act on; a fresh object each time, so the effect that acts on it runs once per ask. */
type Ask = { readonly id: string | null };

/**
 * Brings `focus` into view, and selects `selected` as a click would — when either changes, not
 * whenever the cards are measured again. An edit to the schema rebuilds and remeasures the cards,
 * and a focus or a selection re-applied then would pull the view back to a card the user has long
 * since panned away from. Both wait for React Flow to have measured the cards, which the first
 * render does not have: a card is fitted to its size.
 */
export function useFocus(focus: string | null, selected: string | null): void {
  const { fitView } = useReactFlow();
  const store = useStoreApi();
  const ready = useNodesInitialized();
  // What was last applied, kept the way React keeps a value from an earlier render.
  const [focused, setFocused] = useState<string | null>(null);
  const [focusAsk, setFocusAsk] = useState<Ask | null>(null);
  if (ready && focus !== focused) {
    setFocused(focus);
    if (focus !== null) setFocusAsk({ id: focus });
  }
  const [chosen, setChosen] = useState<string | null>(null);
  const [selectAsk, setSelectAsk] = useState<Ask | null>(null);
  if (ready && selected !== chosen) {
    setChosen(selected);
    setSelectAsk({ id: selected });
  }
  useEffect(() => {
    const id = focusAsk?.id ?? null;
    if (id === null) return;
    void settle(() => fitView({ nodes: [{ id }], duration: 500, maxZoom: 1.1, padding: 0.4 }));
  }, [focusAsk, fitView]);
  // Selecting through the store replays the change through onNodesChange / onSelectionChange.
  useEffect(() => {
    if (selectAsk === null) return;
    store.getState().addSelectedNodes(selectAsk.id === null ? [] : [selectAsk.id]);
  }, [selectAsk, store]);
}
