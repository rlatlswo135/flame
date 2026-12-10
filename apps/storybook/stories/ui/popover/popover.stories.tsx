import type { Meta, StoryObj } from "@storybook/react-vite";
import { Popover } from "flame-ui";
import {
	ChildHandlerAndRefExample,
	FocusModalExample,
	FocusNonModalExample,
	FocusPortalExample,
	FullCustomExample,
} from "./popover.examples";

type Story = StoryObj<typeof meta>;

const meta = {
	title: "ui/Popover",
	component: Popover,
	parameters: {
		docs: {
			description: {
				component:
					"A floating content container built on `@floating-ui/react` (peer dependency). Supports click interaction, portal rendering, focus management, and transition animations. By default, opening moves focus into `Popover.Content` without trapping it: tabbing out of the content closes it, and the rest of the page stays available to screen readers. Pass `modal` to `Popover.Content` to trap focus and hide the outside content like a dialog. Use function children on `Popover.Content` for full custom rendering with direct access to Floating UI. See [Floating UI docs](https://floating-ui.com) for positioning options.",
			},
		},
	},
	argTypes: {
		transition: {
			control: "boolean",
			description:
				"Enable transition. Pass `true` for default fade or `UseTransitionStylesProps` for custom. Respects `prefers-reduced-motion`: when the user prefers reduced motion, the transition is skipped and it opens and closes instantly.",
			table: {
				type: { summary: "boolean | UseTransitionStylesProps" },
				defaultValue: { summary: "false" },
			},
		},
		options: {
			description:
				"Forwarded to `useFloating()`. Controls placement, middleware, strategy, etc.",
			table: {
				type: { summary: "UseFloatingOptions" },
			},
		},
		click: {
			description: "Options for `useClick()` interaction hook.",
			table: {
				type: { summary: "UseClickProps" },
			},
		},
		dismiss: {
			description:
				"Options for `useDismiss()` interaction hook. Controls ESC key and outside click behavior.",
			table: {
				type: { summary: "UseDismissProps" },
			},
		},
		role: {
			description: "Options for `useRole()` interaction hook.",
			table: {
				type: { summary: "UseRoleProps" },
			},
		},
	},
	render: (props) => (
		<Popover {...props}>
			<Popover.Trigger>
				<button type="button">open popover</button>
			</Popover.Trigger>
			<Popover.Content>
				<p>Popover content</p>
			</Popover.Content>
		</Popover>
	),
} satisfies Meta<typeof Popover>;

export const Default: Story = {
	parameters: {
		docs: {
			source: {
				code: `
<Popover>
  <Popover.Trigger>
    <button type="button">open popover</button>
  </Popover.Trigger>
  <Popover.Content>
    <p>Popover content</p>
  </Popover.Content>
</Popover>`,
			},
		},
	},
};

export const WithTransition: Story = {
	args: {
		transition: true,
	},
	parameters: {
		docs: {
			description: {
				story:
					"Enable default fade transition. Pass `UseTransitionStylesProps` to customize duration, initial styles, etc.",
			},
			source: {
				code: `
<Popover transition>
  <Popover.Trigger>
    <button type="button">open popover</button>
  </Popover.Trigger>
  <Popover.Content>
    <p>Popover content</p>
  </Popover.Content>
</Popover>`,
			},
		},
	},
};

export const Callbacks: Story = {
	args: {
		onOpen: () => {
			alert("opened");
		},
		onClose: () => {
			alert("closed");
		},
	},
	parameters: {
		docs: {
			description: {
				story:
					"Use `onOpen` and `onClose` callbacks to respond to popover state changes.",
			},
			source: {
				code: `
<Popover
  onOpen={() => alert("opened")}
  onClose={() => alert("closed")}
>
  <Popover.Trigger>
    <button type="button">open popover</button>
  </Popover.Trigger>
  <Popover.Content>
    <p>Popover content</p>
  </Popover.Content>
</Popover>`,
			},
		},
	},
};

export const FullCustom: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Use function children on `Popover.Content` for full control over rendering. Receives `floating` and `interactions` from Floating UI, allowing direct use of `FloatingArrow`, custom styles, and any Floating UI component.",
			},
			source: {
				code: `
<Popover>
  <Popover.Trigger>
    <button type="button">open popover</button>
  </Popover.Trigger>
  <Popover.Content>
    {({ floating, interactions }) => (
      <div
        ref={floating.refs.setFloating}
        style={floating.floatingStyles}
        {...interactions.getFloatingProps()}
      >
        <p>Full custom content</p>
      </div>
    )}
  </Popover.Content>
</Popover>`,
			},
		},
	},
	render: () => <FullCustomExample />,
};

export const FocusNonModal: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Default (non-modal). Opening moves focus to the first focusable element in the content. Tab past the last button to move focus to the next page button; the popover closes. The page is not hidden from screen readers.",
			},
			source: {
				code: `
<button type="button">page button before</button>
<Popover>
  <Popover.Trigger>
    <button type="button">open popover</button>
  </Popover.Trigger>
  <Popover.Content>
    <button type="button">first</button>
    <button type="button">second</button>
  </Popover.Content>
</Popover>
<button type="button">page button after</button>`,
			},
		},
	},
	render: () => <FocusNonModalExample />,
};

export const FocusModal: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"With `modal`, focus is trapped: Tab cycles inside the content, and the outside page is hidden from screen readers (`aria-hidden`/`inert`) until the popover closes.",
			},
			source: {
				code: `
<button type="button">page button before</button>
<Popover>
  <Popover.Trigger>
    <button type="button">open popover</button>
  </Popover.Trigger>
  <Popover.Content modal>
    <button type="button">first</button>
    <button type="button">second</button>
  </Popover.Content>
</Popover>
<button type="button">page button after</button>`,
			},
		},
	},
	render: () => <FocusModalExample />,
};

export const FocusPortal: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"With `portal` (and no `modal`), the content renders at the end of `body`, but tab order still continues from the trigger: tabbing past the last button moves focus to the page button right after the trigger and closes the popover.",
			},
			source: {
				code: `
<button type="button">page button before</button>
<Popover>
  <Popover.Trigger>
    <button type="button">open popover</button>
  </Popover.Trigger>
  <Popover.Content portal>
    <button type="button">first</button>
    <button type="button">second</button>
  </Popover.Content>
</Popover>
<button type="button">page button after</button>`,
			},
		},
	},
	render: () => <FocusPortalExample />,
};

export const ChildHandlerAndRef: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"`onClick` and `ref` on the Trigger's child element are kept alongside Floating UI's own handlers and reference ref, so the popover still opens next to the trigger. Click the trigger to increase the count, and use the focus button to move focus to the trigger through the ref.",
			},
			source: {
				code: `
<Popover>
  <Popover.Trigger>
    <button type="button" onClick={handleTriggerClick} ref={triggerRef}>
      open popover
    </button>
  </Popover.Trigger>
  <Popover.Content>
    <p>Popover content</p>
  </Popover.Content>
</Popover>`,
			},
		},
	},
	render: () => <ChildHandlerAndRefExample />,
};

export default meta;
