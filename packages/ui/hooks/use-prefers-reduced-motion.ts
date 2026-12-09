import { useEffect, useState } from "react";

// 렌더 값(style 등)에 쓴다. 마운트 뒤에 반영해 서버 렌더와 첫 클라이언트 렌더가 같다. 이벤트 시점 판정은 core/utils의 prefersReducedMotion().
export const usePrefersReducedMotion = () => {
	const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

	useEffect(() => {
		if (typeof window === "undefined" || !window.matchMedia) return;

		const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
		setPrefersReducedMotion(mediaQuery.matches);

		const onChange = (event: MediaQueryListEvent) =>
			setPrefersReducedMotion(event.matches);

		mediaQuery.addEventListener("change", onChange);
		return () => mediaQuery.removeEventListener("change", onChange);
	}, []);

	return prefersReducedMotion;
};
