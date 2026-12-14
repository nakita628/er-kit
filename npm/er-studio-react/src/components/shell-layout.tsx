import { Button } from "@heroui/react";
import type { KeyboardEvent, MouseEvent, ReactNode, RefObject } from "react";
import { LuPanelLeft } from "react-icons/lu";

/**
 * The studio's screen: the sidebar and the page beside it. On a narrow screen the sidebar is a
 * drawer over the page, shut until it is asked for, and it shuts again when a link in it is
 * followed, when the page behind it is pressed, and on Escape. Whenever the sidebar is out of
 * sight a bar across the top of the page has the button that brings it back, and `bar` beside it.
 * Pure: whether it is narrow and whether the sidebar shows are the caller's.
 */
export function ShellLayout({
  narrow,
  shown,
  onShow,
  onHide,
  sidebar,
  bar,
  children,
  container,
}: {
  readonly narrow: boolean;
  readonly shown: boolean;
  readonly onShow: () => void;
  readonly onHide: () => void;
  readonly sidebar: ReactNode;
  /** What stands in the top bar beside the button: the page's name, say. */
  readonly bar?: ReactNode;
  readonly children: ReactNode;
  readonly container?: RefObject<HTMLDivElement | null>;
}): ReactNode {
  const hideOnLink = (event: MouseEvent<HTMLElement>) => {
    if (event.target instanceof Element && event.target.closest("a") !== null) onHide();
  };
  const hideOnEscape = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") onHide();
  };
  return (
    <div
      ref={container}
      className="relative flex h-full min-h-0 min-w-0 overflow-hidden bg-(--erk-canvas) text-(--erk-ink)"
    >
      {narrow ? (
        <>
          {shown ? (
            <button
              type="button"
              aria-label="Close the sidebar"
              className="absolute inset-0 z-20 m-0 appearance-none border-0 bg-black/40 p-0"
              onClick={onHide}
            />
          ) : null}
          {/* The handlers catch what bubbles out of the sidebar's own links and buttons. */}
          {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions */}
          <div
            className={`absolute inset-y-0 left-0 z-30 grid w-[min(18rem,85%)] shadow-xl transition-transform duration-200 ${
              shown ? "translate-x-0" : "-translate-x-full"
            }`}
            inert={!shown}
            onClick={hideOnLink}
            onKeyDown={hideOnEscape}
          >
            {sidebar}
          </div>
        </>
      ) : null}
      {!narrow && shown ? <div className="grid min-h-0 w-[260px] shrink-0">{sidebar}</div> : null}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {narrow || !shown ? (
          <div className="flex min-w-0 items-center gap-2 border-b border-(--erk-line) bg-(--erk-surface) px-2 py-1.5">
            <Button
              variant="ghost"
              size="sm"
              isIconOnly
              className="size-8 shrink-0 text-(--erk-muted)"
              aria-label="Show the sidebar"
              aria-expanded={shown}
              onPress={onShow}
            >
              <LuPanelLeft aria-hidden="true" />
            </Button>
            <div className="flex min-w-0 flex-1 items-center gap-2">{bar}</div>
          </div>
        ) : null}
        {/* One cell that fills what is left, so the page fills it whatever its own layout is. */}
        <div className="grid min-h-0 min-w-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)]">
          {children}
        </div>
      </div>
    </div>
  );
}
