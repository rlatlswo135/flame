import { cloneElement, Fragment, type ReactElement } from "react";
import type { Dict } from "./types";

export const objectAssign = <
	T extends Record<string, unknown>,
	U extends Record<string, unknown>,
>(
	root: T,
	source: U,
) => Object.assign(root, source) as T & U;

type Handler = (...args: unknown[]) => void;

const isHandler = (key: string, value: unknown): value is Handler =>
	/^on[A-Z]/.test(key) && typeof value === "function";

export const pickHandlers = (props: Dict) => {
	const handlers: Record<string, Handler> = {};

	for (const [key, value] of Object.entries(props)) {
		if (isHandler(key, value)) handlers[key] = value;
	}

	return handlers;
};

// 자식에 같은 이름의 핸들러가 있으면 자식 것을 먼저 부르고 라이브러리 것을 잇는다.
// 핸들러가 아닌 props(aria-* 등)는 상태를 나타내므로 라이브러리 값이 이긴다.
const withChildHandlers = <T extends Dict>(childProps: Dict, props: T): T => {
	const merged: Dict = { ...props };

	for (const [key, libraryValue] of Object.entries(props)) {
		const childValue = childProps[key];
		const shouldCompose =
			isHandler(key, libraryValue) && isHandler(key, childValue);

		if (!shouldCompose) continue;

		merged[key] = (...args: unknown[]) => {
			childValue(...args);
			libraryValue(...args);
		};
	}

	return merged as T;
};

export const cloneSingleElement = <T extends Dict>(
	element: ReactElement,
	props: T,
) => {
	if (element.type === Fragment) {
		console.error(
			"cloneSingleElement: Cannot clone a Fragment element. Please provide a single React element instead.",
		);
		return element;
	}

	return cloneElement(
		element,
		withChildHandlers(element.props as Dict, props),
	) as ReactElement<T>;
};

export const cn = (...classes: (string | undefined | null | false)[]) => {
	return classes.filter(Boolean).join(" ");
};

// 이벤트 시점(애니메이션 시작 직전)에 쓴다. 렌더 중에는 usePrefersReducedMotion을 쓴다(SSR 출력 불일치 방지).
export const prefersReducedMotion = () =>
	typeof window !== "undefined" &&
	window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
