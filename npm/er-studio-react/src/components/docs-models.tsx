import { Chip } from "@heroui/react";
import { Fragment } from "react";
import type { ReactNode } from "react";

import type { Docs, DocsModel } from "../features/docs/docs.js";
import { fieldTypeAnchor, refLabel, typeRefAnchor, typeSectionId } from "../features/docs/docs.js";
import { HEADING, PAGE_TITLE, TH } from "../features/styles/classes.js";
import { CodeBlock } from "./ui/code-block.js";
import { TypeLink } from "./ui/type-link.js";

const CELL = "border-b border-(--erk-line) px-3.5 py-2.5 align-top text-[13px]";

function FieldRow({
  field,
  modelName,
}: {
  readonly field: DocsModel["fields"][number];
  readonly modelName: string;
}) {
  return (
    <tr id={`model-${modelName}-${field.name}`} className="scroll-mt-4">
      <td className={`${CELL} font-(family-name:--erk-font-mono) font-semibold whitespace-nowrap`}>
        {field.name}
      </td>
      <td className={CELL}>
        <TypeLink href={fieldTypeAnchor(field)} label={field.type} />
      </td>
      <td className={CELL}>
        <div className="flex flex-wrap gap-1">
          {field.directives.length > 0 ? (
            field.directives.map((directive) => (
              <Chip
                key={directive}
                color="accent"
                variant="soft"
                size="sm"
                className="font-(family-name:--erk-font-mono)"
              >
                {directive}
              </Chip>
            ))
          ) : (
            <span className="text-(--erk-faint)">—</span>
          )}
        </div>
      </td>
      <td className={CELL}>{field.required ? <strong>Yes</strong> : "No"}</td>
      <td className={`${CELL} max-w-[420px] text-(--erk-muted)`}>
        {field.documentation ?? <span className="text-(--erk-faint)">—</span>}
      </td>
    </tr>
  );
}

function Operation({
  operation,
  modelName,
}: {
  readonly operation: DocsModel["operations"][number];
  readonly modelName: string;
}) {
  return (
    <div id={`model-${modelName}-${operation.name}`} className="scroll-mt-4 pt-4">
      <h4 className="m-0 font-(family-name:--erk-font-mono) text-[15px] font-bold">
        {operation.name}
      </h4>
      <p className="m-0 pt-1 pb-3 text-(--erk-muted)">{operation.description}</p>
      <CodeBlock code={operation.usage} />
      <div className={`${HEADING} pt-4 pb-1.5`}>Input</div>
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className={TH}>Name</th>
            <th className={TH}>Type</th>
            <th className={TH}>Required</th>
          </tr>
        </thead>
        <tbody>
          {(operation.inputs ?? []).map((input) => (
            <tr key={input.name}>
              <td
                className={`${CELL} font-(family-name:--erk-font-mono) font-semibold whitespace-nowrap`}
              >
                {input.name}
              </td>
              <td className={CELL}>
                {input.types.map((typeRef, index) => (
                  <Fragment key={refLabel(typeRef)}>
                    {index > 0 && <span className="text-(--erk-faint)"> | </span>}
                    <TypeLink href={typeRefAnchor(typeRef)} label={refLabel(typeRef)} />
                  </Fragment>
                ))}
              </td>
              <td className={CELL}>{input.required ? <strong>Yes</strong> : "No"}</td>
            </tr>
          ))}
          {(operation.inputs ?? []).length === 0 ? (
            <tr>
              <td colSpan={3} className={`${CELL} text-(--erk-faint)`}>
                No arguments
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
      <div className={`${HEADING} pt-4 pb-1.5`}>Output</div>
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[13px]">
        <dt className="font-semibold">Type</dt>
        <dd className="m-0">
          {operation.output.type === null ? (
            <span className="text-(--erk-faint)">—</span>
          ) : (
            <TypeLink
              href={`#${typeSectionId("outputType", operation.output.type)}`}
              label={operation.output.type}
            />
          )}
        </dd>
        <dt className="font-semibold">Required</dt>
        <dd className="m-0">{operation.output.required ? "Yes" : "No"}</dd>
        <dt className="font-semibold">List</dt>
        <dd className="m-0">{operation.output.list ? "Yes" : "No"}</dd>
      </dl>
    </div>
  );
}

function ModelSection({ model }: { readonly model: DocsModel }) {
  return (
    <section
      id={`model-${model.name}`}
      className="scroll-mt-4 border-b border-(--erk-line) px-6 py-6"
    >
      <h2 className="m-0 font-(family-name:--erk-font-mono) text-[20px] font-bold tracking-tight">
        {model.name}
      </h2>
      {(model.documentation ?? "") === "" ? null : (
        <p className="m-0 pt-2 whitespace-pre-wrap text-(--erk-muted)">{model.documentation}</p>
      )}
      {model.directives.length > 0 ? (
        <table className="mt-3 border-collapse">
          <thead>
            <tr>
              <th className={TH}>Name</th>
              <th className={TH}>Value</th>
            </tr>
          </thead>
          <tbody>
            {model.directives.map((directive) => (
              <tr key={`${directive.name}-${directive.values.join(",")}`}>
                <td className={`${CELL} font-(family-name:--erk-font-mono) font-semibold`}>
                  {directive.name}
                </td>
                <td className={`${CELL} font-(family-name:--erk-font-mono)`}>
                  {directive.values.join(", ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      <h3 id={`model-${model.name}-fields`} className={`${HEADING} scroll-mt-4 pt-5 pb-1.5`}>
        Fields
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={TH}>Name</th>
              <th className={TH}>Type</th>
              <th className={TH}>Attributes</th>
              <th className={TH}>Required</th>
              <th className={TH}>Comment</th>
            </tr>
          </thead>
          <tbody>
            {model.fields.map((field) => (
              <FieldRow key={field.name} field={field} modelName={model.name} />
            ))}
          </tbody>
        </table>
      </div>
      <h3 id={`model-${model.name}-operations`} className={`${HEADING} scroll-mt-4 pt-5`}>
        Operations
      </h3>
      <div className="divide-y divide-(--erk-line)">
        {model.operations.map((operation) => (
          <Operation key={operation.name} operation={operation} modelName={model.name} />
        ))}
      </div>
    </section>
  );
}

/** The Models section: every model with its attributes, fields and Prisma client operations. */
export function Models({ docs }: { readonly docs: Pick<Docs, "models"> }): ReactNode {
  return (
    <div>
      <h1
        id="models"
        className={`${PAGE_TITLE} scroll-mt-4 border-b border-(--erk-line) px-6 py-5`}
      >
        Models
      </h1>
      {docs.models.map((model) => (
        <ModelSection key={model.name} model={model} />
      ))}
    </div>
  );
}
