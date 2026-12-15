import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Tabs, type TabsRootProps } from "./tabs";

const TestTabs = (props: TabsRootProps) => (
	<Tabs {...props}>
		<Tabs.List aria-label="테스트 탭">
			<Tabs.Item value="tab1">탭 1</Tabs.Item>
			<Tabs.Item value="tab2">탭 2</Tabs.Item>
			<Tabs.Item value="tab3">탭 3</Tabs.Item>
		</Tabs.List>
		<Tabs.Panel value="tab1">내용 1</Tabs.Panel>
		<Tabs.Panel value="tab2">내용 2</Tabs.Panel>
		<Tabs.Panel value="tab3">내용 3</Tabs.Panel>
	</Tabs>
);

// Partial로 받으면 제어형의 필수 onChange가 빠져도 통과하므로 공개 타입 그대로 받는다.
const renderTabs = (props: TabsRootProps = {}) => {
	const user = userEvent.setup();
	const view = render(<TestTabs {...props} />);

	return {
		user,
		rerender: (next: TabsRootProps) => view.rerender(<TestTabs {...next} />),
	};
};

const expectSelected = (label: string) => {
	for (const tab of screen.getAllByRole("tab")) {
		const isTarget = tab.textContent === label;
		expect(tab).toHaveAttribute("aria-selected", String(isTarget));
		expect(tab).toHaveAttribute("data-selected", String(isTarget));
		expect(tab).toHaveAttribute("tabindex", isTarget ? "0" : "-1");
	}
	expect(screen.getByRole("tabpanel", { name: label })).toBeInTheDocument();
	expect(screen.getAllByRole("tabpanel")).toHaveLength(1);
};

describe("Tabs", () => {
	describe("탭 전환", () => {
		it("탭 클릭 시 해당 탭이 선택된다", async () => {
			const { user } = renderTabs();
			await user.click(screen.getByText("탭 2"));
			expect(screen.getByText("탭 2")).toHaveAttribute("aria-selected", "true");
		});

		it("탭 전환 시 이전 탭의 선택이 해제된다", async () => {
			const { user } = renderTabs({ initialTab: "tab1" });
			await user.click(screen.getByText("탭 2"));
			expect(screen.getByText("탭 1")).toHaveAttribute(
				"aria-selected",
				"false",
			);
		});

		it("연속으로 다른 탭을 클릭해도 마지막으로 클릭한 탭만 선택된다", async () => {
			const { user } = renderTabs();
			await user.click(screen.getByText("탭 1"));
			await user.click(screen.getByText("탭 3"));
			expect(screen.getByText("탭 3")).toHaveAttribute("aria-selected", "true");
			expect(screen.getByText("탭 1")).toHaveAttribute(
				"aria-selected",
				"false",
			);
		});
	});

	describe("initialTab", () => {
		it("initialTab에 해당하는 탭이 초기부터 선택된다", () => {
			renderTabs({ initialTab: "tab2" });
			expect(screen.getByText("탭 2")).toHaveAttribute("aria-selected", "true");
		});
	});

	describe("제어형 (value)", () => {
		it("부모가 값을 유지하면 클릭은 통지만 하고 선택·패널은 그대로다", async () => {
			const onChange = vi.fn();
			const { user } = renderTabs({ value: "tab1", onChange });

			await user.click(screen.getByText("탭 2"));

			expect(onChange).toHaveBeenCalledExactlyOnceWith("tab2");
			expect(screen.getByText("탭 2")).toHaveFocus();
			expectSelected("탭 1");
		});

		it("방향키 이동도 요청마다 한 번 통지하고 포커스만 옮긴다", async () => {
			const onChange = vi.fn();
			const { user } = renderTabs({ value: "tab1", onChange });
			await user.tab();

			await user.keyboard("{ArrowRight}");

			expect(onChange).toHaveBeenCalledExactlyOnceWith("tab2");
			expect(screen.getByText("탭 2")).toHaveFocus();
			expectSelected("탭 1");
		});

		it("부모가 값을 바꾸면 선택·탭 정지점·패널이 따라가고 추가 통지·포커스 이동은 없다", async () => {
			const onChange = vi.fn();
			const { user, rerender } = renderTabs({ value: "tab1", onChange });
			await user.tab();
			await user.keyboard("{ArrowRight}");
			onChange.mockClear();

			rerender({ value: "tab2", onChange });

			expectSelected("탭 2");
			expect(onChange).not.toHaveBeenCalled();
			expect(screen.getByText("탭 2")).toHaveFocus();

			rerender({ value: "tab3", onChange });

			expectSelected("탭 3");
			expect(screen.getByText("탭 2")).toHaveFocus();
			expect(onChange).not.toHaveBeenCalled();
		});
	});

	describe("비제어형 초기값", () => {
		it.each([
			["defaultValue", { defaultValue: "tab1" }, { defaultValue: "tab3" }],
			["initialTab", { initialTab: "tab1" }, { initialTab: "tab3" }],
		] as const)("%s를 다시 렌더해도 사용자가 고른 탭이 유지된다", async (_, first, next) => {
			const onChange = vi.fn();
			const { user, rerender } = renderTabs({ ...first, onChange });

			await user.click(screen.getByText("탭 2"));
			rerender({ ...next, onChange });

			expectSelected("탭 2");

			await user.click(screen.getByText("탭 2"));
			expect(onChange).toHaveBeenCalledTimes(2);
			expect(onChange).toHaveBeenLastCalledWith("tab2");
		});

		it("일치하는 탭이 없으면 패널 없이 첫 활성 탭으로 진입한다", async () => {
			const user = userEvent.setup();

			render(
				<Tabs defaultValue="none">
					<Tabs.List>
						<Tabs.Item value="tab1" disabled>
							탭 1
						</Tabs.Item>
						<Tabs.Item value="tab2">탭 2</Tabs.Item>
					</Tabs.List>
					<Tabs.Panel value="tab1">내용 1</Tabs.Panel>
					<Tabs.Panel value="tab2">내용 2</Tabs.Panel>
				</Tabs>,
			);
			await user.tab();

			expect(screen.getByText("탭 2")).toHaveFocus();
			expect(screen.queryByRole("tabpanel")).not.toBeInTheDocument();
		});
	});

	describe("공개 타입", () => {
		it("허용·거절 조합", () => {
			const noop = (_: string) => {};
			const allowed: TabsRootProps[] = [
				{},
				{ initialTab: "a" },
				{ initialTab: "a", onChange: noop },
				{ defaultValue: "a", onChange: noop },
				{ value: "a", onChange: noop },
				{ value: "", onChange: noop },
			];

			// @ts-expect-error value만 주면 부모가 반영할 수 없다.
			const valueOnly: TabsRootProps = { value: "a" };
			// @ts-expect-error 제어형에 defaultValue를 섞을 수 없다.
			const withDefault: TabsRootProps = {
				value: "a",
				onChange: noop,
				defaultValue: "b",
			};
			// @ts-expect-error 제어형에 initialTab을 섞을 수 없다.
			const withInitial: TabsRootProps = {
				value: "a",
				onChange: noop,
				initialTab: "b",
			};
			// @ts-expect-error 두 초기값을 함께 줄 수 없다.
			const bothInitial: TabsRootProps = { defaultValue: "a", initialTab: "b" };

			expect([
				allowed,
				valueOnly,
				withDefault,
				withInitial,
				bothInitial,
			]).toBeDefined();
		});
	});

	describe("onChange 콜백", () => {
		it("탭 클릭 시 onChange가 해당 value로 호출된다", async () => {
			const onChange = vi.fn();
			const { user } = renderTabs({ onChange });
			await user.click(screen.getByText("탭 2"));
			expect(onChange).toHaveBeenCalledWith("tab2");
		});

		it("탭 클릭 시 onChange가 정확히 한 번 호출된다", async () => {
			const onChange = vi.fn();
			const { user } = renderTabs({ onChange });
			await user.click(screen.getByText("탭 1"));
			expect(onChange).toHaveBeenCalledTimes(1);
		});

		it("Item에 준 onClick도 함께 호출된다", async () => {
			const user = userEvent.setup();
			const onChange = vi.fn();
			const onClick = vi.fn();

			render(
				<Tabs onChange={onChange}>
					<Tabs.List>
						<Tabs.Item value="tab1" onClick={onClick}>
							탭 1
						</Tabs.Item>
					</Tabs.List>
				</Tabs>,
			);
			await user.click(screen.getByText("탭 1"));

			expect(onClick).toHaveBeenCalledOnce();
			expect(onChange).toHaveBeenCalledExactlyOnceWith("tab1");
		});
	});

	describe("에러 처리", () => {
		it("Tabs.Item을 TabsRoot 외부에서 렌더링하면 에러가 발생한다", () => {
			expect(() => render(<Tabs.Item value="tab1">탭 1</Tabs.Item>)).toThrow();
		});
	});

	describe("구조와 ARIA", () => {
		it("List는 이름을 가진 tablist다", () => {
			renderTabs();
			expect(
				screen.getByRole("tablist", { name: "테스트 탭" }),
			).toBeInTheDocument();
		});

		it("tab은 tablist의 직계 구조 안에 3개 있다", () => {
			renderTabs();
			expect(screen.getAllByRole("tab")).toHaveLength(3);
		});

		it("가로 방향에서는 aria-orientation을 붙이지 않는다", () => {
			renderTabs();
			expect(screen.getByRole("tablist")).not.toHaveAttribute(
				"aria-orientation",
			);
		});

		it("세로 방향에서는 aria-orientation=vertical이 붙는다", () => {
			renderTabs({ orientation: "vertical" });
			expect(screen.getByRole("tablist")).toHaveAttribute(
				"aria-orientation",
				"vertical",
			);
		});
	});

	describe("roving tabindex", () => {
		it("선택된 탭만 탭 순서에 들어간다", () => {
			renderTabs({ initialTab: "tab2" });
			expect(screen.getByText("탭 1")).toHaveAttribute("tabindex", "-1");
			expect(screen.getByText("탭 2")).toHaveAttribute("tabindex", "0");
			expect(screen.getByText("탭 3")).toHaveAttribute("tabindex", "-1");
		});

		it("선택된 탭이 없으면 첫 번째 탭이 탭 순서에 들어간다", () => {
			renderTabs();
			expect(screen.getByText("탭 1")).toHaveAttribute("tabindex", "0");
			expect(screen.getByText("탭 2")).toHaveAttribute("tabindex", "-1");
		});

		it("Tab 키로 들어오면 선택된 탭에 포커스가 간다", async () => {
			const { user } = renderTabs({ initialTab: "tab2" });
			await user.tab();
			expect(screen.getByText("탭 2")).toHaveFocus();
		});

		it("탭 목록에서 Tab을 누르면 다른 탭이 아니라 패널로 넘어간다", async () => {
			const { user } = renderTabs({ initialTab: "tab2" });
			await user.tab();
			await user.tab();
			expect(screen.getByRole("tabpanel")).toHaveFocus();
		});
	});

	describe("키보드 (auto)", () => {
		it("ArrowRight/ArrowLeft로 이동하며 바로 선택된다", async () => {
			const onChange = vi.fn();
			const { user } = renderTabs({ initialTab: "tab1", onChange });
			await user.tab();

			await user.keyboard("{ArrowRight}");
			expect(screen.getByText("탭 2")).toHaveFocus();
			expect(screen.getByText("탭 2")).toHaveAttribute("aria-selected", "true");
			expect(onChange).toHaveBeenLastCalledWith("tab2");

			await user.keyboard("{ArrowLeft}");
			expect(screen.getByText("탭 1")).toHaveFocus();
			expect(screen.getByText("탭 1")).toHaveAttribute("aria-selected", "true");
		});

		it("끝에서 반대편으로 순환한다", async () => {
			const { user } = renderTabs({ initialTab: "tab3" });
			await user.tab();

			await user.keyboard("{ArrowRight}");
			expect(screen.getByText("탭 1")).toHaveFocus();

			await user.keyboard("{ArrowLeft}");
			expect(screen.getByText("탭 3")).toHaveFocus();
		});

		it("Home/End로 처음/끝 탭으로 이동한다", async () => {
			const { user } = renderTabs({ initialTab: "tab2" });
			await user.tab();

			await user.keyboard("{End}");
			expect(screen.getByText("탭 3")).toHaveFocus();

			await user.keyboard("{Home}");
			expect(screen.getByText("탭 1")).toHaveFocus();
		});

		it("가로 방향에서는 ArrowDown/ArrowUp에 반응하지 않는다", async () => {
			const { user } = renderTabs({ initialTab: "tab1" });
			await user.tab();
			await user.keyboard("{ArrowDown}");
			expect(screen.getByText("탭 1")).toHaveFocus();
		});

		it("disabled 탭은 건너뛴다", async () => {
			const user = userEvent.setup();

			render(
				<Tabs initialTab="tab1">
					<Tabs.List>
						<Tabs.Item value="tab1">탭 1</Tabs.Item>
						<Tabs.Item value="tab2" disabled>
							탭 2
						</Tabs.Item>
						<Tabs.Item value="tab3">탭 3</Tabs.Item>
					</Tabs.List>
				</Tabs>,
			);
			await user.tab();
			await user.keyboard("{ArrowRight}");

			expect(screen.getByText("탭 3")).toHaveFocus();
		});
	});

	describe("키보드 (vertical)", () => {
		it("ArrowDown/ArrowUp으로 이동한다", async () => {
			const { user } = renderTabs({
				initialTab: "tab1",
				orientation: "vertical",
			});
			await user.tab();

			await user.keyboard("{ArrowDown}");
			expect(screen.getByText("탭 2")).toHaveFocus();

			await user.keyboard("{ArrowUp}");
			expect(screen.getByText("탭 1")).toHaveFocus();
		});

		it("ArrowRight/ArrowLeft에는 반응하지 않는다", async () => {
			const { user } = renderTabs({
				initialTab: "tab1",
				orientation: "vertical",
			});
			await user.tab();
			await user.keyboard("{ArrowRight}");
			expect(screen.getByText("탭 1")).toHaveFocus();
		});
	});

	describe("키보드 (RTL)", () => {
		// 상위 요소의 방향을 상속하고, List에서 따로 덮을 수 있다.
		const renderRtlTabs = (
			props: TabsRootProps = {},
			listDirection?: "ltr" | "rtl",
		) => {
			const user = userEvent.setup();

			render(
				<div style={{ direction: "rtl" }}>
					<Tabs {...props}>
						<Tabs.List
							style={listDirection ? { direction: listDirection } : undefined}
						>
							<Tabs.Item value="tab1">탭 1</Tabs.Item>
							<Tabs.Item value="tab2">탭 2</Tabs.Item>
							<Tabs.Item value="tab3">탭 3</Tabs.Item>
							<Tabs.Item value="tab4" disabled>
								탭 4
							</Tabs.Item>
						</Tabs.List>
						<Tabs.Panel value="tab1">내용 1</Tabs.Panel>
						<Tabs.Panel value="tab2">내용 2</Tabs.Panel>
						<Tabs.Panel value="tab3">내용 3</Tabs.Panel>
					</Tabs>
				</div>,
			);

			return { user };
		};

		it("상속한 RTL에서는 ←가 다음, →가 이전이며 바로 선택된다", async () => {
			const { user } = renderRtlTabs({ initialTab: "tab1" });
			await user.tab();

			await user.keyboard("{ArrowLeft}");
			expectSelected("탭 2");
			expect(screen.getByText("탭 2")).toHaveFocus();

			await user.keyboard("{ArrowRight}");
			expectSelected("탭 1");
			expect(screen.getByText("탭 1")).toHaveFocus();

			// 처음에서 이전으로 가면 끝 활성 탭으로 순환한다.
			await user.keyboard("{ArrowRight}");
			expectSelected("탭 3");
			expect(screen.getByText("탭 3")).toHaveFocus();
		});

		it("List에서 LTR로 덮으면 →가 다음이다", async () => {
			const { user } = renderRtlTabs({ initialTab: "tab1" }, "ltr");
			await user.tab();

			await user.keyboard("{ArrowRight}");
			expect(screen.getByText("탭 2")).toHaveFocus();
		});

		it("Home/End는 첫/끝 활성 탭으로 간다", async () => {
			const { user } = renderRtlTabs({ initialTab: "tab2" });
			await user.tab();

			// 끝의 disabled 탭은 건너뛴다.
			await user.keyboard("{End}");
			expect(screen.getByText("탭 3")).toHaveFocus();

			await user.keyboard("{Home}");
			expect(screen.getByText("탭 1")).toHaveFocus();
		});

		it("세로에서는 ↓/↑가 다음/이전이고 좌우는 무시한다", async () => {
			const { user } = renderRtlTabs({
				initialTab: "tab1",
				orientation: "vertical",
			});
			await user.tab();

			await user.keyboard("{ArrowLeft}{ArrowRight}");
			expect(screen.getByText("탭 1")).toHaveFocus();

			await user.keyboard("{ArrowDown}");
			expect(screen.getByText("탭 2")).toHaveFocus();

			await user.keyboard("{ArrowUp}");
			expect(screen.getByText("탭 1")).toHaveFocus();
		});

		it("manual에서는 방향키가 포커스만 옮기고 Space로 선택한다", async () => {
			const onChange = vi.fn();
			const { user } = renderRtlTabs({
				initialTab: "tab1",
				activation: "manual",
				onChange,
			});
			await user.tab();

			await user.keyboard("{ArrowLeft}");
			expect(screen.getByText("탭 2")).toHaveFocus();
			expect(screen.getByText("탭 1")).toHaveAttribute("aria-selected", "true");
			expect(onChange).not.toHaveBeenCalled();

			await user.keyboard(" ");
			expect(screen.getByText("탭 2")).toHaveAttribute("aria-selected", "true");
			expect(onChange).toHaveBeenCalledExactlyOnceWith("tab2");
		});
	});

	describe("키보드 (manual)", () => {
		it("방향키는 포커스만 옮기고 선택은 바꾸지 않는다", async () => {
			const onChange = vi.fn();
			const { user } = renderTabs({
				initialTab: "tab1",
				activation: "manual",
				onChange,
			});
			await user.tab();
			await user.keyboard("{ArrowRight}");

			expect(screen.getByText("탭 2")).toHaveFocus();
			expect(screen.getByText("탭 1")).toHaveAttribute("aria-selected", "true");
			expect(onChange).not.toHaveBeenCalled();
		});

		it("Enter로 포커스된 탭을 선택한다", async () => {
			const onChange = vi.fn();
			const { user } = renderTabs({
				initialTab: "tab1",
				activation: "manual",
				onChange,
			});
			await user.tab();
			await user.keyboard("{ArrowRight}{Enter}");

			expect(screen.getByText("탭 2")).toHaveAttribute("aria-selected", "true");
			expect(onChange).toHaveBeenCalledExactlyOnceWith("tab2");
		});
	});

	describe("Panel", () => {
		it("선택된 탭의 패널만 렌더된다", () => {
			renderTabs({ initialTab: "tab2" });
			expect(screen.getByText("내용 2")).toBeInTheDocument();
			expect(screen.queryByText("내용 1")).not.toBeInTheDocument();
			expect(screen.queryByText("내용 3")).not.toBeInTheDocument();
		});

		it("선택된 탭이 없으면 어떤 패널도 렌더되지 않는다", () => {
			renderTabs();
			expect(screen.queryByRole("tabpanel")).not.toBeInTheDocument();
		});

		it("탭을 바꾸면 패널도 바뀐다", async () => {
			const { user } = renderTabs({ initialTab: "tab1" });
			await user.click(screen.getByText("탭 3"));

			expect(screen.getByText("내용 3")).toBeInTheDocument();
			expect(screen.queryByText("내용 1")).not.toBeInTheDocument();
		});

		it("패널은 해당 탭의 이름으로 불린다", () => {
			renderTabs({ initialTab: "tab2" });
			expect(
				screen.getByRole("tabpanel", { name: "탭 2" }),
			).toBeInTheDocument();
		});

		it("패널은 키보드로 도달할 수 있다 (tabIndex=0)", () => {
			renderTabs({ initialTab: "tab1" });
			expect(screen.getByRole("tabpanel")).toHaveAttribute("tabindex", "0");
		});

		it("keepMounted면 선택되지 않은 패널이 hidden으로 남는다", () => {
			render(
				<Tabs initialTab="tab1">
					<Tabs.List>
						<Tabs.Item value="tab1">탭 1</Tabs.Item>
						<Tabs.Item value="tab2">탭 2</Tabs.Item>
					</Tabs.List>
					<Tabs.Panel value="tab1" keepMounted>
						내용 1
					</Tabs.Panel>
					<Tabs.Panel value="tab2" keepMounted>
						내용 2
					</Tabs.Panel>
				</Tabs>,
			);

			expect(screen.getByText("내용 1")).not.toHaveAttribute("hidden");
			expect(screen.getByText("내용 2")).toHaveAttribute("hidden");
		});

		it("value에 공백이 있어도 탭과 패널이 연결된다", () => {
			render(
				<Tabs initialTab="my tab">
					<Tabs.List>
						<Tabs.Item value="my tab">내 탭</Tabs.Item>
					</Tabs.List>
					<Tabs.Panel value="my tab">내용</Tabs.Panel>
				</Tabs>,
			);

			expect(
				screen.getByRole("tabpanel", { name: "내 탭" }),
			).toBeInTheDocument();
		});
	});
});
