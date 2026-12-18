import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Drawer, type DrawerProps } from "./drawer";

beforeEach(() => {
	HTMLDialogElement.prototype.showModal = vi.fn(function (
		this: HTMLDialogElement,
	) {
		this.setAttribute("open", "");
	});
	HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
		this.removeAttribute("open");
		this.dispatchEvent(new Event("close"));
	});

	// reducedMotion=true로 설정해 close() 시 transitionend 없이 dialog.close()가 즉시 호출되게 한다.
	// (JSDOM은 CSS transition을 실행하지 않으므로 transitionend가 발화되지 않음)
	Object.defineProperty(window, "matchMedia", {
		writable: true,
		configurable: true,
		value: vi.fn((query: string) => ({
			matches: query === "(prefers-reduced-motion: reduce)",
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
		})),
	});
});

const renderDrawer = (props?: Parameters<typeof Drawer>[0]) => {
	const user = userEvent.setup();

	render(
		<Drawer {...props}>
			<Drawer.Trigger>
				<button type="button">열기</button>
			</Drawer.Trigger>
			<Drawer.Content data-testid="drawer">
				<p>드로어 내용</p>
				<form>
					<input />
					<button type="submit">Submit</button>
				</form>
			</Drawer.Content>
		</Drawer>,
	);

	return { user };
};

describe("Drawer", () => {
	describe("열기/닫기", () => {
		it("Trigger 클릭 시 Content가 열린다", async () => {
			const { user } = renderDrawer();
			await user.click(screen.getByText("열기"));
			expect(screen.getByTestId("drawer").hasAttribute("open")).toBe(true);
		});

		it("Escape 키로 Content가 닫힌다", async () => {
			const { user } = renderDrawer();
			await user.click(screen.getByText("열기"));
			const drawer = screen.getByTestId("drawer");
			// JSDOM은 native dialog의 Escape → cancel 이벤트를 발화하지 않아 직접 디스패치
			await act(async () => {
				drawer.dispatchEvent(new Event("cancel", { cancelable: true }));
			});
			expect(drawer.hasAttribute("open")).toBe(false);
		});

		it("Content 내부 클릭 시 닫히지 않는다", async () => {
			const { user } = renderDrawer();
			await user.click(screen.getByText("열기"));
			await user.click(screen.getByText("드로어 내용"));
			expect(screen.getByTestId("drawer").hasAttribute("open")).toBe(true);
		});
	});

	describe("closeOutside", () => {
		// happy-dom은 레이아웃이 없어 rect가 전부 0이다 — drawer가 차지하는 영역을 직접 지정한다.
		const DRAWER_RECT = new DOMRect(100, 0, 200, 400);
		const BACKDROP = { clientX: 10, clientY: 10 };
		const PADDING = { clientX: 105, clientY: 5 };

		const openDrawer = async (user: ReturnType<typeof userEvent.setup>) => {
			await user.click(screen.getByText("열기"));
			const drawer = screen.getByTestId("drawer");
			vi.spyOn(drawer, "getBoundingClientRect").mockReturnValue(DRAWER_RECT);
			return drawer;
		};

		it("closeOutside=true일 때 backdrop 클릭 시 닫힌다", async () => {
			const { user } = renderDrawer({ closeOutside: true });
			const drawer = await openDrawer(user);
			await user.pointer({
				keys: "[MouseLeft]",
				target: drawer,
				coords: BACKDROP,
			});
			expect(drawer.hasAttribute("open")).toBe(false);
		});

		it("closeOutside=false(기본)일 때 backdrop 클릭해도 닫히지 않는다", async () => {
			const { user } = renderDrawer();
			const drawer = await openDrawer(user);
			await user.pointer({
				keys: "[MouseLeft]",
				target: drawer,
				coords: BACKDROP,
			});
			expect(drawer.hasAttribute("open")).toBe(true);
		});

		it("drawer의 padding 영역을 클릭해도 닫히지 않는다", async () => {
			const { user } = renderDrawer({ closeOutside: true });
			const drawer = await openDrawer(user);
			await user.pointer({
				keys: "[MouseLeft]",
				target: drawer,
				coords: PADDING,
			});
			expect(drawer.hasAttribute("open")).toBe(true);
		});

		it("안에서 누른 채 backdrop으로 드래그해 떼어도 닫히지 않는다", async () => {
			const { user } = renderDrawer({ closeOutside: true });
			const drawer = await openDrawer(user);
			await user.pointer([
				{ keys: "[MouseLeft>]", target: drawer, coords: PADDING },
				{ target: drawer, coords: BACKDROP },
				{ keys: "[/MouseLeft]" },
			]);
			expect(drawer.hasAttribute("open")).toBe(true);
		});
	});

	describe("Trigger", () => {
		it("Trigger에 aria-haspopup=dialog가 붙는다", () => {
			renderDrawer();
			expect(screen.getByText("열기")).toHaveAttribute(
				"aria-haspopup",
				"dialog",
			);
		});
	});

	describe("Closer", () => {
		it("Closer 클릭 시 Content가 닫힌다", async () => {
			const user = userEvent.setup();
			render(
				<Drawer>
					<Drawer.Trigger>
						<button type="button">열기</button>
					</Drawer.Trigger>
					<Drawer.Content data-testid="drawer">
						<Drawer.Closer>
							<button type="button">닫기</button>
						</Drawer.Closer>
					</Drawer.Content>
				</Drawer>,
			);
			await user.click(screen.getByText("열기"));
			await user.click(screen.getByText("닫기"));
			expect(screen.getByTestId("drawer").hasAttribute("open")).toBe(false);
		});
	});

	describe("자식에 준 핸들러", () => {
		it("Trigger 자식의 onClick이 한 번 호출되고 드로어도 열린다", async () => {
			const user = userEvent.setup();
			const onClick = vi.fn();
			render(
				<Drawer>
					<Drawer.Trigger>
						<button type="button" onClick={onClick}>
							열기
						</button>
					</Drawer.Trigger>
					<Drawer.Content data-testid="drawer">
						<p>드로어 내용</p>
					</Drawer.Content>
				</Drawer>,
			);
			await user.click(screen.getByText("열기"));
			expect(onClick).toHaveBeenCalledTimes(1);
			expect(screen.getByTestId("drawer").hasAttribute("open")).toBe(true);
		});

		it("Closer 자식의 onClick이 한 번 호출되고 드로어도 닫힌다", async () => {
			const user = userEvent.setup();
			const onClick = vi.fn();
			render(
				<Drawer>
					<Drawer.Trigger>
						<button type="button">열기</button>
					</Drawer.Trigger>
					<Drawer.Content data-testid="drawer">
						<Drawer.Closer>
							<button type="button" onClick={onClick}>
								닫기
							</button>
						</Drawer.Closer>
					</Drawer.Content>
				</Drawer>,
			);
			await user.click(screen.getByText("열기"));
			await user.click(screen.getByText("닫기"));
			expect(onClick).toHaveBeenCalledTimes(1);
			expect(screen.getByTestId("drawer").hasAttribute("open")).toBe(false);
		});
	});

	describe("콜백", () => {
		it("열릴 때 onOpen이 호출된다", async () => {
			const onOpen = vi.fn();
			const { user } = renderDrawer({ onOpen });
			await user.click(screen.getByText("열기"));
			expect(onOpen).toHaveBeenCalledOnce();
		});

		it("닫힐 때 onClose가 호출된다", async () => {
			const onClose = vi.fn();
			const user = userEvent.setup();
			render(
				<Drawer onClose={onClose}>
					<Drawer.Trigger>
						<button type="button">열기</button>
					</Drawer.Trigger>
					<Drawer.Content data-testid="drawer">
						<Drawer.Closer>
							<button type="button">닫기</button>
						</Drawer.Closer>
					</Drawer.Content>
				</Drawer>,
			);
			await user.click(screen.getByText("열기"));
			await user.click(screen.getByText("닫기"));
			expect(onClose).toHaveBeenCalledOnce();
		});
	});

	describe("render function children", () => {
		it("Trigger의 render function이 open 핸들러를 받는다", async () => {
			const user = userEvent.setup();
			render(
				<Drawer>
					<Drawer.Trigger>
						{({ open }) => (
							<button type="button" onClick={open}>
								custom open
							</button>
						)}
					</Drawer.Trigger>
					<Drawer.Content data-testid="drawer">내용</Drawer.Content>
				</Drawer>,
			);
			await user.click(screen.getByText("custom open"));
			expect(screen.getByTestId("drawer").hasAttribute("open")).toBe(true);
		});

		it("Closer의 render function이 close 핸들러를 받는다", async () => {
			const user = userEvent.setup();
			render(
				<Drawer>
					<Drawer.Trigger>
						<button type="button">열기</button>
					</Drawer.Trigger>
					<Drawer.Content data-testid="drawer">
						<Drawer.Closer>
							{({ close }) => (
								<button type="button" onClick={close}>
									custom close
								</button>
							)}
						</Drawer.Closer>
					</Drawer.Content>
				</Drawer>,
			);
			await user.click(screen.getByText("열기"));
			await user.click(screen.getByText("custom close"));
			expect(screen.getByTestId("drawer").hasAttribute("open")).toBe(false);
		});
	});

	describe("중첩 drawer", () => {
		const renderNestedDrawer = () => {
			const user = userEvent.setup();
			render(
				<Drawer>
					<Drawer.Trigger>
						<button type="button">외부 열기</button>
					</Drawer.Trigger>
					<Drawer.Content data-testid="outer-drawer">
						<p>외부 드로어</p>
						<Drawer>
							<Drawer.Trigger>
								<button type="button">내부 열기</button>
							</Drawer.Trigger>
							<Drawer.Content data-testid="inner-drawer">
								<p>내부 드로어</p>
							</Drawer.Content>
						</Drawer>
					</Drawer.Content>
				</Drawer>,
			);
			return { user };
		};

		it("외부 drawer 안에서 내부 drawer를 열 수 있다", async () => {
			const { user } = renderNestedDrawer();
			await user.click(screen.getByText("외부 열기"));
			await user.click(screen.getByText("내부 열기"));
			expect(screen.getByTestId("inner-drawer").hasAttribute("open")).toBe(
				true,
			);
			expect(screen.getByTestId("outer-drawer").hasAttribute("open")).toBe(
				true,
			);
		});

		it("내부 drawer를 Escape로 닫아도 외부 drawer는 유지된다", async () => {
			const { user } = renderNestedDrawer();
			await user.click(screen.getByText("외부 열기"));
			await user.click(screen.getByText("내부 열기"));
			const innerDrawer = screen.getByTestId("inner-drawer");
			// cancel은 bubbles:false인 native 이벤트다 — 외부 drawer로 전파되지 않는다
			await act(async () => {
				innerDrawer.dispatchEvent(new Event("cancel", { cancelable: true }));
			});
			expect(innerDrawer.hasAttribute("open")).toBe(false);
			expect(screen.getByTestId("outer-drawer").hasAttribute("open")).toBe(
				true,
			);
		});
	});

	describe("접근 가능한 이름", () => {
		const renderNamed = (content?: Parameters<typeof Drawer.Content>[0]) => {
			const user = userEvent.setup();
			render(
				<Drawer>
					<Drawer.Trigger>
						<button type="button">열기</button>
					</Drawer.Trigger>
					<Drawer.Content data-testid="drawer" {...content}>
						<Drawer.Title>장바구니</Drawer.Title>
						<Drawer.Description>담은 상품 목록</Drawer.Description>
					</Drawer.Content>
				</Drawer>,
			);
			return { user };
		};

		it("Title이 있으면 그 이름의 dialog로 조회된다", async () => {
			const { user } = renderNamed();
			await user.click(screen.getByText("열기"));
			const drawer = screen.getByRole("dialog", { name: "장바구니" });
			expect(drawer.getAttribute("aria-labelledby")).toBe(
				screen.getByText("장바구니").id,
			);
		});

		it("Description이 있으면 aria-describedby가 그 id를 가리킨다", async () => {
			const { user } = renderNamed();
			await user.click(screen.getByText("열기"));
			const description = screen.getByText("담은 상품 목록");
			expect(
				screen.getByTestId("drawer").getAttribute("aria-describedby"),
			).toBe(description.id);
		});

		it("Content에 직접 준 aria-label이 있으면 aria-labelledby를 붙이지 않는다", async () => {
			const { user } = renderNamed({ "aria-label": "직접 지정" });
			await user.click(screen.getByText("열기"));
			const drawer = screen.getByTestId("drawer");
			expect(drawer.getAttribute("aria-label")).toBe("직접 지정");
			expect(drawer.hasAttribute("aria-labelledby")).toBe(false);
		});

		it("Content에 직접 준 aria-labelledby·aria-describedby를 유지한다", async () => {
			const { user } = renderNamed({
				"aria-labelledby": "outer-title",
				"aria-describedby": "outer-desc",
			});
			await user.click(screen.getByText("열기"));
			const drawer = screen.getByTestId("drawer");
			expect(drawer.getAttribute("aria-labelledby")).toBe("outer-title");
			expect(drawer.getAttribute("aria-describedby")).toBe("outer-desc");
		});

		it("중첩된 drawer는 각자 자기 Title을 이름으로 가진다", async () => {
			const user = userEvent.setup();
			render(
				<Drawer>
					<Drawer.Trigger>
						<button type="button">외부 열기</button>
					</Drawer.Trigger>
					<Drawer.Content data-testid="outer-drawer">
						<Drawer.Title>외부 제목</Drawer.Title>
						<Drawer>
							<Drawer.Trigger>
								<button type="button">내부 열기</button>
							</Drawer.Trigger>
							<Drawer.Content data-testid="inner-drawer">
								<Drawer.Title>내부 제목</Drawer.Title>
							</Drawer.Content>
						</Drawer>
					</Drawer.Content>
				</Drawer>,
			);
			await user.click(screen.getByText("외부 열기"));
			await user.click(screen.getByText("내부 열기"));
			expect(
				screen.getByTestId("outer-drawer").getAttribute("aria-labelledby"),
			).toBe(screen.getByText("외부 제목").id);
			expect(
				screen.getByTestId("inner-drawer").getAttribute("aria-labelledby"),
			).toBe(screen.getByText("내부 제목").id);
		});

		it("열린 동안 Title이 사라지면 aria-labelledby도 없어진다", async () => {
			const user = userEvent.setup();
			const Conditional = () => {
				const [showTitle, setShowTitle] = useState(true);
				return (
					<Drawer>
						<Drawer.Trigger>
							<button type="button">열기</button>
						</Drawer.Trigger>
						<Drawer.Content data-testid="drawer">
							{showTitle && <Drawer.Title>결제 확인</Drawer.Title>}
							<button type="button" onClick={() => setShowTitle(false)}>
								제목 숨기기
							</button>
						</Drawer.Content>
					</Drawer>
				);
			};
			render(<Conditional />);
			await user.click(screen.getByText("열기"));
			expect(screen.getByTestId("drawer").hasAttribute("aria-labelledby")).toBe(
				true,
			);
			await user.click(screen.getByText("제목 숨기기"));
			expect(screen.getByTestId("drawer").hasAttribute("aria-labelledby")).toBe(
				false,
			);
		});
	});

	describe("제어형", () => {
		type Calls = {
			onRequest: (open: boolean) => void;
			onOpen: () => void;
			onClose: () => void;
		};

		// 부모가 accept일 때만 요청을 반영한다. 요청값은 onRequest로 모은다.
		const Controlled = ({
			accept,
			initial = false,
			closeOutside,
			calls,
		}: {
			accept: boolean;
			initial?: boolean;
			closeOutside?: boolean;
			calls: Calls;
		}) => {
			const [open, setOpen] = useState(initial);
			return (
				<>
					<button type="button" onClick={() => setOpen(false)}>
						부모: 닫기
					</button>
					<button type="button" onClick={() => setOpen(true)}>
						부모: 열기
					</button>
					<Drawer
						open={open}
						onOpenChange={(next) => {
							calls.onRequest(next);
							if (accept) setOpen(next);
						}}
						closeOutside={closeOutside}
						onOpen={calls.onOpen}
						onClose={calls.onClose}
					>
						<Drawer.Trigger>
							<button type="button">열기</button>
						</Drawer.Trigger>
						<Drawer.Content data-testid="drawer">
							<p>드로어 내용</p>
							<Drawer.Closer>
								<button type="button">닫기</button>
							</Drawer.Closer>
						</Drawer.Content>
					</Drawer>
				</>
			);
		};

		const setup = (props: Omit<Parameters<typeof Controlled>[0], "calls">) => {
			const user = userEvent.setup();
			const calls = { onRequest: vi.fn(), onOpen: vi.fn(), onClose: vi.fn() };
			const view = render(<Controlled {...props} calls={calls} />);
			const rerender = (
				next: Omit<Parameters<typeof Controlled>[0], "calls">,
			) => view.rerender(<Controlled {...next} calls={calls} />);
			return { user, calls, rerender };
		};

		const isShown = () => screen.getByTestId("drawer").hasAttribute("open");
		const pressEscape = (cancelable = true) =>
			fireEvent(
				screen.getByTestId("drawer"),
				new Event("cancel", { cancelable }),
			);
		// 부모 버튼은 모달 밖이라 user.click 대신 직접 클릭한다.
		const clickParent = (name: string) =>
			act(() => screen.getByText(name).click());

		it("열기를 거절하면 닫힌 채 onOpen이 없고, 반영하면 열리며 onOpen이 한 번이다", async () => {
			const { user, calls, rerender } = setup({ accept: false });

			await user.click(screen.getByText("열기"));
			expect(calls.onRequest).toHaveBeenCalledExactlyOnceWith(true);
			expect(isShown()).toBe(false);
			expect(calls.onOpen).not.toHaveBeenCalled();

			rerender({ accept: true });
			await user.click(screen.getByText("열기"));
			expect(calls.onRequest).toHaveBeenCalledTimes(2);
			expect(isShown()).toBe(true);
			expect(calls.onOpen).toHaveBeenCalledOnce();
		});

		it("Closer 닫기를 거절하면 포커스와 onClose가 그대로이고, 반영하면 onClose가 한 번이다", async () => {
			const { user, calls, rerender } = setup({ accept: true });
			await user.click(screen.getByText("열기"));

			rerender({ accept: false });
			const closer = screen.getByText("닫기");
			await user.click(closer);
			expect(calls.onRequest).toHaveBeenLastCalledWith(false);
			expect(isShown()).toBe(true);
			expect(closer).toHaveFocus();
			expect(calls.onClose).not.toHaveBeenCalled();

			rerender({ accept: true });
			await user.click(screen.getByText("닫기"));
			expect(isShown()).toBe(false);
			expect(calls.onClose).toHaveBeenCalledOnce();
			expect(calls.onRequest).toHaveBeenCalledTimes(3);
		});

		it("Esc는 닫기를 한 번 요청하고, 거절하면 열린 채 남는다", async () => {
			const { user, calls, rerender } = setup({ accept: true });
			await user.click(screen.getByText("열기"));
			calls.onRequest.mockClear();

			rerender({ accept: false });
			pressEscape();
			expect(calls.onRequest).toHaveBeenCalledExactlyOnceWith(false);
			expect(isShown()).toBe(true);
			expect(calls.onClose).not.toHaveBeenCalled();

			rerender({ accept: true });
			pressEscape();
			expect(isShown()).toBe(false);
			expect(calls.onClose).toHaveBeenCalledOnce();
		});

		it("허용된 바깥 클릭은 닫기를 요청하고, closeOutside=false면 요청하지 않는다", async () => {
			const { user, calls, rerender } = setup({
				accept: false,
				initial: true,
				closeOutside: false,
			});
			const drawer = screen.getByTestId("drawer");
			vi.spyOn(drawer, "getBoundingClientRect").mockReturnValue(
				new DOMRect(100, 0, 200, 400),
			);
			const backdrop = { clientX: 10, clientY: 10 };

			await user.pointer({
				keys: "[MouseLeft]",
				target: drawer,
				coords: backdrop,
			});
			expect(calls.onRequest).not.toHaveBeenCalled();

			rerender({ accept: false, initial: true, closeOutside: true });
			await user.pointer({
				keys: "[MouseLeft]",
				target: drawer,
				coords: backdrop,
			});
			expect(calls.onRequest).toHaveBeenCalledExactlyOnceWith(false);
			expect(isShown()).toBe(true);
		});

		it("초기 open=true면 onOpen이 한 번이고, 부모가 직접 닫으면 요청 없이 닫힌다", () => {
			const { calls } = setup({ accept: true, initial: true });
			expect(isShown()).toBe(true);
			expect(calls.onOpen).toHaveBeenCalledOnce();

			clickParent("부모: 닫기");
			expect(isShown()).toBe(false);
			expect(calls.onRequest).not.toHaveBeenCalled();
			expect(calls.onClose).toHaveBeenCalledOnce();
		});

		it("브라우저가 강제로 닫으면(취소 불가 Esc) 한 번 요청하고, 거절하면 다시 열고 onClose가 없다", () => {
			const { calls } = setup({ accept: false, initial: true });
			const drawer = screen.getByTestId("drawer") as HTMLDialogElement;

			pressEscape(false);
			act(() => drawer.close());
			expect(calls.onRequest).toHaveBeenCalledExactlyOnceWith(false);
			expect(isShown()).toBe(true);
			expect(calls.onClose).not.toHaveBeenCalled();
		});

		describe("퇴장 애니메이션", () => {
			// 모션을 켜고 animate를 직접 끝내거나 취소할 수 있는 가짜 애니메이션으로 바꾼다.
			let running: { finish: () => void; cancel: () => void }[] = [];

			beforeEach(() => {
				running = [];
				Object.defineProperty(window, "matchMedia", {
					writable: true,
					configurable: true,
					value: vi.fn(() => ({
						matches: false,
						addEventListener: vi.fn(),
						removeEventListener: vi.fn(),
					})),
				});
				HTMLDialogElement.prototype.getAnimations = () =>
					running as unknown as Animation[];
				HTMLDialogElement.prototype.animate = () => {
					let resolve = () => {};
					let reject = (_: unknown) => {};
					const finished = new Promise<void>((res, rej) => {
						resolve = res;
						reject = rej;
					});
					const animation = {
						finished,
						finish: () => {
							running = running.filter((a) => a !== animation);
							resolve();
						},
						cancel: () => {
							running = running.filter((a) => a !== animation);
							reject(new DOMException("aborted", "AbortError"));
						},
					};
					running.push(animation);
					return animation as unknown as Animation;
				};
			});

			const finishAll = () =>
				act(async () => {
					for (const animation of [...running]) animation.finish();
				});

			it("닫기를 거절하면 퇴장 애니메이션이 시작되지 않는다", async () => {
				const { user, calls } = setup({ accept: false, initial: true });
				await finishAll();

				await user.click(screen.getByText("닫기"));
				expect(calls.onRequest).toHaveBeenCalledExactlyOnceWith(false);
				expect(running).toHaveLength(0);
				expect(isShown()).toBe(true);
			});

			it("퇴장이 끝나야 닫히고 onClose가 한 번이다", async () => {
				const { calls } = setup({ accept: true, initial: true });
				await finishAll();

				clickParent("부모: 닫기");
				expect(isShown()).toBe(true);
				expect(calls.onClose).not.toHaveBeenCalled();

				await finishAll();
				expect(isShown()).toBe(false);
				expect(calls.onClose).toHaveBeenCalledOnce();
			});

			it("퇴장 중 부모가 true로 되돌리면 퇴장 시간이 지나도 열려 있고 onOpen 1회·onClose 0회다", async () => {
				const { calls } = setup({ accept: true, initial: true });
				await finishAll();

				clickParent("부모: 닫기");
				clickParent("부모: 열기");
				await finishAll();

				expect(isShown()).toBe(true);
				expect(calls.onOpen).toHaveBeenCalledOnce();
				expect(calls.onClose).not.toHaveBeenCalled();
				expect(calls.onRequest).not.toHaveBeenCalled();
			});
		});
	});

	describe("제어형 중첩", () => {
		it("내부 drawer에서 Esc를 누르면 내부만 닫기를 한 번 요청한다", () => {
			const outerRequest = vi.fn();
			const innerRequest = vi.fn();

			render(
				<Drawer open onOpenChange={outerRequest}>
					<Drawer.Content data-testid="outer">
						<Drawer open onOpenChange={innerRequest}>
							<Drawer.Content data-testid="inner">
								<p>내부</p>
							</Drawer.Content>
						</Drawer>
					</Drawer.Content>
				</Drawer>,
			);

			fireEvent(
				screen.getByTestId("inner"),
				new Event("cancel", { cancelable: true }),
			);
			expect(innerRequest).toHaveBeenCalledExactlyOnceWith(false);
			expect(outerRequest).not.toHaveBeenCalled();
		});

		it("내부 drawer가 닫혀도 외부 onClose는 없다", async () => {
			const user = userEvent.setup();
			const outerClose = vi.fn();
			const innerClose = vi.fn();

			render(
				<Drawer onClose={outerClose}>
					<Drawer.Trigger>
						<button type="button">외부 열기</button>
					</Drawer.Trigger>
					<Drawer.Content data-testid="outer">
						<Drawer onClose={innerClose}>
							<Drawer.Trigger>
								<button type="button">내부 열기</button>
							</Drawer.Trigger>
							<Drawer.Content data-testid="inner">
								<Drawer.Closer>
									<button type="button">내부 닫기</button>
								</Drawer.Closer>
							</Drawer.Content>
						</Drawer>
					</Drawer.Content>
				</Drawer>,
			);

			await user.click(screen.getByText("외부 열기"));
			await user.click(screen.getByText("내부 열기"));
			await user.click(screen.getByText("내부 닫기"));
			expect(innerClose).toHaveBeenCalledOnce();
			expect(outerClose).not.toHaveBeenCalled();
			expect(screen.getByTestId("outer").hasAttribute("open")).toBe(true);
		});
	});

	describe("공개 타입", () => {
		it("허용·거절 조합", () => {
			const allowed: DrawerProps[] = [
				{},
				{ placement: "left", onOpen: () => {}, onClose: () => {} },
				{ open: false, onOpenChange: (_: boolean) => {} },
			];

			// @ts-expect-error open만 주면 부모가 반영할 수 없다.
			const openOnly: DrawerProps = { open: true };
			// @ts-expect-error onOpenChange만 주는 비제어 알림은 없다.
			const onOpenChangeOnly: DrawerProps = { onOpenChange: () => {} };
			// @ts-expect-error 새 defaultOpen은 두지 않는다.
			const defaultOpen: DrawerProps = { defaultOpen: true };

			expect([allowed, openOnly, onOpenChangeOnly, defaultOpen]).toBeDefined();
		});
	});

	describe("에러 처리", () => {
		it("Drawer 없이 Trigger를 렌더링하면 에러가 발생한다", () => {
			expect(() =>
				render(
					<Drawer.Trigger>
						<button type="button">열기</button>
					</Drawer.Trigger>,
				),
			).toThrow();
		});

		it("Drawer 없이 Content를 렌더링하면 에러가 발생한다", () => {
			expect(() => render(<Drawer.Content>내용</Drawer.Content>)).toThrow();
		});
	});
});
