"use client";

import {
	type ComponentPropsWithoutRef,
	type MouseEvent,
	type PointerEvent,
	type PropsWithChildren,
	type SyntheticEvent,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import type { ElementFnChildren } from "@/core/types";
import { useCtx } from "@/hooks/use-ctx";
import { useOutsidePress } from "@/hooks/use-outside-press";
import { useResolvedId } from "@/hooks/use-resolved-id";
import { cloneSingleElement, prefersReducedMotion } from "../utils";
import { DrawerContext } from "./context";

type Placement = "top" | "right" | "bottom" | "left";

type DrawerAnimation = {
	enter: Keyframe[];
	exit: Keyframe[];
	options?: KeyframeAnimationOptions;
};

/**
 * 열림은 Dialog와 같은 규칙으로 제어형(`open` + `onOpenChange`)이나 비제어형 중 하나로 쓴다.
 *
 * - Trigger는 `true`, Closer·Esc·허용된 바깥 클릭(`closeOutside`)은 `false`를 `onOpenChange`로 한 번 요청하고, 부모가 반영한 `open`만 보여 준다.
 *   거절한 닫기는 퇴장하지 않고 모달과 내부 포커스를 그대로 둔다.
 * - 초기 `open=true`와 부모의 직접 변경도 반영하며, 이때는 `onOpenChange`를 부르지 않는다.
 * - 퇴장 중 부모가 `true`로 되돌리면 퇴장을 취소해 열린 채 둔다. 실제로 닫히지 않았으므로 `onOpen`·`onClose`는 없다.
 * - `onOpen`·`onClose`는 두 모드 모두 실제로 열리고 닫힐 때마다 한 번 알린다(초기 `open=true` 포함).
 */
type DrawerOpenProps =
	| { open: boolean; onOpenChange: (open: boolean) => void }
	| { open?: never; onOpenChange?: never };

export type DrawerProps = {
	id?: string;
	placement?: Placement;
	closeOutside?: boolean;
	keepMounted?: boolean;
	animation?: DrawerAnimation | false;
	onOpen?: () => void;
	onClose?: () => void;
} & DrawerOpenProps;

const DrawerRoot = ({
	keepMounted = true,
	closeOutside = false,
	placement = "right",
	animation,
	id,
	onOpen,
	onClose,
	children,
	...openProps
}: PropsWithChildren<DrawerProps>) => {
	const contentId = useResolvedId(id);
	const dialog = useRef<HTMLDialogElement>(null);
	const exiting = useRef<Animation | null>(null);

	const [isControlled] = useState(() => openProps.open !== undefined);
	const [mountChildren, setMountChildren] = useState(false);
	const [titleId, setTitleId] = useState<string | null>(null);
	const [descriptionId, setDescriptionId] = useState<string | null>(null);

	const resolvedAnimation =
		animation === false ? null : (animation ?? getDefaultAnimation(placement));

	const animate = (keyframes: Keyframe[]) => {
		if (!resolvedAnimation || !dialog.current || prefersReducedMotion())
			return null;

		const currentAnimations = dialog.current.getAnimations();
		currentAnimations.forEach((a) => {
			a.cancel();
		});

		return dialog.current.animate(keyframes, resolvedAnimation.options);
	};

	const show = () => {
		if (!keepMounted) setMountChildren(true);

		dialog.current?.showModal();
		animate(resolvedAnimation?.enter ?? []);
		onOpen?.();
	};

	const hide = () => {
		const exit = animate(resolvedAnimation?.exit ?? []);
		exiting.current = exit;

		if (exit) {
			// 퇴장이 취소되면 finished가 거부되어 닫지 않는다.
			exit.finished
				.then(() => {
					exiting.current = null;
					dialog.current?.close();
				})
				.catch(() => {});
		} else {
			dialog.current?.close();
		}
	};

	// 퇴장 중 다시 열림을 반영한다. 등장 애니메이션이 퇴장을 취소하므로 닫히지 않는다.
	const cancelExit = () => {
		if (!exiting.current) return;
		exiting.current = null;
		animate(resolvedAnimation?.enter ?? []);
	};

	// 사용자 요청: 비제어형은 바로 전환하고, 제어형은 부모에게 알리기만 한다.
	const requestOpenChange = (next: boolean) => {
		if (!isControlled) {
			if (next) show();
			else hide();
			return;
		}
		if (openProps.open !== undefined) openProps.onOpenChange(next);
	};

	// 네이티브 close 이벤트에서 부른다.
	const handleClosed = () => {
		exiting.current = null;
		if (isControlled && openProps.open) {
			// 요청을 거치지 않은 닫힘(브라우저의 강제 닫기)이다. 요청하고, 부모가 반영하기 전까지 열린 모습을 유지한다.
			dialog.current?.showModal();
			openProps.onOpenChange(false);
			return;
		}
		if (!keepMounted) setMountChildren(false);
		onClose?.();
	};

	// 제어형: 부모가 반영한 open을 네이티브 dialog에 맞춘다(초기 true 포함).
	// biome-ignore lint/correctness/useExhaustiveDependencies: open이 바뀔 때만 동기화
	useLayoutEffect(() => {
		if (!isControlled || openProps.open === undefined) return;
		const isShown = dialog.current?.open ?? false;
		if (openProps.open && !isShown) show();
		if (openProps.open && isShown) cancelExit();
		if (!openProps.open && isShown) hide();
	}, [openProps.open]);

	const context = {
		open: () => requestOpenChange(true),
		close: () => requestOpenChange(false),
		dialog,
		isControlled,
		renderChildren: keepMounted || mountChildren,
		handleClosed,
		titleId,
		setTitleId,
		descriptionId,
		setDescriptionId,
		placement,
		closeOutside,
		contentId,
	};

	return <DrawerContext value={context}>{children}</DrawerContext>;
};

export type DrawerTriggerProps = ElementFnChildren<{ open: () => void }>;

const Trigger = ({ children }: DrawerTriggerProps) => {
	const { open } = useCtx(DrawerContext);

	if (typeof children === "function") return children({ open });

	return cloneSingleElement(children, {
		onClick: open,
		"aria-haspopup": "dialog",
	});
};

export type DrawerCloserProps = ElementFnChildren<{ close: () => void }>;

const Closer = ({ children }: DrawerCloserProps) => {
	const { close } = useCtx(DrawerContext);

	if (typeof children === "function") return children({ close });

	return cloneSingleElement(children, { onClick: close });
};

export type DrawerContentProps = Omit<
	ComponentPropsWithoutRef<"dialog">,
	"onClose"
>;

const Content = ({
	children,
	style,
	onClick,
	onPointerDown,
	...props
}: DrawerContentProps) => {
	const ctx = useCtx(DrawerContext);

	const outsidePress = useOutsidePress<HTMLDialogElement>({
		enabled: ctx.closeOutside,
		onOutsidePress: ctx.close,
	});

	// 중첩 시 내부 dialog의 close가 React 트리를 타고 올라오므로 자기 이벤트만 처리한다.
	const handleClose = (event: SyntheticEvent<HTMLDialogElement>) => {
		if (event.target !== event.currentTarget) return;
		ctx.handleClosed();
	};

	const handlePointerDown = (event: PointerEvent<HTMLDialogElement>) => {
		onPointerDown?.(event);
		outsidePress.onPointerDown(event);
	};

	const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
		onClick?.(event);
		outsidePress.onClick(event);
	};

	// ESC는 native dialog를 즉시 닫아 exit 애니를 건너뛴다 — 가로채 ctx.close()로 위임한다.
	// 중첩 시 cancel이 React 트리를 타고 부모 Drawer까지 버블되므로 전파를 끊는다.
	// 제어형에서 취소 불가한 Esc는 close 이벤트에서 요청한다(요청은 동작당 한 번).
	const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
		event.preventDefault();
		event.stopPropagation();
		if (ctx.isControlled && !event.nativeEvent.cancelable) return;
		ctx.close();
	};

	const placementStyle = {
		top: { width: "100%", marginTop: 0 },
		bottom: { width: "100%", marginBottom: 0 },
		left: { height: "100%", marginLeft: 0 },
		right: { height: "100%", marginRight: 0 },
	};

	// 소비자가 Content에 직접 준 이름·설명이 있으면 그것을 우선한다. (뒤에 펼치는 props가 덮어쓴다.)
	const hasOwnName =
		props["aria-label"] != null || props["aria-labelledby"] != null;
	const labelledBy = hasOwnName ? undefined : (ctx.titleId ?? undefined);
	const describedBy = ctx.descriptionId ?? undefined;

	return (
		<dialog
			id={ctx.contentId}
			ref={ctx.dialog}
			aria-labelledby={labelledBy}
			aria-describedby={describedBy}
			data-placement={ctx.placement}
			style={{
				maxHeight: "100%",
				maxWidth: "100%",
				...placementStyle[ctx.placement],
				...style,
			}}
			{...props}
			onPointerDown={handlePointerDown}
			onClick={handleClick}
			onCancel={handleCancel}
			onClose={handleClose}
		>
			{ctx.renderChildren && children}
		</dialog>
	);
};

export type DrawerTitleProps = ComponentPropsWithoutRef<"h2">;

const Title = ({ id: idProp, ...props }: DrawerTitleProps) => {
	const id = useResolvedId(idProp);
	const { setTitleId } = useCtx(DrawerContext);

	useLayoutEffect(() => {
		setTitleId(id);
		return () => setTitleId(null);
	}, [id, setTitleId]);

	return <h2 {...props} id={id} />;
};

export type DrawerDescriptionProps = ComponentPropsWithoutRef<"p">;

const Description = ({ id: idProp, ...props }: DrawerDescriptionProps) => {
	const id = useResolvedId(idProp);
	const { setDescriptionId } = useCtx(DrawerContext);

	useLayoutEffect(() => {
		setDescriptionId(id);
		return () => setDescriptionId(null);
	}, [id, setDescriptionId]);

	return <p {...props} id={id} />;
};

export const Drawer = Object.assign(DrawerRoot, {
	Trigger,
	Content,
	Closer,
	Title,
	Description,
});

const getDefaultAnimation = (placement: Placement): DrawerAnimation => {
	const fromTo = {
		left: "translateX(-100%) translateX(0)",
		right: "translateX(100%) translateX(0)",
		top: "translateY(-100%) translateY(0)",
		bottom: "translateY(100%) translateY(0)",
	};

	const [hidden, shown] = fromTo[placement].split(" ");

	return {
		enter: [{ transform: hidden }, { transform: shown }],
		exit: [{ transform: shown }, { transform: hidden }],
		options: { duration: 250, easing: "ease-out" },
	};
};
