import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { toast, toastStore } from "./store";
import { Toast, Toaster } from "./toast";

const renderToaster = (props?: Parameters<typeof Toaster>[0]) => {
	const user = userEvent.setup();
	render(<Toaster animation={false} {...props} />);
	return { user };
};

describe("Toast", () => {
	beforeEach(() => {
		vi.useFakeTimers({ shouldAdvanceTime: true });
	});

	afterEach(() => {
		toastStore.reset();
		vi.runOnlyPendingTimers();
		vi.useRealTimers();
	});

	describe("toast 추가", () => {
		it("toast() 호출 시 콘텐츠가 렌더링된다", () => {
			renderToaster();
			act(() => {
				toast(<div>알림 메시지</div>);
			});
			expect(screen.getByText("알림 메시지")).toBeInTheDocument();
		});

		it("여러 toast를 추가하면 모두 렌더링된다", () => {
			renderToaster();
			act(() => {
				toast(<div>첫 번째</div>);
				toast(<div>두 번째</div>);
			});
			expect(screen.getByText("첫 번째")).toBeInTheDocument();
			expect(screen.getByText("두 번째")).toBeInTheDocument();
		});

		it("최신 toast가 먼저 렌더링된다", () => {
			renderToaster();
			act(() => {
				toast(<div>먼저</div>);
				toast(<div>나중</div>);
			});
			const wrapper = document.querySelector(
				"[data-toast-container]",
			)?.firstElementChild;
			const items = wrapper?.children;
			expect(items?.[0]?.textContent).toContain("나중");
			expect(items?.[1]?.textContent).toContain("먼저");
		});
	});

	describe("toast 제거", () => {
		it("기본 timeout(3초) 후 자동으로 제거된다", () => {
			renderToaster();
			act(() => {
				toast(<div>사라질 메시지</div>);
			});
			expect(screen.getByText("사라질 메시지")).toBeInTheDocument();

			act(() => {
				vi.advanceTimersByTime(3000);
			});
			expect(screen.queryByText("사라질 메시지")).not.toBeInTheDocument();
		});

		it("커스텀 timeout을 지정할 수 있다", () => {
			renderToaster();
			act(() => {
				toast(<div>5초 메시지</div>, { timeout: 5000 });
			});

			act(() => {
				vi.advanceTimersByTime(3000);
			});
			expect(screen.getByText("5초 메시지")).toBeInTheDocument();

			act(() => {
				vi.advanceTimersByTime(2000);
			});
			expect(screen.queryByText("5초 메시지")).not.toBeInTheDocument();
		});

		it("클릭 시 즉시 제거된다", async () => {
			const { user } = renderToaster();
			act(() => {
				toast(<div>클릭 제거</div>);
			});
			await user.click(screen.getByText("클릭 제거"));
			expect(screen.queryByText("클릭 제거")).not.toBeInTheDocument();
		});
	});

	describe("toast.dismiss", () => {
		it("toast()가 반환한 id로 닫으면 그 토스트만 사라진다", () => {
			renderToaster();
			let idA = 0;
			act(() => {
				idA = toast(<div>A</div>);
				toast(<div>B</div>);
			});

			act(() => {
				toast.dismiss(idA);
			});

			expect(screen.queryByText("A")).not.toBeInTheDocument();
			expect(screen.getByText("B")).toBeInTheDocument();
		});

		it("인자 없이 부르면 모든 토스트가 사라진다", () => {
			renderToaster();
			act(() => {
				toast(<div>A</div>);
				toast(<div>B</div>);
			});

			act(() => {
				toast.dismiss();
			});

			expect(screen.queryByText("A")).not.toBeInTheDocument();
			expect(screen.queryByText("B")).not.toBeInTheDocument();
		});

		it("토스트가 없을 때 인자 없이 불러도 오류가 나지 않는다", () => {
			renderToaster();
			expect(() => act(() => toast.dismiss())).not.toThrow();
		});

		it("타이머로 이미 사라진 id로 불러도 오류가 없고 다른 토스트는 남는다", () => {
			renderToaster();
			let idA = 0;
			act(() => {
				idA = toast(<div>A</div>, { timeout: 1000 });
				toast(<div>B</div>, { timeout: 5000 });
			});
			act(() => {
				vi.advanceTimersByTime(1000);
			});
			expect(screen.queryByText("A")).not.toBeInTheDocument();

			expect(() => act(() => toast.dismiss(idA))).not.toThrow();
			expect(screen.getByText("B")).toBeInTheDocument();
		});

		it("닫은 토스트의 타이머가 다른 토스트를 건드리지 않는다", () => {
			renderToaster();
			let idA = 0;
			act(() => {
				idA = toast(<div>A</div>, { timeout: 1000 });
			});
			act(() => {
				toast.dismiss(idA);
				toast(<div>B</div>, { timeout: 5000 });
			});
			act(() => {
				vi.advanceTimersByTime(1000);
			});
			expect(screen.getByText("B")).toBeInTheDocument();
		});
	});

	describe("닫힘 애니메이션", () => {
		const originalAnimate = Element.prototype.animate;
		let exitStarts: Element[] = [];
		let finishExits: Array<() => void> = [];

		beforeEach(() => {
			exitStarts = [];
			finishExits = [];
			Element.prototype.animate = function (
				this: Element,
				keyframes: Keyframe[] | PropertyIndexedKeyframes | null,
			) {
				const isExit = Array.isArray(keyframes) && keyframes[0]?.opacity === 1;
				if (!isExit) {
					return { finished: Promise.resolve() } as unknown as Animation;
				}
				exitStarts.push(this);
				const finished = new Promise<void>((resolve) => {
					finishExits.push(resolve);
				});
				return { finished } as unknown as Animation;
			};
		});

		afterEach(() => {
			Element.prototype.animate = originalAnimate;
		});

		const exitCountOf = (text: string) =>
			exitStarts.filter((el) => el.textContent === text).length;

		it("닫히는 도중 다른 토스트 추가·중복 dismiss·타이머 만료가 겹쳐도 한 번만 시작된다", async () => {
			render(<Toaster />);
			let idA = 0;
			act(() => {
				idA = toast(<div>A</div>, { timeout: 1000 });
			});

			act(() => {
				toast.dismiss(idA);
			});
			act(() => {
				toast(<div>B</div>);
			});
			act(() => {
				toast.dismiss(idA);
			});
			act(() => {
				vi.advanceTimersByTime(1000);
			});

			expect(exitCountOf("A")).toBe(1);

			await act(async () => {
				for (const finish of finishExits) finish();
			});
			expect(screen.queryByText("A")).not.toBeInTheDocument();
			expect(screen.getByText("B")).toBeInTheDocument();
		});

		it("하나가 이미 닫히는 중일 때 toast.dismiss()는 구독자에게 한 번만 알리고, 그때 목록은 모두 퇴장 상태이며, 이미 닫히던 토스트는 다시 시작하지 않는다", () => {
			render(<Toaster />);
			let idA = 0;
			act(() => {
				idA = toast(<div>A</div>);
				toast(<div>B</div>);
				toast(<div>C</div>);
			});
			act(() => {
				toast.dismiss(idA);
			});
			expect(exitCountOf("A")).toBe(1);

			const seen: string[][] = [];
			const unsubscribe = toastStore.subscribe(() => {
				seen.push(toastStore.getSnapshot().map((t) => t.status));
			});
			act(() => {
				toast.dismiss();
			});
			unsubscribe();

			expect(seen).toEqual([["exiting", "exiting", "exiting"]]);
			expect(exitCountOf("A")).toBe(1);
			expect(exitCountOf("B")).toBe(1);
			expect(exitCountOf("C")).toBe(1);
		});

		it("모두 닫는 중이면 퇴장 애니메이션이 끝난 토스트만 하나씩 빠지고 나머지는 남는다", async () => {
			render(<Toaster />);
			act(() => {
				toast(<div>A</div>);
				toast(<div>B</div>);
				toast(<div>C</div>);
			});
			act(() => {
				toast.dismiss();
			});
			const finishOf = (text: string) =>
				finishExits[exitStarts.findIndex((el) => el.textContent === text)];

			await act(async () => {
				finishOf("B")();
			});
			expect(screen.queryByText("B")).not.toBeInTheDocument();
			expect(screen.getByText("A")).toBeInTheDocument();
			expect(screen.getByText("C")).toBeInTheDocument();

			await act(async () => {
				finishOf("A")();
			});
			expect(screen.queryByText("A")).not.toBeInTheDocument();
			expect(screen.getByText("C")).toBeInTheDocument();

			await act(async () => {
				finishOf("C")();
			});
			expect(screen.queryByText("C")).not.toBeInTheDocument();
		});

		it("클릭으로 닫는 도중 다시 클릭하거나 다른 토스트가 떠도 한 번만 시작된다", async () => {
			const user = userEvent.setup();
			render(<Toaster />);
			act(() => {
				toast(<div>A</div>);
			});

			await user.click(screen.getByText("A"));
			await user.click(screen.getByText("A"));
			act(() => {
				toast(<div>B</div>);
			});

			expect(exitCountOf("A")).toBe(1);
		});

		it("포커스로 멈춤을 만든 토스트를 Enter로 닫으면 닫힘 애니메이션이 끝나기 전에 다른 토스트의 남은 시간이 흐른다 (조건 8)", async () => {
			const user = userEvent.setup();
			render(
				<>
					<button type="button">밖</button>
					<Toaster />
				</>,
			);
			act(() => {
				toast(
					<div>
						<span>A</span>
						<Toast.Closer>
							<button type="button">닫기</button>
						</Toast.Closer>
					</div>,
					{ timeout: 3000 },
				);
			});
			act(() => {
				toast(<div>B</div>, { timeout: 3000 });
			});
			act(() => {
				vi.advanceTimersByTime(1000);
			});

			act(() => {
				screen.getByRole("button", { name: "닫기" }).focus();
			});
			act(() => {
				vi.advanceTimersByTime(10000);
			});
			expect(exitCountOf("B")).toBe(0);

			await user.keyboard("{Enter}");
			expect(exitCountOf("A닫기")).toBe(1);
			act(() => {
				vi.advanceTimersByTime(2100);
			});
			expect(exitCountOf("B")).toBe(1);
		});
	});

	describe("Toast.Closer", () => {
		it("Closer가 든 토스트는 본문 클릭에 남고 닫기 버튼 클릭에 그 토스트만 사라진다", async () => {
			const { user } = renderToaster();
			act(() => {
				toast(
					<Toast>
						<Toast.Title>업로드 완료</Toast.Title>
						<Toast.Closer>
							<button type="button">닫기</button>
						</Toast.Closer>
					</Toast>,
					{ timeout: 60000 },
				);
				toast(<div>다른 토스트</div>, { timeout: 60000 });
			});

			await user.click(screen.getByText("업로드 완료"));
			expect(screen.getByText("업로드 완료")).toBeInTheDocument();

			await user.click(screen.getByRole("button", { name: "닫기" }));
			expect(screen.queryByText("업로드 완료")).not.toBeInTheDocument();
			expect(screen.getByText("다른 토스트")).toBeInTheDocument();
		});

		it("함수 children으로 쓴 Closer도 본문 클릭에 남고 close 호출에 사라진다", async () => {
			const { user } = renderToaster();
			act(() => {
				toast(
					<div>
						<span>본문</span>
						<Toast.Closer>
							{({ close }) => (
								<button type="button" onClick={close}>
									닫기
								</button>
							)}
						</Toast.Closer>
					</div>,
					{ timeout: 60000 },
				);
			});

			await user.click(screen.getByText("본문"));
			expect(screen.getByText("본문")).toBeInTheDocument();

			await user.click(screen.getByRole("button", { name: "닫기" }));
			expect(screen.queryByText("본문")).not.toBeInTheDocument();
		});

		it("Closer 자식의 onClick이 한 번 호출되고 토스트도 닫힌다", async () => {
			const { user } = renderToaster();
			const onClick = vi.fn();
			act(() => {
				toast(
					<Toast>
						<Toast.Title>저장됨</Toast.Title>
						<Toast.Closer>
							<button type="button" onClick={onClick}>
								닫기
							</button>
						</Toast.Closer>
					</Toast>,
					{ timeout: 60000 },
				);
			});

			await user.click(screen.getByRole("button", { name: "닫기" }));
			expect(onClick).toHaveBeenCalledTimes(1);
			expect(screen.queryByText("저장됨")).not.toBeInTheDocument();
		});

		it("Closer가 있어도 timeout이 지나면 사라진다", () => {
			renderToaster();
			act(() => {
				toast(
					<div>
						<span>자동 닫힘</span>
						<Toast.Closer>
							<button type="button">닫기</button>
						</Toast.Closer>
					</div>,
					{ timeout: 3000 },
				);
			});

			act(() => {
				vi.advanceTimersByTime(3000);
			});
			expect(screen.queryByText("자동 닫힘")).not.toBeInTheDocument();
		});

		it("Closer가 나중에 생기면 클릭 닫힘이 꺼지고, 사라지면 다시 켜진다", async () => {
			const { user } = renderToaster();
			let setShowCloser: (show: boolean) => void = () => {};
			const Content = () => {
				const [showCloser, setShow] = useState(false);
				setShowCloser = setShow;
				return (
					<div>
						<span>본문</span>
						{showCloser && (
							<Toast.Closer>
								<button type="button">닫기</button>
							</Toast.Closer>
						)}
					</div>
				);
			};
			act(() => {
				toast(<Content />, { timeout: 60000 });
			});

			act(() => setShowCloser(true));
			await user.click(screen.getByText("본문"));
			expect(screen.getByText("본문")).toBeInTheDocument();

			act(() => setShowCloser(false));
			await user.click(screen.getByText("본문"));
			expect(screen.queryByText("본문")).not.toBeInTheDocument();
		});
	});

	describe("자동 닫힘 일시정지", () => {
		const renderWithOutside = () => {
			const user = userEvent.setup();
			const result = render(
				<>
					<button type="button">밖</button>
					<Toaster animation={false} />
				</>,
			);
			const outside = screen.getByRole("button", { name: "밖" });
			return { user, outside, ...result };
		};

		const advance = (ms: number) => {
			act(() => {
				vi.advanceTimersByTime(ms);
			});
		};

		it("hover 중에는 timeout이 지나도 남는다 (조건 1)", async () => {
			const { user } = renderWithOutside();
			act(() => {
				toast(<div>A</div>, { timeout: 3000 });
			});
			advance(2000);

			await user.hover(screen.getByText("A"));
			advance(10000);

			expect(screen.getByText("A")).toBeInTheDocument();
		});

		it("hover가 끝나면 남은 시간부터 다시 흐른다 (조건 2)", async () => {
			const { user, outside } = renderWithOutside();
			act(() => {
				toast(<div>A</div>, { timeout: 3000 });
			});
			advance(2000);
			await user.hover(screen.getByText("A"));
			advance(10000);

			await user.hover(outside);
			advance(900);
			expect(screen.getByText("A")).toBeInTheDocument();
			advance(200);
			expect(screen.queryByText("A")).not.toBeInTheDocument();
		});

		it("하나에 hover하면 떠 있는 토스트가 전부 멈추고, 끝나면 각자 남은 시간 뒤 사라진다 (조건 3)", async () => {
			const { user, outside } = renderWithOutside();
			act(() => {
				toast(<div>A</div>, { timeout: 3000 });
			});
			advance(1000);
			act(() => {
				toast(<div>B</div>, { timeout: 3000 });
			});

			await user.hover(screen.getByText("A"));
			advance(10000);
			expect(screen.getByText("A")).toBeInTheDocument();
			expect(screen.getByText("B")).toBeInTheDocument();

			await user.hover(outside);
			advance(2100);
			expect(screen.queryByText("A")).not.toBeInTheDocument();
			expect(screen.getByText("B")).toBeInTheDocument();
			advance(1000);
			expect(screen.queryByText("B")).not.toBeInTheDocument();
		});

		it("멈춘 동안 뜬 토스트도 멈춰 있다가 재개되면 자기 timeout 전체를 센다 (조건 6)", async () => {
			const { user, outside } = renderWithOutside();
			act(() => {
				toast(<div>A</div>, { timeout: 60000 });
			});
			await user.hover(screen.getByText("A"));
			act(() => {
				toast(<div>C</div>, { timeout: 3000 });
			});
			advance(10000);
			expect(screen.getByText("C")).toBeInTheDocument();

			await user.hover(outside);
			advance(2900);
			expect(screen.getByText("C")).toBeInTheDocument();
			advance(200);
			expect(screen.queryByText("C")).not.toBeInTheDocument();
		});

		it("멈춘 동안 toast.dismiss()는 바로 닫고, 그 뒤 새 토스트는 정상적으로 사라진다 (조건 9)", async () => {
			const { user } = renderWithOutside();
			act(() => {
				toast(<div>A</div>, { timeout: 3000 });
				toast(<div>B</div>, { timeout: 3000 });
			});
			await user.hover(screen.getByText("A"));

			act(() => {
				toast.dismiss();
			});
			expect(screen.queryByText("A")).not.toBeInTheDocument();
			expect(screen.queryByText("B")).not.toBeInTheDocument();

			act(() => {
				toast(<div>새 토스트</div>, { timeout: 3000 });
			});
			advance(3100);
			expect(screen.queryByText("새 토스트")).not.toBeInTheDocument();
		});

		it("터치로 누른 것은 멈춤으로 치지 않는다 (조건 10)", async () => {
			const { user } = renderWithOutside();
			act(() => {
				toast(
					<div>
						<span>본문</span>
						<Toast.Closer>
							<button type="button">닫기</button>
						</Toast.Closer>
					</div>,
					{ timeout: 3000 },
				);
			});

			// 누른 채로 두어야 터치를 hover로 치는 구현과 구별된다(떼면 leave가 와서 둘 다 통과).
			await user.pointer({
				keys: "[TouchA>]",
				target: screen.getByText("본문"),
			});
			advance(3100);
			expect(screen.queryByText("본문")).not.toBeInTheDocument();
		});

		const closerToast = (label: string) => (
			<div>
				<span>{label}</span>
				<Toast.Closer>
					<button type="button">{`${label} 닫기`}</button>
				</Toast.Closer>
			</div>
		);

		it("키보드 포커스가 토스트 안에 있으면 전부 멈추고, 밖으로 나가면 남은 시간 뒤 사라진다 (조건 4)", async () => {
			const { user } = renderWithOutside();
			act(() => {
				toast(closerToast("A"), { timeout: 3000 });
				toast(<div>B</div>, { timeout: 3000 });
			});

			// user-event 동작 중에도 실제 시간이 흐르므로(shouldAdvanceTime) 포커스를 먼저 넣고 시간을 민다.
			await user.tab();
			await user.tab();
			expect(screen.getByRole("button", { name: "A 닫기" })).toHaveFocus();
			advance(10000);
			expect(screen.getByText("A")).toBeInTheDocument();
			expect(screen.getByText("B")).toBeInTheDocument();

			await user.tab({ shift: true });
			expect(screen.getByRole("button", { name: "밖" })).toHaveFocus();
			advance(2500);
			expect(screen.getByText("A")).toBeInTheDocument();
			expect(screen.getByText("B")).toBeInTheDocument();
			advance(600);
			expect(screen.queryByText("A")).not.toBeInTheDocument();
			expect(screen.queryByText("B")).not.toBeInTheDocument();
		});

		it("hover가 끝나도 포커스가 토스트 안에 남아 있으면 계속 멈춘다 (조건 5)", async () => {
			const { user, outside } = renderWithOutside();
			act(() => {
				toast(closerToast("A"), { timeout: 3000 });
			});

			await user.hover(screen.getByText("A"));
			act(() => {
				screen.getByRole("button", { name: "A 닫기" }).focus();
			});
			await user.hover(outside);
			advance(10000);

			expect(screen.getByText("A")).toBeInTheDocument();
		});

		it("hover·포커스로 멈춤을 만든 토스트를 닫기 버튼 클릭으로 닫으면 다른 토스트는 남은 시간 뒤 사라진다 (조건 7)", async () => {
			const { user, outside } = renderWithOutside();
			act(() => {
				toast(closerToast("A"), { timeout: 3000 });
			});
			act(() => {
				toast(<div>B</div>, { timeout: 3000 });
			});
			advance(1000);

			await user.click(screen.getByRole("button", { name: "A 닫기" }));
			expect(screen.queryByText("A")).not.toBeInTheDocument();
			await user.hover(outside);
			advance(2100);

			expect(screen.queryByText("B")).not.toBeInTheDocument();
		});

		it("멈춘 채 Toaster가 언마운트되면 멈춤이 풀린다 (조건 11)", async () => {
			const { user, unmount } = renderWithOutside();
			act(() => {
				toast(<div>A</div>, { timeout: 60000 });
			});
			await user.hover(screen.getByText("A"));

			unmount();
			renderWithOutside();
			act(() => {
				toast(<div>새 토스트</div>, { timeout: 3000 });
			});
			advance(3100);
			expect(screen.queryByText("새 토스트")).not.toBeInTheDocument();
		});
	});

	describe("동작 줄이기", () => {
		const originalAnimate = Element.prototype.animate;
		const originalMatchMedia = window.matchMedia;
		const animate = vi.fn(
			() => ({ finished: Promise.resolve() }) as unknown as Animation,
		);

		const setReducedMotion = (reduce: boolean) => {
			window.matchMedia = vi.fn((query: string) => ({
				matches: reduce && query === "(prefers-reduced-motion: reduce)",
				addEventListener: vi.fn(),
				removeEventListener: vi.fn(),
			})) as unknown as typeof window.matchMedia;
		};

		beforeEach(() => {
			animate.mockClear();
			Element.prototype.animate = animate;
		});

		afterEach(() => {
			Element.prototype.animate = originalAnimate;
			window.matchMedia = originalMatchMedia;
		});

		const showThenDismiss = async () => {
			let id = 0;
			act(() => {
				id = toast(<div>알림</div>);
			});
			expect(screen.getByText("알림")).toBeInTheDocument();
			await act(async () => {
				toast.dismiss(id);
			});
		};

		it("켜져 있으면 애니메이션 없이 뜨고 곧바로 사라진다", async () => {
			setReducedMotion(true);
			render(<Toaster />);
			await showThenDismiss();
			expect(animate).not.toHaveBeenCalled();
			expect(screen.queryByText("알림")).not.toBeInTheDocument();
		});

		it("켜져 있으면 Toaster에 넘긴 animation도 재생하지 않는다", async () => {
			setReducedMotion(true);
			const animation = {
				enter: [{ opacity: 0 }, { opacity: 1 }],
				exit: [{ opacity: 1 }, { opacity: 0 }],
			};
			render(<Toaster animation={animation} />);
			await showThenDismiss();
			expect(animate).not.toHaveBeenCalled();
			expect(screen.queryByText("알림")).not.toBeInTheDocument();
		});

		it("꺼져 있으면 등장·퇴장 애니메이션을 재생한다", async () => {
			setReducedMotion(false);
			render(<Toaster />);
			await showThenDismiss();
			expect(animate).toHaveBeenCalledTimes(2);
			expect(screen.queryByText("알림")).not.toBeInTheDocument();
		});
	});

	describe("live region", () => {
		const getContainer = () => document.querySelector("[data-toast-container]");

		it("토스트가 없어도 컨테이너가 이름 있는 polite live region이다", () => {
			renderToaster();
			const container = getContainer();
			expect(container).toHaveAttribute("aria-live", "polite");
			expect(container).toHaveAttribute("aria-label");
		});

		it("토스트는 컨테이너 안에 추가되고 자체 live region 속성이 없다", () => {
			renderToaster();
			act(() => {
				toast(
					<Toast>
						<Toast.Title>제목</Toast.Title>
						<Toast.Description>설명</Toast.Description>
					</Toast>,
				);
			});
			const container = getContainer();
			const title = screen.getByText("제목");
			expect(container).toContainElement(title);
			expect(container?.querySelector('[role="status"]')).toBeNull();
			const liveAttrs = "[aria-live], [aria-labelledby], [aria-describedby]";
			expect(container?.querySelector(liveAttrs)).toBeNull();
		});

		it("소비자가 넘긴 aria-live 값을 쓴다", () => {
			renderToaster({ "aria-live": "assertive" });
			expect(getContainer()).toHaveAttribute("aria-live", "assertive");
		});
	});

	describe("에러 처리", () => {
		it("토스트 밖에서 Closer를 렌더링하면 에러가 발생한다", () => {
			expect(() =>
				render(
					<Toast.Closer>
						<button type="button">닫기</button>
					</Toast.Closer>,
				),
			).toThrow();
		});

		it("Toast 없이 Title을 렌더링하면 에러가 발생한다", () => {
			expect(() => render(<Toast.Title>제목</Toast.Title>)).toThrow();
		});

		it("Toast 없이 Description을 렌더링하면 에러가 발생한다", () => {
			expect(() =>
				render(<Toast.Description>설명</Toast.Description>),
			).toThrow();
		});
	});
});
