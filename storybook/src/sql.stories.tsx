import { ColumnsView, FlowView, ParamsPanel, PlanView, SqlEditor, TypeView } from "er-sql-react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { ReactNode } from "react";

import { PLAN, SELECT, statementOf, TABLES, UPDATE } from "./sql.js";

type Props = {
  readonly text: string;
  readonly view: "editor" | "flow" | "columns" | "types" | "params" | "plan";
};

function noop() {
  return undefined;
}

function Editor({ text, theme }: { readonly text: string; readonly theme: "light" | "dark" }) {
  const [value, setValue] = useState(text);
  const statement = statementOf(value.trim() === "" ? "SELECT 1" : value);
  return (
    <SqlEditor
      value={value}
      onChange={setValue}
      dialect="postgresql"
      tables={TABLES}
      diagnostics={statement.diagnostics}
      theme={theme}
    />
  );
}

function Flow({ text, theme }: { readonly text: string; readonly theme: "light" | "dark" }) {
  const [selected, setSelected] = useState<string | null>(null);
  const statement = statementOf(text);
  return (
    <FlowView
      nodes={statement.nodes}
      edges={statement.edges}
      selected={selected}
      onSelect={setSelected}
      theme={theme}
    />
  );
}

function Params({ text }: { readonly text: string }) {
  const [inputs, setInputs] = useState<Readonly<Record<string, string>>>({});
  return (
    <ParamsPanel
      parameters={statementOf(text).parameters}
      inputs={inputs}
      onChange={(key, value) => {
        setInputs({ ...inputs, [key]: value });
      }}
    />
  );
}

/** One of the SQL views over a statement; the theme comes from the toolbar. */
function SqlView({ text, view, theme }: Props & { readonly theme: "light" | "dark" }): ReactNode {
  if (view === "editor") return <Editor text={text} theme={theme} />;
  if (view === "flow") return <Flow text={text} theme={theme} />;
  if (view === "columns") return <ColumnsView statement={statementOf(text)} onOpenTable={noop} />;
  if (view === "types") return <TypeView statement={statementOf(text)} onCopy={noop} />;
  if (view === "params") return <Params text={text} />;
  return <PlanView plan={PLAN} pending={false} error={null} onExplain={noop} />;
}

const meta = {
  title: "SQL views",
  component: SqlView,
  decorators: [
    (Story) => (
      <div className="flex h-[calc(100dvh-3rem)] flex-col">
        <Story />
      </div>
    ),
  ],
  args: { text: SELECT, view: "editor", theme: "light" },
  render: (args, context) => (
    <SqlView {...args} theme={context.globals["theme"] === "dark" ? "dark" : "light"} />
  ),
} satisfies Meta<typeof SqlView>;

export default meta;

type Story = StoryObj<typeof meta>;

/** CodeMirror: the schema completed with types, a hover over any name, problems underlined. */
export const SchemaEditor: Story = {};

/** A mistake the analysis finds: an unknown column, underlined where it is. */
export const EditorWithAMistake: Story = { args: { text: "SELECT nope FROM users" } };

export const DataFlow: Story = { args: { view: "flow" } };

export const WriteFlow: Story = { args: { view: "flow", text: UPDATE } };

export const Columns: Story = { args: { view: "columns" } };

export const Types: Story = { args: { view: "types" } };

export const Parameters: Story = { args: { view: "params" } };

export const Plan: Story = { args: { view: "plan" } };
