"use client";

import {
	type ComponentPropsWithoutRef,
	type MouseEvent,
	type PointerEvent,
	type PropsWithChildren,
	useRef,
	useState,
} from "react";
import type { ElementFnChildren } from "@/core/types";
import { useCtx } from "@/hooks/use-ctx";
import { useOutsidePress } from "@/hooks/use-outside-press";
import { useResolvedId } from "@/hooks/use-resolved-id";
import { useReturnFocus } from "@/hooks/use-return-focus";
import { cloneSingleElement } from "../utils";
import { DialogContext } from "./context";

export type DialogRootProps = {
	id?: string;
	closeOutside?: boolean;
	keepMounted?: boolean;
	onOpen?: () => void;
	onClose?: () => void;
};

const DialogRoot = ({
	closeOutside = false,
	keepMounted = false,
	id,
	onOpen,
	onClose,
	children,
}: PropsWithChildren<DialogRootProps>) => {
	const contentId = useResolvedId(id);
	const dialog = useRef<HTMLDialogElement>(null);

	const [isOpen, setIsOpen] = useState(false);
	const returnFocus = useReturnFocus();

	const open = () => {
		returnFocus.capture();
		if (!keepMounted) setIsOpen(true);

		dialog.current?.showModal();
		onOpen?.();
	};

	const close = () => {
		dialog.current?.close();
	};

	const context = {
		open,
		dialog,
		close,
		isOpen,
		onClose,
		setIsOpen,
		closeOutside,
		keepMounted,
		contentId,
		restoreFocus: returnFocus.restore,
	};

	return <DialogContext value={context}>{children}</DialogContext>;
};

export type DialogTriggerProps = ElementFnChildren<{ open: () => void }>;

const Trigger = ({ children }: DialogTriggerProps) => {
	const { open } = useCtx(DialogContext);

	if (typeof children === "function") return children({ open });

	return cloneSingleElement(children, {
		onClick: open,
		"aria-haspopup": "dialog",
	});
};

export type DialogCloserProps = ElementFnChildren<{ close: () => void }>;

const Closer = ({ children }: DialogCloserProps) => {
	const { close } = useCtx(DialogContext);

	if (typeof children === "function") return children({ close });

	return cloneSingleElement(children, { onClick: close });
};

export type DialogContentProps = Omit<
	ComponentPropsWithoutRef<"dialog">,
	"onClose"
>;

const Content = ({
	children,
	onClick,
	onPointerDown,
	...props
}: DialogContentProps) => {
	const ctx = useCtx(DialogContext);

	const outsidePress = useOutsidePress<HTMLDialogElement>({
		enabled: ctx.closeOutside,
		onOutsidePress: ctx.close,
	});

	const handleClose = () => {
		if (!ctx.keepMounted) ctx.setIsOpen(false);
		ctx.restoreFocus();
		ctx?.onClose?.();
	};

	const handlePointerDown = (event: PointerEvent<HTMLDialogElement>) => {
		onPointerDown?.(event);
		outsidePress.onPointerDown(event);
	};

	const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
		onClick?.(event);
		outsidePress.onClick(event);
	};

	return (
		<dialog
			id={ctx.contentId}
			ref={ctx.dialog}
			{...props}
			onPointerDown={handlePointerDown}
			onClick={handleClick}
			onClose={handleClose}
		>
			{(ctx.keepMounted || ctx.isOpen) && children}
		</dialog>
	);
};

export const Dialog = Object.assign(DialogRoot, {
	Trigger,
	Content,
	Closer,
});
