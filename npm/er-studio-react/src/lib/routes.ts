// Where a link in the studio leads, said without a router: the host turns each target into its own
// route (TanStack Router, a hash, a callback) through the `LinkRenderer` it hands the components.
import type { ReactNode } from "react";

export type StudioTarget =
  | { readonly kind: "model"; readonly name: string; readonly field?: string }
  | { readonly kind: "enum"; readonly name: string }
  /** One of the host's own pages, by the id the host gave it. */
  | { readonly kind: "page"; readonly id: string; readonly hash?: string };

export type LinkProps = {
  readonly target: StudioTarget;
  readonly className: string;
  readonly children: ReactNode;
  readonly title?: string;
  readonly "aria-label"?: string;
};

/** The host's link: an anchor (or a router's Link) to the target, with these classes and children. */
export type LinkRenderer = (props: LinkProps) => ReactNode;
