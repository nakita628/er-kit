import type { ReactNode } from "react";

/** A type name: a link to its section when it has one, plain text for scalars. */
export function TypeLink({
  href,
  label,
}: {
  readonly href: string | null;
  readonly label: string;
}): ReactNode {
  if (href === null) {
    return <span className="font-(family-name:--erk-font-mono) text-[12.5px]">{label}</span>;
  }
  return (
    <a
      className="font-(family-name:--erk-font-mono) text-[12.5px] font-semibold text-(--erk-accent-text) hover:underline"
      href={href}
    >
      {label}
    </a>
  );
}
