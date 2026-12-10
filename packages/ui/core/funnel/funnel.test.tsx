import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Funnel } from "./funnel";

const renderFunnel = () => {
	const user = userEvent.setup();

	render(
		<Funnel>
			<Funnel.Step>
				<p>스텝 1</p>
				<Funnel.Next>
					<button type="button">다음</button>
				</Funnel.Next>
			</Funnel.Step>
			<Funnel.Step>
				<p>스텝 2</p>
				<Funnel.Prev>
					<button type="button">이전</button>
				</Funnel.Prev>
				<Funnel.Next>
					<button type="button">다음</button>
				</Funnel.Next>
			</Funnel.Step>
			<Funnel.Step>
				<p>스텝 3</p>
				<Funnel.Prev>
					<button type="button">이전</button>
				</Funnel.Prev>
			</Funnel.Step>
		</Funnel>,
	);

	return { user };
};

describe("Funnel", () => {
	describe("Next", () => {
		it("Next 클릭 시 다음 Step으로 이동한다", async () => {
			const { user } = renderFunnel();
			await user.click(screen.getByText("다음"));
			expect(screen.getByText("스텝 2")).toBeInTheDocument();
			expect(screen.queryByText("스텝 1")).not.toBeInTheDocument();
		});

		it("마지막 Step에서 Next 클릭 시 이동하지 않는다", async () => {
			const { user } = renderFunnel();
			await user.click(screen.getByText("다음"));
			await user.click(screen.getByText("다음"));
			expect(screen.getByText("스텝 3")).toBeInTheDocument();
		});
	});

	describe("Prev", () => {
		it("Prev 클릭 시 이전 Step으로 이동한다", async () => {
			const { user } = renderFunnel();
			await user.click(screen.getByText("다음"));
			await user.click(screen.getByText("이전"));
			expect(screen.getByText("스텝 1")).toBeInTheDocument();
		});
	});

	describe("자식에 준 핸들러", () => {
		const renderWithHandlers = () => {
			const user = userEvent.setup();
			const onNext = vi.fn();
			const onPrev = vi.fn();

			render(
				<Funnel>
					<Funnel.Step>
						<p>스텝 1</p>
						<Funnel.Next>
							<button type="button" onClick={onNext}>
								다음
							</button>
						</Funnel.Next>
					</Funnel.Step>
					<Funnel.Step>
						<p>스텝 2</p>
						<Funnel.Prev>
							<button type="button" onClick={onPrev}>
								이전
							</button>
						</Funnel.Prev>
						<Funnel.Next>
							<button type="button" onClick={onNext}>
								다음
							</button>
						</Funnel.Next>
					</Funnel.Step>
				</Funnel>,
			);

			return { user, onNext, onPrev };
		};

		it("Next 자식의 onClick이 한 번 호출되고 다음 Step으로 이동한다", async () => {
			const { user, onNext } = renderWithHandlers();
			await user.click(screen.getByText("다음"));
			expect(onNext).toHaveBeenCalledTimes(1);
			expect(screen.getByText("스텝 2")).toBeInTheDocument();
		});

		it("Prev 자식의 onClick이 한 번 호출되고 이전 Step으로 이동한다", async () => {
			const { user, onPrev } = renderWithHandlers();
			await user.click(screen.getByText("다음"));
			await user.click(screen.getByText("이전"));
			expect(onPrev).toHaveBeenCalledTimes(1);
			expect(screen.getByText("스텝 1")).toBeInTheDocument();
		});

		it("마지막 Step의 aria-disabled Next를 클릭해도 자식 onClick은 한 번 호출된다", async () => {
			const { user, onNext } = renderWithHandlers();
			await user.click(screen.getByText("다음"));
			onNext.mockClear();

			const lastNext = screen.getByText("다음");
			expect(lastNext).toHaveAttribute("aria-disabled", "true");
			await user.click(lastNext);
			expect(onNext).toHaveBeenCalledTimes(1);
			expect(screen.getByText("스텝 2")).toBeInTheDocument();
		});
	});

	describe("jump", () => {
		it("function children으로 jump를 받아 특정 Step으로 이동한다", async () => {
			const user = userEvent.setup();

			render(
				<Funnel>
					<Funnel.Step>
						{({ jump }) => (
							<div>
								<p>스텝 1</p>
								<button type="button" onClick={() => jump(2)}>
									3번째로 이동
								</button>
							</div>
						)}
					</Funnel.Step>
					<Funnel.Step>
						<p>스텝 2</p>
					</Funnel.Step>
					<Funnel.Step>
						<p>스텝 3</p>
					</Funnel.Step>
				</Funnel>,
			);

			await user.click(screen.getByText("3번째로 이동"));
			expect(screen.getByText("스텝 3")).toBeInTheDocument();
		});

		it("범위 밖 jump는 무시된다", async () => {
			const user = userEvent.setup();

			render(
				<Funnel>
					<Funnel.Step>
						{({ jump }) => (
							<div>
								<p>스텝 1</p>
								<button type="button" onClick={() => jump(99)}>
									범위 밖 이동
								</button>
							</div>
						)}
					</Funnel.Step>
					<Funnel.Step>
						<p>스텝 2</p>
					</Funnel.Step>
				</Funnel>,
			);

			await user.click(screen.getByText("범위 밖 이동"));
			expect(screen.getByText("스텝 1")).toBeInTheDocument();
		});
	});
});
