import type { ReactNode } from "react";

/** The dark band a card is named in: its name, the table it is stored in, and what sits after. */
export function CardHeader({
  name,
  dbName,
  children,
}: {
  readonly name: string;
  readonly dbName: string | null;
  /** The handles, the pill and the open button, after the name. */
  readonly children: ReactNode;
}): ReactNode {
  return (
    <div className="relative flex h-9 items-center gap-2 rounded-t-[7px] bg-(--erk-node) px-2.5 text-(--erk-node-text)">
      <span className="mr-auto flex min-w-0 items-center gap-2">
        <span className="text-[13px] font-bold">{name}</span>
        {dbName === null || dbName === "" ? null : (
          <span className="truncate text-[11px] opacity-60">{dbName}</span>
        )}
      </span>
      {children}
    </div>
  );
}
