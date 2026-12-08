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
import { useReturnFocus } from "@/hooks/use-return-focus";
import { cloneSingleElement, prefersReducedMotion } from "../utils";
import { DrawerContext } from "./context";

type Placement = "top" | "right" | "bottom" | "left";

type DrawerAnimation = {
	enter: Keyframe[];
	exit: Keyframe[];
	options?: KeyframeAnimationOptions;
};

export type DrawerProps = {
	id?: string;
	placement?: Placement;
	closeOutside?: boolean;
	keepMounted?: boolean;
	animation?: DrawerAnimation | false;
	onOpen?: () => void;
	onClose?: () => void;
};

const DrawerRoot = ({
	keepMounted = true,
	closeOutside = false,
	placement = "right",
	animation,
	id,
	onOpen,
	onClose,
	children,
}: PropsWithChildren<DrawerProps>) => {
	const contentId = useResolvedId(id);
	const dialog = useRef<HTMLDialogElement>(null);

	const [isOpen, setIsOpen] = useState(false);
	const [titleId, setTitleId] = useState<string | null>(null);
	const [descriptionId, setDescriptionId] = useState<string | null>(null);
	const returnFocus = useReturnFocus();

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

	const open = () => {
		returnFocus.capture();
		if (!keepMounted) setIsOpen(true);

		dialog.current?.showModal();
		animate(resolvedAnimation?.enter ?? []);
		onOpen?.();
	};

	const close = () => {
		const exiting = animate(resolvedAnimation?.exit ?? []);

		if (exiting) {
			exiting.finished.then(() => dialog.current?.close()).catch(() => {});
		} else {
			dialog.current?.close();
		}
	};

	return (
		<DrawerContext
			value={{
				open,
				dialog,
				close,
				isOpen,
				onClose,
				setIsOpen,
				titleId,
				setTitleId,
				descriptionId,
				setDescriptionId,
				placement,
				closeOutside,
				keepMounted,
				contentId,
				restoreFocus: returnFocus.restore,
			}}
		>
			{children}
		</DrawerContext>
	);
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

	const handleClose = () => {
		if (!ctx.keepMounted) ctx.setIsOpen(false);
		ctx.restoreFocus();
		ctx.onClose?.();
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
	const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
		event.preventDefault();
		event.stopPropagation();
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
			{(ctx.keepMounted || ctx.isOpen) && children}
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
