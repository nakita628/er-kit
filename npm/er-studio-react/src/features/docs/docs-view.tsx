import { useEffect } from "react";
import type { ReactNode } from "react";

import { Models } from "../../components/docs-models.js";
import { Types } from "../../components/docs-types.js";
import { Toc } from "../../components/ui/docs-toc.js";
import type { Docs } from "./docs.js";

/**
 * The generated documentation: a table of contents, the models with their client operations, then
 * the client API's types. `hash` is the page's (the router's) hash: the documentation arrives
 * after the page, so a hash in the opening URL has nothing to scroll to until the sections exist,
 * and the browser only scrolls on a click.
 */
export function DocsView({
  docs,
  hash = "",
}: {
  readonly docs: Docs;
  readonly hash?: string;
}): ReactNode {
  useEffect(() => {
    if (hash === "" || docs.models.length === 0) return;
    document
      .querySelector(`#${CSS.escape(decodeURIComponent(hash.replace(/^#/u, "")))}`)
      ?.scrollIntoView();
  }, [hash, docs]);
  return (
    <div className="flex min-h-0 flex-1 overflow-hidden bg-(--erk-canvas) text-(--erk-ink)">
      <Toc docs={docs} />
      <article className="min-h-0 flex-1 overflow-y-auto">
        <Models docs={docs} />
        <Types docs={docs} />
      </article>
    </div>
  );
}
