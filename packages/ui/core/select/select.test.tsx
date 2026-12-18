import {
	act,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Select, type SelectRootProps } from "./select";

type ControlledSelectProps = Extract<SelectRootProps, { value: string }>;

const renderSelect = (props?: Partial<ControlledSelectProps>) => {
	const user = userEvent.setup();
	const onChange = props?.onChange ?? vi.fn();

	render(
		<Select value={props?.value ?? ""} onChange={onChange} {...props}>
			<Select.Trigger>
				<button type="button">선택</button>
			</Select.Trigger>
			<Select.Options data-testid="options">
				<Select.Option value="apple">사과</Select.Option>
				<Select.Option value="banana">바나나</Select.Option>
				<Select.Option value="cherry">체리</Select.Option>
			</Select.Options>
		</Select>,
	);

	return { user, onChange };
};

describe("Select", () => {
	describe("클릭 인터랙션", () => {
		it("Trigger 클릭 시 Options가 열린다", async () => {
			const { user } = renderSelect();
			await user.click(screen.getByText("선택"));
			expect(screen.getByTestId("options")).toBeInTheDocument();
		});

		it("열린 상태에서 Trigger 재클릭 시 닫힌다", async () => {
			const { user } = renderSelect();
			await user.click(screen.getByText("선택"));
			await user.click(screen.getByText("선택"));
			expect(screen.queryByTestId("options")).not.toBeInTheDocument();
		});
	});

	describe("Option 선택", () => {
		it("Option 클릭 시 onChange가 해당 value로 호출된다", async () => {
			const { user, onChange } = renderSelect();
			await user.click(screen.getByText("선택"));
			await user.click(screen.getByText("바나나"));
			expect(onChange).toHaveBeenCalledWith("banana");
		});

		it("Option 클릭 시 onChange가 한 번만 호출된다", async () => {
			const { user, onChange } = renderSelect();
			await user.click(screen.getByText("선택"));
			await user.click(screen.getByText("사과"));
			expect(onChange).toHaveBeenCalledOnce();
		});

		it("Option 클릭 시 Options가 닫힌다", async () => {
			const { user } = renderSelect();
			await user.click(screen.getByText("선택"));
			await user.click(screen.getByText("바나나"));
			expect(screen.queryByTestId("options")).not.toBeInTheDocument();
		});
	});

	describe("dismiss", () => {
		it("외부 클릭 시 Options가 닫힌다", async () => {
			const { user } = renderSelect();
			await user.click(screen.getByText("선택"));
			await user.click(document.body);
			expect(screen.queryByTestId("options")).not.toBeInTheDocument();
		});

		it("Escape 키로 Options가 닫힌다", async () => {
			const { user } = renderSelect();
			await user.click(screen.getByText("선택"));
			await user.keyboard("{Escape}");
			expect(screen.queryByTestId("options")).not.toBeInTheDocument();
		});
	});

	describe("콜백", () => {
		it("열릴 때 onOpen이 호출된다", async () => {
			const onOpen = vi.fn();
			const { user } = renderSelect({ onOpen });
			await user.click(screen.getByText("선택"));
			expect(onOpen).toHaveBeenCalledOnce();
		});

		it("닫힐 때 onClose가 호출된다", async () => {
			const onClose = vi.fn();
			const { user } = renderSelect({ onClose });
			await user.click(screen.getByText("선택"));
			await user.click(screen.getByText("바나나"));
			expect(onClose).toHaveBeenCalledOnce();
		});
	});

	describe("ARIA", () => {
		it("Trigger는 combobox이고 listbox를 연다고 알린다", () => {
			renderSelect();
			const trigger = screen.getByRole("combobox");
			expect(trigger).toHaveAttribute("aria-haspopup", "listbox");
			expect(trigger).toHaveAttribute("aria-expanded", "false");
		});

		it("열리면 listbox와 option이 노출되고 선택된 option만 aria-selected다", async () => {
			const { user } = renderSelect({ value: "banana" });
			await user.click(screen.getByRole("combobox"));

			expect(screen.getByRole("listbox")).toBeInTheDocument();
			// 열려 있는 동안은 modal 포커스 관리가 바깥(Trigger 포함)을 접근성 트리에서 숨긴다.
			expect(screen.getByRole("combobox", { hidden: true })).toHaveAttribute(
				"aria-expanded",
				"true",
			);
			expect(screen.getByRole("option", { name: "바나나" })).toHaveAttribute(
				"aria-selected",
				"true",
			);
			expect(screen.getByRole("option", { name: "사과" })).toHaveAttribute(
				"aria-selected",
				"false",
			);
		});
	});

	describe("키보드", () => {
		const openByKeyboard = async (user: ReturnType<typeof userEvent.setup>) => {
			await user.tab();
			await user.keyboard("{Enter}");
		};

		it("열리면 첫 옵션에 포커스가 간다", async () => {
			const { user } = renderSelect();
			await openByKeyboard(user);
			await waitFor(() => expect(screen.getByText("사과")).toHaveFocus());
		});

		it("선택된 값이 있으면 열릴 때 그 옵션에 포커스가 간다", async () => {
			const { user } = renderSelect({ value: "cherry" });
			await openByKeyboard(user);
			await waitFor(() => expect(screen.getByText("체리")).toHaveFocus());
		});

		it("ArrowDown/ArrowUp으로 옵션 사이를 이동한다", async () => {
			const { user } = renderSelect();
			await openByKeyboard(user);
			await waitFor(() => expect(screen.getByText("사과")).toHaveFocus());

			await user.keyboard("{ArrowDown}");
			expect(screen.getByText("바나나")).toHaveFocus();

			await user.keyboard("{ArrowDown}");
			expect(screen.getByText("체리")).toHaveFocus();

			await user.keyboard("{ArrowUp}");
			expect(screen.getByText("바나나")).toHaveFocus();
		});

		it("끝에서 순환하지 않는다", async () => {
			const { user } = renderSelect({ value: "cherry" });
			await openByKeyboard(user);
			await waitFor(() => expect(screen.getByText("체리")).toHaveFocus());

			await user.keyboard("{ArrowDown}");
			expect(screen.getByText("체리")).toHaveFocus();
		});

		it("Home/End로 처음/끝 옵션으로 이동한다", async () => {
			const { user } = renderSelect();
			await openByKeyboard(user);
			await waitFor(() => expect(screen.getByText("사과")).toHaveFocus());

			await user.keyboard("{End}");
			expect(screen.getByText("체리")).toHaveFocus();

			await user.keyboard("{Home}");
			expect(screen.getByText("사과")).toHaveFocus();
		});

		it("가리키고 있는 옵션만 탭 순서에 들어간다 (roving tabindex)", async () => {
			const { user } = renderSelect();
			await openByKeyboard(user);
			await waitFor(() => expect(screen.getByText("사과")).toHaveFocus());

			expect(screen.getByText("사과")).toHaveAttribute("tabindex", "0");
			expect(screen.getByText("바나나")).toHaveAttribute("tabindex", "-1");
			expect(screen.getByText("체리")).toHaveAttribute("tabindex", "-1");
		});

		it("Enter로 가리키던 옵션을 선택하고 닫는다", async () => {
			const { user, onChange } = renderSelect();
			await openByKeyboard(user);
			await waitFor(() => expect(screen.getByText("사과")).toHaveFocus());

			await user.keyboard("{ArrowDown}{Enter}");

			expect(onChange).toHaveBeenCalledExactlyOnceWith("banana");
			expect(screen.queryByTestId("options")).not.toBeInTheDocument();
		});

		it("Space로 가리키던 옵션을 선택하고 닫는다", async () => {
			const { user, onChange } = renderSelect();
			await openByKeyboard(user);
			await waitFor(() => expect(screen.getByText("사과")).toHaveFocus());

			await user.keyboard("{ArrowDown}{ArrowDown} ");

			expect(onChange).toHaveBeenCalledExactlyOnceWith("cherry");
			expect(screen.queryByTestId("options")).not.toBeInTheDocument();
		});

		it("선택 후 포커스가 Trigger로 돌아간다", async () => {
			const { user } = renderSelect();
			await openByKeyboard(user);
			await waitFor(() => expect(screen.getByText("사과")).toHaveFocus());

			await user.keyboard("{Enter}");

			await waitFor(() => expect(screen.getByText("선택")).toHaveFocus());
		});

		it("닫힌 Trigger에서 ArrowDown을 누르면 열린다", async () => {
			const { user } = renderSelect();
			await user.tab();
			await user.keyboard("{ArrowDown}");
			expect(screen.getByTestId("options")).toBeInTheDocument();
		});

		it("글자를 입력하면 해당 옵션으로 이동한다 (타입어헤드)", async () => {
			const { user } = renderSelect();
			await openByKeyboard(user);
			await waitFor(() => expect(screen.getByText("사과")).toHaveFocus());

			await user.keyboard("체");
			expect(screen.getByText("체리")).toHaveFocus();
		});

		it("label prop이 있으면 타입어헤드는 label을 기준으로 한다", async () => {
			const user = userEvent.setup();
			render(
				<Select value="" onChange={vi.fn()}>
					<Select.Trigger>
						<button type="button">선택</button>
					</Select.Trigger>
					<Select.Options>
						<Select.Option value="apple">사과</Select.Option>
						<Select.Option value="kiwi" label="kiwi">
							🥝
						</Select.Option>
					</Select.Options>
				</Select>,
			);
			await openByKeyboard(user);
			await waitFor(() => expect(screen.getByText("사과")).toHaveFocus());

			await user.keyboard("k");
			expect(screen.getByText("🥝")).toHaveFocus();
		});
	});

	describe("Option 핸들러 합성", () => {
		it("소비자가 준 onClick도 함께 호출된다", async () => {
			const user = userEvent.setup();
			const onChange = vi.fn();
			const onClick = vi.fn();
			render(
				<Select value="" onChange={onChange}>
					<Select.Trigger>
						<button type="button">선택</button>
					</Select.Trigger>
					<Select.Options>
						<Select.Option value="apple" onClick={onClick}>
							사과
						</Select.Option>
					</Select.Options>
				</Select>,
			);
			await user.click(screen.getByText("선택"));
			await user.click(screen.getByText("사과"));

			expect(onClick).toHaveBeenCalledOnce();
			expect(onChange).toHaveBeenCalledExactlyOnceWith("apple");
		});
	});

	describe("이름(Label)", () => {
		const renderNamed = ({
			label = true,
			triggerProps,
			optionsProps,
		}: {
			label?: boolean;
			triggerProps?: Record<string, string>;
			optionsProps?: Record<string, string>;
		} = {}) => {
			const user = userEvent.setup();

			render(
				<Select value="" onChange={vi.fn()}>
					{label && <Select.Label>과일</Select.Label>}
					<Select.Trigger>
						<button type="button" {...triggerProps}>
							선택
						</button>
					</Select.Trigger>
					<Select.Options {...optionsProps}>
						<Select.Option value="apple">사과</Select.Option>
					</Select.Options>
				</Select>,
			);

			return { user };
		};

		it("Label이 있으면 Trigger의 이름이 된다", () => {
			renderNamed();
			expect(
				screen.getByRole("combobox", { name: "과일" }),
			).toBeInTheDocument();
		});

		it("Label이 있으면 listbox의 이름도 된다", async () => {
			const { user } = renderNamed();
			await user.click(screen.getByText("선택"));
			expect(screen.getByRole("listbox", { name: "과일" })).toBeInTheDocument();
		});

		it("Trigger에 직접 준 aria-label이 Label보다 우선한다", async () => {
			const { user } = renderNamed({
				triggerProps: { "aria-label": "좋아하는 과일" },
			});

			const trigger = screen.getByRole("combobox", { name: "좋아하는 과일" });
			expect(trigger).not.toHaveAttribute("aria-labelledby");

			await user.click(trigger);
			expect(
				screen.getByRole("listbox", { name: "좋아하는 과일" }),
			).toBeInTheDocument();
		});

		it("Label 없이 Trigger에 aria-label만 줘도 listbox가 이름을 물려받는다", async () => {
			const { user } = renderNamed({
				label: false,
				triggerProps: { "aria-label": "과일" },
			});
			await user.click(screen.getByText("선택"));
			expect(screen.getByRole("listbox", { name: "과일" })).toBeInTheDocument();
		});

		it("Options에 직접 준 aria-label이 가장 우선한다", async () => {
			const { user } = renderNamed({
				optionsProps: { "aria-label": "과일 목록" },
			});
			await user.click(screen.getByText("선택"));

			const listbox = screen.getByRole("listbox", { name: "과일 목록" });
			expect(listbox).not.toHaveAttribute("aria-labelledby");
		});

		it("Label도 aria-label도 없으면 이름 속성을 붙이지 않는다", async () => {
			const { user } = renderNamed({ label: false });
			const trigger = screen.getByRole("combobox");
			expect(trigger).not.toHaveAttribute("aria-labelledby");

			await user.click(trigger);
			const listbox = screen.getByRole("listbox");
			expect(listbox).not.toHaveAttribute("aria-labelledby");
			expect(listbox).not.toHaveAttribute("aria-label");
		});

		it("Label을 클릭하면 Trigger로 포커스가 가고 열리지는 않는다", async () => {
			const { user } = renderNamed();
			await user.click(screen.getByText("과일"));

			expect(screen.getByText("선택")).toHaveFocus();
			expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
		});
	});

	describe("Trigger 자식에 준 핸들러와 ref", () => {
		const SelectWithChildRef = ({
			onKeyDown,
			onRef,
		}: {
			onKeyDown: () => void;
			onRef: (el: HTMLButtonElement | null) => void;
		}) => {
			const [, setTick] = useState(0);

			return (
				<>
					<button type="button" onClick={() => setTick((t) => t + 1)}>
						리렌더
					</button>
					<Select value="" onChange={vi.fn()}>
						<Select.Trigger>
							<button
								type="button"
								onKeyDown={onKeyDown}
								ref={(el) => onRef(el)}
							>
								선택
							</button>
						</Select.Trigger>
						<Select.Options data-testid="options">
							<Select.Option value="apple">사과</Select.Option>
							<Select.Option value="banana">바나나</Select.Option>
						</Select.Options>
					</Select>
				</>
			);
		};

		it("자식 onKeyDown이 호출되고, ArrowDown으로 목록이 열리며, 인라인 callback ref가 리렌더 뒤에도 그 요소를 받는다", async () => {
			const user = userEvent.setup();
			const onKeyDown = vi.fn();
			const onRef = vi.fn();
			render(<SelectWithChildRef onKeyDown={onKeyDown} onRef={onRef} />);
			const trigger = screen.getByText("선택");

			trigger.focus();
			await user.keyboard("{ArrowDown}");
			expect(onKeyDown).toHaveBeenCalled();
			expect(screen.getByTestId("options")).toBeInTheDocument();
			expect(onRef).toHaveBeenLastCalledWith(trigger);

			// 부모 리렌더: 인라인 callback ref가 새로 만들어져도 목록은 열린 채다.
			fireEvent.click(screen.getByText("리렌더"));
			expect(screen.getByTestId("options")).toBeInTheDocument();
			expect(onRef).toHaveBeenLastCalledWith(trigger);
		});
	});

	describe("render function children의 포커스", () => {
		const renderFullCustom = (value = "") => {
			const user = userEvent.setup();
			const onChange = vi.fn();

			render(
				<>
					<Select value={value} onChange={onChange}>
						<Select.Trigger>
							<button type="button">선택</button>
						</Select.Trigger>
						<Select.Options>
							{({ floating, interactions }) => (
								<ul
									data-testid="options"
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
					<button type="button">바깥</button>
				</>,
			);

			return { user, onChange };
		};

		it("옵션을 클릭해 선택하면 닫히고 포커스가 Trigger에 있다", async () => {
			const { user, onChange } = renderFullCustom();
			await user.click(screen.getByText("선택"));
			await user.click(screen.getByText("바나나"));

			expect(onChange).toHaveBeenCalledExactlyOnceWith("banana");
			expect(screen.queryByTestId("options")).not.toBeInTheDocument();
			await waitFor(() => expect(screen.getByText("선택")).toHaveFocus());
		});

		it("Enter로 선택하면 닫히고 포커스가 Trigger에 있다", async () => {
			const { user } = renderFullCustom();
			await user.click(screen.getByText("선택"));
			await waitFor(() => expect(screen.getByText("사과")).toHaveFocus());

			await user.keyboard("{Enter}");

			expect(screen.queryByTestId("options")).not.toBeInTheDocument();
			await waitFor(() => expect(screen.getByText("선택")).toHaveFocus());
		});

		it("Escape로 닫으면 포커스가 Trigger에 있다", async () => {
			const { user } = renderFullCustom();
			await user.click(screen.getByText("선택"));
			await waitFor(() => expect(screen.getByText("사과")).toHaveFocus());

			await user.keyboard("{Escape}");

			expect(screen.queryByTestId("options")).not.toBeInTheDocument();
			await waitFor(() => expect(screen.getByText("선택")).toHaveFocus());
		});

		it("바깥 버튼을 클릭해 닫으면 포커스가 그 버튼에 남는다", async () => {
			const { user } = renderFullCustom();
			await user.click(screen.getByText("선택"));
			await waitFor(() => expect(screen.getByText("사과")).toHaveFocus());

			await user.click(screen.getByText("바깥"));

			expect(screen.queryByTestId("options")).not.toBeInTheDocument();
			// Trigger로 되돌리는 처리가 늦게 끼어들지 않는지 한 틱 기다린 뒤 본다.
			await new Promise((resolve) => setTimeout(resolve, 0));
			expect(screen.getByText("바깥")).toHaveFocus();
		});

		it("값이 있으면 열릴 때 그 옵션에 포커스가 간다", async () => {
			const { user } = renderFullCustom("banana");
			await user.click(screen.getByText("선택"));
			await waitFor(() => expect(screen.getByText("바나나")).toHaveFocus());
		});

		it("값이 없으면 열릴 때 첫 옵션에 포커스가 간다", async () => {
			const { user } = renderFullCustom();
			await user.click(screen.getByText("선택"));
			await waitFor(() => expect(screen.getByText("사과")).toHaveFocus());
		});
	});
	describe("Tab으로 고르고 넘어가기", () => {
		type Variant =
			| "default"
			| "renderFunction"
			| "portal"
			| "transition"
			| "renderFunctionTransition";

		const OPTIONS = (
			<>
				<Select.Option value="apple">사과</Select.Option>
				<Select.Option value="banana">바나나</Select.Option>
				<Select.Option value="cherry">체리</Select.Option>
			</>
		);

		const renderTabOrder = (variant: Variant) => {
			const user = userEvent.setup();
			const onChange = vi.fn();

			const isRenderFunction =
				variant === "renderFunction" || variant === "renderFunctionTransition";
			const hasTransition =
				variant === "transition" || variant === "renderFunctionTransition";

			const options = isRenderFunction ? (
				<Select.Options>
					{({ floating, interactions }) => (
						<ul
							ref={floating.refs.setFloating}
							style={floating.floatingStyles}
							{...interactions.getFloatingProps()}
						>
							{OPTIONS}
						</ul>
					)}
				</Select.Options>
			) : (
				<Select.Options portal={variant === "portal"}>{OPTIONS}</Select.Options>
			);

			render(
				<>
					<button type="button">앞</button>
					<Select value="" onChange={onChange} transition={hasTransition}>
						<Select.Trigger>
							<button type="button">선택</button>
						</Select.Trigger>
						{options}
					</Select>
					<button type="button">뒤</button>
				</>,
			);

			return { user, onChange, trigger: screen.getByText("선택") };
		};

		// user-event의 Tab은 keydown을 받은 요소 기준으로 다음 요소를 계산해, 핸들러가 옮긴 포커스를
		// 반영하지 못한다. 그래서 keydown만 보내고 "기본 동작을 막지 않았고, 그 순간 포커스가 Trigger에
		// 있다"를 확인한다. 브라우저는 이 상태에서 Trigger의 다음/이전 요소로 포커스를 보낸다.
		const pressTab = (shiftKey = false) =>
			fireEvent.keyDown(document.activeElement as Element, {
				key: "Tab",
				shiftKey,
			});

		describe.each<Variant>([
			"default",
			"renderFunction",
			"portal",
			"transition",
			"renderFunctionTransition",
		])("%s", (variant) => {
			it("ArrowDown으로 가리킨 옵션을 Tab이 선택하고, 닫은 뒤 Trigger 기준으로 넘긴다", async () => {
				const { user, onChange, trigger } = renderTabOrder(variant);
				await user.click(trigger);
				await waitFor(() => expect(screen.getByText("사과")).toHaveFocus());
				await user.keyboard("{ArrowDown}");

				const isDefaultAllowed = pressTab();

				expect(isDefaultAllowed).toBe(true);
				expect(onChange).toHaveBeenCalledExactlyOnceWith("banana");
				expect(trigger).toHaveAttribute("aria-expanded", "false");
				expect(trigger).toHaveFocus();
			});

			it("Shift+Tab도 가리킨 옵션을 선택하고, 닫은 뒤 Trigger 기준으로 넘긴다", async () => {
				const { user, onChange, trigger } = renderTabOrder(variant);
				await user.click(trigger);
				await waitFor(() => expect(screen.getByText("사과")).toHaveFocus());
				await user.keyboard("{ArrowDown}");

				const isDefaultAllowed = pressTab(true);

				expect(isDefaultAllowed).toBe(true);
				expect(onChange).toHaveBeenCalledExactlyOnceWith("banana");
				expect(trigger).toHaveAttribute("aria-expanded", "false");
				expect(trigger).toHaveFocus();
			});

			it("가리키는 옵션이 없으면 Tab은 선택 없이 닫고 넘긴다", async () => {
				const { user, onChange, trigger } = renderTabOrder(variant);
				await user.click(trigger);
				await user.hover(screen.getByText("바나나"));
				await user.unhover(screen.getByText("바나나"));
				expect(screen.getByText("바나나")).toHaveAttribute(
					"data-active",
					"false",
				);

				const isDefaultAllowed = pressTab();

				expect(isDefaultAllowed).toBe(true);
				expect(onChange).not.toHaveBeenCalled();
				expect(trigger).toHaveAttribute("aria-expanded", "false");
				expect(trigger).toHaveFocus();
			});
		});
	});
	describe("disabled 옵션", () => {
		const renderWithDisabled = (disabledValue: "apple" | "banana") => {
			const user = userEvent.setup();
			const onChange = vi.fn();

			render(
				<>
					<Select value="" onChange={onChange}>
						<Select.Trigger>
							<button type="button">선택</button>
						</Select.Trigger>
						<Select.Options data-testid="options">
							<Select.Option value="apple" disabled={disabledValue === "apple"}>
								사과
							</Select.Option>
							<Select.Option
								value="banana"
								disabled={disabledValue === "banana"}
							>
								바나나
							</Select.Option>
							<Select.Option value="cherry">체리</Select.Option>
						</Select.Options>
					</Select>
					<button type="button">뒤</button>
				</>,
			);

			return { user, onChange, trigger: screen.getByText("선택") };
		};

		it("disabled 옵션에는 aria-disabled와 data-disabled가 붙고 방향키가 건너뛴다", async () => {
			const { user, trigger } = renderWithDisabled("banana");
			await user.click(trigger);
			await waitFor(() => expect(screen.getByText("사과")).toHaveFocus());

			const banana = screen.getByText("바나나");
			expect(banana).toHaveAttribute("aria-disabled", "true");
			expect(banana).toHaveAttribute("data-disabled");
			expect(screen.getByText("사과")).not.toHaveAttribute("data-disabled");

			await user.keyboard("{ArrowDown}");
			expect(screen.getByText("체리")).toHaveFocus();
		});

		it("disabled 옵션을 클릭해도 선택되지 않고, 열린 채이며, 가리켜지거나 포커스를 받지 않는다", async () => {
			const onClick = vi.fn();
			const user = userEvent.setup();
			const onChange = vi.fn();
			render(
				<>
					<Select value="" onChange={onChange}>
						<Select.Trigger>
							<button type="button">선택</button>
						</Select.Trigger>
						<Select.Options data-testid="options">
							<Select.Option value="apple">사과</Select.Option>
							<Select.Option value="banana" disabled onClick={onClick}>
								바나나
							</Select.Option>
							<Select.Option value="cherry">체리</Select.Option>
						</Select.Options>
					</Select>
					<button type="button">뒤</button>
				</>,
			);
			const trigger = screen.getByText("선택");
			await user.click(trigger);
			const banana = screen.getByText("바나나");

			await user.click(banana);

			expect(onClick).toHaveBeenCalledOnce();
			expect(onChange).not.toHaveBeenCalled();
			expect(screen.getByTestId("options")).toBeInTheDocument();
			expect(banana).not.toHaveFocus();

			await user.hover(banana);
			expect(banana).toHaveAttribute("data-active", "false");

			fireEvent.keyDown(document.activeElement as Element, { key: "Tab" });

			expect(onChange).not.toHaveBeenCalledWith("banana");
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(trigger).toHaveFocus();
		});

		it("타입어헤드가 disabled 옵션으로 가지 않는다", async () => {
			const { user, trigger } = renderWithDisabled("banana");
			await user.click(trigger);
			await waitFor(() => expect(screen.getByText("사과")).toHaveFocus());

			await user.keyboard("바");

			expect(screen.getByText("바나나")).not.toHaveFocus();
		});

		it("첫 옵션이 disabled이고 값이 없으면 열릴 때 다음 옵션에 포커스가 가고, Home도 그 옵션이다", async () => {
			const { user, trigger } = renderWithDisabled("apple");
			await user.click(trigger);
			await waitFor(() => expect(screen.getByText("바나나")).toHaveFocus());

			await user.keyboard("{End}{Home}");

			expect(screen.getByText("바나나")).toHaveFocus();
		});

		it("disabled 옵션은 Enter·Space로도 선택되지 않는다", async () => {
			const { user, onChange, trigger } = renderWithDisabled("banana");
			await user.click(trigger);
			await waitFor(() => expect(screen.getByText("사과")).toHaveFocus());
			const banana = screen.getByText("바나나");

			fireEvent.keyDown(banana, { key: "Enter" });
			fireEvent.keyUp(banana, { key: " " });

			expect(onChange).not.toHaveBeenCalled();
			expect(screen.getByTestId("options")).toBeInTheDocument();
		});
	});
	describe("값 관리", () => {
		// 타입 검사(tsc)만 하는 조합. 실행하지 않는다.
		const propCombinations = () => {
			const onChange = (_: string) => {};
			const onOpenChange = (_: boolean) => {};
			return [
				<Select value="a" onChange={onChange} key="controlled" />,
				<Select
					value="a"
					onChange={onChange}
					open
					onOpenChange={onOpenChange}
					key="controlled-open"
				/>,
				<Select key="uncontrolled" />,
				<Select defaultValue="a" key="uncontrolled-default" />,
				<Select
					defaultValue="a"
					onChange={onChange}
					key="uncontrolled-change"
				/>,
				<Select
					defaultValue="a"
					open
					onOpenChange={onOpenChange}
					key="uncontrolled-open"
				/>,
				// @ts-expect-error value만 주면 onChange가 없어 바꿀 수 없다
				<Select value="a" key="value-only" />,
				// @ts-expect-error value와 defaultValue는 함께 줄 수 없다
				<Select
					value="a"
					defaultValue="b"
					onChange={onChange}
					key="value-and-default"
				/>,
			];
		};
		void propCombinations;

		const isSelected = (name: string) =>
			screen.getByRole("option", { name }).getAttribute("aria-selected") ===
			"true";

		const UncontrolledSelect = (props: {
			defaultValue?: string;
			onChange?: (value: string) => void;
		}) => (
			<Select {...props}>
				<Select.Trigger>
					<button type="button">선택</button>
				</Select.Trigger>
				<Select.Options data-testid="options">
					<Select.Option value="apple">사과</Select.Option>
					<Select.Option value="banana">바나나</Select.Option>
					<Select.Option value="disabled" disabled>
						품절
					</Select.Option>
					<Select.Option value="cherry">체리</Select.Option>
				</Select.Options>
			</Select>
		);

		it("비제어형은 defaultValue에서 시작하고, 확정할 때만 바뀌며 확정마다 한 번 통지한다", async () => {
			const user = userEvent.setup();
			const onChange = vi.fn();
			const { rerender } = render(
				<UncontrolledSelect defaultValue="banana" onChange={onChange} />,
			);

			await user.click(screen.getByText("선택"));
			expect(isSelected("바나나")).toBe(true);

			// 확정하지 않은 동작: disabled 클릭, Escape
			await user.click(screen.getByText("품절"));
			await user.keyboard("{Escape}");
			expect(onChange).not.toHaveBeenCalled();

			await user.click(screen.getByText("선택"));
			expect(isSelected("바나나")).toBe(true);

			// 바나나 → (품절 건너뜀) → 체리, Tab으로 확정
			await user.keyboard("{ArrowDown}{Tab}");
			expect(onChange).toHaveBeenCalledTimes(1);
			expect(onChange).toHaveBeenLastCalledWith("cherry");

			// 같은 값 재선택도 확정이다
			await user.click(screen.getByText("선택"));
			expect(isSelected("체리")).toBe(true);
			await user.click(screen.getByText("체리"));
			expect(onChange).toHaveBeenCalledTimes(2);
			expect(onChange).toHaveBeenLastCalledWith("cherry");

			// 기본값은 첫 마운트 값으로 고정된다
			rerender(<UncontrolledSelect defaultValue="apple" onChange={onChange} />);
			await user.click(screen.getByText("선택"));
			expect(isSelected("체리")).toBe(true);
		});

		it("비제어형은 onChange 없이도 선택된다", async () => {
			const user = userEvent.setup();
			render(<UncontrolledSelect />);

			await user.click(screen.getByText("선택"));
			await user.click(screen.getByText("체리"));
			await user.click(screen.getByText("선택"));

			expect(isSelected("체리")).toBe(true);
		});

		it("제어형은 부모가 반영하지 않으면 통지만 오고 값은 그대로다", async () => {
			const { user, onChange } = renderSelect({ value: "banana" });

			await user.click(screen.getByText("선택"));
			await user.click(screen.getByText("체리"));
			expect(onChange).toHaveBeenCalledWith("cherry");

			await user.click(screen.getByText("선택"));
			expect(isSelected("바나나")).toBe(true);
		});
	});

	describe("Value", () => {
		const ValueSelect = ({
			render,
		}: {
			render?: (value: string) => React.ReactNode;
		}) => (
			<Select defaultValue="">
				<Select.Trigger>
					<button type="button" data-testid="trigger">
						<Select.Value>{render}</Select.Value>
					</button>
				</Select.Trigger>
				<Select.Options>
					<Select.Option value="apple">사과</Select.Option>
					<Select.Option value="cherry">체리</Select.Option>
				</Select.Options>
			</Select>
		);

		it("자식이 없으면 현재 값을 그대로 보여준다", async () => {
			const user = userEvent.setup();
			render(<ValueSelect />);
			const trigger = screen.getByTestId("trigger");
			expect(trigger).toBeEmptyDOMElement();

			await user.click(trigger);
			await user.click(screen.getByRole("option", { name: "체리" }));

			expect(trigger.innerHTML).toBe("cherry");
		});

		it("자식 함수가 있으면 그 결과를 래퍼 없이 보여준다", async () => {
			const user = userEvent.setup();
			render(
				<ValueSelect
					render={(value) => (value === "" ? "선택" : <b>{value}</b>)}
				/>,
			);
			const trigger = screen.getByTestId("trigger");
			expect(trigger.innerHTML).toBe("선택");

			await user.click(trigger);
			await user.click(screen.getByRole("option", { name: "체리" }));

			expect(trigger.innerHTML).toBe("<b>cherry</b>");
		});
	});

	describe("폼 제출(name)", () => {
		const FormSelect = ({
			name,
			onSubmit,
		}: {
			name?: string;
			onSubmit: (data: FormData) => void;
		}) => {
			const [value, setValue] = useState("banana");

			const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
				event.preventDefault();
				onSubmit(new FormData(event.currentTarget));
			};

			return (
				<form onSubmit={handleSubmit}>
					<Select name={name} value={value} onChange={setValue}>
						<Select.Trigger>
							<button type="button">선택</button>
						</Select.Trigger>
						<Select.Options>
							<Select.Option value="apple">사과</Select.Option>
							<Select.Option value="banana">바나나</Select.Option>
							<Select.Option value="cherry">체리</Select.Option>
						</Select.Options>
					</Select>
					<button type="submit">제출</button>
				</form>
			);
		};

		it("name을 주면 현재 값이 FormData에 실리고, 값을 바꾸면 바뀐 값이 실린다", async () => {
			const user = userEvent.setup();
			const onSubmit = vi.fn();
			render(<FormSelect name="fruit" onSubmit={onSubmit} />);

			await user.click(screen.getByText("제출"));
			expect(onSubmit.mock.lastCall?.[0].get("fruit")).toBe("banana");

			await user.click(screen.getByText("선택"));
			await user.click(screen.getByText("체리"));
			await user.click(screen.getByText("제출"));
			expect(onSubmit.mock.lastCall?.[0].get("fruit")).toBe("cherry");
		});

		it("name이 없으면 FormData에 항목이 없다", async () => {
			const user = userEvent.setup();
			const onSubmit = vi.fn();
			render(<FormSelect onSubmit={onSubmit} />);

			await user.click(screen.getByText("제출"));

			expect(onSubmit).toHaveBeenCalledOnce();
			const [data] = onSubmit.mock.calls[0];
			expect([...data.keys()]).toEqual([]);
		});
	});
	describe("폼 연결과 초기화", () => {
		const FRUITS = (
			<Select.Options>
				<Select.Option value="apple">사과</Select.Option>
				<Select.Option value="banana">바나나</Select.Option>
				<Select.Option value="disabled" disabled>
					품절
				</Select.Option>
				<Select.Option value="cherry">체리</Select.Option>
			</Select.Options>
		);

		const FruitTrigger = () => (
			<Select.Trigger>
				<button type="button" data-testid="trigger">
					<Select.Value>
						{(value) => (value === "" ? "선택" : value)}
					</Select.Value>
				</button>
			</Select.Trigger>
		);

		const submitted = (form: HTMLFormElement) =>
			new FormData(form).getAll("fruit");

		const getForm = (testId: string) =>
			screen.getByTestId(testId) as HTMLFormElement;

		const getHiddenInput = (container: HTMLElement) =>
			container.querySelector('input[type="hidden"]');

		const choose = async (
			user: ReturnType<typeof userEvent.setup>,
			name: string,
		) => {
			await user.click(screen.getByTestId("trigger"));
			await user.click(screen.getByRole("option", { name }));
		};

		const isSelected = (name: string) =>
			screen.getByRole("option", { name }).getAttribute("aria-selected") ===
			"true";

		// reset 처리는 이벤트가 끝난 다음 태스크에서 반영된다.
		const resetForm = async (
			user: ReturnType<typeof userEvent.setup>,
			testId: string,
		) => {
			await user.click(within(getForm(testId)).getByText("초기화"));
			await act(() => new Promise((resolve) => setTimeout(resolve)));
		};

		it("name만 주면 빈 값으로 시작해 선택값이 제출되고, 초기화하면 빈 값으로 돌아간다", async () => {
			const user = userEvent.setup();
			render(
				<form data-testid="form">
					<Select name="fruit">
						<FruitTrigger />
						{FRUITS}
					</Select>
					<button type="reset">초기화</button>
				</form>,
			);
			const form = getForm("form");
			const trigger = screen.getByTestId("trigger");

			expect(trigger).toHaveTextContent("선택");
			expect(submitted(form)).toEqual([""]);

			await choose(user, "체리");
			await user.click(trigger);
			expect(trigger).toHaveTextContent("cherry");
			expect(isSelected("체리")).toBe(true);
			await user.keyboard("{Escape}");
			expect(submitted(form)).toEqual(["cherry"]);

			await resetForm(user, "form");
			expect(trigger).toHaveTextContent("선택");
			expect(submitted(form)).toEqual([""]);
		});

		it("비제어형 초기화는 첫 마운트의 defaultValue로 돌아가고 통지하지 않는다", async () => {
			const user = userEvent.setup();
			const onChange = vi.fn();
			const Fixture = ({ defaultValue }: { defaultValue: string }) => (
				<form data-testid="form">
					<Select name="fruit" defaultValue={defaultValue} onChange={onChange}>
						<FruitTrigger />
						{FRUITS}
					</Select>
					<button type="reset">초기화</button>
				</form>
			);
			const { rerender } = render(<Fixture defaultValue="banana" />);

			await choose(user, "체리");
			rerender(<Fixture defaultValue="apple" />);
			expect(screen.getByTestId("trigger")).toHaveTextContent("cherry");
			expect(onChange).toHaveBeenCalledTimes(1);

			await resetForm(user, "form");
			expect(screen.getByTestId("trigger")).toHaveTextContent("banana");
			expect(submitted(getForm("form"))).toEqual(["banana"]);
			expect(onChange).toHaveBeenCalledTimes(1);
		});

		it("제어형은 초기화해도 부모 값을 유지하고, 부모가 onReset에서 바꾼 값을 따른다", async () => {
			const user = userEvent.setup();
			const onChange = vi.fn();
			let resetTo: string | null = null;
			const Fixture = () => {
				const [value, setValue] = useState("banana");
				const handleChange = (next: string) => {
					onChange(next);
					setValue(next);
				};
				return (
					<form
						data-testid="form"
						onReset={() => {
							if (resetTo !== null) setValue(resetTo);
						}}
					>
						<Select name="fruit" value={value} onChange={handleChange}>
							<FruitTrigger />
							{FRUITS}
						</Select>
						<button type="reset">초기화</button>
					</form>
				);
			};
			render(<Fixture />);

			await choose(user, "체리");
			await resetForm(user, "form");
			expect(screen.getByTestId("trigger")).toHaveTextContent("cherry");
			expect(submitted(getForm("form"))).toEqual(["cherry"]);

			resetTo = "apple";
			await resetForm(user, "form");
			expect(screen.getByTestId("trigger")).toHaveTextContent("apple");
			expect(submitted(getForm("form"))).toEqual(["apple"]);
			expect(onChange).toHaveBeenCalledTimes(1);
		});

		it("외부 폼을 지정하면 그 폼에만 제출되고, 그 폼의 취소되지 않은 reset에만 복원된다", async () => {
			const user = userEvent.setup();
			let cancelReset = true;
			render(
				<>
					<form
						id="external"
						data-testid="external"
						onReset={(event) => {
							if (cancelReset) event.preventDefault();
						}}
					>
						<button type="reset">초기화</button>
					</form>
					<form data-testid="wrapping">
						<Select name="fruit" form="external" defaultValue="banana">
							<FruitTrigger />
							{FRUITS}
						</Select>
						<button type="reset">초기화</button>
					</form>
				</>,
			);
			const trigger = screen.getByTestId("trigger");

			await choose(user, "체리");
			expect(submitted(getForm("external"))).toEqual(["cherry"]);
			// 감싼 폼에서 빠지는 것은 form 속성의 브라우저 동작이다(jsdom은 form 속성을 무시한다).
			expect(getHiddenInput(getForm("wrapping"))).toHaveAttribute(
				"form",
				"external",
			);

			await resetForm(user, "wrapping");
			expect(trigger).toHaveTextContent("cherry");

			await resetForm(user, "external");
			expect(trigger).toHaveTextContent("cherry");
			expect(submitted(getForm("external"))).toEqual(["cherry"]);

			cancelReset = false;
			await resetForm(user, "external");
			expect(trigger).toHaveTextContent("banana");
			expect(submitted(getForm("external"))).toEqual(["banana"]);
		});

		it("연결 폼이 바뀌면 이전 폼에서 예약한 초기화를 모두 취소한다", async () => {
			const user = userEvent.setup();
			const Fixture = ({ form }: { form: string }) => (
				<>
					<form id="previous" data-testid="previous" />
					<form id="next" data-testid="next">
						<button type="reset">초기화</button>
					</form>
					<Select form={form} defaultValue="banana">
						<FruitTrigger />
						{FRUITS}
					</Select>
				</>
			);
			const { rerender } = render(<Fixture form="previous" />);
			const trigger = screen.getByTestId("trigger");
			await choose(user, "체리");

			fireEvent.reset(getForm("previous"));
			fireEvent.reset(getForm("previous"));
			rerender(<Fixture form="next" />);
			await act(() => new Promise((resolve) => setTimeout(resolve)));

			expect(trigger).toHaveTextContent("cherry");
			await resetForm(user, "next");
			expect(trigger).toHaveTextContent("banana");
		});

		it("지정한 id의 폼이 없으면 어느 폼의 제출·초기화에도 참여하지 않는다", async () => {
			const user = userEvent.setup();
			render(
				<>
					<form id="external" data-testid="external">
						<button type="reset">초기화</button>
					</form>
					<form data-testid="wrapping">
						<Select name="fruit" form="missing" defaultValue="banana">
							<FruitTrigger />
							{FRUITS}
						</Select>
						<button type="reset">초기화</button>
					</form>
				</>,
			);

			await choose(user, "체리");
			expect(submitted(getForm("external"))).toEqual([]);
			// 없는 id를 가리키는 form 속성은 브라우저에서 어느 폼에도 속하지 않는다(jsdom은 form 속성을 무시한다).
			expect(getHiddenInput(getForm("wrapping"))).toHaveAttribute(
				"form",
				"missing",
			);

			await resetForm(user, "external");
			await resetForm(user, "wrapping");
			expect(screen.getByTestId("trigger")).toHaveTextContent("cherry");
		});

		it.each([
			{ label: "외부 폼", form: "external", resetTarget: "external" },
			{ label: "Trigger를 감싼 폼", form: undefined, resetTarget: "wrapping" },
		])("name 없이 $label에 연결되면 초기화로 복원되고 제출 항목은 없다", async ({
			form,
			resetTarget,
		}) => {
			const user = userEvent.setup();
			render(
				<>
					<form id="external" data-testid="external">
						<button type="reset">초기화</button>
					</form>
					<form data-testid="wrapping">
						<Select form={form} defaultValue="banana">
							<FruitTrigger />
							{FRUITS}
						</Select>
						<button type="reset">초기화</button>
					</form>
				</>,
			);

			await choose(user, "체리");
			await resetForm(user, resetTarget);

			expect(screen.getByTestId("trigger")).toHaveTextContent("banana");
			expect([...new FormData(getForm("external")).keys()]).toEqual([]);
			expect([...new FormData(getForm("wrapping")).keys()]).toEqual([]);
		});
	});
	describe("선택 위치 기억", () => {
		type ParentProps = { initialValue?: string; firstDisabled?: boolean };

		// 부모가 값을 들고 있다. 바깥 버튼으로 닫힌 동안 값을 바꿀 수 있다.
		const Parent = ({ initialValue = "", firstDisabled }: ParentProps) => {
			const [value, setValue] = useState(initialValue);
			return (
				<>
					<button type="button" onClick={() => setValue("cherry")}>
						체리로
					</button>
					<button type="button" onClick={() => setValue("melon")}>
						없는 값으로
					</button>
					<Select value={value} onChange={setValue}>
						<Select.Trigger>
							<button type="button">선택</button>
						</Select.Trigger>
						<Select.Options data-testid="options">
							<Select.Option value="apple" disabled={firstDisabled}>
								사과
							</Select.Option>
							<Select.Option value="banana">바나나</Select.Option>
							<Select.Option value="cherry">체리</Select.Option>
							<Select.Option value="grape">포도</Select.Option>
						</Select.Options>
					</Select>
				</>
			);
		};

		const setup = (props?: ParentProps) => {
			const user = userEvent.setup();
			render(<Parent {...props} />);
			return { user, trigger: screen.getByText("선택") };
		};

		const closeByEscape = async (user: ReturnType<typeof userEvent.setup>) => {
			await user.keyboard("{Escape}");
			await waitFor(() =>
				expect(screen.queryByTestId("options")).not.toBeInTheDocument(),
			);
		};

		it("첫 옵션이 아닌 항목을 골라 닫고 다시 열면 방금 고른 옵션에 포커스가 간다", async () => {
			const { user, trigger } = setup();
			await user.click(trigger);
			await user.click(screen.getByText("바나나"));
			await waitFor(() =>
				expect(screen.queryByTestId("options")).not.toBeInTheDocument(),
			);

			await user.click(trigger);

			await waitFor(() => expect(screen.getByText("바나나")).toHaveFocus());
		});

		it("닫힌 동안 부모가 다른 옵션의 값으로 바꾸면 열릴 때 새 값의 옵션에 포커스가 간다", async () => {
			const { user, trigger } = setup({ initialValue: "banana" });
			await user.click(trigger);
			await waitFor(() => expect(screen.getByText("바나나")).toHaveFocus());
			await closeByEscape(user);

			await user.click(screen.getByText("체리로"));
			await user.click(trigger);

			await waitFor(() => expect(screen.getByText("체리")).toHaveFocus());
		});

		it("닫힌 동안 부모가 옵션에 없는 값으로 바꾸면 열릴 때 첫 활성 옵션에 포커스가 간다", async () => {
			const { user, trigger } = setup({
				initialValue: "grape",
				firstDisabled: true,
			});
			await user.click(trigger);
			await waitFor(() => expect(screen.getByText("포도")).toHaveFocus());
			await closeByEscape(user);

			await user.click(screen.getByText("없는 값으로"));
			await user.click(trigger);

			await waitFor(() => expect(screen.getByText("바나나")).toHaveFocus());
		});
	});
});
