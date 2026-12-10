import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, useState } from "react";
import { Dialog } from "./dialog";

const renderDialog = (props?: Parameters<typeof Dialog>[0]) => {
	const user = userEvent.setup();

	render(
		<Dialog {...props}>
			<Dialog.Trigger>
				<button type="button">열기</button>
			</Dialog.Trigger>
			<Dialog.Content data-testid="dialog">
				<p>다이얼로그 내용</p>
				<Dialog.Closer>
					<button type="button">닫기</button>
				</Dialog.Closer>
			</Dialog.Content>
		</Dialog>,
	);

	return { user };
};

type Point = { x: number; y: number };

// happy-dom은 레이아웃이 없어 rect가 전부 0이다 — dialog가 차지하는 영역을 직접 지정한다.
const DIALOG_RECT = new DOMRect(100, 100, 200, 200);
const BACKDROP: Point = { x: 10, y: 10 };
const PADDING: Point = { x: 105, y: 105 };

const openDialog = async (user: ReturnType<typeof userEvent.setup>) => {
	await user.click(screen.getByText("열기"));
	const dialog = screen.getByTestId("dialog");
	vi.spyOn(dialog, "getBoundingClientRect").mockReturnValue(DIALOG_RECT);
	return dialog;
};

const toCoords = ({ x, y }: Point) => ({ clientX: x, clientY: y });

describe("Dialog", () => {
	describe("열기/닫기", () => {
		it("Trigger 클릭 시 Content가 열린다", async () => {
			const { user } = renderDialog();
			await user.click(screen.getByText("열기"));
			expect(screen.getByTestId("dialog").hasAttribute("open")).toBe(true);
		});

		it("Closer 클릭 시 Content가 닫힌다", async () => {
			const { user } = renderDialog();
			await user.click(screen.getByText("열기"));
			await user.click(screen.getByText("닫기"));
			expect(screen.getByTestId("dialog").hasAttribute("open")).toBe(false);
		});
	});

	describe("closeOutside", () => {
		it("closeOutside=true일 때 backdrop 클릭 시 닫힌다", async () => {
			const { user } = renderDialog({ closeOutside: true });
			const dialog = await openDialog(user);
			await user.pointer({
				keys: "[MouseLeft]",
				target: dialog,
				coords: toCoords(BACKDROP),
			});
			expect(dialog.hasAttribute("open")).toBe(false);
		});

		it("closeOutside=false(기본)일 때 backdrop 클릭해도 닫히지 않는다", async () => {
			const { user } = renderDialog();
			const dialog = await openDialog(user);
			await user.pointer({
				keys: "[MouseLeft]",
				target: dialog,
				coords: toCoords(BACKDROP),
			});
			expect(dialog.hasAttribute("open")).toBe(true);
		});

		it("dialog의 padding 영역을 클릭해도 닫히지 않는다", async () => {
			const { user } = renderDialog({ closeOutside: true });
			const dialog = await openDialog(user);
			await user.pointer({
				keys: "[MouseLeft]",
				target: dialog,
				coords: toCoords(PADDING),
			});
			expect(dialog.hasAttribute("open")).toBe(true);
		});

		it("내용을 클릭해도 닫히지 않는다", async () => {
			const { user } = renderDialog({ closeOutside: true });
			const dialog = await openDialog(user);
			await user.click(screen.getByText("다이얼로그 내용"));
			expect(dialog.hasAttribute("open")).toBe(true);
		});

		it("안에서 누른 채 backdrop으로 드래그해 떼어도 닫히지 않는다", async () => {
			const { user } = renderDialog({ closeOutside: true });
			const dialog = await openDialog(user);
			await user.pointer([
				{ keys: "[MouseLeft>]", target: dialog, coords: toCoords(PADDING) },
				{ target: dialog, coords: toCoords(BACKDROP) },
				{ keys: "[/MouseLeft]" },
			]);
			expect(dialog.hasAttribute("open")).toBe(true);
		});

		it("backdrop에서 누른 채 안으로 드래그해 떼어도 닫히지 않는다", async () => {
			const { user } = renderDialog({ closeOutside: true });
			const dialog = await openDialog(user);
			await user.pointer([
				{ keys: "[MouseLeft>]", target: dialog, coords: toCoords(BACKDROP) },
				{ target: dialog, coords: toCoords(PADDING) },
				{ keys: "[/MouseLeft]" },
			]);
			expect(dialog.hasAttribute("open")).toBe(true);
		});

		it("Content에 넘긴 onClick도 함께 실행된다", async () => {
			const onClick = vi.fn();
			const user = userEvent.setup();
			render(
				<Dialog closeOutside>
					<Dialog.Trigger>
						<button type="button">열기</button>
					</Dialog.Trigger>
					<Dialog.Content data-testid="dialog" onClick={onClick}>
						<p>다이얼로그 내용</p>
					</Dialog.Content>
				</Dialog>,
			);
			const dialog = await openDialog(user);
			await user.pointer({
				keys: "[MouseLeft]",
				target: dialog,
				coords: toCoords(BACKDROP),
			});
			expect(onClick).toHaveBeenCalledOnce();
			expect(dialog.hasAttribute("open")).toBe(false);
		});

		it("Content 안에 래퍼 요소 없이 children을 바로 렌더한다", async () => {
			const { user } = renderDialog();
			const dialog = await openDialog(user);
			expect(screen.getByText("다이얼로그 내용").parentElement).toBe(dialog);
		});
	});

	describe("keepMounted", () => {
		it("keepMounted=false(기본)일 때 닫히면 children이 렌더링되지 않는다", async () => {
			renderDialog();
			expect(screen.queryByText("다이얼로그 내용")).not.toBeInTheDocument();
		});

		it("keepMounted=true일 때 닫혀도 children이 렌더링된다", () => {
			renderDialog({ keepMounted: true });
			expect(screen.getByText("다이얼로그 내용")).toBeInTheDocument();
		});
	});

	describe("접근 가능한 이름", () => {
		const renderNamed = (
			content?: Parameters<typeof Dialog.Content>[0],
			titleId?: string,
		) => {
			const user = userEvent.setup();
			render(
				<Dialog>
					<Dialog.Trigger>
						<button type="button">열기</button>
					</Dialog.Trigger>
					<Dialog.Content data-testid="dialog" {...content}>
						<Dialog.Title id={titleId}>결제 확인</Dialog.Title>
						<Dialog.Description>결제를 진행할까요?</Dialog.Description>
					</Dialog.Content>
				</Dialog>,
			);
			return { user };
		};

		it("Title이 있으면 그 이름의 dialog로 조회된다", async () => {
			const { user } = renderNamed();
			await user.click(screen.getByText("열기"));
			const dialog = screen.getByRole("dialog", { name: "결제 확인" });
			expect(dialog.getAttribute("aria-labelledby")).toBe(
				screen.getByText("결제 확인").id,
			);
		});

		it("Description이 있으면 aria-describedby가 그 id를 가리킨다", async () => {
			const { user } = renderNamed();
			await user.click(screen.getByText("열기"));
			const description = screen.getByText("결제를 진행할까요?");
			expect(description.tagName).toBe("P");
			expect(
				screen.getByTestId("dialog").getAttribute("aria-describedby"),
			).toBe(description.id);
		});

		it("Title에 준 id를 그대로 쓴다", async () => {
			const { user } = renderNamed(undefined, "my-title");
			await user.click(screen.getByText("열기"));
			expect(screen.getByText("결제 확인").id).toBe("my-title");
			expect(screen.getByTestId("dialog").getAttribute("aria-labelledby")).toBe(
				"my-title",
			);
		});

		it("Content에 직접 준 aria-label이 있으면 aria-labelledby를 붙이지 않는다", async () => {
			const { user } = renderNamed({ "aria-label": "직접 지정" });
			await user.click(screen.getByText("열기"));
			const dialog = screen.getByTestId("dialog");
			expect(dialog.getAttribute("aria-label")).toBe("직접 지정");
			expect(dialog.hasAttribute("aria-labelledby")).toBe(false);
		});

		it("Content에 직접 준 aria-labelledby·aria-describedby를 유지한다", async () => {
			const { user } = renderNamed({
				"aria-labelledby": "outer-title",
				"aria-describedby": "outer-desc",
			});
			await user.click(screen.getByText("열기"));
			const dialog = screen.getByTestId("dialog");
			expect(dialog.getAttribute("aria-labelledby")).toBe("outer-title");
			expect(dialog.getAttribute("aria-describedby")).toBe("outer-desc");
		});

		it("열린 동안 Title이 사라지면 aria-labelledby도 없어진다", async () => {
			const user = userEvent.setup();
			const Conditional = () => {
				const [showTitle, setShowTitle] = useState(true);
				return (
					<Dialog>
						<Dialog.Trigger>
							<button type="button">열기</button>
						</Dialog.Trigger>
						<Dialog.Content data-testid="dialog">
							{showTitle && <Dialog.Title>결제 확인</Dialog.Title>}
							<button type="button" onClick={() => setShowTitle(false)}>
								제목 숨기기
							</button>
						</Dialog.Content>
					</Dialog>
				);
			};
			render(<Conditional />);
			await user.click(screen.getByText("열기"));
			expect(screen.getByTestId("dialog").hasAttribute("aria-labelledby")).toBe(
				true,
			);
			await user.click(screen.getByText("제목 숨기기"));
			expect(screen.getByTestId("dialog").hasAttribute("aria-labelledby")).toBe(
				false,
			);
		});
	});

	describe("자식에 준 핸들러와 ref", () => {
		it("Trigger 자식의 onClick이 한 번 호출되고 다이얼로그도 열린다", async () => {
			const user = userEvent.setup();
			const onClick = vi.fn();
			render(
				<Dialog>
					<Dialog.Trigger>
						<button type="button" onClick={onClick}>
							열기
						</button>
					</Dialog.Trigger>
					<Dialog.Content data-testid="dialog">
						<p>다이얼로그 내용</p>
					</Dialog.Content>
				</Dialog>,
			);
			await user.click(screen.getByText("열기"));
			expect(onClick).toHaveBeenCalledTimes(1);
			expect(screen.getByTestId("dialog").hasAttribute("open")).toBe(true);
		});

		it("Closer 자식의 onClick이 한 번 호출되고 다이얼로그도 닫힌다", async () => {
			const user = userEvent.setup();
			const onClick = vi.fn();
			render(
				<Dialog>
					<Dialog.Trigger>
						<button type="button">열기</button>
					</Dialog.Trigger>
					<Dialog.Content data-testid="dialog">
						<Dialog.Closer>
							<button type="button" onClick={onClick}>
								닫기
							</button>
						</Dialog.Closer>
					</Dialog.Content>
				</Dialog>,
			);
			await user.click(screen.getByText("열기"));
			await user.click(screen.getByText("닫기"));
			expect(onClick).toHaveBeenCalledTimes(1);
			expect(screen.getByTestId("dialog").hasAttribute("open")).toBe(false);
		});

		it("Trigger 자식의 ref가 자식 DOM 요소를 가리킨다", () => {
			const ref = createRef<HTMLButtonElement>();
			render(
				<Dialog>
					<Dialog.Trigger>
						<button type="button" ref={ref}>
							열기
						</button>
					</Dialog.Trigger>
					<Dialog.Content>
						<p>다이얼로그 내용</p>
					</Dialog.Content>
				</Dialog>,
			);
			expect(ref.current).toBe(screen.getByText("열기"));
		});
	});

	describe("render function children", () => {
		it("Trigger의 render function이 open 핸들러를 받아 열 수 있다", async () => {
			const user = userEvent.setup();
			render(
				<Dialog>
					<Dialog.Trigger>
						{({ open }) => (
							<button type="button" onClick={open}>
								custom open
							</button>
						)}
					</Dialog.Trigger>
					<Dialog.Content data-testid="dialog">
						<p>다이얼로그 내용</p>
					</Dialog.Content>
				</Dialog>,
			);
			await user.click(screen.getByText("custom open"));
			expect(screen.getByTestId("dialog").hasAttribute("open")).toBe(true);
		});

		it("Closer의 render function이 close 핸들러를 받아 닫을 수 있다", async () => {
			const user = userEvent.setup();
			render(
				<Dialog>
					<Dialog.Trigger>
						<button type="button">열기</button>
					</Dialog.Trigger>
					<Dialog.Content data-testid="dialog">
						<Dialog.Closer>
							{({ close }) => (
								<button type="button" onClick={close}>
									custom close
								</button>
							)}
						</Dialog.Closer>
					</Dialog.Content>
				</Dialog>,
			);
			await user.click(screen.getByText("열기"));
			await user.click(screen.getByText("custom close"));
			expect(screen.getByTestId("dialog").hasAttribute("open")).toBe(false);
		});
	});
});
