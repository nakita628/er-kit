import { Chip } from "@heroui/react";
import { Fragment } from "react";
import type { ReactNode } from "react";

import type { Docs, DocsEnum, DocsType } from "../features/docs/docs.js";
import { refLabel, typeRefAnchor, typeSectionId } from "../features/docs/docs.js";
import { PAGE_TITLE, TH } from "../features/styles/classes.js";
import { TypeLink } from "./ui/type-link.js";

const CELL = "border-b border-(--erk-line) px-3.5 py-2.5 align-top text-[13px]";

function TypeSection({
  type,
  kind,
}: {
  readonly type: DocsType;
  readonly kind: "inputType" | "outputType";
}) {
  return (
    <section
      id={typeSectionId(kind, type.name)}
      className="scroll-mt-4 border-b border-(--erk-line) px-6 py-5"
    >
      <h3 className="m-0 pb-2 font-(family-name:--erk-font-mono) text-[15px] font-bold">
        {type.name}
      </h3>
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className={TH}>Name</th>
            <th className={TH}>Type</th>
            <th className={TH}>Nullable</th>
          </tr>
        </thead>
        <tbody>
          {type.fields.map((field) => (
            <tr key={field.name}>
              <td
                className={`${CELL} font-(family-name:--erk-font-mono) font-semibold whitespace-nowrap`}
              >
                {field.name}
              </td>
              <td className={CELL}>
                {field.types.map((typeRef, index) => (
                  <Fragment key={refLabel(typeRef)}>
                    {index > 0 && <span className="text-(--erk-faint)"> | </span>}
                    <TypeLink href={typeRefAnchor(typeRef)} label={refLabel(typeRef)} />
                  </Fragment>
                ))}
              </td>
              <td className={CELL}>{field.nullable ? <strong>Yes</strong> : "No"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function EnumSection({ type }: { readonly type: DocsEnum }) {
  return (
    <section
      id={typeSectionId("enum", type.name)}
      className="scroll-mt-4 border-b border-(--erk-line) px-6 py-5"
    >
      <h3 className="m-0 pb-2 font-(family-name:--erk-font-mono) text-[15px] font-bold">
        {type.name}
      </h3>
      <div className="flex flex-wrap gap-1.5">
        {type.values.map((value) => (
          <Chip
            key={value}
            color="accent"
            variant="soft"
            size="sm"
            className="font-(family-name:--erk-font-mono)"
          >
            {value}
          </Chip>
        ))}
      </div>
    </section>
  );
}

function GroupHeading({ id, children }: { readonly id: string; readonly children: ReactNode }) {
  return (
    <h2
      id={id}
      className="m-0 scroll-mt-4 border-b border-(--erk-line) px-6 py-4 text-[18px] font-bold"
    >
      {children}
    </h2>
  );
}

/** The Types section: the input types, the output types, then the enums of the Prisma client API. */
export function Types({
  docs,
}: {
  readonly docs: Pick<Docs, "inputTypes" | "outputTypes" | "enumTypes">;
}): ReactNode {
  return (
    <div>
      <h1 id="types" className={`${PAGE_TITLE} scroll-mt-4 border-b border-(--erk-line) px-6 py-5`}>
        Types
      </h1>
      <GroupHeading id="input-types">Input Types · {docs.inputTypes.length}</GroupHeading>
      {docs.inputTypes.map((type) => (
        <TypeSection key={type.name} type={type} kind="inputType" />
      ))}
      <GroupHeading id="output-types">Output Types · {docs.outputTypes.length}</GroupHeading>
      {docs.outputTypes.map((type) => (
        <TypeSection key={type.name} type={type} kind="outputType" />
      ))}
      <GroupHeading id="enum-types">Enum Types · {docs.enumTypes.length}</GroupHeading>
      {docs.enumTypes.map((type) => (
        <EnumSection key={type.name} type={type} />
      ))}
    </div>
  );
}
