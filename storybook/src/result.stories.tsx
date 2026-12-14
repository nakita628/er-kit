import { ResultTable } from "er-data-react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { COLUMNS, ROWS } from "./rows.js";

const meta = {
  title: "Result table",
  component: ResultTable,
  decorators: [
    (Story) => (
      <div className="h-[calc(100dvh-3rem)]">
        <Story />
      </div>
    ),
  ],
  args: { columns: COLUMNS, rows: ROWS, fileName: "users" },
  render: (args, context) => (
    <ResultTable {...args} theme={context.globals["theme"] === "dark" ? "dark" : "light"} />
  ),
} satisfies Meta<typeof ResultTable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Rows: Story = {};

/** On a phone: a card per row, folded shut to its first columns. */
export const Phone: Story = { globals: { viewport: { value: "mobile2", isRotated: false } } };

export const NoRows: Story = { args: { rows: [] } };
