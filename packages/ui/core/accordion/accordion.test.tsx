import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { Accordion } from "./accordion";

const renderAccordion = (props?: Parameters<typeof Accordion>[0]) => {
	const user = userEvent.setup();

	render(
		<Accordion {...props}>
			<Accordion.Item>
				<Accordion.Trigger>
					<button type="button">항목 1</button>
				</Accordion.Trigger>
				<Accordion.Content data-testid="content-1">
					<p>내용 1</p>
				</Accordion.Content>
			</Accordion.Item>
			<Accordion.Item>
				<Accordion.Trigger>
					<button type="button">항목 2</button>
				</Accordion.Trigger>
				<Accordion.Content data-testid="content-2">
					<p>내용 2</p>
				</Accordion.Content>
			</Accordion.Item>
		</Accordion>,
	);

	return { user };
};

const mockReducedMotion = (reduce: boolean) => {
	window.matchMedia = vi.fn((query: string) => ({
		matches: reduce && query === "(prefers-reduced-motion: reduce)",
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
	})) as unknown as typeof window.matchMedia;
};

describe("Accordion", () => {
	describe("열기/닫기", () => {
		it("Trigger 클릭 시 해당 Content가 열린다", async () => {
			const { user } = renderAccordion();
			await user.click(screen.getByText("항목 1"));
			expect(screen.getByTestId("content-1")).toHaveAttribute(
				"data-expanded",
				"true",
			);
		});

		it("열린 상태에서 Trigger 재클릭 시 닫힌다", async () => {
			const { user } = renderAccordion();
			await user.click(screen.getByText("항목 1"));
			await user.click(screen.getByText("항목 1"));
			expect(screen.getByTestId("content-1")).toHaveAttribute(
				"data-expanded",
				"false",
			);
		});

		it("다른 Item의 Trigger를 클릭해도 기존 Item은 유지된다", async () => {
			const { user } = renderAccordion();
			await user.click(screen.getByText("항목 1"));
			await user.click(screen.getByText("항목 2"));
			expect(screen.getByTestId("content-1")).toHaveAttribute(
				"data-expanded",
				"true",
			);
			expect(screen.getByTestId("content-2")).toHaveAttribute(
				"data-expanded",
				"true",
			);
		});
	});

	describe("initialOpen", () => {
		it("initialOpen=true인 Item은 초기부터 열려있다", () => {
			render(
				<Accordion>
					<Accordion.Item initialOpen>
						<Accordion.Trigger>
							<button type="button">항목 1</button>
						</Accordion.Trigger>
						<Accordion.Content data-testid="content-1">
							<p>내용 1</p>
						</Accordion.Content>
					</Accordion.Item>
				</Accordion>,
			);

			expect(screen.getByTestId("content-1")).toHaveAttribute(
				"data-expanded",
				"true",
			);
		});
	});

	describe("single 모드", () => {
		it("다른 Item을 열면 기존 Item이 닫힌다", async () => {
			const { user } = renderAccordion({ single: true });
			await user.click(screen.getByText("항목 1"));
			await user.click(screen.getByText("항목 2"));
			expect(screen.getByTestId("content-1")).toHaveAttribute(
				"data-expanded",
				"false",
			);
			expect(screen.getByTestId("content-2")).toHaveAttribute(
				"data-expanded",
				"true",
			);
		});

		it("initialOpen과 함께 사용하면 해당 Item이 초기부터 열려있다", () => {
			render(
				<Accordion single>
					<Accordion.Item initialOpen>
						<Accordion.Trigger>
							<button type="button">항목 1</button>
						</Accordion.Trigger>
						<Accordion.Content data-testid="content-1">
							<p>내용 1</p>
						</Accordion.Content>
					</Accordion.Item>
					<Accordion.Item>
						<Accordion.Trigger>
							<button type="button">항목 2</button>
						</Accordion.Trigger>
						<Accordion.Content data-testid="content-2">
							<p>내용 2</p>
						</Accordion.Content>
					</Accordion.Item>
				</Accordion>,
			);

			expect(screen.getByTestId("content-1")).toHaveAttribute(
				"data-expanded",
				"true",
			);
			expect(screen.getByTestId("content-2")).toHaveAttribute(
				"data-expanded",
				"false",
			);
		});

		it("여러 Item이 initialOpen이면 DOM 순서 상 마지막 Item만 열린다", () => {
			render(
				<Accordion single>
					<Accordion.Item initialOpen>
						<Accordion.Trigger>
							<button type="button">항목 1</button>
						</Accordion.Trigger>
						<Accordion.Content data-testid="content-1">
							<p>내용 1</p>
						</Accordion.Content>
					</Accordion.Item>
					<Accordion.Item initialOpen>
						<Accordion.Trigger>
							<button type="button">항목 2</button>
						</Accordion.Trigger>
						<Accordion.Content data-testid="content-2">
							<p>내용 2</p>
						</Accordion.Content>
					</Accordion.Item>
				</Accordion>,
			);

			expect(screen.getByTestId("content-1")).toHaveAttribute(
				"data-expanded",
				"false",
			);
			expect(screen.getByTestId("content-2")).toHaveAttribute(
				"data-expanded",
				"true",
			);
		});
	});

	describe("자식에 준 핸들러와 ref", () => {
		it("Trigger 자식의 onClick이 한 번 호출되고 패널도 펼쳐진다", async () => {
			const user = userEvent.setup();
			const onClick = vi.fn();
			render(
				<Accordion>
					<Accordion.Item>
						<Accordion.Trigger>
							<button type="button" onClick={onClick}>
								항목
							</button>
						</Accordion.Trigger>
						<Accordion.Content data-testid="content">
							<p>내용</p>
						</Accordion.Content>
					</Accordion.Item>
				</Accordion>,
			);
			await user.click(screen.getByText("항목"));
			expect(onClick).toHaveBeenCalledTimes(1);
			expect(screen.getByTestId("content")).toHaveAttribute(
				"data-expanded",
				"true",
			);
		});

		it("Trigger 자식의 ref가 자식 DOM 요소를 가리킨다", () => {
			const ref = createRef<HTMLButtonElement>();
			render(
				<Accordion>
					<Accordion.Item>
						<Accordion.Trigger>
							<button type="button" ref={ref}>
								항목
							</button>
						</Accordion.Trigger>
						<Accordion.Content>
							<p>내용</p>
						</Accordion.Content>
					</Accordion.Item>
				</Accordion>,
			);
			expect(ref.current).toBe(screen.getByText("항목"));
		});
	});

	describe("에러 처리", () => {
		it("Item 없이 Trigger를 렌더링하면 에러가 발생한다", () => {
			expect(() =>
				render(
					<Accordion.Trigger>
						<button type="button">항목</button>
					</Accordion.Trigger>,
				),
			).toThrow();
		});

		it("Item 없이 Content를 렌더링하면 에러가 발생한다", () => {
			expect(() =>
				render(<Accordion.Content>내용</Accordion.Content>),
			).toThrow();
		});
	});

	describe("접힌 패널 접근 차단", () => {
		it("접힌 Content는 inert다", () => {
			renderAccordion();
			expect(screen.getByTestId("content-1")).toHaveAttribute("inert");
			expect(screen.getByTestId("content-2")).toHaveAttribute("inert");
		});

		it("펼치면 inert가 사라지고 다시 접으면 돌아온다", async () => {
			const { user } = renderAccordion();

			await user.click(screen.getByText("항목 1"));
			expect(screen.getByTestId("content-1")).not.toHaveAttribute("inert");
			expect(screen.getByTestId("content-2")).toHaveAttribute("inert");

			await user.click(screen.getByText("항목 1"));
			expect(screen.getByTestId("content-1")).toHaveAttribute("inert");
		});

		it("initialOpen인 Content는 처음부터 inert가 아니다", () => {
			render(
				<Accordion>
					<Accordion.Item initialOpen>
						<Accordion.Trigger>
							<button type="button">항목</button>
						</Accordion.Trigger>
						<Accordion.Content data-testid="content">내용</Accordion.Content>
					</Accordion.Item>
				</Accordion>,
			);
			expect(screen.getByTestId("content")).not.toHaveAttribute("inert");
		});

		it("aria-hidden은 쓰지 않는다 (inert가 대신한다)", async () => {
			const { user } = renderAccordion();
			expect(screen.getByTestId("content-1")).not.toHaveAttribute(
				"aria-hidden",
			);

			await user.click(screen.getByText("항목 1"));
			expect(screen.getByTestId("content-1")).not.toHaveAttribute(
				"aria-hidden",
			);
		});
	});

	describe("Trigger 렌더 함수", () => {
		const renderFnTrigger = () => {
			const user = userEvent.setup();

			render(
				<Accordion>
					<Accordion.Item>
						<Accordion.Trigger>
							{({ triggerProps, isExpanded }) => (
								<div>
									<span>항목</span>
									<button type="button" {...triggerProps}>
										{isExpanded ? "접기" : "펼치기"}
									</button>
								</div>
							)}
						</Accordion.Trigger>
						<Accordion.Content data-testid="content">내용</Accordion.Content>
					</Accordion.Item>
				</Accordion>,
			);

			return { user };
		};

		it("triggerProps를 스프레드하면 aria-expanded와 aria-controls가 배선된다", () => {
			renderFnTrigger();
			const button = screen.getByRole("button", { name: "펼치기" });

			expect(button).toHaveAttribute("aria-expanded", "false");
			expect(button).toHaveAttribute(
				"aria-controls",
				screen.getByTestId("content").id,
			);
		});

		it("triggerProps의 onClick으로 토글되고 isExpanded가 갱신된다", async () => {
			const { user } = renderFnTrigger();
			await user.click(screen.getByRole("button", { name: "펼치기" }));

			const button = screen.getByRole("button", { name: "접기" });
			expect(button).toHaveAttribute("aria-expanded", "true");
			expect(screen.getByTestId("content")).not.toHaveAttribute("inert");
		});

		it("toggle만 꺼내 쓰는 기존 형태도 그대로 동작한다", async () => {
			const user = userEvent.setup();

			render(
				<Accordion>
					<Accordion.Item>
						<Accordion.Trigger>
							{({ toggle }) => (
								<button type="button" onClick={toggle}>
									항목
								</button>
							)}
						</Accordion.Trigger>
						<Accordion.Content data-testid="content">내용</Accordion.Content>
					</Accordion.Item>
				</Accordion>,
			);

			await user.click(screen.getByText("항목"));
			expect(screen.getByTestId("content")).toHaveAttribute(
				"data-expanded",
				"true",
			);
		});
	});

	describe("동작 줄이기", () => {
		const originalMatchMedia = window.matchMedia;

		afterEach(() => {
			window.matchMedia = originalMatchMedia;
		});

		it("켜져 있으면 패널에 transition이 없다", () => {
			mockReducedMotion(true);
			renderAccordion();
			expect(screen.getByTestId("content-1").style.transition).toBe("");
		});

		it("꺼져 있으면 패널이 250ms로 펼쳐진다", () => {
			mockReducedMotion(false);
			renderAccordion();
			expect(screen.getByTestId("content-1").style.transition).toContain(
				"250ms",
			);
		});
	});
});
