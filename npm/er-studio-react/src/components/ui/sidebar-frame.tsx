import type { Theme } from "er-chart-react";
import { Button } from "@heroui/react";
import type { ReactNode } from "react";
import { LuMoon, LuPanelLeft, LuSun } from "react-icons/lu";

import type { LinkRenderer, StudioTarget } from "../../features/routes/routes.js";
import { CODE, HEADING } from "../../features/styles/classes.js";

export type NavItem = {
  readonly id: string;
  readonly label: string;
  readonly icon: ReactNode;
  readonly target: StudioTarget;
  readonly active: boolean;
};

/** A line of the footer: what the studio watches, and whether it is up. */
export type StatusLine = {
  readonly id: string;
  readonly label: string;
  readonly state: "on" | "off" | "warn";
  readonly title?: string;
};

const NAV = "flex items-center gap-2.5 rounded-lg px-3 py-2 text-[15px]";
const NAV_STATES = {
  active: `${NAV} bg-(--erk-accent-soft) font-semibold text-(--erk-accent-text)`,
  inactive: `${NAV} hover:bg-(--erk-canvas)`,
} as const;

const ENTITY = `flex items-center gap-2 rounded-lg border px-3 py-[7px] ${CODE} text-[13px]`;
const ENTITY_STATES = {
  active: `${ENTITY} border-(--erk-accent) bg-(--erk-accent-soft) font-semibold text-(--erk-accent-text)`,
  inactive: `${ENTITY} border-transparent hover:bg-(--erk-canvas)`,
} as const;

const DOTS = {
  on: "bg-(--erk-kind-source) ring-[3px] ring-(--erk-kind-source)/20",
  off: "bg-(--erk-faint)",
  warn: "bg-(--erk-danger)",
} as const;

function Entity({ item, link }: { readonly item: NavItem; readonly link: LinkRenderer }) {
  return link({
    target: item.target,
    className: item.active ? ENTITY_STATES.active : ENTITY_STATES.inactive,
    children: (
      <>
        <span className={`shrink-0 ${item.active ? "text-(--erk-accent)" : "text-(--erk-faint)"}`}>
          {item.icon}
        </span>
        <span className="flex-1 truncate">{item.label}</span>
      </>
    ),
  });
}

function Header({
  brand,
  theme,
  onToggleTheme,
  onHide,
  link,
}: {
  readonly brand: {
    readonly name: string;
    readonly icon: ReactNode;
    readonly target: StudioTarget;
  };
  readonly theme: Theme;
  readonly onToggleTheme: () => void;
  readonly onHide: () => void;
  readonly link: LinkRenderer;
}) {
  return (
    <div className="flex items-center gap-1.5 px-[18px] pt-[18px] pb-3.5">
      {link({
        target: brand.target,
        className: "flex min-w-0 items-center gap-2 text-[15px] font-bold tracking-tight",
        children: (
          <>
            <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-(--erk-accent) text-white">
              {brand.icon}
            </span>
            <span className="truncate">{brand.name}</span>
          </>
        ),
      })}
      <Button
        variant="ghost"
        size="sm"
        isIconOnly
        className="ml-auto size-7 shrink-0 text-(--erk-muted)"
        aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        onPress={onToggleTheme}
      >
        {theme === "dark" ? <LuSun aria-hidden="true" /> : <LuMoon aria-hidden="true" />}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        isIconOnly
        className="size-7 shrink-0 text-(--erk-muted)"
        aria-label="Hide the sidebar"
        onPress={onHide}
      >
        <LuPanelLeft aria-hidden="true" />
      </Button>
    </div>
  );
}

/**
 * The studio's sidebar: the name, the theme switch and the button that folds it away; the search
 * (`search`, a PaletteButton); the host's pages; the schema's models and enums (or tables), each a
 * section; and what the studio watches, at the foot. Pure: every link is the host's (`link`).
 */
export function SidebarFrame({
  brand,
  theme,
  onToggleTheme,
  onHide,
  search,
  pages,
  sections,
  status,
  link,
}: {
  readonly brand: {
    readonly name: string;
    readonly icon: ReactNode;
    readonly target: StudioTarget;
  };
  readonly theme: Theme;
  readonly onToggleTheme: () => void;
  readonly onHide: () => void;
  readonly search?: ReactNode;
  readonly pages: readonly NavItem[];
  readonly sections: readonly { readonly title: string; readonly items: readonly NavItem[] }[];
  readonly status: readonly StatusLine[];
  readonly link: LinkRenderer;
}): ReactNode {
  return (
    <aside className="flex min-h-0 flex-col overflow-y-auto border-r border-(--erk-line) bg-(--erk-surface) text-(--erk-ink)">
      <Header
        brand={brand}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onHide={onHide}
        link={link}
      />
      {search === undefined ? null : <div className="px-2.5 pb-2">{search}</div>}
      <nav className="flex flex-col gap-0.5 px-2.5 pb-3" aria-label="Pages">
        {pages.map((page) => (
          <span key={page.id} className="contents">
            {link({
              target: page.target,
              className: page.active ? NAV_STATES.active : NAV_STATES.inactive,
              children: (
                <>
                  <span className="inline-flex opacity-85">{page.icon}</span>
                  <span>{page.label}</span>
                </>
              ),
            })}
          </span>
        ))}
      </nav>
      {sections
        .filter((section) => section.items.length > 0)
        .map((section) => (
          <div key={section.title} className="px-2.5 pb-2.5">
            <div className={`${HEADING} mb-0 px-3 pt-2.5 pb-1.5`}>{section.title}</div>
            <ul className="m-0 list-none p-0">
              {section.items.map((item) => (
                <li key={item.id}>
                  <Entity item={item} link={link} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      <div
        className={`mt-auto flex flex-col gap-1 border-t border-(--erk-line) px-[18px] py-3 text-(--erk-muted) ${CODE}`}
      >
        {status.map((line) => (
          <div key={line.id} className="flex items-center gap-2">
            <span className={`size-2 shrink-0 rounded-full ${DOTS[line.state]}`} />
            <span className="truncate" title={line.title}>
              {line.label}
            </span>
          </div>
        ))}
      </div>
    </aside>
  );
}
