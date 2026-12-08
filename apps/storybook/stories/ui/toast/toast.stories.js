import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { Toaster } from "flame-ui";
import { ClickToDismissExample, CloserExample, CompoundExample, CustomTimeoutExample, DefaultExample, DismissExample, } from "./toast.examples";
const meta = {
    title: "ui/Toast",
    component: Toaster,
    parameters: {
        docs: {
            description: {
                component: "Imperative toast notification system. Call `toast()` to show a notification; it returns the toast id. Call `toast.dismiss(id?)` to close one toast or all. Use `Toast` compound components (`Toast.Title`, `Toast.Description`, `Toast.Closer`) for structured, accessible content.",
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
        (Story, { args }) => (_jsxs(_Fragment, { children: [_jsx(Story, {}), _jsx(Toaster, { placement: args.placement })] })),
    ],
    render: () => _jsx(DefaultExample, {}),
};
export const Default = {};
export const Compound = {
    parameters: {
        docs: {
            description: {
                story: "Use `Toast.Title` and `Toast.Description` for accessible structured content with `aria-labelledby` and `aria-describedby`.",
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
    render: () => _jsx(CompoundExample, {}),
};
export const CustomTimeout = {
    parameters: {
        docs: {
            description: {
                story: "Pass `{ timeout: ms }` as the second argument to control how long the toast stays visible.",
            },
            source: {
                code: `toast(<div>5 second toast</div>, { timeout: 5000 })`,
            },
        },
    },
    render: () => _jsx(CustomTimeoutExample, {}),
};
export const ClickToDismiss = {
    parameters: {
        docs: {
            description: {
                story: "Click on any toast without a `Toast.Closer` to dismiss it immediately. This behavior is injected automatically.",
            },
        },
    },
    render: () => _jsx(ClickToDismissExample, {}),
};
export const Closer = {
    parameters: {
        docs: {
            description: {
                story: "Put `Toast.Closer` inside a toast to dismiss it with a button (keyboard accessible). A toast with a `Toast.Closer` no longer dismisses on click elsewhere. The auto-dismiss timer still runs. Give the button an accessible name (visible text or `aria-label`).",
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
    render: () => _jsx(CloserExample, {}),
};
export const Dismiss = {
    parameters: {
        docs: {
            description: {
                story: "`toast()` returns the toast id. `toast.dismiss(id)` closes that toast; `toast.dismiss()` closes all. Dismissed toasts play the same exit animation. Unknown or already-closed ids are ignored.",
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
    render: () => _jsx(DismissExample, {}),
};
export const Placement = {
    parameters: {
        docs: {
            description: {
                story: "Use the `placement` prop on `<Toaster>` to control where toasts appear. Change the placement via controls.",
            },
        },
    },
    args: {
        placement: "top-right",
    },
};
export default meta;
//# sourceMappingURL=toast.stories.js.map