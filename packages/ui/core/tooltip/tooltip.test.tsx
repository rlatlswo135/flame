import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import {
	Tooltip,
	type TooltipContentProps,
	type TooltipRootProps,
} from "./tooltip";

type TooltipRenderArgs = Parameters<
	Extract<TooltipContentProps["children"], (...args: never[]) => unknown>
>[0];

const TOOLTIP_TEXT = "툴팁 내용";

const renderTooltip = (props?: Partial<TooltipRootProps>) => {
	const user = userEvent.setup();

	render(
		<Tooltip {...props}>
			<Tooltip.Trigger>
				<button type="button">트리거</button>
			</Tooltip.Trigger>
			<Tooltip.Content>
				<span>{TOOLTIP_TEXT}</span>
			</Tooltip.Content>
		</Tooltip>,
	);

	return { user, trigger: screen.getByText("트리거") };
};

describe("Tooltip", () => {
	describe("hover 인터랙션", () => {
		it("Trigger에 hover하면 Content가 열린다", async () => {
			const { user, trigger } = renderTooltip();
			await user.hover(trigger);
			expect(await screen.findByText(TOOLTIP_TEXT)).toBeInTheDocument();
		});

		it("hover를 벗어나면 Content가 닫힌다", async () => {
			const { user, trigger } = renderTooltip();
			await user.hover(trigger);
			await screen.findByText(TOOLTIP_TEXT);

			await user.unhover(trigger);
			await waitFor(() => {
				expect(screen.queryByText(TOOLTIP_TEXT)).not.toBeInTheDocument();
			});
		});
	});

	describe("focus 인터랙션", () => {
		it("Trigger가 focus되면 Content가 열린다", async () => {
			const { user } = renderTooltip();
			await user.tab();
			expect(await screen.findByText(TOOLTIP_TEXT)).toBeInTheDocument();
		});
	});

	describe("dismiss", () => {
		it("Escape 키로 Content가 닫힌다", async () => {
			const { user, trigger } = renderTooltip();
			await user.hover(trigger);
			await screen.findByText(TOOLTIP_TEXT);

			await user.keyboard("{Escape}");
			await waitFor(() => {
				expect(screen.queryByText(TOOLTIP_TEXT)).not.toBeInTheDocument();
			});
		});
	});

	describe("enabled", () => {
		it("enabled가 false면 hover해도 Content가 열리지 않는다", async () => {
			const { user, trigger } = renderTooltip({ enabled: false });
			await user.hover(trigger);

			await waitFor(() => {
				expect(screen.queryByText(TOOLTIP_TEXT)).not.toBeInTheDocument();
			});
		});
	});

	describe("콜백", () => {
		it("열릴 때 onOpen이 호출된다", async () => {
			const onOpen = vi.fn();
			const { user, trigger } = renderTooltip({ onOpen });
			await user.hover(trigger);

			await waitFor(() => expect(onOpen).toHaveBeenCalledOnce());
		});

		it("닫힐 때 onClose가 호출된다", async () => {
			const onClose = vi.fn();
			const { user, trigger } = renderTooltip({ onClose });
			await user.hover(trigger);
			await screen.findByText(TOOLTIP_TEXT);

			await user.unhover(trigger);
			await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
		});
	});

	describe("Trigger 자식에 준 핸들러와 ref", () => {
		it("자식 onFocus가 호출되고, 툴팁이 보이며, ref가 그 요소를 가리킨다", async () => {
			const user = userEvent.setup();
			const onFocus = vi.fn();
			const ref = createRef<HTMLButtonElement>();
			render(
				<Tooltip>
					<Tooltip.Trigger>
						<button type="button" onFocus={onFocus} ref={ref}>
							트리거
						</button>
					</Tooltip.Trigger>
					<Tooltip.Content>
						<span>{TOOLTIP_TEXT}</span>
					</Tooltip.Content>
				</Tooltip>,
			);
			await user.tab();
			expect(onFocus).toHaveBeenCalled();
			expect(await screen.findByText(TOOLTIP_TEXT)).toBeInTheDocument();
			expect(ref.current).toBe(screen.getByText("트리거"));
		});
	});
	describe("transition과 동작 줄이기", () => {
		const originalMatchMedia = window.matchMedia;

		const mockReducedMotion = (reduce: boolean) => {
			window.matchMedia = vi.fn((query: string) => ({
				matches: reduce && query === "(prefers-reduced-motion: reduce)",
				addEventListener: vi.fn(),
				removeEventListener: vi.fn(),
			})) as unknown as typeof window.matchMedia;
		};

		afterEach(() => {
			window.matchMedia = originalMatchMedia;
		});

		const renderWithContent = (
			props: Partial<TooltipRootProps>,
			content: TooltipContentProps["children"],
		) => {
			const user = userEvent.setup();
			render(
				<Tooltip {...props}>
					<Tooltip.Trigger>
						<button type="button">트리거</button>
					</Tooltip.Trigger>
					<Tooltip.Content>{content}</Tooltip.Content>
				</Tooltip>,
			);
			return { user, trigger: screen.getByText("트리거") };
		};

		const openThenEscape = async (
			user: ReturnType<typeof userEvent.setup>,
			trigger: HTMLElement,
		) => {
			await user.hover(trigger);
			await screen.findByText(TOOLTIP_TEXT);
			await user.keyboard("{Escape}");
		};

		it("transition이 켜져 있고 동작 줄이기가 꺼져 있으면 닫힌 뒤 전환이 끝날 때까지 남았다가 사라진다", async () => {
			mockReducedMotion(false);
			const { user, trigger } = renderWithContent(
				{ transition: true },
				<span>{TOOLTIP_TEXT}</span>,
			);
			await openThenEscape(user, trigger);

			expect(screen.getByText(TOOLTIP_TEXT)).toBeInTheDocument();
			await waitFor(() => {
				expect(screen.queryByText(TOOLTIP_TEXT)).not.toBeInTheDocument();
			});
		});

		it("동작 줄이기가 켜져 있으면 transition이 있어도 전환 스타일 없이 열리고 곧바로 사라진다", async () => {
			mockReducedMotion(true);
			const { user, trigger } = renderWithContent(
				{ transition: { duration: 500, initial: { opacity: 0.2 } } },
				<span>{TOOLTIP_TEXT}</span>,
			);
			await user.hover(trigger);
			const content = await screen.findByText(TOOLTIP_TEXT);
			expect(content.style.opacity).toBe("");
			expect(content.style.transitionDuration).toBe("");

			await user.keyboard("{Escape}");
			expect(screen.queryByText(TOOLTIP_TEXT)).not.toBeInTheDocument();
		});

		it("transition을 주지 않으면 닫을 때 곧바로 사라진다", async () => {
			mockReducedMotion(false);
			const { user, trigger } = renderWithContent(
				{},
				<span>{TOOLTIP_TEXT}</span>,
			);
			await openThenEscape(user, trigger);

			expect(screen.queryByText(TOOLTIP_TEXT)).not.toBeInTheDocument();
		});

		describe.each([
			["transition 있음", true],
			["transition 없음", false],
		] as const)("함수 children (%s)", (_, transition) => {
			it("floating과 interactions를 받아 그 결과를 그리고, 닫힘 시점은 element children과 같다", async () => {
				mockReducedMotion(false);
				const renderContent = vi.fn(
					({ floating, interactions }: TooltipRenderArgs) => (
						<span
							ref={floating.refs.setFloating}
							style={floating.floatingStyles}
							{...interactions.getFloatingProps()}
						>
							{TOOLTIP_TEXT}
						</span>
					),
				);
				const { user, trigger } = renderWithContent(
					{ transition },
					renderContent,
				);
				await openThenEscape(user, trigger);

				const args = renderContent.mock.calls[0][0];
				expect(Object.keys(args).sort()).toEqual(["floating", "interactions"]);

				if (transition) {
					expect(screen.getByText(TOOLTIP_TEXT)).toBeInTheDocument();
					await waitFor(() => {
						expect(screen.queryByText(TOOLTIP_TEXT)).not.toBeInTheDocument();
					});
				} else {
					expect(screen.queryByText(TOOLTIP_TEXT)).not.toBeInTheDocument();
				}
			});
		});
	});
});
