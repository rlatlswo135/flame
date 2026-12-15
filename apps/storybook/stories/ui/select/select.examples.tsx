import { Select } from "flame-ui";
import { type ComponentProps, type FormEvent, useState } from "react";

type ControlledSelectProps = Omit<
	ComponentProps<typeof Select>,
	"value" | "defaultValue" | "onChange" | "children"
>;

// Select은 controlled 컴포넌트라 데모에서 value를 useState로 관리한다.
// Storybook args(transition, options 등)는 그대로 Select로 전달된다.
export const ControlledSelect = (props: ControlledSelectProps) => {
	const [value, setValue] = useState("");

	return (
		<Select {...props} value={value} onChange={setValue}>
			<Select.Trigger>
				<button type="button">{value || "과일을 선택하세요"}</button>
			</Select.Trigger>
			<Select.Options>
				<Select.Option value="apple">사과</Select.Option>
				<Select.Option value="banana">바나나</Select.Option>
				<Select.Option value="cherry">체리</Select.Option>
			</Select.Options>
		</Select>
	);
};

export const FullCustomExample = () => {
	const [value, setValue] = useState("");

	return (
		<Select value={value} onChange={setValue}>
			<Select.Trigger>
				<button type="button">{value || "과일을 선택하세요"}</button>
			</Select.Trigger>
			<Select.Options>
				{({ floating, interactions }) => (
					<ul
						ref={floating.refs.setFloating}
						style={floating.floatingStyles}
						{...interactions.getFloatingProps()}
					>
						<Select.Option value="apple">사과</Select.Option>
						<Select.Option value="banana">바나나</Select.Option>
						<Select.Option value="cherry">체리</Select.Option>
					</ul>
				)}
			</Select.Options>
		</Select>
	);
};

type TabOrderVariant = "default" | "fullCustom" | "portal" | "transition";

const FRUIT_OPTIONS = (
	<>
		<Select.Option value="apple">사과</Select.Option>
		<Select.Option value="banana">바나나</Select.Option>
		<Select.Option value="cherry">체리</Select.Option>
	</>
);

// onChange가 몇 번, 어떤 값으로 불렸는지 화면에 보여 준다(브라우저에서 호출 횟수를 확인하기 위함).
const useRecordedChange = () => {
	const [value, setValue] = useState("");
	const [calls, setCalls] = useState<string[]>([]);

	const handleChange = (next: string) => {
		setValue(next);
		setCalls((prev) => [...prev, next]);
	};

	const log = (
		<output>
			onChange 호출 {calls.length}회
			{calls.length > 0 && ` (${calls.join(", ")})`}
		</output>
	);

	return { value, handleChange, log };
};

// [앞][Select][뒤] 배치. 열린 목록에서 Tab/Shift+Tab을 누르면 가리키던 옵션이 선택되고
// 뒤/앞 버튼으로 포커스가 넘어간다.
const TabOrderLayout = ({ variant }: { variant: TabOrderVariant }) => {
	const { value, handleChange, log } = useRecordedChange();

	const options =
		variant === "fullCustom" ? (
			<Select.Options>
				{({ floating, interactions }) => (
					<ul
						ref={floating.refs.setFloating}
						style={floating.floatingStyles}
						{...interactions.getFloatingProps()}
					>
						{FRUIT_OPTIONS}
					</ul>
				)}
			</Select.Options>
		) : (
			<Select.Options portal={variant === "portal"}>
				{FRUIT_OPTIONS}
			</Select.Options>
		);

	return (
		<div>
			<div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
				<button type="button">앞</button>
				<Select
					value={value}
					onChange={handleChange}
					transition={variant === "transition"}
				>
					<Select.Trigger>
						<button type="button">{value || "과일을 선택하세요"}</button>
					</Select.Trigger>
					{options}
				</Select>
				<button type="button">뒤</button>
			</div>
			{log}
		</div>
	);
};

export const TabOrderExample = () => <TabOrderLayout variant="default" />;

export const TabOrderFullCustomExample = () => (
	<TabOrderLayout variant="fullCustom" />
);

export const TabOrderPortalExample = () => <TabOrderLayout variant="portal" />;

export const TabOrderTransitionExample = () => (
	<TabOrderLayout variant="transition" />
);

export const DisabledOptionExample = () => {
	const { value, handleChange, log } = useRecordedChange();

	return (
		<div>
			<div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
				<button type="button">앞</button>
				<Select value={value} onChange={handleChange}>
					<Select.Trigger>
						<button type="button">{value || "과일을 선택하세요"}</button>
					</Select.Trigger>
					<Select.Options>
						<Select.Option value="apple">사과</Select.Option>
						<Select.Option value="banana" disabled>
							바나나 (품절)
						</Select.Option>
						<Select.Option value="cherry">체리</Select.Option>
					</Select.Options>
				</Select>
				<button type="button">뒤</button>
			</div>
			{log}
		</div>
	);
};

// 제출된 FormData를 "key=value" 목록으로 보여준다. 빈 값·누락·중복을 눈으로 구별할 수 있게 그대로 나열한다.
const useSubmittedEntries = () => {
	const [submitted, setSubmitted] = useState<string | null>(null);

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();

		const entries = [...new FormData(event.currentTarget).entries()];
		setSubmitted(entries.map(([key, entry]) => `${key}=${entry}`).join(", "));
	};

	const output = <output>제출된 값: {submitted ?? "(아직 없음)"}</output>;

	return { handleSubmit, output };
};

export const FormSubmitExample = () => {
	const [value, setValue] = useState("banana");
	const { handleSubmit, output } = useSubmittedEntries();

	return (
		<form onSubmit={handleSubmit}>
			<div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
				<Select name="fruit" value={value} onChange={setValue}>
					<Select.Trigger>
						<button type="button">{value || "과일을 선택하세요"}</button>
					</Select.Trigger>
					<Select.Options>{FRUIT_OPTIONS}</Select.Options>
				</Select>
				<button type="submit">제출</button>
				<button type="reset">초기화</button>
			</div>
			{output}
		</form>
	);
};

export const UncontrolledFormExample = () => {
	const { handleSubmit, output } = useSubmittedEntries();

	return (
		<form onSubmit={handleSubmit}>
			<div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
				<Select name="fruit">
					<Select.Trigger>
						<button type="button">
							<Select.Value>{(value) => value || "선택"}</Select.Value>
						</button>
					</Select.Trigger>
					<Select.Options>{FRUIT_OPTIONS}</Select.Options>
				</Select>
				<button type="submit">제출</button>
				<button type="reset">초기화</button>
			</div>
			{output}
		</form>
	);
};

export const ExternalFormExample = () => {
	const { handleSubmit, output } = useSubmittedEntries();

	return (
		<div>
			<div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
				<Select name="fruit" form="external-fruit-form" defaultValue="banana">
					<Select.Trigger>
						<button type="button">
							<Select.Value />
						</button>
					</Select.Trigger>
					<Select.Options>{FRUIT_OPTIONS}</Select.Options>
				</Select>
				<form id="external-fruit-form" onSubmit={handleSubmit}>
					<button type="submit">제출</button>
					<button type="reset">초기화</button>
				</form>
			</div>
			{output}
		</div>
	);
};
