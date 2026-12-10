import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { Popover } from "./popover";

const renderPopover = (props?: Parameters<typeof Popover>[0]) => {
	const user = userEvent.setup();

	render(
		<Popover {...props}>
			<Popover.Trigger>
				<button type="button">트리거</button>
			</Popover.Trigger>
			<Popover.Content data-testid="content">
				<p>콘텐츠</p>
			</Popover.Content>
		</Popover>,
	);

	return { user };
};

const renderFocusPopover = (modal?: boolean) => {
	const user = userEvent.setup();

	render(
		<>
			<button type="button">앞</button>
			<Popover>
				<Popover.Trigger>
					<button type="button">트리거</button>
				</Popover.Trigger>
				<Popover.Content data-testid="content" modal={modal}>
					<button type="button">첫째</button>
					<button type="button">둘째</button>
				</Popover.Content>
			</Popover>
			<button type="button">뒤</button>
		</>,
	);

	return { user };
};

// Floating UI가 non-modal에서도 붙이는 data-floating-ui-inert 표식은 가림이 아니라서 보지 않는다.
const isHiddenFromOutside = (element: HTMLElement) =>
	element.closest('[aria-hidden="true"], [inert]') !== null;

const mockReducedMotion = (reduce: boolean) => {
	window.matchMedia = vi.fn((query: string) => ({
		matches: reduce && query === "(prefers-reduced-motion: reduce)",
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
	})) as unknown as typeof window.matchMedia;
};

describe("Popover", () => {
	describe("클릭 인터랙션", () => {
		it("Trigger 클릭 시 Content가 열린다", async () => {
			const { user } = renderPopover();
			await user.click(screen.getByText("트리거"));
			expect(screen.getByTestId("content")).toBeInTheDocument();
		});

		it("열린 상태에서 Trigger 재클릭 시 닫힌다", async () => {
			const { user } = renderPopover();
			await user.click(screen.getByText("트리거"));
			await user.click(screen.getByText("트리거"));
			expect(screen.queryByTestId("content")).not.toBeInTheDocument();
		});
	});

	describe("dismiss", () => {
		it("외부 클릭 시 Content가 닫힌다", async () => {
			const { user } = renderPopover();
			await user.click(screen.getByText("트리거"));
			await user.click(document.body);
			expect(screen.queryByTestId("content")).not.toBeInTheDocument();
		});

		it("Escape 키로 Content가 닫힌다", async () => {
			const { user } = renderPopover();
			await user.click(screen.getByText("트리거"));
			await user.keyboard("{Escape}");
			expect(screen.queryByTestId("content")).not.toBeInTheDocument();
		});
	});

	describe("콜백", () => {
		it("열릴 때 onOpen이 호출된다", async () => {
			const onOpen = vi.fn();
			const { user } = renderPopover({ onOpen });
			await user.click(screen.getByText("트리거"));
			expect(onOpen).toHaveBeenCalledOnce();
		});

		it("닫힐 때 onClose가 호출된다", async () => {
			const onClose = vi.fn();
			const { user } = renderPopover({ onClose });
			await user.click(screen.getByText("트리거"));
			await user.click(screen.getByText("트리거"));
			expect(onClose).toHaveBeenCalledOnce();
		});
	});

	describe("동작 줄이기", () => {
		const originalMatchMedia = window.matchMedia;

		afterEach(() => {
			window.matchMedia = originalMatchMedia;
		});

		const transitionCases = [
			["transition={true}", true],
			[
				"옵션 객체",
				{ duration: 500, initial: { opacity: 0.2, transform: "scale(0.5)" } },
			],
		] as const;

		it.each(
			transitionCases,
		)("켜져 있으면 %s여도 transition 없이 열리고 곧바로 닫힌다", async (_, transition) => {
			mockReducedMotion(true);
			const { user } = renderPopover({ transition });
			await user.click(screen.getByText("트리거"));
			const content = screen.getByTestId("content");
			expect(content.style.opacity).toBe("");
			expect(content.style.transitionDuration).toBe("");
			// transform은 위치 스타일(translate)이 쓰므로 옵션의 scale만 없는지 본다.
			expect(content.style.transform).not.toContain("scale");

			await user.click(screen.getByText("트리거"));
			expect(screen.queryByTestId("content")).not.toBeInTheDocument();
		});

		it("꺼져 있으면 닫힐 때 transition이 끝날 때까지 남아 있다", async () => {
			mockReducedMotion(false);
			const { user } = renderPopover({ transition: true });
			await user.click(screen.getByText("트리거"));
			await user.click(screen.getByText("트리거"));
			expect(screen.getByTestId("content")).toBeInTheDocument();
		});
	});
	describe("포커스 관리", () => {
		it("기본은 열리면 Content 안 첫 요소로 포커스가 간다", async () => {
			const { user } = renderFocusPopover();
			await user.click(screen.getByText("트리거"));
			await waitFor(() => expect(screen.getByText("첫째")).toHaveFocus());
		});

		it("기본은 Content 바깥을 aria-hidden·inert로 가리지 않는다", async () => {
			const { user } = renderFocusPopover();
			await user.click(screen.getByText("트리거"));
			await waitFor(() => expect(screen.getByText("첫째")).toHaveFocus());
			expect(isHiddenFromOutside(screen.getByText("앞"))).toBe(false);
			expect(isHiddenFromOutside(screen.getByText("뒤"))).toBe(false);
		});

		it("기본은 마지막 요소에서 Tab을 누르면 다음 요소로 가고 닫힌다", async () => {
			const { user } = renderFocusPopover();
			await user.click(screen.getByText("트리거"));
			await waitFor(() => expect(screen.getByText("첫째")).toHaveFocus());
			await user.tab();
			await user.tab();
			expect(screen.getByText("뒤")).toHaveFocus();
			expect(screen.queryByTestId("content")).not.toBeInTheDocument();
		});

		it("modal이면 Tab이 Content 안에서만 돌고 바깥을 aria-hidden 또는 inert로 가린다", async () => {
			const { user } = renderFocusPopover(true);
			await user.click(screen.getByText("트리거"));
			await waitFor(() => expect(screen.getByText("첫째")).toHaveFocus());
			for (let i = 0; i < 3; i++) await user.tab();
			expect(screen.getByText("둘째")).toHaveFocus();
			expect(screen.getByTestId("content")).toBeInTheDocument();
			expect(isHiddenFromOutside(screen.getByText("앞"))).toBe(true);
			expect(isHiddenFromOutside(screen.getByText("뒤"))).toBe(true);
		});

		it.each([
			["기본", undefined],
			["modal", true],
		])("%s에서 ESC로 닫으면 포커스가 트리거로 돌아온다", async (_, modal) => {
			const { user } = renderFocusPopover(modal);
			await user.click(screen.getByText("트리거"));
			await waitFor(() => expect(screen.getByText("첫째")).toHaveFocus());
			await user.keyboard("{Escape}");
			expect(screen.queryByTestId("content")).not.toBeInTheDocument();
			await waitFor(() => expect(screen.getByText("트리거")).toHaveFocus());
		});

		it("포커스 가능한 요소가 없으면 Content 자체가 포커스를 받는다", async () => {
			const { user } = renderPopover();
			await user.click(screen.getByText("트리거"));
			await waitFor(() => expect(screen.getByTestId("content")).toHaveFocus());
		});
	});

	describe("Trigger 자식에 준 핸들러와 ref", () => {
		it("자식 onClick이 한 번 호출되고, 팝오버가 열리며, ref가 그 버튼을 가리킨다", async () => {
			const user = userEvent.setup();
			const onClick = vi.fn();
			const ref = createRef<HTMLButtonElement>();
			render(
				<Popover>
					<Popover.Trigger>
						<button type="button" onClick={onClick} ref={ref}>
							트리거
						</button>
					</Popover.Trigger>
					<Popover.Content data-testid="content">
						<p>콘텐츠</p>
					</Popover.Content>
				</Popover>,
			);
			await user.click(screen.getByText("트리거"));
			expect(onClick).toHaveBeenCalledTimes(1);
			expect(screen.getByTestId("content")).toBeInTheDocument();
			expect(ref.current).toBe(screen.getByText("트리거"));
		});
	});
});
