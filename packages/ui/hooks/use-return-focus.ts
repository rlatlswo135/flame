import { useRef } from "react";

/**
 * 열릴 때 포커스를 가지고 있던 요소(보통 Trigger)를 기억해 두었다가,
 * 닫힐 때 그 요소로 포커스를 되돌린다.
 */
export const useReturnFocus = () => {
	const target = useRef<HTMLElement | null>(null);

	const capture = () => {
		const active = document.activeElement;
		// 클릭해도 버튼에 포커스가 안 가는 브라우저(Safari)에선 body가 잡힌다 — 되돌릴 대상이 아니다.
		target.current =
			active instanceof HTMLElement && active !== document.body ? active : null;
	};

	const restore = () => {
		const el = target.current;
		target.current = null;

		// 열려 있는 동안 Trigger가 언마운트됐을 수 있다.
		if (el?.isConnected) el.focus({ preventScroll: true });
	};

	return { capture, restore };
};
