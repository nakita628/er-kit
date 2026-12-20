import { useCallback, useState } from "react";
import type { ReactNode } from "react";

import { ShellLayout } from "@/components/ui/shell-layout.js";
import { useWidth } from "@/features/responsive/use-width.js";
import { loadString, saveString } from "@/features/storage/storage.js";
import { isUnder, SHELL_NARROW_WIDTH, sidebarShown } from "@/utils/responsive.js";

const FOLDED = "folded";

/**
 * The studio's screen, answering to its own width: the sidebar beside the page where there is
 * room, a drawer over it where there is not (below 48rem). Folding the sidebar away on a wide
 * screen is remembered under `storageKey`; a drawer always starts shut.
 *
 * `sidebar` is handed `hide`, for the button in the sidebar that folds it away (`SidebarFrame`'s
 * `onHide`): it shuts the drawer on a narrow screen and folds the sidebar on a wide one.
 */
export function StudioShell({
  storageKey,
  sidebar,
  bar,
  children,
}: {
  readonly storageKey: string;
  readonly sidebar: (controls: { readonly hide: () => void }) => ReactNode;
  readonly bar?: ReactNode;
  readonly children: ReactNode;
}): ReactNode {
  const [container, width] = useWidth<HTMLDivElement>();
  const narrow = isUnder(width, SHELL_NARROW_WIDTH);
  const [collapsed, setCollapsed] = useState(() => loadString(storageKey) === FOLDED);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const fold = useCallback(
    (folded: boolean) => {
      setCollapsed(folded);
      saveString(storageKey, folded ? FOLDED : "");
    },
    [storageKey],
  );
  const hide = useCallback(() => {
    if (narrow) setDrawerOpen(false);
    else fold(true);
  }, [narrow, fold]);
  const show = useCallback(() => {
    if (narrow) setDrawerOpen(true);
    else fold(false);
  }, [narrow, fold]);
  return (
    <ShellLayout
      narrow={narrow}
      shown={sidebarShown({ narrow, drawerOpen, collapsed })}
      onShow={show}
      onHide={hide}
      sidebar={sidebar({ hide })}
      bar={bar}
      container={container}
    >
      {children}
    </ShellLayout>
  );
}
