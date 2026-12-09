import { Toast, toast } from "flame-ui";
import { useRef } from "react";

export const DefaultExample = () => (
	<button type="button" onClick={() => toast(<div>Hello, toast!</div>)}>
		Show toast
	</button>
);

export const CompoundExample = () => (
	<button
		type="button"
		onClick={() =>
			toast(
				<Toast>
					<Toast.Title>Saved</Toast.Title>
					<Toast.Description>Your changes have been saved.</Toast.Description>
				</Toast>,
			)
		}
	>
		Show compound toast
	</button>
);

export const CustomTimeoutExample = () => (
	<button
		type="button"
		onClick={() => toast(<div>I stay for 5 seconds</div>, { timeout: 5000 })}
	>
		Show 5s toast
	</button>
);

export const ClickToDismissExample = () => (
	<button type="button" onClick={() => toast(<div>Click me to dismiss</div>)}>
		Show dismissible toast
	</button>
);

export const CloserExample = () => {
	const showToast = () => {
		toast(
			<Toast>
				<Toast.Title>Upload complete</Toast.Title>
				<Toast.Description>Clicking here does not dismiss.</Toast.Description>
				<Toast.Closer>
					<button type="button">Close</button>
				</Toast.Closer>
			</Toast>,
			{ timeout: 60000 },
		);
	};

	return (
		<button type="button" onClick={showToast}>
			Show toast with close button
		</button>
	);
};

export const DismissExample = () => {
	const lastIdRef = useRef<number | null>(null);

	const showToast = () => {
		lastIdRef.current = toast(<div>Uploading…</div>, { timeout: 60000 });
	};

	const dismissLast = () => {
		if (lastIdRef.current === null) return;
		toast.dismiss(lastIdRef.current);
		lastIdRef.current = null;
	};

	const dismissAll = () => {
		toast.dismiss();
	};

	return (
		<div style={{ display: "flex", gap: 8 }}>
			<button type="button" onClick={showToast}>
				Show toast
			</button>
			<button type="button" onClick={dismissLast}>
				Dismiss last
			</button>
			<button type="button" onClick={dismissAll}>
				Dismiss all
			</button>
		</div>
	);
};

export const PauseOnHoverExample = () => {
	const showPlainToast = () => {
		toast(<div>Hover me to pause (5s)</div>, { timeout: 5000 });
	};

	const showCloserToast = () => {
		toast(
			<Toast>
				<Toast.Title>Focus the button to pause (5s)</Toast.Title>
				<Toast.Closer>
					<button type="button">Close</button>
				</Toast.Closer>
			</Toast>,
			{ timeout: 5000 },
		);
	};

	return (
		<div style={{ display: "flex", gap: 8 }}>
			<button type="button" onClick={showPlainToast}>
				Show toast
			</button>
			<button type="button" onClick={showCloserToast}>
				Show toast with close button
			</button>
		</div>
	);
};
