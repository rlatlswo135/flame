import { cloneElement, Fragment, type ReactElement } from "react";
import type { Dict } from "./types";

export const objectAssign = <
	T extends Record<string, unknown>,
	U extends Record<string, unknown>,
>(
	root: T,
	source: U,
) => Object.assign(root, source) as T & U;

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

	return cloneElement(element, props) as ReactElement<T>;
};

export const cn = (...classes: (string | undefined | null | false)[]) => {
	return classes.filter(Boolean).join(" ");
};

// 이벤트 시점(애니메이션 시작 직전)에 쓴다. 렌더 중에는 usePrefersReducedMotion을 쓴다(SSR 출력 불일치 방지).
export const prefersReducedMotion = () =>
	typeof window !== "undefined" &&
	window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
