import { Drawer } from "flame-ui";
import { type CSSProperties, useState } from "react";
import { RequestPanel, useRequestLog } from "../controlled-panel";

type Placement = "top" | "right" | "bottom" | "left";

// position과 엣지 도킹은 Drawer가 소유한다. 소비자는 주축 크기만 지정한다.
const PLACEMENT_SIZE: Record<Placement, CSSProperties> = {
	right: { width: "320px" },
	left: { width: "320px" },
	top: { height: "200px" },
	bottom: { height: "200px" },
};

const baseContentStyle: CSSProperties = {
	background: "#fff",
	padding: "24px",
	boxShadow: "0 0 20px rgba(0,0,0,0.15)",
};

export { PLACEMENT_SIZE, baseContentStyle };

export const DefaultExample = () => (
	<div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
		{(["right", "left", "top", "bottom"] as const).map((p) => (
			<Drawer key={p} placement={p}>
				<Drawer.Trigger>
					<button type="button">{p}</button>
				</Drawer.Trigger>
				<Drawer.Content style={{ ...baseContentStyle, ...PLACEMENT_SIZE[p] }}>
					<Drawer.Title>Drawer ({p})</Drawer.Title>
					<Drawer.Description>Slide-in panel content.</Drawer.Description>
					<Drawer.Closer>
						<button type="button">close</button>
					</Drawer.Closer>
				</Drawer.Content>
			</Drawer>
		))}
	</div>
);

export const NestedExample = () => (
	<Drawer>
		<Drawer.Trigger>
			<button type="button">open outer</button>
		</Drawer.Trigger>
		<Drawer.Content style={{ ...baseContentStyle, ...PLACEMENT_SIZE.right }}>
			<Drawer.Title>Outer Drawer</Drawer.Title>
			<Drawer.Description>
				This is the outer drawer. Open the inner one below.
			</Drawer.Description>
			<Drawer>
				<Drawer.Trigger>
					<button type="button">open inner</button>
				</Drawer.Trigger>
				<Drawer.Content
					style={{
						...baseContentStyle,
						...PLACEMENT_SIZE.right,
						width: "280px",
						background: "#f9f9f9",
					}}
				>
					<Drawer.Title>Inner Drawer</Drawer.Title>
					<Drawer.Description>
						ESC closes only this drawer. Focus is trapped here.
					</Drawer.Description>
					<Drawer.Closer>
						<button type="button">close inner</button>
					</Drawer.Closer>
				</Drawer.Content>
			</Drawer>
			<Drawer.Closer>
				<button type="button">close outer</button>
			</Drawer.Closer>
		</Drawer.Content>
	</Drawer>
);

export const CustomControlsExample = () => (
	<Drawer>
		<Drawer.Trigger>
			{({ open }) => (
				<button
					type="button"
					onClick={() => {
						console.log("opening");
						open();
					}}
				>
					open drawer
				</button>
			)}
		</Drawer.Trigger>
		<Drawer.Content style={{ ...baseContentStyle, ...PLACEMENT_SIZE.right }}>
			<Drawer.Title>Custom Controls</Drawer.Title>
			<Drawer.Closer>
				{({ close }) => (
					<button
						type="button"
						onClick={() => {
							console.log("closing");
							close();
						}}
					>
						close drawer
					</button>
				)}
			</Drawer.Closer>
		</Drawer.Content>
	</Drawer>
);

export const FormExample = () => (
	<Drawer placement="right">
		<Drawer.Trigger>
			<button type="button">open form drawer</button>
		</Drawer.Trigger>
		<Drawer.Content style={{ ...baseContentStyle, ...PLACEMENT_SIZE.right }}>
			<Drawer.Title>Edit Profile</Drawer.Title>
			<form
				style={{ display: "flex", flexDirection: "column", gap: "12px" }}
				onSubmit={(e) => e.preventDefault()}
			>
				<label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
					Name
					<input type="text" defaultValue="" />
				</label>
				<label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
					Email
					<input type="email" defaultValue="" />
				</label>
				<div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
					<Drawer.Closer>
						<button type="button">cancel</button>
					</Drawer.Closer>
					<Drawer.Closer>
						<button type="submit">save</button>
					</Drawer.Closer>
				</div>
			</form>
		</Drawer.Content>
	</Drawer>
);

const ControlledDrawer = ({
	initialOpen,
	onRemount,
}: {
	initialOpen: boolean;
	onRemount: (initialOpen: boolean) => void;
}) => {
	const [open, setOpen] = useState(initialOpen);
	const [events, setEvents] = useState({ onOpen: 0, onClose: 0 });
	const log = useRequestLog<boolean>();

	// 퇴장(기본 250ms)이 끝나기 전에 다시 연다.
	const closeThenReopen = () => {
		setOpen(false);
		setTimeout(() => setOpen(true), 100);
	};

	// 모달이 열리면 바깥을 누를 수 없으므로 같은 패널을 안팎에 둔다.
	const panel = (
		<RequestPanel {...log}>
			<button type="button" onClick={() => setOpen(true)}>
				parent: open
			</button>
			<button type="button" onClick={() => setOpen(false)}>
				parent: close
			</button>
			<button type="button" onClick={closeThenReopen}>
				parent: close, reopen in 100ms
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
			<Drawer
				open={open}
				onOpenChange={(next) => {
					log.record(next);
					if (log.accept) setOpen(next);
				}}
				closeOutside
				onOpen={() => setEvents((e) => ({ ...e, onOpen: e.onOpen + 1 }))}
				onClose={() => setEvents((e) => ({ ...e, onClose: e.onClose + 1 }))}
			>
				<Drawer.Trigger>
					<button type="button">open drawer</button>
				</Drawer.Trigger>
				<Drawer.Content
					style={{ ...baseContentStyle, ...PLACEMENT_SIZE.right }}
				>
					<Drawer.Title>Controlled drawer</Drawer.Title>
					<div style={{ display: "grid", gap: 8 }}>
						{status}
						{panel}
						<Drawer.Closer>
							<button type="button">close drawer</button>
						</Drawer.Closer>
					</div>
				</Drawer.Content>
			</Drawer>
		</div>
	);
};

export const ControlledExample = () => {
	const [mount, setMount] = useState({ key: 0, initialOpen: false });
	return (
		<ControlledDrawer
			key={mount.key}
			initialOpen={mount.initialOpen}
			onRemount={(initialOpen) =>
				setMount((m) => ({ key: m.key + 1, initialOpen }))
			}
		/>
	);
};
