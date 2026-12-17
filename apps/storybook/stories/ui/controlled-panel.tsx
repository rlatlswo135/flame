import { type ReactNode, useState } from "react";

// 제어형 예제 공용: 부모가 요청을 반영할지 정하고, 받은 요청값과 횟수를 보여 준다.
export const useRequestLog = <T,>() => {
	const [accept, setAccept] = useState(true);
	const [requests, setRequests] = useState<T[]>([]);

	const record = (next: T) => setRequests((prev) => [...prev, next]);

	return { accept, setAccept, requests, record };
};

type RequestPanelProps<T> = {
	accept: boolean;
	setAccept: (accept: boolean) => void;
	requests: T[];
	children?: ReactNode;
};

export const RequestPanel = <T,>({
	accept,
	setAccept,
	requests,
	children,
}: RequestPanelProps<T>) => (
	<div
		style={{ display: "grid", gap: 8, padding: 8, border: "1px dashed #999" }}
	>
		<label>
			<input
				type="checkbox"
				checked={accept}
				onChange={(event) => setAccept(event.target.checked)}
			/>{" "}
			parent accepts requests
		</label>
		<output>
			requests: {requests.length}
			{requests.length > 0 && ` (last: ${JSON.stringify(requests.at(-1))})`}
		</output>
		{children && <div style={{ display: "flex", gap: 8 }}>{children}</div>}
	</div>
);
