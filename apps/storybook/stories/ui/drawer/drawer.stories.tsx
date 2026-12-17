import type { Meta, StoryObj } from "@storybook/react-vite";
import { Drawer } from "flame-ui";
import {
	baseContentStyle,
	ControlledExample,
	CustomControlsExample,
	DefaultExample,
	FormExample,
	NestedExample,
	PLACEMENT_SIZE,
} from "./drawer.examples";

type Story = StoryObj<typeof meta>;

const meta = {
	title: "ui/Drawer",
	component: Drawer,
	subcomponents: {
		"Drawer.Trigger": Drawer.Trigger,
		"Drawer.Content": Drawer.Content,
		"Drawer.Closer": Drawer.Closer,
		"Drawer.Title": Drawer.Title,
		"Drawer.Description": Drawer.Description,
	},
	parameters: {
		docs: {
			description: {
				component:
					"A headless drawer that slides in from any viewport edge. Built on the native `<dialog>` element via `showModal()`: content renders in the top layer (not a portal), focus is trapped while open, ESC closes it, and nested drawers stack automatically through the top layer (no z-index management). Style the native `::backdrop` for an overlay. Slide animations use the Web Animations API and respect `prefers-reduced-motion`.",
			},
		},
	},
	argTypes: {
		placement: {
			control: "select",
			options: ["top", "right", "bottom", "left"],
			description: "Edge of the viewport the drawer slides in from.",
			table: {
				type: { summary: '"top" | "right" | "bottom" | "left"' },
				defaultValue: { summary: '"right"' },
			},
		},
		onOpen: {
			action: "onOpen",
			description: "Called when the drawer opens.",
			table: {
				type: { summary: "() => void" },
			},
		},
		onClose: {
			action: "onClose",
			description: "Called when the drawer closes.",
			table: {
				type: { summary: "() => void" },
			},
		},
		id: {
			control: "text",
			description:
				"Custom id for the dialog element. Auto-generated if omitted.",
			table: {
				type: { summary: "string" },
			},
		},
	},
	args: {
		placement: "right",
	},
	render: ({ placement = "right", ...props }) => (
		<Drawer placement={placement} {...props}>
			<Drawer.Trigger>
				<button type="button">open drawer</button>
			</Drawer.Trigger>
			<Drawer.Content
				style={{ ...baseContentStyle, ...PLACEMENT_SIZE[placement] }}
			>
				<Drawer.Title>Drawer</Drawer.Title>
				<Drawer.Description>
					Slide-in panel content goes here.
				</Drawer.Description>
				<Drawer.Closer>
					<button type="button">close drawer</button>
				</Drawer.Closer>
			</Drawer.Content>
		</Drawer>
	),
} satisfies Meta<typeof Drawer>;

export const Default: Story = {
	parameters: {
		docs: {
			source: {
				code: `
<Drawer placement="right">
  <Drawer.Trigger>
    <button type="button">open drawer</button>
  </Drawer.Trigger>
  <Drawer.Content>
    <Drawer.Title>Drawer</Drawer.Title>
    <Drawer.Description>Slide-in panel content goes here.</Drawer.Description>
    <Drawer.Closer>
      <button type="button">close drawer</button>
    </Drawer.Closer>
  </Drawer.Content>
</Drawer>`,
			},
		},
	},
};

export const Placement: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Drawers can slide in from any edge — `top`, `right`, `bottom`, or `left`.",
			},
			source: {
				code: `
<Drawer placement="left">
  <Drawer.Trigger>
    <button type="button">left</button>
  </Drawer.Trigger>
  <Drawer.Content>...</Drawer.Content>
</Drawer>`,
			},
		},
	},
	render: () => <DefaultExample />,
};

export const CustomControls: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Use render function children to inject custom logic into Trigger and Closer.",
			},
			source: {
				code: `
<Drawer>
  <Drawer.Trigger>
    {({ open }) => (
      <button type="button" onClick={() => { console.log("opening"); open(); }}>
        open drawer
      </button>
    )}
  </Drawer.Trigger>
  <Drawer.Content>
    <Drawer.Title>Custom Controls</Drawer.Title>
    <Drawer.Closer>
      {({ close }) => (
        <button type="button" onClick={() => { console.log("closing"); close(); }}>
          close drawer
        </button>
      )}
    </Drawer.Closer>
  </Drawer.Content>
</Drawer>`,
			},
		},
	},
	render: () => <CustomControlsExample />,
};

export const WithForm: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Form content inside a drawer. Focus is trapped to the drawer while open, and Tab cycles through inputs and action buttons.",
			},
		},
	},
	render: () => <FormExample />,
};

export const Nested: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Nested drawers stack automatically via the native top layer (no z-index management). ESC closes only the topmost drawer, and focus is trapped within the active drawer.",
			},
			source: {
				code: `
<Drawer>
  <Drawer.Trigger>
    <button>open outer</button>
  </Drawer.Trigger>
  <Drawer.Content>
    <Drawer.Title>Outer Drawer</Drawer.Title>
    <Drawer>
      <Drawer.Trigger>
        <button>open inner</button>
      </Drawer.Trigger>
      <Drawer.Content>
        <Drawer.Title>Inner Drawer</Drawer.Title>
        <Drawer.Closer><button>close</button></Drawer.Closer>
      </Drawer.Content>
    </Drawer>
    <Drawer.Closer><button>close outer</button></Drawer.Closer>
  </Drawer.Content>
</Drawer>`,
			},
		},
	},
	render: () => <NestedExample />,
};

export const Controlled: Story = {
	parameters: {
		docs: {
			description: {
				story:
					'Parent-controlled open state via `open` + `onOpenChange`, same rules as Dialog. A rejected close does not play the exit animation. "close, reopen in 100ms" reverts during the exit animation: the drawer stays open with no extra `onOpen`/`onClose`.',
			},
			source: {
				code: `
<Drawer open={open} onOpenChange={setOpen}>
  ...
</Drawer>`,
			},
		},
	},
	render: () => <ControlledExample />,
};

export default meta;
