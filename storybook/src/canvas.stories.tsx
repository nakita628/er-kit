import { SchemaCanvas } from "er-chart-react";
import type { DiagramNodeRef, LayoutPositions } from "er-chart-react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { COMPLEX_SCHEMA } from "./complex.js";
import { SCHEMA } from "./schema.js";

const meta = {
  title: "Canvas",
  component: SchemaCanvas,
  decorators: [
    (Story) => (
      <div className="h-[calc(100dvh-3rem)]">
        <Story />
      </div>
    ),
  ],
  args: {
    schema: SCHEMA,
    onOpenNode: fn<(node: DiagramNodeRef) => void>(),
    onPositionsChange: fn<(positions: LayoutPositions) => void>(),
  },
  render: (args, context) => (
    <SchemaCanvas {...args} theme={context.globals["theme"] === "dark" ? "dark" : "light"} />
  ),
} satisfies Meta<typeof SchemaCanvas>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Diagram: Story = {};

/** The host's colours, on the canvas and in the downloads alike. */
export const CustomPalette: Story = {
  args: { palette: { node: "#0f766e", accent: "#0f766e", accentSoft: "#ccfbf1" } },
};

/** Along the grid, turning at right angles round the cards, in place of the curves. */
export const OrthogonalWires: Story = { args: { wireStyle: "orthogonal" } };

/**
 * Sixteen models and five enums — a hub, a tree, a composite key, relations nothing backs — with
 * the wires along the grid, turning at right angles round the cards.
 */
export const ComplexOrthogonal: Story = {
  args: { schema: COMPLEX_SCHEMA, wireStyle: "orthogonal" },
};

export const ComplexOrthogonalDark: Story = {
  args: { schema: COMPLEX_SCHEMA, wireStyle: "orthogonal" },
  globals: { theme: "dark" },
};

/** The same schema with each wire a curve from field to field. */
export const ComplexCurved: Story = { args: { schema: COMPLEX_SCHEMA, wireStyle: "curved" } };

export const ComplexCurvedDark: Story = {
  args: { schema: COMPLEX_SCHEMA, wireStyle: "curved" },
  globals: { theme: "dark" },
};

/** The same schema where there is no room for a diagram: a list of cards. */
export const ComplexPhone: Story = {
  args: { schema: COMPLEX_SCHEMA },
  globals: { viewport: { value: "mobile2", isRotated: false } },
};

/** A statement reads `posts.title` and `users.email`; the tables it leaves alone are dimmed. */
export const Highlighted: Story = {
  args: {
    touched: new Map([
      ["posts", new Set(["title", "author_id"])],
      ["users", new Set(["email"])],
    ]),
  },
};

/** The editor's side panel: no minimap, no downloads. */
export const Compact: Story = { args: { minimap: false, toolbar: null } };

export const Empty: Story = { args: { schema: { models: [], relations: [], enums: [] } } };

/** On a phone: a list of cards that fold shut, with a switch to the diagram. */
export const Phone: Story = { globals: { viewport: { value: "mobile2", isRotated: false } } };

/** The list on any width, as a host that asks for it gets it. */
export const List: Story = { args: { view: "list" } };
