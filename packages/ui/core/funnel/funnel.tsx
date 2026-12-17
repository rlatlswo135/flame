"use client";

import {
	Children,
	isValidElement,
	type PropsWithChildren,
	useEffect,
} from "react";
import type { ElementFnChildren, FnChildren } from "@/core/types";
import { useControllableValue } from "@/hooks/use-controllable-value";
import { useCtx } from "@/hooks/use-ctx";
import { cloneSingleElement } from "../utils";
import { FunnelContext } from "./context";

/**
 * 현재 단계는 제어형(`value` + `onChange`)이나 비제어형(0단계부터 시작) 중 하나로 쓴다.
 * 앱이 단계를 URL과 맞추거나 다음 단계로 가기 전에 검증해야 할 때 제어형을 쓴다.
 *
 * - `value`는 0 기반 단계다. Next·Prev·Step의 `jump`는 다음 단계를 `onChange`로 한 번 알리고, 부모가 반영한 단계만 보여 준다.
 * - 첫·마지막 단계를 넘는 이전·다음과 범위 밖·비정수 `jump`는 무시한다. 유효한 같은 단계 `jump`도 요청한다.
 * - 제어값이 유효하지 않으면 임의로 고치지 않고 아무 단계도 그리지 않는다. 유효값으로 돌아오면 그 단계를 보인다.
 * - 초기 렌더와 부모의 직접 변경은 `onChange`를 부르지 않는다.
 * - 제어형/비제어형은 첫 마운트에 정해진다(`useControllableValue`의 규칙). 비제어 알림·기본값 prop은 두지 않는다.
 */
export type FunnelRootProps =
	| { value: number; onChange: (step: number) => void }
	| { value?: never; onChange?: never };

const FunnelRoot = ({
	children,
	...props
}: PropsWithChildren<FunnelRootProps>) => {
	const [step, setStep] = useControllableValue(props, 0);

	const childrenArray = Children.toArray(children);

	const total = childrenArray.length;

	const isStep = (target: number) =>
		Number.isInteger(target) && target >= 0 && target < total;

	const next = () => {
		if (!isStep(step + 1)) return;
		setStep(step + 1);
	};

	const prev = () => {
		if (!isStep(step - 1)) return;
		setStep(step - 1);
	};

	const jump = (jumpTo: number) => {
		if (!isStep(jumpTo)) return;
		setStep(jumpTo);
	};

	useEffect(() => {
		if (process.env.NODE_ENV === "development") {
			childrenArray.forEach((children) => {
				if (!isValidElement(children) || children.type !== Step) {
					console.warn("⚠️ <Funnel /> expects only Step components as children");
				}
			});
		}
	}, [childrenArray.forEach]);

	// 무효 제어값이면 아무 단계도 그리지 않는다. 모든 훅 뒤에서 반환해 Root의 값 관리는 유지한다.
	if (!isStep(step)) return null;

	const context = { step, total, prev, next, jump };

	return <FunnelContext value={context}>{childrenArray[step]}</FunnelContext>;
};

export type FunnelStepProps = FnChildren<{ jump: (step: number) => void }>;

const Step = (props: FunnelStepProps) => {
	const { jump } = useCtx(FunnelContext);

	if (typeof props.children === "function") return props.children({ jump });

	return props.children;
};

export type FunnelNextProps = ElementFnChildren<{ next: () => void }>;

const Next = ({ children }: FunnelNextProps) => {
	const { next, step, total } = useCtx(FunnelContext);
	const isLast = step === total - 1;

	if (typeof children === "function") return children({ next });

	return cloneSingleElement(children, {
		onClick: next,
		"aria-disabled": isLast,
	});
};

export type FunnelPrevProps = ElementFnChildren<{ prev: () => void }>;

const Prev = ({ children }: FunnelPrevProps) => {
	const { prev, step } = useCtx(FunnelContext);
	const isFirst = step === 0;

	if (typeof children === "function") return children({ prev });

	return cloneSingleElement(children, {
		onClick: prev,
		"aria-disabled": isFirst,
	});
};

export const Funnel = Object.assign(FunnelRoot, {
	Step,
	Next,
	Prev,
});
