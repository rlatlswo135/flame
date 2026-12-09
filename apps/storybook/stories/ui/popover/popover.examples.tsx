import { Popover } from "flame-ui";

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
