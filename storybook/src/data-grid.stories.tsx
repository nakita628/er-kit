import { DataGrid } from "er-data-react";
import type { DataRow } from "er-data-react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { makeUsers, USER_FIELDS } from "./users.js";

const ROWS = makeUsers(20);

const meta = {
  title: "Data grid",
  component: DataGrid,
  decorators: [
    (Story) => (
      <div className="h-[calc(100dvh-3rem)]">
        <Story />
      </div>
    ),
  ],
  args: {
    table: "users",
    fields: USER_FIELDS,
    rows: ROWS,
    total: 250,
    skip: 0,
    pageSize: 20,
    search: "",
    onPage: fn<(skip: number) => void>(),
    onSearchChange: fn<(search: string) => void>(),
    onInsert: fn<(values: DataRow) => void>(),
    onUpdate: fn<(key: DataRow, values: DataRow) => void>(),
    onDelete: fn<(keys: readonly DataRow[]) => void>(),
  },
  render: (args, context) => (
    <DataGrid {...args} theme={context.globals["theme"] === "dark" ? "dark" : "light"} />
  ),
} satisfies Meta<typeof DataGrid>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Editable: Story = {};

/** No handlers: the rows to read, no editing offered. */
export const ReadOnly: Story = {
  render: (args, context) => (
    <DataGrid
      table={args.table}
      fields={args.fields}
      rows={args.rows}
      total={args.total}
      skip={args.skip}
      pageSize={20}
      onPage={args.onPage}
      search={args.search}
      onSearchChange={args.onSearchChange}
      theme={context.globals["theme"] === "dark" ? "dark" : "light"}
    />
  ),
};

/** The columns folded away come back after a reload: they are kept under `storageKey`. */
export const RememberedColumns: Story = {
  args: { storageKey: "er-kit:storybook:columns:users", fileName: "users" },
};

/** On a phone: a card per row, edited in the form. */
export const Phone: Story = { globals: { viewport: { value: "mobile2", isRotated: false } } };

export const Loading: Story = { args: { loading: true } };
