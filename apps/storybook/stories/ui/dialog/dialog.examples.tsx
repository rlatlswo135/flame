import { Dialog } from "flame-ui";
import { useRef, useState } from "react";
import { RequestPanel, useRequestLog } from "../controlled-panel";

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

const ControlledDialog = ({
	initialOpen,
	onRemount,
}: {
	initialOpen: boolean;
	onRemount: (initialOpen: boolean) => void;
}) => {
	const [open, setOpen] = useState(initialOpen);
	const [events, setEvents] = useState({ onOpen: 0, onClose: 0 });
	const log = useRequestLog<boolean>();

	// 모달이 열리면 바깥을 누를 수 없으므로 같은 패널을 안팎에 둔다.
	const panel = (
		<RequestPanel {...log}>
			<button type="button" onClick={() => setOpen(true)}>
				parent: open
			</button>
			<button type="button" onClick={() => setOpen(false)}>
				parent: close
			</button>
		</RequestPanel>
	);
	const status = (
		<output>
			open: {String(open)} · onOpen {events.onOpen} · onClose {events.onClose}
		</output>
	);

	return (
		<div style={{ display: "grid", gap: 8 }}>
			{status}
			{panel}
			<button type="button" onClick={() => onRemount(!initialOpen)}>
				remount with open={String(!initialOpen)}
			</button>
			<Dialog
				open={open}
				onOpenChange={(next) => {
					log.record(next);
					if (log.accept) setOpen(next);
				}}
				closeOutside
				onOpen={() => setEvents((e) => ({ ...e, onOpen: e.onOpen + 1 }))}
				onClose={() => setEvents((e) => ({ ...e, onClose: e.onClose + 1 }))}
			>
				<Dialog.Trigger>
					<button type="button">open dialog</button>
				</Dialog.Trigger>
				<Dialog.Content>
					<Dialog.Title>Controlled dialog</Dialog.Title>
					<div style={{ display: "grid", gap: 8 }}>
						{status}
						{panel}
						<Dialog.Closer>
							<button type="button">close dialog</button>
						</Dialog.Closer>
					</div>
				</Dialog.Content>
			</Dialog>
		</div>
	);
};

export const ControlledExample = () => {
	const [mount, setMount] = useState({ key: 0, initialOpen: false });
	return (
		<ControlledDialog
			key={mount.key}
			initialOpen={mount.initialOpen}
			onRemount={(initialOpen) =>
				setMount((m) => ({ key: m.key + 1, initialOpen }))
			}
		/>
	);
};
