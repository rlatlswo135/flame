"use client";

import {
	type ElementProps,
	FloatingFocusManager,
	FloatingList,
	type UseInteractionsReturn,
	useInteractions,
	useListItem,
	useListNavigation,
	useTypeahead,
} from "@floating-ui/react";
import {
	type ComponentPropsWithoutRef,
	cloneElement,
	type KeyboardEvent,
	type MouseEvent,
	type PropsWithChildren,
	type ReactNode,
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import type { OmitUnion } from "@/core/types";
import {
	type ControllableValueProps,
	useControllableValue,
} from "@/hooks/use-controllable-value";
import { useCtx } from "@/hooks/use-ctx";
import {
	type FloatingBaseProps,
	type FloatingBaseReturn,
	type FloatingContentProps,
	type FloatingTriggerProps,
	useFloatingBase,
	useFloatingTriggerProps,
} from "@/hooks/use-floating-base";
import { useResolvedId } from "@/hooks/use-resolved-id";
import { OptionalPortal } from "@/primitives/optional-portal";
import { SelectContext } from "./context";

/**
 * 값은 제어형(`value` + `onChange`)이나 비제어형(`defaultValue`, 생략 시 `''`) 중 하나로 쓴다.
 * 규칙은 `useControllableValue`를 따른다.
 */
export type SelectRootProps = ControllableValueProps<string> & {
	/** 주면 현재 값이 이 이름으로 연결된 <form>의 제출 값에 실린다. */
	name?: string;
	/**
	 * 연결할 <form>의 id. 주면 감싼 폼보다 우선하고, 그 id의 폼이 없으면 어느 폼에도 연결되지 않는다.
	 * 생략하면 감싼 폼에 연결된다. 연결된 폼이 reset되면 비제어형은 기본값으로 돌아간다.
	 */
	form?: string;
} & OmitUnion<FloatingBaseProps, "click" | "hover">;

const SelectRoot = ({
	value: valueProp,
	defaultValue,
	name,
	form,
	children,
	onChange: onChangeProp,
	...props
}: PropsWithChildren<SelectRootProps>) => {
	const [value, onChange, resetValue] = useControllableValue(
		{
			value: valueProp,
			defaultValue,
			onChange: onChangeProp,
		} as ControllableValueProps<string>,
		"",
	);

	// role "select": Trigger는 combobox(aria-haspopup="listbox"), Options는 listbox, Option은 option이 된다.
	const base = useFloatingBase({
		click: { enabled: true },
		role: { role: "select" },
		...props,
	});

	const { context } = base.floating;

	const elementsRef = useRef<(HTMLElement | null)[]>([]);
	const labelsRef = useRef<(string | null)[]>([]);

	const [activeIndex, setActiveIndex] = useState<number | null>(null);

	// Option은 열려 있을 때만 마운트되므로, 선택된 value의 인덱스를 닫힌 뒤에도 기억해 둔다.
	// value가 바뀌면 기억한 인덱스는 자동으로 무효가 된다.
	const [selected, setSelected] = useState<{
		value: string;
		index: number;
	} | null>(null);
	// 아직 인덱스를 모르면(첫 오픈) 첫 옵션을 가리켜 둔다. Option이 마운트되며 실제 인덱스를 알려오면
	// 그쪽으로 옮겨간다. null로 두면 floating-ui가 "선택 없음"으로 보고 첫 옵션 포커스를 예약해,
	// 뒤늦게 도착한 실제 인덱스를 덮어쓴다.
	const isSelectedIndexKnown = selected?.value === value;

	// disabled 옵션의 인덱스. 값이 없을 때 처음 가리킬 옵션을 첫 enabled 옵션으로 정하는 데 쓴다.
	const [disabledIndices, setDisabledIndices] = useState<ReadonlySet<number>>(
		() => new Set(),
	);
	const selectedIndex = isSelectedIndexKnown
		? selected.index
		: getFirstEnabledIndex(disabledIndices);

	const registerSelected = useCallback((value: string, index: number) => {
		setSelected((prev) => {
			const isAlreadyRegistered = prev?.value === value && prev.index === index;

			// 같은 객체를 돌려줘 불필요한 리렌더를 막는다.
			return isAlreadyRegistered ? prev : { value, index };
		});
	}, []);

	const registerDisabled = useCallback((index: number) => {
		setDisabledIndices((prev) =>
			prev.has(index) ? prev : new Set(prev).add(index),
		);

		return () =>
			setDisabledIndices((prev) => {
				const next = new Set(prev);
				next.delete(index);
				return next;
			});
	}, []);

	const listNavigation = useListNavigation(context, {
		listRef: elementsRef,
		activeIndex,
		selectedIndex,
		onNavigate: setActiveIndex,
	});

	const typeahead = useTypeahead(context, {
		enabled: context.open,
		listRef: labelsRef,
		activeIndex,
		selectedIndex,
		onMatch: setActiveIndex,
	});

	// 열린 목록에서 Tab/Shift+Tab: 닫고 Trigger로 포커스를 옮겨 둔다. 기본 동작은 막지 않으므로
	// 브라우저가 Trigger 기준으로 다음/이전 요소로 보낸다(portal이어도 같다).
	// 가리키던 옵션의 선택은 이벤트가 먼저 지나가는 Option이 한다.
	const tabOut = useMemo<ElementProps>(
		() => ({
			floating: {
				onKeyDown: (event) => {
					if (event.key !== "Tab") return;

					focusTrigger(context.elements.domReference);
					context.onOpenChange(false, event.nativeEvent);
				},
			},
		}),
		[context],
	);

	const list = useInteractions([listNavigation, typeahead, tabOut]);

	// Select.Label이 마운트돼 있으면 그 id. Trigger와 listbox의 이름으로 쓴다.
	const [labelId, setLabelId] = useState<string | null>(null);

	const triggerElement = base.floating.elements.domReference;

	// base(click/dismiss/role)와 list(방향키/타입어헤드)의 prop getter를 하나로 합친다.
	const interactions = useMemo<UseInteractionsReturn>(
		() => ({
			getReferenceProps: (userProps) =>
				base.interactions.getReferenceProps(list.getReferenceProps(userProps)),
			getFloatingProps: (userProps) =>
				base.interactions.getFloatingProps(
					list.getFloatingProps({
						...getInheritedName(triggerElement, userProps),
						...userProps,
					}),
				),
			getItemProps: (userProps) => {
				// disabled 옵션은 hover·focus·click으로 가리키는 옵션이 되지 않도록 목록 이동 props를 받지 않는다.
				const isDisabled = userProps?.["aria-disabled"] === true;
				const itemProps = isDisabled ? userProps : list.getItemProps(userProps);

				return base.interactions.getItemProps({
					...itemProps,
					active: userProps?.active,
					selected: userProps?.selected,
				});
			},
		}),
		[base.interactions, list, triggerElement],
	);

	const ctx = {
		...base,
		interactions,
		value,
		onChange,
		activeIndex,
		registerSelected,
		registerDisabled,
		elementsRef,
		labelsRef,
		labelId,
		setLabelId,
	};

	const hasName = name !== undefined;
	// 연결 폼을 찾는 데 쓰므로 마운트·언마운트를 리렌더로 알 수 있게 state로 둔다.
	const [input, setInput] = useState<HTMLInputElement | null>(null);

	useFormReset({ formId: form, input, trigger: triggerElement }, resetValue);

	return (
		<SelectContext value={ctx}>
			{children}
			{/* Root는 DOM을 만들지 않으므로 Select가 놓인 자리의 <form>(form이 있으면 그 폼)에 속하는 hidden input으로 값을 싣는다. */}
			{hasName && (
				<input
					ref={setInput}
					type="hidden"
					name={name}
					form={form}
					value={value}
				/>
			)}
		</SelectContext>
	);
};

export type SelectTriggerProps = FloatingTriggerProps;

const Trigger = ({ children }: SelectTriggerProps) => {
	const ctx = useCtx(SelectContext);
	const { labelId } = ctx;

	const triggerProps = useFloatingTriggerProps(children, ctx);

	// 소비자가 Trigger에 직접 준 이름이 있으면 그것을 우선한다.
	const shouldNameByLabel =
		labelId !== null && !hasOwnName(children.props as NameProps);

	return cloneElement(children, {
		...triggerProps,
		...(shouldNameByLabel && { "aria-labelledby": labelId }),
	});
};

export type SelectValueProps = {
	/** 현재 값을 받아 보여줄 내용을 돌려준다. 생략하면 값 문자열을 그대로 보여준다. */
	children?: (value: string) => ReactNode;
};

/**
 * 현재 값을 래퍼 요소 없이 그린다. 보통 Trigger의 자식 안에 둔다.
 * 빈 값일 때의 안내 문구나 값 → 표시 문구 변환은 children 함수로 정한다.
 */
const Value = ({ children }: SelectValueProps) => {
	const { value } = useCtx(SelectContext);

	return children ? children(value) : value;
};

export type SelectLabelProps = ComponentPropsWithoutRef<"span">;

const Label = ({
	id: idProp,
	onClick,
	children,
	...props
}: SelectLabelProps) => {
	const id = useResolvedId(idProp);
	const { floating, setLabelId } = useCtx(SelectContext);

	useLayoutEffect(() => {
		setLabelId(id);
		return () => setLabelId(null);
	}, [id, setLabelId]);

	// 네이티브 <label>처럼 누르면 Trigger로 포커스를 옮긴다. (<label for>는 버튼을 "클릭"해
	// Select를 열어버리므로 쓰지 않는다.)
	const handleClick = (event: MouseEvent<HTMLSpanElement>) => {
		onClick?.(event);

		const trigger = floating.refs.domReference.current;
		if (trigger instanceof HTMLElement) trigger.focus();
	};

	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: 네이티브 label의 클릭 동작을 흉내낸다
		<span {...props} id={id} onClick={handleClick}>
			{children}
		</span>
	);
};

/**
 * Select가 연결된 <form>을 찾는다.
 * form id가 있으면 그 폼만(없으면 연결 안 됨), 없으면 hidden input이 속한 폼, 그것도 없으면 Trigger를 감싼 폼이다.
 */
const findConnectedForm = (
	formId: string | undefined,
	input: HTMLInputElement | null,
	trigger: Element | null,
): HTMLFormElement | null => {
	if (formId !== undefined) {
		const element = (trigger ?? input)?.ownerDocument.getElementById(formId);
		return element instanceof HTMLFormElement ? element : null;
	}

	return input?.form ?? trigger?.closest("form") ?? null;
};

/**
 * 연결된 폼이 reset되면 onReset을 부른다. React onReset 등에서 preventDefault()로 취소된 reset은 무시한다.
 * 취소 여부는 전파가 끝나야 알 수 있으므로 reset 이벤트가 다 처리된 다음 태스크에서 확인한다.
 */
const useFormReset = (
	{
		formId,
		input,
		trigger,
	}: {
		formId: string | undefined;
		input: HTMLInputElement | null;
		trigger: Element | null;
	},
	onReset: () => void,
) => {
	useEffect(() => {
		const form = findConnectedForm(formId, input, trigger);
		if (!form) return;

		const pendingTimers = new Set<ReturnType<typeof setTimeout>>();

		const handleReset = (event: Event) => {
			const timer = setTimeout(() => {
				pendingTimers.delete(timer);
				if (!event.defaultPrevented) onReset();
			});
			pendingTimers.add(timer);
		};

		form.addEventListener("reset", handleReset);

		return () => {
			form.removeEventListener("reset", handleReset);
			for (const timer of pendingTimers) clearTimeout(timer);
		};
	}, [formId, input, trigger, onReset]);
};

/**
 * 목록이 닫힐 때 포커스가 목록 안에 있었거나(transition 중) 목록과 함께 사라졌으면 Trigger로 돌려준다.
 * 바깥의 다른 요소로 포커스가 옮겨 간 경우(그 요소를 클릭해 닫음)는 그대로 둔다.
 */
const useReturnFocusOnClose = (
	{ context, refs }: FloatingBaseReturn["floating"],
	enabled: boolean,
) => {
	const { open } = context;

	useLayoutEffect(() => {
		if (!enabled || !open) return;

		// 닫히는 커밋에서 실행된다. transition이 없으면 목록은 이미 DOM에서 빠져 있다.
		return () => {
			const trigger = refs.domReference.current;
			const activeElement = document.activeElement;

			const isFocusLost =
				activeElement === null || activeElement === document.body;
			const isFocusInsideList =
				refs.floating.current?.contains(activeElement) ?? false;

			if (isFocusLost || isFocusInsideList) focusTrigger(trigger);
		};
	}, [enabled, open, refs]);
};

export type SelectOptionsProps = FloatingContentProps<"div">;

const Options = ({ children, portal, ...props }: SelectOptionsProps) => {
	const {
		floating,
		transition,
		interactions,
		baseContentProps,
		elementsRef,
		labelsRef,
	} = useCtx(SelectContext);

	const shouldMount = transition ? transition.isMounted : floating.context.open;
	const isRenderFunction = typeof children === "function";

	// 함수 children은 FloatingFocusManager로 감싸지 않으므로 닫힐 때의 포커스 복귀를 직접 한다.
	useReturnFocusOnClose(floating, isRenderFunction);

	if (!shouldMount) return null;

	if (isRenderFunction)
		return (
			<FloatingList elementsRef={elementsRef} labelsRef={labelsRef}>
				{children({ floating, interactions })}
			</FloatingList>
		);

	return (
		<OptionalPortal portal={portal}>
			{/* 비모달: Tab으로 목록을 벗어날 수 있어야 한다. modal은 Trigger 바로 뒤에 포커스 가드를 둬서
			    transition으로 닫히는 동안 Tab이 다시 목록으로 끌려 들어간다. */}
			<FloatingFocusManager context={floating.context} modal={false}>
				<div {...interactions.getFloatingProps(props)} {...baseContentProps}>
					<FloatingList elementsRef={elementsRef} labelsRef={labelsRef}>
						{children}
					</FloatingList>
				</div>
			</FloatingFocusManager>
		</OptionalPortal>
	);
};

export type SelectOptionProps = ComponentPropsWithoutRef<"div"> & {
	value: string;
	/** 타입어헤드에 쓸 텍스트. 생략하면 옵션의 textContent를 쓴다. */
	label?: string;
	/** 고를 수 없는 옵션. 방향키·타입어헤드·hover가 건너뛰고 클릭·Enter·Space·Tab으로 선택되지 않는다. */
	disabled?: boolean;
};

const Option = ({
	value,
	label,
	disabled = false,
	children,
	onClick,
	onKeyDown,
	onKeyUp,
	onMouseDown,
	...props
}: SelectOptionProps) => {
	const {
		value: selectedValue,
		onChange,
		floating,
		interactions,
		activeIndex,
		registerSelected,
		registerDisabled,
	} = useCtx(SelectContext);

	// label이 null이면 타입어헤드가 이 옵션을 건너뛴다.
	const { ref, index } = useListItem({ label: disabled ? null : label });

	// useListItem은 목록에 등록되기 전까지 index를 -1로 준다.
	const isRegistered = index >= 0;
	const isActive = isRegistered && activeIndex === index;
	const isSelected = value === selectedValue;

	useLayoutEffect(() => {
		if (isSelected && isRegistered) registerSelected(value, index);
	}, [isSelected, isRegistered, index, value, registerSelected]);

	useLayoutEffect(() => {
		if (disabled && isRegistered) return registerDisabled(index);
	}, [disabled, isRegistered, index, registerDisabled]);

	const choose = () => {
		if (disabled) return false;
		if (isRegistered) registerSelected(value, index);
		onChange(value);
		return true;
	};

	const select = () => {
		if (choose()) floating.context.onOpenChange(false);
	};

	const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
		onMouseDown?.(event);

		// 눌러도 DOM 포커스가 disabled 옵션으로 가지 않게 한다(포커스는 원래 자리에 남는다).
		if (disabled) event.preventDefault();
	};

	const handleClick = (event: MouseEvent<HTMLDivElement>) => {
		onClick?.(event);
		select();
	};

	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		onKeyDown?.(event);

		if (event.key === "Enter") {
			event.preventDefault();
			select();
		}

		// Space는 keyup에서 선택한다(네이티브 button과 동일). 여기선 페이지 스크롤만 막는다.
		if (event.key === " ") event.preventDefault();

		// Tab은 고르기만 한다. 닫기와 포커스 이동은 목록(Root의 tabOut)이 이어서 한다.
		const isTabOnActive = event.key === "Tab" && isActive;
		if (isTabOnActive) choose();
	};

	const handleKeyUp = (event: KeyboardEvent<HTMLDivElement>) => {
		onKeyUp?.(event);

		// 타입어헤드 입력 중의 Space는 검색어의 일부다.
		const isTypingAhead = floating.context.dataRef.current.typing;
		const isSpace = event.key === " ";

		if (isSpace && !isTypingAhead) select();
	};

	const itemProps = interactions.getItemProps({
		...props,
		"aria-disabled": disabled || undefined,
		active: isActive,
		selected: isSelected,
		onClick: handleClick,
		onMouseDown: handleMouseDown,
		onKeyDown: handleKeyDown,
		onKeyUp: handleKeyUp,
	});

	return (
		<div
			ref={ref}
			// roving tabindex: 가리키고 있는 옵션 하나만 탭 순서에 들어간다.
			tabIndex={isActive ? 0 : -1}
			data-value={value}
			data-active={isActive}
			data-disabled={disabled || undefined}
			{...itemProps}
		>
			{children}
		</div>
	);
};

export const Select = Object.assign(SelectRoot, {
	Label,
	Option,
	Trigger,
	Options,
	Value,
});

type NameProps = {
	"aria-label"?: string;
	"aria-labelledby"?: string;
};

const hasOwnName = (props?: NameProps) =>
	props?.["aria-label"] != null || props?.["aria-labelledby"] != null;

/**
 * listbox는 Trigger의 이름을 물려받는다. (포커스가 옵션으로 들어가면 스크린리더는 Trigger가 아니라
 * listbox를 읽으므로, listbox가 스스로 "무엇을 고르는 목록인지" 말할 수 있어야 한다.)
 */
const getInheritedName = (
	trigger: Element | null,
	ownProps?: NameProps,
): NameProps => {
	if (!trigger || hasOwnName(ownProps)) return {};

	const labelledBy = trigger.getAttribute("aria-labelledby");
	if (labelledBy) return { "aria-labelledby": labelledBy };

	const label = trigger.getAttribute("aria-label");
	if (label) return { "aria-label": label };

	return {};
};

const focusTrigger = (trigger: Element | null) => {
	// 열려 있는 동안 Trigger가 언마운트됐을 수 있다.
	const canFocus = trigger instanceof HTMLElement && trigger.isConnected;
	if (canFocus) trigger.focus({ preventScroll: true });
};

const getFirstEnabledIndex = (disabledIndices: ReadonlySet<number>) => {
	let index = 0;
	while (disabledIndices.has(index)) index++;
	return index;
};
