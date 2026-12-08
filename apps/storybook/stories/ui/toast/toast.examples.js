import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Toast, toast } from "flame-ui";
import { useRef } from "react";
export const DefaultExample = () => (_jsx("button", { type: "button", onClick: () => toast(_jsx("div", { children: "Hello, toast!" })), children: "Show toast" }));
export const CompoundExample = () => (_jsx("button", { type: "button", onClick: () => toast(_jsxs(Toast, { children: [_jsx(Toast.Title, { children: "Saved" }), _jsx(Toast.Description, { children: "Your changes have been saved." })] })), children: "Show compound toast" }));
export const CustomTimeoutExample = () => (_jsx("button", { type: "button", onClick: () => toast(_jsx("div", { children: "I stay for 5 seconds" }), { timeout: 5000 }), children: "Show 5s toast" }));
export const ClickToDismissExample = () => (_jsx("button", { type: "button", onClick: () => toast(_jsx("div", { children: "Click me to dismiss" })), children: "Show dismissible toast" }));
export const CloserExample = () => {
    const showToast = () => {
        toast(_jsxs(Toast, { children: [_jsx(Toast.Title, { children: "Upload complete" }), _jsx(Toast.Description, { children: "Clicking here does not dismiss." }), _jsx(Toast.Closer, { children: _jsx("button", { type: "button", children: "Close" }) })] }), { timeout: 60000 });
    };
    return (_jsx("button", { type: "button", onClick: showToast, children: "Show toast with close button" }));
};
export const DismissExample = () => {
    const lastIdRef = useRef(null);
    const showToast = () => {
        lastIdRef.current = toast(_jsx("div", { children: "Uploading\u2026" }), { timeout: 60000 });
    };
    const dismissLast = () => {
        if (lastIdRef.current === null)
            return;
        toast.dismiss(lastIdRef.current);
        lastIdRef.current = null;
    };
    const dismissAll = () => {
        toast.dismiss();
    };
    return (_jsxs("div", { style: { display: "flex", gap: 8 }, children: [_jsx("button", { type: "button", onClick: showToast, children: "Show toast" }), _jsx("button", { type: "button", onClick: dismissLast, children: "Dismiss last" }), _jsx("button", { type: "button", onClick: dismissAll, children: "Dismiss all" })] }));
};
//# sourceMappingURL=toast.examples.js.map