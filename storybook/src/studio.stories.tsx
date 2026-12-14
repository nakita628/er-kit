import type { SchemaField } from "er-diagram-react";
import {
  CommandPaletteView,
  DetailsPanel,
  DiagnosticsList,
  DocsView,
  ErrorBand,
  FieldsTableView,
  ModeSwitch,
  PaletteButton,
  relationsOf,
  schemaEntries,
  SidebarFrame,
  SplitPane,
  StudioShell,
} from "er-studio-react";
import type { Docs, LinkRenderer, StudioField } from "er-studio-react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { ReactNode } from "react";
import { LuBook, LuGitCompare, LuList, LuTable, LuTerminal, LuZap } from "react-icons/lu";

import { SCHEMA } from "./schema.js";

/** A link as a plain anchor, as a host without a router would give it. */
const link: LinkRenderer = ({ target, className, children, title }) => (
  <a
    href={`#${target.kind}-${"name" in target ? target.name : target.id}`}
    className={className}
    title={title}
  >
    {children}
  </a>
);

const NONE: readonly string[] = [];

function studioField(field: SchemaField): StudioField {
  return { ...field, attributes: field.attributes ?? NONE };
}

const USER = SCHEMA.models[0];
const MODEL = {
  primaryKey: USER?.primaryKey ?? null,
  fields: (USER?.fields ?? []).map((field) => studioField(field)),
};

const DOCS: Docs = {
  models: [
    {
      name: "User",
      documentation: "Someone who can sign in",
      directives: [],
      fields: [
        {
          name: "id",
          type: "Int",
          bareTypeName: "Int",
          kind: "scalar",
          directives: ["@id"],
          documentation: null,
          required: true,
        },
        {
          name: "role",
          type: "Role",
          bareTypeName: "Role",
          kind: "enum",
          directives: [],
          documentation: null,
          required: true,
        },
      ],
      operations: [
        {
          name: "findMany",
          description: "Find zero or more Users that match the filter.",
          usage: "const users = await prisma.user.findMany({ where: { role: 'ADMIN' } })",
          inputs: [
            {
              name: "where",
              types: [{ type: "UserWhereInput", isList: false, location: "inputObjectTypes" }],
              required: false,
            },
          ],
          output: { type: "User", required: true, list: true },
        },
      ],
    },
  ],
  inputTypes: [
    {
      name: "UserWhereInput",
      fields: [
        {
          name: "role",
          types: [{ type: "Role", isList: false, location: "enumTypes" }],
          nullable: true,
        },
      ],
    },
  ],
  outputTypes: [],
  enumTypes: [{ name: "Role", values: ["ADMIN", "MEMBER"] }],
};

function noop() {
  return undefined;
}

function Sidebar({
  theme,
  onSearch,
  onHide,
}: {
  readonly theme: "light" | "dark";
  readonly onSearch: () => void;
  readonly onHide: () => void;
}) {
  return (
    <SidebarFrame
      brand={{
        name: "Example Studio",
        icon: <LuZap size={18} />,
        target: { kind: "page", id: "home" },
      }}
      theme={theme}
      onToggleTheme={noop}
      onHide={onHide}
      search={<PaletteButton shortcut="Ctrl K" onPress={onSearch} />}
      pages={[
        {
          id: "schema",
          label: "Schema",
          icon: <LuGitCompare />,
          target: { kind: "page", id: "schema" },
          active: true,
        },
        {
          id: "sql",
          label: "SQL",
          icon: <LuTerminal />,
          target: { kind: "page", id: "sql" },
          active: false,
        },
        {
          id: "docs",
          label: "Docs",
          icon: <LuBook />,
          target: { kind: "page", id: "docs" },
          active: false,
        },
      ]}
      sections={[
        {
          title: "Models",
          items: SCHEMA.models.map((model) => ({
            id: model.name,
            label: model.name,
            icon: <LuTable size={15} />,
            target: { kind: "model", name: model.name },
            active: model.name === "User",
          })),
        },
        {
          title: "Enums",
          items: SCHEMA.enums.map((value) => ({
            id: value.name,
            label: value.name,
            icon: <LuList size={15} />,
            target: { kind: "enum", name: value.name },
            active: false,
          })),
        },
      ]}
      status={[
        { id: "watch", label: "Watching · prisma/schema.prisma", state: "on" },
        { id: "db", label: "No database connected", state: "off" },
      ]}
      link={link}
    />
  );
}

function Shell({
  theme,
  palette,
}: {
  readonly theme: "light" | "dark";
  readonly palette: boolean;
}) {
  const [mode, setMode] = useState<"diagram" | "list">("diagram");
  const [paletteOpen, setPaletteOpen] = useState(palette);
  const [query, setQuery] = useState("");
  const entries = schemaEntries(SCHEMA, { model: noop, enumeration: noop, field: noop });
  return (
    <div className="h-[calc(100dvh-3rem)]">
      <StudioShell
        storageKey="storybook:sidebar"
        bar={<strong className="truncate text-[15px]">Example Studio</strong>}
        sidebar={({ hide }) => (
          <Sidebar
            theme={theme}
            onHide={hide}
            onSearch={() => {
              setPaletteOpen(true);
            }}
          />
        )}
      >
        <div className="flex min-h-0 flex-col">
          <ErrorBand
            error={
              'Error validating: Type "Rol" is neither a built-in type, nor refers to another model.\n  -->  schema.prisma:14'
            }
            diagnostics={[]}
            note="The diagram shows the last valid schema."
            open={false}
            onOpenChange={noop}
          />
          <div className="flex items-center gap-3 border-b border-(--erk-line) px-6 py-2">
            <strong className="text-[15px]">User</strong>
            <ModeSwitch
              modes={["diagram", "list"]}
              selected={mode}
              onSelect={setMode}
              label="View"
            />
          </div>
          <DiagnosticsList
            diagnostics={[
              {
                severity: "error",
                message: 'Unknown column "nme" on users',
                range: { start: 7, end: 10 },
              },
              { severity: "warning", message: "SELECT * reads every column", range: null },
            ]}
            onPick={noop}
          />
          <SplitPane
            direction="row"
            storageKey="storybook:split"
            defaultRatio={0.62}
            label="Resize the details"
            first={
              <FieldsTableView
                names={SCHEMA}
                model={MODEL}
                query=""
                highlight="email"
                link={link}
              />
            }
            second={
              <DetailsPanel
                model={MODEL}
                relations={relationsOf("User", SCHEMA.relations)}
                indexes={["@@index([email])"]}
                link={link}
              />
            }
          />
        </div>
      </StudioShell>
      <CommandPaletteView
        entries={entries}
        open={paletteOpen}
        query={query}
        onQueryChange={setQuery}
        onClose={() => {
          setPaletteOpen(false);
          setQuery("");
        }}
        label="Search the schema"
      />
    </div>
  );
}

function StudioStory({
  view,
  theme,
  palette,
}: {
  readonly view: "shell" | "docs";
  readonly theme: "light" | "dark";
  readonly palette: boolean;
}): ReactNode {
  if (view === "docs") {
    return (
      <div className="flex h-[calc(100dvh-3rem)]">
        <DocsView docs={DOCS} />
      </div>
    );
  }
  return <Shell theme={theme} palette={palette} />;
}

const meta = {
  title: "Studio",
  component: StudioStory,
  args: { view: "shell", theme: "light", palette: false },
  render: (args, context) => (
    <StudioStory {...args} theme={context.globals["theme"] === "dark" ? "dark" : "light"} />
  ),
} satisfies Meta<typeof StudioStory>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The sidebar, the schema's error line, the problem list, and a model's fields beside its details in a split pane. */
export const Screen: Story = {};

export const Documentation: Story = { args: { view: "docs" } };

/** The whole screen on a phone. */
export const ScreenPhone: Story = { globals: { viewport: { value: "mobile2", isRotated: false } } };

export const DocumentationPhone: Story = {
  args: { view: "docs" },
  globals: { viewport: { value: "mobile2", isRotated: false } },
};

/** The command palette over the screen. */
export const Palette: Story = { args: { palette: true } };

export const PalettePhone: Story = {
  args: { palette: true },
  globals: { viewport: { value: "mobile2", isRotated: false } },
};
