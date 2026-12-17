import { Accordion } from "flame-ui";
import { useState } from "react";
import { RequestPanel, useRequestLog } from "../controlled-panel";

export const InitialOpenExample = () => (
	<Accordion>
		<Accordion.Item initialOpen>
			<Accordion.Trigger>
				<button type="button">Initially Open</button>
			</Accordion.Trigger>
			<Accordion.Content>
				<p>This item is open by default.</p>
			</Accordion.Content>
		</Accordion.Item>
		<Accordion.Item>
			<Accordion.Trigger>
				<button type="button">Collapsed</button>
			</Accordion.Trigger>
			<Accordion.Content>
				<p>This item starts collapsed.</p>
			</Accordion.Content>
		</Accordion.Item>
	</Accordion>
);

const ITEMS = ["a", "b", "c"];

const ControlledItems = () =>
	ITEMS.map((key) => (
		<Accordion.Item key={key} value={key}>
			<Accordion.Trigger>
				<button type="button">Item {key.toUpperCase()}</button>
			</Accordion.Trigger>
			<Accordion.Content>
				<p>Content of item {key.toUpperCase()}.</p>
			</Accordion.Content>
		</Accordion.Item>
	));

const SingleControlled = () => {
	const [value, setValue] = useState<string | null>("a");
	const log = useRequestLog<string | null>();

	return (
		<section>
			<h4>single (value: {JSON.stringify(value)})</h4>
			<RequestPanel {...log}>
				<button type="button" onClick={() => setValue("b")}>
					parent: open B
				</button>
				<button type="button" onClick={() => setValue(null)}>
					parent: close all
				</button>
			</RequestPanel>
			<Accordion
				single
				value={value}
				onChange={(next) => {
					log.record(next);
					if (log.accept) setValue(next);
				}}
			>
				<ControlledItems />
			</Accordion>
		</section>
	);
};

const MultipleControlled = () => {
	const [value, setValue] = useState<string[]>(["a"]);
	const log = useRequestLog<string[]>();

	return (
		<section>
			<h4>multiple (value: {JSON.stringify(value)})</h4>
			<RequestPanel {...log}>
				<button type="button" onClick={() => setValue(["b", "c"])}>
					parent: open B, C
				</button>
				<button type="button" onClick={() => setValue([])}>
					parent: close all
				</button>
			</RequestPanel>
			<Accordion
				value={value}
				onChange={(next) => {
					log.record(next);
					if (log.accept) setValue(next);
				}}
			>
				<ControlledItems />
			</Accordion>
		</section>
	);
};

export const ControlledExample = () => (
	<div style={{ display: "grid", gap: 24 }}>
		<SingleControlled />
		<MultipleControlled />
	</div>
);
