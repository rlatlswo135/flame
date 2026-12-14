import { useCallback, useRef, useState } from "react";

/**
 * 값 관리 규칙 (컴포넌트 공통. 새 컴포넌트도 이 규칙과 이 훅을 따른다)
 *
 * - 제어형: `value`와 `onChange`가 필수이고 `defaultValue`는 줄 수 없다.
 * - 비제어형: `value` 없이 `defaultValue`·`onChange`를 각각 선택으로 준다.
 * - `undefined`는 "지정 안 함"이다. `''`·`0`·`false` 같은 값은 유효한 값이다.
 * - 제어형/비제어형은 첫 마운트에 정해지고, 마운트 중 바꾸는 것은 지원하지 않는다.
 * - 기본값은 첫 마운트의 `defaultValue`(생략 시 `fallback`)로 고정한다. 이후 바뀐 `defaultValue`는 무시한다.
 * - `setValue`는 같은 값이어도 `onChange`를 부른다. 제어형은 내부 상태를 두지 않으므로 부모가 반영해야 바뀐다.
 * - `reset`은 비제어형만 기본값으로 되돌리고, 어느 모드에서도 `onChange`를 부르지 않는다.
 *
 * 기존 `initial*` prop(Tabs·Accordion)은 해당 컴포넌트를 이 규칙으로 옮길 때 `defaultValue`의 호환 별칭으로 남긴다.
 */
export type ControllableValueProps<T> =
	| {
			value: T;
			onChange: (value: T) => void;
			defaultValue?: never;
	  }
	| {
			value?: never;
			defaultValue?: T;
			onChange?: (value: T) => void;
	  };

export const useControllableValue = <T>(
	{ value, defaultValue, onChange }: ControllableValueProps<T>,
	fallback: T,
) => {
	const [isControlled] = useState(() => value !== undefined);
	const [initialValue] = useState(() => defaultValue ?? fallback);
	const [internalValue, setInternalValue] = useState(initialValue);

	// setValue를 안정적으로 유지하면서 최신 onChange를 부른다.
	const onChangeRef = useRef(onChange);
	onChangeRef.current = onChange;

	const setValue = useCallback(
		(next: T) => {
			if (!isControlled) setInternalValue(next);
			onChangeRef.current?.(next);
		},
		[isControlled],
	);

	const reset = useCallback(() => {
		if (!isControlled) setInternalValue(initialValue);
	}, [isControlled, initialValue]);

	const current = isControlled ? (value as T) : internalValue;

	return [current, setValue, reset] as const;
};
