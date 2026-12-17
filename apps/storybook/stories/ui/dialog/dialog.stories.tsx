import type { Meta, StoryObj } from "@storybook/react-vite";
import { Dialog } from "flame-ui";
import {
	ChildHandlerAndRefExample,
	ControlledExample,
	KeepMountedExample,
} from "./dialog.examples";

type Story = StoryObj<typeof meta>;

const meta = {
	title: "ui/Dialog",
	component: Dialog,
	parameters: {
		docs: {
			description: {
				component:
					"A wrapper around the HTML dialog element. `Dialog.Content` accepts `DialogHTMLAttributes<HTMLDialogElement>`.",
			},
		},
	},
	argTypes: {
		keepMounted: {
			control: "boolean",
			description: "keep the dialog mounted even when it is not open",
			table: {
				type: { summary: "boolean" },
				defaultValue: { summary: "false" },
			},
		},
		closeOutside: {
			control: "boolean",
			description: "close outside of the dialog",
			table: {
				type: { summary: "boolean" },
				defaultValue: { summary: "false" },
			},
		},
	},
	render: (props) => (
		<Dialog {...props}>
			<Dialog.Trigger>
				<button type="button">open dialog</button>
			</Dialog.Trigger>
			<Dialog.Content
				style={{ width: "300px", height: "300px" }}
				className="dialog-content"
			>
				<Dialog.Title>This is a dialog</Dialog.Title>
				<Dialog.Description>This is a dialog content</Dialog.Description>
				<Dialog.Closer>
					<button type="button">close dialog</button>
				</Dialog.Closer>
			</Dialog.Content>
		</Dialog>
	),
} satisfies Meta<typeof Dialog>;

export const Default: Story = {};

export const KeepMounted: Story = {
	args: {
		keepMounted: true,
	},
	render: (props) => (
		<Dialog {...props}>
			<Dialog.Trigger>
				<button type="button">open dialog</button>
			</Dialog.Trigger>
			<Dialog.Content>
				<Dialog.Title>Keep mounted</Dialog.Title>
				<KeepMountedExample />
				<Dialog.Closer>
					<button type="button">close dialog</button>
				</Dialog.Closer>
			</Dialog.Content>
		</Dialog>
	),
	parameters: {
		docs: {
			description: {
				story:
					"Keep the dialog mounted even when it is not open. Preserves internal state (e.g. form inputs, counters) across open/close cycles.",
			},
		},
	},
};

export const CloseOutside: Story = {
	args: {
		closeOutside: true,
	},
	parameters: {
		docs: {
			description: {
				story: "Close the dialog when clicking outside the backdrop area.",
			},
		},
	},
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
				<Dialog>
					<Dialog.Trigger>
						{({ open }) => (
							<button
								type="button"
								onClick={() => {
									alert("custom-open");
									open();
								}}
							>
								open dialog
							</button>
						)}
					</Dialog.Trigger>
					<Dialog.Content>
						<Dialog.Title>Custom Open</Dialog.Title>
						<Dialog.Closer>
							{({ close }) => (
								<button
									type="button"
									onClick={() => {
										alert("custom-close");
										close();
									}}
								>
									close dialog
								</button>
							)}
						</Dialog.Closer>
					</Dialog.Content>
				</Dialog>
			`,
			},
		},
	},
	render: (props) => (
		<Dialog {...props}>
			<Dialog.Trigger>
				{({ open }) => (
					<button
						type="button"
						onClick={() => {
							alert("custom-open");
							open();
						}}
					>
						open dialog
					</button>
				)}
			</Dialog.Trigger>
			<Dialog.Content>
				<Dialog.Title>Custom Open</Dialog.Title>
				<Dialog.Closer>
					{({ close }) => (
						<button
							type="button"
							onClick={() => {
								alert("custom-close");
								close();
							}}
						>
							close dialog
						</button>
					)}
				</Dialog.Closer>
			</Dialog.Content>
		</Dialog>
	),
};

export const ChildHandlerAndRef: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"`onClick` and `ref` on the Trigger's child element are kept: the child handler runs before the dialog opens, and the ref points to the button. Click the trigger to increase the count, and use the focus button to move focus to the trigger through the ref.",
			},
			source: {
				code: `
<Dialog>
  <Dialog.Trigger>
    <button type="button" onClick={handleTriggerClick} ref={triggerRef}>
      open dialog
    </button>
  </Dialog.Trigger>
  <Dialog.Content>
    <Dialog.Title>Child handler and ref</Dialog.Title>
    <Dialog.Closer>
      <button type="button">close dialog</button>
    </Dialog.Closer>
  </Dialog.Content>
</Dialog>`,
			},
		},
	},
	render: () => <ChildHandlerAndRefExample />,
};

export const Controlled: Story = {
	parameters: {
		docs: {
			description: {
				story:
					'Parent-controlled open state via `open` + `onOpenChange`. Trigger requests `true`; Closer, Esc and outside click request `false`. Toggle "parent accepts requests" off (also inside the dialog) to reject: a rejected close keeps the dialog and focus. `onOpen`/`onClose` count only real transitions. Use remount to start with `open=true`.',
			},
			source: {
				code: `
<Dialog open={open} onOpenChange={setOpen}>
  ...
</Dialog>`,
			},
		},
	},
	render: () => <ControlledExample />,
};

export default meta;
