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
