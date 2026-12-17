import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Funnel, type FunnelRootProps } from "./funnel";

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
	describe("제어형", () => {
		// 부모가 accept일 때만 요청을 반영한다. 요청값은 onRequest로 모은다.
		const Controlled = ({
			accept,
			onRequest,
			initial = 0,
		}: {
			accept: boolean;
			onRequest: (step: number) => void;
			initial?: number;
		}) => {
			const [step, setStep] = useState(initial);
			return (
				<>
					<button type="button" onClick={() => setStep(0)}>
						부모: 처음으로
					</button>
					<button type="button" onClick={() => setStep(5)}>
						부모: 범위 밖
					</button>
					<Funnel
						value={step}
						onChange={(next) => {
							onRequest(next);
							if (accept) setStep(next);
						}}
					>
						{[1, 2, 3].map((n) => (
							<Funnel.Step key={n}>
								{({ jump }) => (
									<div>
										<p>스텝 {n}</p>
										<Funnel.Prev>
											<button type="button">이전</button>
										</Funnel.Prev>
										<Funnel.Next>
											<button type="button">다음</button>
										</Funnel.Next>
										<button type="button" onClick={() => jump(2)}>
											3번째로
										</button>
										<button type="button" onClick={() => jump(n - 1)}>
											제자리
										</button>
										<button type="button" onClick={() => jump(1.5)}>
											비정수
										</button>
										<button type="button" onClick={() => jump(-1)}>
											범위 밖
										</button>
									</div>
								)}
							</Funnel.Step>
						))}
					</Funnel>
				</>
			);
		};

		it("0단계에서 이전은 요청하지 않고, 다음은 1을 요청하며 거절하면 0에 머문다", async () => {
			const user = userEvent.setup();
			const onRequest = vi.fn();
			render(<Controlled accept={false} onRequest={onRequest} />);

			await user.click(screen.getByText("이전"));
			expect(onRequest).not.toHaveBeenCalled();

			await user.click(screen.getByText("다음"));
			expect(onRequest).toHaveBeenCalledExactlyOnceWith(1);
			expect(screen.getByText("스텝 1")).toBeInTheDocument();
		});

		it("jump(2)를 반영하면 3단계가 보이고, 다음은 더 진행하지 않는다", async () => {
			const user = userEvent.setup();
			const onRequest = vi.fn();
			render(<Controlled accept onRequest={onRequest} />);

			await user.click(screen.getByText("3번째로"));
			expect(onRequest).toHaveBeenCalledExactlyOnceWith(2);
			expect(screen.getByText("스텝 3")).toBeInTheDocument();

			await user.click(screen.getByText("다음"));
			expect(onRequest).toHaveBeenCalledTimes(1);
		});

		it("부모가 직접 0으로 되돌리면 요청 없이 1단계가 보인다", async () => {
			const user = userEvent.setup();
			const onRequest = vi.fn();
			render(<Controlled accept onRequest={onRequest} initial={2} />);

			await user.click(screen.getByText("부모: 처음으로"));
			expect(screen.getByText("스텝 1")).toBeInTheDocument();
			expect(onRequest).not.toHaveBeenCalled();
		});

		it("유효한 같은 단계 jump도 요청하고, 비정수·범위 밖 jump는 요청하지 않는다", async () => {
			const user = userEvent.setup();
			const onRequest = vi.fn();
			render(<Controlled accept onRequest={onRequest} />);

			await user.click(screen.getByText("비정수"));
			await user.click(screen.getByText("범위 밖"));
			expect(onRequest).not.toHaveBeenCalled();

			await user.click(screen.getByText("제자리"));
			expect(onRequest).toHaveBeenCalledExactlyOnceWith(0);
		});

		it("제어값이 유효하지 않으면 아무 단계도 그리지 않고, 유효값으로 돌아오면 그 단계를 보인다", async () => {
			const user = userEvent.setup();
			const onRequest = vi.fn();
			render(<Controlled accept onRequest={onRequest} initial={1.5} />);

			expect(screen.queryByText(/스텝/)).not.toBeInTheDocument();

			await user.click(screen.getByText("부모: 처음으로"));
			expect(screen.getByText("스텝 1")).toBeInTheDocument();

			await user.click(screen.getByText("부모: 범위 밖"));
			expect(screen.queryByText(/스텝/)).not.toBeInTheDocument();
			expect(onRequest).not.toHaveBeenCalled();
		});
	});

	describe("비제어 jump", () => {
		it("비정수 jump는 무시된다", async () => {
			const user = userEvent.setup();

			render(
				<Funnel>
					<Funnel.Step>
						{({ jump }) => (
							<button type="button" onClick={() => jump(0.5)}>
								스텝 1
							</button>
						)}
					</Funnel.Step>
					<Funnel.Step>
						<p>스텝 2</p>
					</Funnel.Step>
				</Funnel>,
			);

			await user.click(screen.getByText("스텝 1"));
			expect(screen.getByText("스텝 1")).toBeInTheDocument();
		});
	});

	describe("공개 타입", () => {
		it("허용·거절 조합", () => {
			const allowed: FunnelRootProps[] = [
				{},
				{ value: 0, onChange: (_: number) => {} },
			];

			// @ts-expect-error value만 주면 부모가 반영할 수 없다.
			const valueOnly: FunnelRootProps = { value: 0 };
			// @ts-expect-error onChange만 주는 비제어 알림은 없다.
			const onChangeOnly: FunnelRootProps = { onChange: () => {} };
			// @ts-expect-error 새 defaultValue는 두지 않는다.
			const defaultValue: FunnelRootProps = { defaultValue: 1 };

			expect([allowed, valueOnly, onChangeOnly, defaultValue]).toBeDefined();
		});
	});
});
