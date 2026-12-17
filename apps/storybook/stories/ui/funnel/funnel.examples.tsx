import { Funnel } from "flame-ui";
import { useState } from "react";
import { RequestPanel, useRequestLog } from "../controlled-panel";

export const FormExample = () => {
	const [name, setName] = useState("");
	return (
		<div>
			<h3>Step with Form State</h3>
			<input
				type="text"
				value={name}
				onChange={(e) => setName(e.target.value)}
				placeholder="Enter your name"
			/>
			<p>Current value: {name}</p>
		</div>
	);
};

export const ControlledExample = () => {
	const [value, setValue] = useState(0);
	const log = useRequestLog<number>();

	return (
		<div style={{ display: "grid", gap: 12 }}>
			<h4>value: {value}</h4>
			<RequestPanel {...log}>
				<button type="button" onClick={() => setValue(0)}>
					parent: go to 0
				</button>
				<button type="button" onClick={() => setValue(5)}>
					parent: set 5 (invalid, renders nothing)
				</button>
			</RequestPanel>
			<Funnel
				value={value}
				onChange={(next) => {
					log.record(next);
					if (log.accept) setValue(next);
				}}
			>
				{[1, 2, 3].map((n) => (
					<Funnel.Step key={n}>
						{({ jump }) => (
							<div>
								<h3>Step {n}</h3>
								<Funnel.Prev>
									<button type="button">Prev</button>
								</Funnel.Prev>
								<Funnel.Next>
									<button type="button">Next</button>
								</Funnel.Next>
								<button type="button" onClick={() => jump(2)}>
									jump(2)
								</button>
							</div>
						)}
					</Funnel.Step>
				))}
			</Funnel>
		</div>
	);
};
