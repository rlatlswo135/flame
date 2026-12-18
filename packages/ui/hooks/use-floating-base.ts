import type {
	UseClickProps,
	UseDismissProps,
	UseFloatingOptions,
	UseFocusProps,
	UseHoverProps,
	UseInteractionsReturn,
	UseRoleProps,
	UseTransitionStylesProps,
} from "@floating-ui/react";

import {
	safePolygon,
	useClick,
	useDismiss,
	useFloating,
	useFocus,
	useHover,
	useInteractions,
	useMergeRefs,
	useRole,
	useTransitionStyles,
} from "@floating-ui/react";
import {
	type ComponentPropsWithoutRef,
	type CSSProperties,
	type ElementType,
	type ReactElement,
	type Ref,
	useMemo,
	useState,
} from "react";
import type { Dict, FnChildren, Merge } from "@/core/types";
import { pickHandlers } from "@/core/utils";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import type { OptionalPortalProps } from "@/primitives/optional-portal";

type BaseProps = {
	role?: UseRoleProps;
	hover?: UseHoverProps;
	click?: UseClickProps;
	focus?: UseFocusProps;
	dismiss?: UseDismissProps;
	transition?: boolean | UseTransitionStylesProps;
	options?: Omit<UseFloatingOptions, "open" | "onOpenChange">;
};

type ControlledProps = BaseProps & {
	open: boolean;
	onOpenChange: (nextOpen: boolean) => void;
};

type UncontrolledProps = BaseProps & {
	onClose?: () => void;
	onOpen?: () => void;
};

export type FloatingBaseProps = ControlledProps | UncontrolledProps;

type UseFloatingReturn = ReturnType<typeof useFloating>;

export type FloatingBaseReturn = {
	floating: UseFloatingReturn;
	baseTriggerProps: {
		ref: UseFloatingReturn["refs"]["setReference"];
	};
	baseContentProps: {
		ref: UseFloatingReturn["refs"]["setFloating"];
		style: CSSProperties;
	};
	/** Content를 DOM에 둘지. 전환이 켜져 있으면 퇴장 전환이 끝날 때까지 true다. */
	isMounted: boolean;
	interactions: UseInteractionsReturn;
};

export type FloatingRenderProps = Pick<
	FloatingBaseReturn,
	"floating" | "interactions"
>;

export type FloatingContentProps<El extends ElementType> = Merge<
	OptionalPortalProps & Omit<ComponentPropsWithoutRef<El>, "style">,
	FnChildren<FloatingRenderProps>
>;

export type FloatingTriggerProps = {
	children: ReactElement;
};

// 자식의 핸들러와 ref를 라이브러리 것과 합쳐 Trigger 자식에 줄 props를 만든다.
// 핸들러가 아닌 자식 props는 userProps로 넘기지 않는다: mergeProps에서 자식 값이 이겨 aria 상태와 어긋난다.
export const useFloatingTriggerProps = (
	children: ReactElement,
	{
		baseTriggerProps,
		interactions,
	}: Pick<FloatingBaseReturn, "baseTriggerProps" | "interactions">,
) => {
	const childProps = children.props as Dict & { ref?: Ref<Element> };
	const ref = useMergeRefs([baseTriggerProps.ref, childProps.ref]);

	return interactions.getReferenceProps({
		...pickHandlers(childProps),
		ref,
	});
};

export const useFloatingBase = ({
	transition: transitionOptions = false,
	options,
	role: roleOptions,
	focus: focusOptions,
	hover: hoverOptions,
	click: clickOptions,
	dismiss: dismissOptions,
	...props
}: FloatingBaseProps): FloatingBaseReturn => {
	const controlled = "open" in props;

	const [internalOpen, setIsInternalOpen] = useState(false);

	const floating = useFloating({
		open: controlled ? props.open : internalOpen,
		onOpenChange: (nextOpen) => {
			if (controlled) {
				props.onOpenChange(nextOpen);
				return;
			}

			setIsInternalOpen(nextOpen);

			if (nextOpen) {
				props.onOpen?.();
			} else {
				props.onClose?.();
			}
		},
		...options,
	});

	const role = useRole(floating.context, roleOptions);
	const hover = useHover(floating.context, {
		enabled: false,
		handleClose: safePolygon(),
		...hoverOptions,
	});
	const click = useClick(floating.context, { enabled: false, ...clickOptions });
	const focus = useFocus(floating.context, { enabled: false, ...focusOptions });
	const dismiss = useDismiss(floating.context, dismissOptions);

	const prefersReducedMotion = usePrefersReducedMotion();
	// 동작 줄이기면 transition을 끈 것과 같게 다룬다: 스타일 없이 open 값으로 바로 마운트·언마운트한다.
	const transitionEnabled = Boolean(transitionOptions) && !prefersReducedMotion;

	const transition = useTransitionStyles(
		floating.context,
		typeof transitionOptions === "object" ? transitionOptions : undefined,
	);

	const interactions = useInteractions([dismiss, role, hover, click, focus]);

	const baseTriggerProps = useMemo(
		() => ({
			ref: floating.refs.setReference,
		}),
		[floating.refs.setReference],
	);

	const baseContentProps = useMemo(
		() => ({
			ref: floating.refs.setFloating,
			style: {
				...floating.floatingStyles,
				...(transitionEnabled && transition.styles),
			},
		}),
		[
			floating.floatingStyles,
			floating.refs.setFloating,
			transition.styles,
			transitionEnabled,
		],
	);

	return {
		floating,
		baseTriggerProps,
		baseContentProps,
		interactions,
		isMounted: transitionEnabled ? transition.isMounted : floating.context.open,
	};
};
