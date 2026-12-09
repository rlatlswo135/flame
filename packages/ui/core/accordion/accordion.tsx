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
import { AccordionContext, AccordionItemContext } from "./context";

export type AccordionRootProps = {
	single?: boolean;
};

const AccordionRoot = ({
	single = false,
	children,
}: PropsWithChildren<AccordionRootProps>) => {
	const [activeItemId, setActiveItemId] = useState<string | null>(null);

	const value = { activeItemId, setActiveItemId, single };

	return <AccordionContext value={value}>{children}</AccordionContext>;
};

export type AccordionItemProps = {
	initialOpen?: boolean;
};

const Item = ({
	children,
	initialOpen = false,
}: PropsWithChildren<AccordionItemProps>) => {
	const id = useResolvedId();
	const { single, activeItemId, setActiveItemId } = useCtx(AccordionContext);

	const [localExpanded, setLocalExpanded] = useState(initialOpen);

	// biome-ignore lint/correctness/useExhaustiveDependencies: 마운트 시 1회 초기화
	useEffect(() => {
		if (single && initialOpen) {
			setActiveItemId(id);
		}
	}, []);

	const isExpanded = single ? activeItemId === id : localExpanded;

	const toggle = () => {
		if (single) {
			setActiveItemId((activeId) => (activeId === id ? null : id));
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
