import type { Meta, StoryObj } from "@storybook/react-vite";
import { Toaster } from "flame-ui";
import {
	ClickToDismissExample,
	CloserExample,
	CompoundExample,
	CustomTimeoutExample,
	DefaultExample,
	DismissExample,
	PauseOnHoverExample,
} from "./toast.examples";

type Story = StoryObj<typeof meta>;

const meta = {
	title: "ui/Toast",
	component: Toaster,
	parameters: {
		docs: {
			description: {
				component:
					"Imperative toast notification system. Call `toast()` to show a notification; it returns the toast id. Call `toast.dismiss(id?)` to close one toast or all. `Toaster` is the live region (`aria-live=\"polite\"` by default; pass `aria-live` to change it) and must be mounted before showing toasts so screen readers announce them. `Toast` no longer adds `role` or `aria-live`; its text is announced by the container. Use `Toast` compound components (`Toast.Title`, `Toast.Description`, `Toast.Closer`) for structured content. Respects `prefers-reduced-motion`: enter/exit `animation` (including a custom one) is skipped. Auto-dismiss pauses for all toasts while the mouse is over a toast or focus is inside one, and resumes from the remaining time.",
			},
		},
	},
	argTypes: {
		placement: {
			control: "select",
			options: ["top-left", "top-right", "bottom-left", "bottom-right"],
			description: "Position of the toast container",
		},
	},
	args: {
		placement: "bottom-left",
	},
	decorators: [
		(Story, { args }) => (
			<>
				<Story />
				<Toaster placement={args.placement} />
			</>
		),
	],
	render: () => <DefaultExample />,
} satisfies Meta<typeof Toaster>;

export const Default: Story = {};

export const Compound: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Use `Toast.Title` and `Toast.Description` for structured content. The `Toaster` live region announces their text.",
			},
			source: {
				code: `
toast(
  <Toast>
    <Toast.Title>Saved</Toast.Title>
    <Toast.Description>Your changes have been saved.</Toast.Description>
  </Toast>
)
				`,
			},
		},
	},
	render: () => <CompoundExample />,
};

export const CustomTimeout: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Pass `{ timeout: ms }` as the second argument to control how long the toast stays visible.",
			},
			source: {
				code: `toast(<div>5 second toast</div>, { timeout: 5000 })`,
			},
		},
	},
	render: () => <CustomTimeoutExample />,
};

export const ClickToDismiss: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Click on any toast without a `Toast.Closer` to dismiss it immediately. This behavior is injected automatically.",
			},
		},
	},
	render: () => <ClickToDismissExample />,
};

export const Closer: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Put `Toast.Closer` inside a toast to dismiss it with a button (keyboard accessible). A toast with a `Toast.Closer` no longer dismisses on click elsewhere. The auto-dismiss timer still runs, but pauses while the button (or anything in the toast) has focus or is hovered. Give the button an accessible name (visible text or `aria-label`).",
			},
			source: {
				code: `
toast(
  <Toast>
    <Toast.Title>Upload complete</Toast.Title>
    <Toast.Closer>
      <button type="button">Close</button>
    </Toast.Closer>
  </Toast>,
  { timeout: 60000 }
)

// or a function child
<Toast.Closer>
  {({ close }) => <button type="button" onClick={close}>Close</button>}
</Toast.Closer>
				`,
			},
		},
	},
	render: () => <CloserExample />,
};

export const Dismiss: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"`toast()` returns the toast id. `toast.dismiss(id)` closes that toast; `toast.dismiss()` closes all. Dismissed toasts play the same exit animation. Unknown or already-closed ids are ignored.",
			},
			source: {
				code: `
const id = toast(<div>Uploading…</div>, { timeout: 60000 })

toast.dismiss(id) // close one
toast.dismiss()   // close all
				`,
			},
		},
	},
	render: () => <DismissExample />,
};

export const PauseOnHover: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"While the mouse is over any toast, or keyboard focus is inside one, every toast stops its auto-dismiss timer. When both end, each toast resumes from its remaining time. Touch does not pause. Each button shows a 5-second toast.",
			},
		},
	},
	render: () => <PauseOnHoverExample />,
};

export const Placement: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Use the `placement` prop on `<Toaster>` to control where toasts appear. Change the placement via controls.",
			},
		},
	},
	args: {
		placement: "top-right",
	},
};

export default meta;
