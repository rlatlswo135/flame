"use client";

import { FloatingFocusManager } from "@floating-ui/react";
import { cloneElement, type PropsWithChildren } from "react";
import { useCtx } from "@/hooks/use-ctx";
import {
	type FloatingBaseProps,
	type FloatingContentProps,
	type FloatingTriggerProps,
	useFloatingBase,
} from "@/hooks/use-floating-base";
import { OptionalPortal } from "@/primitives/optional-portal";
import { PopoverContext } from "./context";

const PopoverRoot = ({
	children,
	...props
}: PropsWithChildren<FloatingBaseProps>) => {
	const base = useFloatingBase({ click: { enabled: true }, ...props });

	return <PopoverContext value={base}>{children}</PopoverContext>;
};

export type PopoverTriggerProps = FloatingTriggerProps;

const Trigger = ({ children }: PopoverTriggerProps) => {
	const { baseTriggerProps, interactions } = useCtx(PopoverContext);

	const triggerProps = interactions.getReferenceProps(baseTriggerProps);

	return cloneElement(children, triggerProps);
};

export type PopoverContentProps = FloatingContentProps<"section"> & {
	/**
	 * true면 포커스를 Content 안에 가두고 바깥을 스크린리더에서 가린다.
	 * 기본(false)은 포커스를 안으로 옮기기만 하고, 포커스가 밖으로 나가면 닫힌다.
	 * 함수 children에서는 적용되지 않는다.
	 */
	modal?: boolean;
};

const Content = ({
	children,
	portal,
	modal = false,
	...props
}: PopoverContentProps) => {
	const { floating, transition, interactions, baseContentProps } =
		useCtx(PopoverContext);

	const shouldMount = transition ? transition.isMounted : floating.context.open;

	if (!shouldMount) return null;

	if (typeof children === "function")
		return children({ floating, interactions });

	return (
		<OptionalPortal portal={portal}>
			<FloatingFocusManager context={floating.context} modal={modal}>
				<section
					{...interactions.getFloatingProps(props)}
					{...baseContentProps}
				>
					{children}
				</section>
			</FloatingFocusManager>
		</OptionalPortal>
	);
};

export const Popover = Object.assign(PopoverRoot, {
	Trigger,
	Content,
});
