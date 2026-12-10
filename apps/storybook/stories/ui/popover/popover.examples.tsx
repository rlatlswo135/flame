import { Popover } from "flame-ui";
import { useRef, useState } from "react";

export const FullCustomExample = () => {
	return (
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
		</Popover>
	);
};

type FocusExampleProps = {
	modal?: boolean;
	portal?: boolean;
};

const FocusExample = ({ modal, portal }: FocusExampleProps) => {
	return (
		<div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
			<button type="button">page button before</button>
			<Popover>
				<Popover.Trigger>
					<button type="button">open popover</button>
				</Popover.Trigger>
				<Popover.Content modal={modal} portal={portal}>
					<button type="button">first</button>
					<button type="button">second</button>
				</Popover.Content>
			</Popover>
			<button type="button">page button after</button>
		</div>
	);
};

export const FocusNonModalExample = () => <FocusExample />;

export const FocusModalExample = () => <FocusExample modal />;

export const FocusPortalExample = () => <FocusExample portal />;

export const ChildHandlerAndRefExample = () => {
	const [clickCount, setClickCount] = useState(0);
	const triggerRef = useRef<HTMLButtonElement>(null);

	const handleTriggerClick = () => setClickCount((c) => c + 1);
	const handleFocusTrigger = () => triggerRef.current?.focus();

	return (
		<div style={{ display: "flex", gap: 8, alignItems: "center" }}>
			<Popover>
				<Popover.Trigger>
					<button type="button" onClick={handleTriggerClick} ref={triggerRef}>
						open popover
					</button>
				</Popover.Trigger>
				<Popover.Content>
					<p>Popover content</p>
				</Popover.Content>
			</Popover>
			<button type="button" onClick={handleFocusTrigger}>
				Trigger에 포커스
			</button>
			<output>클릭 횟수: {clickCount}</output>
		</div>
	);
};
