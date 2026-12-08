import { type MouseEvent, type PointerEvent, useRef } from "react";

type UseOutsidePressOptions = {
	enabled?: boolean;
	onOutsidePress: () => void;
};

type PressEvent<T extends HTMLElement> = MouseEvent<T> | PointerEvent<T>;

/**
 * 요소의 사각형 바깥(modal dialog라면 ::backdrop)을 눌렀을 때를 감지한다.
 *
 * ::backdrop 클릭은 dialog 자신을 target으로 발생하므로, target만으로는
 * dialog의 padding을 누른 것과 구분할 수 없다 — 좌표로 판별한다.
 */
export const useOutsidePress = <T extends HTMLElement>({
	enabled = true,
	onOutsidePress,
}: UseOutsidePressOptions) => {
	const hasStartedOutside = useRef(false);

	const onPointerDown = (event: PointerEvent<T>) => {
		hasStartedOutside.current = isOutsideOf(event);
	};

	const onClick = (event: MouseEvent<T>) => {
		// 안에서 누른 채 바깥으로 드래그해 뗀 경우(텍스트 선택 등)는 바깥 클릭이 아니다.
		const isOutsidePress = hasStartedOutside.current && isOutsideOf(event);
		hasStartedOutside.current = false;

		if (enabled && isOutsidePress) onOutsidePress();
	};

	return { onPointerDown, onClick };
};

const isOutsideOf = <T extends HTMLElement>(event: PressEvent<T>) => {
	// 중첩된 요소(내부 dialog의 backdrop, portal)에서 버블된 이벤트는 이 요소의 바깥 클릭이 아니다.
	const isOwnEvent = event.target === event.currentTarget;
	if (!isOwnEvent) return false;

	const { left, right, top, bottom } =
		event.currentTarget.getBoundingClientRect();
	const { clientX, clientY } = event;

	const isOutsideHorizontally = clientX < left || clientX > right;
	const isOutsideVertically = clientY < top || clientY > bottom;

	return isOutsideHorizontally || isOutsideVertically;
};
