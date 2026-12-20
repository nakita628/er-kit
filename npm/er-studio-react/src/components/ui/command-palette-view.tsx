import { Kbd, ListBox, Modal, SearchField } from "@heroui/react";
import type { ReactNode } from "react";
import { Autocomplete } from "react-aria-components";

import { search, segments } from "../../features/command-palette/fuzzy.js";

/** One place the palette can go: a page, a model, an enum, a field. */
export type PaletteEntry = {
  readonly id: string;
  readonly label: string;
  /** What it is, written beside it: `Page`, `Model`, `Field`. */
  readonly kind: string;
  readonly icon: ReactNode;
  readonly go: () => void;
};

/**
 * How many entries the list draws. A schema of a hundred models has over a thousand fields and
 * nobody reads past the first screen; what a query cannot narrow to this many is narrowed by one
 * more letter, not by scrolling.
 */
const SHOWN = 50;

/**
 * The palette over the page: a box to type in and the entries that match, best first, the matched
 * letters picked out. Pure: what is typed, whether it is open and where each entry goes are the
 * caller's. The ranking is ours (features/command-palette/fuzzy.ts); the autocomplete carries the
 * arrow keys from the box to the list and tells a screen reader which entry they are on.
 */
export function CommandPaletteView({
  entries,
  open,
  query,
  onQueryChange,
  onClose,
  label = "Search",
  placeholder = "Search…",
}: {
  readonly entries: readonly PaletteEntry[];
  readonly open: boolean;
  readonly query: string;
  readonly onQueryChange: (query: string) => void;
  readonly onClose: () => void;
  readonly label?: string;
  readonly placeholder?: string;
}): ReactNode {
  const found = search(entries, query);
  const matches = found.slice(0, SHOWN);
  return (
    <Modal.Backdrop
      isOpen={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <Modal.Container placement="top" size="lg">
        <Modal.Dialog aria-label={label} className="p-0">
          {/* The search box clears itself on Escape before anything else sees the key, which would
              make leaving the palette with something typed take two presses. The panel says Esc,
              so Escape leaves. */}
          <div
            onKeyDownCapture={(event) => {
              if (event.key === "Escape") onClose();
            }}
          >
            <Autocomplete inputValue={query} onInputChange={onQueryChange}>
              {/* oxlint-disable-next-line jsx-a11y/no-autofocus -- a palette opened by a chord is a
                  box to type in; the focus is what was asked for */}
              <SearchField autoFocus aria-label={label}>
                <SearchField.Group className="rounded-none border-0 border-b border-(--erk-line) shadow-none">
                  <SearchField.SearchIcon />
                  <SearchField.Input placeholder={placeholder} />
                  <Kbd>Esc</Kbd>
                </SearchField.Group>
              </SearchField>
              <ListBox
                aria-label="Results"
                items={matches}
                className="max-h-[50vh] overflow-y-auto p-1.5"
                renderEmptyState={() => (
                  <p className="m-0 px-4 py-6 text-center text-[13px] text-(--erk-muted)">
                    Nothing matches “{query.trim()}”.
                  </p>
                )}
                onAction={(key) => {
                  const entry = matches.find((match) => match.item.id === key)?.item;
                  onClose();
                  entry?.go();
                }}
              >
                {({ item, indices }) => (
                  <ListBox.Item id={item.id} textValue={item.label} className="gap-2.5">
                    <span className="shrink-0 text-(--erk-faint)">{item.icon}</span>
                    <span className="min-w-0 flex-1 truncate font-(family-name:--erk-font-mono)">
                      {segments(item.label, indices).map((run) =>
                        run.matched ? (
                          <b
                            key={run.start}
                            className="font-semibold text-(--erk-accent-text) underline"
                          >
                            {run.text}
                          </b>
                        ) : (
                          <span key={run.start}>{run.text}</span>
                        ),
                      )}
                    </span>
                    <span className="shrink-0 text-[9.5px] text-(--erk-faint) uppercase">
                      {item.kind}
                    </span>
                  </ListBox.Item>
                )}
              </ListBox>
            </Autocomplete>
          </div>
          {found.length > matches.length ? (
            <p className="m-0 border-t border-(--erk-line) px-4 py-2 text-center text-[9.5px] text-(--erk-faint)">
              {(found.length - matches.length).toLocaleString()} more — keep typing to narrow them
            </p>
          ) : null}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
