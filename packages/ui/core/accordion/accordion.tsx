"use client";

import {
	type ComponentPropsWithRef,
	type CSSProperties,
	type PropsWithChildren,
	useEffect,
	useState,
} from "react";
import type { ElementFnChildren } from "@/core/types";
import { useCtx } from "@/hooks/use-ctx";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { useResolvedId } from "@/hooks/use-resolved-id";
import { cloneSingleElement } from "../utils";
import {
	AccordionContext,
	type AccordionContextValue,
	AccordionItemContext,
} from "./context";

/**
 * 열린 항목은 제어형(`value` + `onChange`)이나 비제어형(Item의 `initialOpen`) 중 하나로 쓴다.
 * 앱이 특정 항목을 바깥에서 열거나(URL·검색 결과 등) 사용자의 열기 요청을 거절해야 할 때 제어형을 쓴다.
 *
 * - `single`이면 `value: string | null`(null은 모두 닫힘), 아니면 `value: string[]`. `onChange`도 같은 형식이다.
 * - 제어형에서는 각 Item에 고유한 `value`(키)를 준다. 키가 `value`에 있는 Item만 열리고, 키가 없는 Item은 닫힌 채 요청하지 않는다.
 * - 사용자가 Trigger를 누르면 다음 값을 `onChange`로 한 번 알리고, 부모가 반영한 값만 보여 준다.
 *   single은 다른 키로 교체하거나 같은 키면 null, 복수는 끝에 추가하거나 그 키만 뺀다.
 * - 초기 렌더와 부모의 직접 변경은 `onChange`를 부르지 않는다. 제어형에서 `initialOpen`은 무시한다.
 * - 제어형/비제어형은 첫 마운트에 정해진다(`useControllableValue`의 규칙). 비제어 알림·기본값 prop은 두지 않는다.
 */
type ControlledAccordionProps =
	| {
			single: true;
			value: string | null;
			onChange: (value: string | null) => void;
	  }
	| {
			single?: false;
			value: string[];
			onChange: (value: string[]) => void;
	  };

type UncontrolledAccordionProps = {
	single?: boolean;
	value?: never;
	onChange?: never;
};

export type AccordionRootProps =
	| ControlledAccordionProps
	| UncontrolledAccordionProps;

const getControlledActions = (props: ControlledAccordionProps) => {
	if (props.single) {
		const { value, onChange } = props;
		const isOpen = (key: string) => value === key;
		return {
			isOpen,
			toggle: (key: string) => onChange(isOpen(key) ? null : key),
		};
	}

	const { value, onChange } = props;
	const isOpen = (key: string) => value.includes(key);
	return {
		isOpen,
		toggle: (key: string) => {
			if (isOpen(key)) onChange(value.filter((openKey) => openKey !== key));
			else onChange([...value, key]);
		},
	};
};

const AccordionRoot = (props: PropsWithChildren<AccordionRootProps>) => {
	const [activeItemId, setActiveItemId] = useState<string | null>(null);
	const [isControlled] = useState(() => props.value !== undefined);

	let context: AccordionContextValue;
	if (!isControlled) {
		context = {
			mode: "uncontrolled",
			single: props.single ?? false,
			activeItemId,
			setActiveItemId,
		};
	} else if (props.value === undefined) {
		context = { mode: "missing-controlled-value" };
	} else {
		context = { mode: "controlled", ...getControlledActions(props) };
	}

	return <AccordionContext value={context}>{props.children}</AccordionContext>;
};

export type AccordionItemProps = {
	initialOpen?: boolean;
	/** 제어형 Root에서 이 항목을 가리키는 고유 키. 콘텐츠 DOM id와는 별개다. */
	value?: string;
};

const Item = ({
	children,
	initialOpen = false,
	value: key,
}: PropsWithChildren<AccordionItemProps>) => {
	const id = useResolvedId();
	const context = useCtx(AccordionContext);
	const [localExpanded, setLocalExpanded] = useState(initialOpen);

	// biome-ignore lint/correctness/useExhaustiveDependencies: 마운트 시 1회 초기화
	useEffect(() => {
		if (context.mode === "uncontrolled" && context.single && initialOpen) {
			context.setActiveItemId(id);
		}
	}, []);

	let isExpanded = false;
	if (context.mode === "controlled") {
		isExpanded = key !== undefined && context.isOpen(key);
	} else if (context.mode === "uncontrolled") {
		isExpanded = localExpanded;
		if (context.single) isExpanded = context.activeItemId === id;
	}

	const toggle = () => {
		if (context.mode === "controlled") {
			if (key !== undefined) context.toggle(key);
			return;
		}
		if (context.mode !== "uncontrolled") return;
		if (context.single) {
			context.setActiveItemId((activeId) => (activeId === id ? null : id));
		} else {
			setLocalExpanded((isOpen) => !isOpen);
		}
	};

	const value = { toggle, isExpanded, contentId: id };

	return <AccordionItemContext value={value}>{children}</AccordionItemContext>;
};

type AccordionTriggerElementProps = {
	onClick: () => void;
	"aria-expanded": boolean;
	"aria-controls": string;
};

export type AccordionTriggerProps = ElementFnChildren<{
	toggle: () => void;
	isExpanded: boolean;
	/** 실제 버튼 엘리먼트에 스프레드하면 클릭과 aria 배선이 한 번에 끝난다. */
	triggerProps: AccordionTriggerElementProps;
}>;

const Trigger = ({ children }: AccordionTriggerProps) => {
	const { toggle, isExpanded, contentId } = useCtx(AccordionItemContext);

	const triggerProps: AccordionTriggerElementProps = {
		onClick: toggle,
		"aria-expanded": isExpanded,
		"aria-controls": contentId,
	};

	// 렌더 함수 분기는 어느 엘리먼트가 버튼인지 알 수 없어 직접 주입하지 못한다.
	// 소비자가 버튼에 triggerProps를 스프레드해야 한다.
	if (typeof children === "function")
		return children({ toggle, isExpanded, triggerProps });

	return cloneSingleElement(children, triggerProps);
};

export type AccordionContentProps = ComponentPropsWithRef<"div">;

const Content = ({ children, ...props }: AccordionContentProps) => {
	const { isExpanded, contentId } = useCtx(AccordionItemContext);
	const prefersReducedMotion = usePrefersReducedMotion();

	const sectionStyle: CSSProperties = {
		...props.style,
		display: "grid",
		gridTemplateRows: isExpanded ? "1fr" : "0fr",
		...(!prefersReducedMotion && {
			transition: "grid-template-rows 250ms ease",
		}),
	};

	return (
		<section
			{...props}
			id={contentId}
			data-expanded={isExpanded}
			// 접힌 패널은 DOM에 남아 있다(애니메이션·내부 상태 보존). inert로 Tab 순서·스크린리더·클릭에서 뺀다.
			inert={!isExpanded}
			style={sectionStyle}
		>
			<div style={{ overflow: "hidden", minHeight: 0 }}>{children}</div>
		</section>
	);
};

export const Accordion = Object.assign(AccordionRoot, {
	Item,
	Trigger,
	Content,
});
