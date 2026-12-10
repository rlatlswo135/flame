import { Dialog } from "flame-ui";
import { useRef, useState } from "react";

export const KeepMountedExample = () => {
	const [count, setCount] = useState(0);
	return (
		<div>
			<h1>Count: {count}</h1>
			<button type="button" onClick={() => setCount((c) => c + 1)}>
				Increment
			</button>
			<button type="button" onClick={() => setCount((c) => c - 1)}>
				Decrement
			</button>
		</div>
	);
};

export const ChildHandlerAndRefExample = () => {
	const [clickCount, setClickCount] = useState(0);
	const triggerRef = useRef<HTMLButtonElement>(null);

	const handleTriggerClick = () => setClickCount((c) => c + 1);
	const handleFocusTrigger = () => triggerRef.current?.focus();

	return (
		<div style={{ display: "flex", gap: 8, alignItems: "center" }}>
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
			</Dialog>
			<button type="button" onClick={handleFocusTrigger}>
				Trigger에 포커스
			</button>
			<output>클릭 횟수: {clickCount}</output>
		</div>
	);
};
