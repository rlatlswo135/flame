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
import { cloneSingleElement } from "../utils";
import { DialogContext } from "./context";

/**
 * 열림은 제어형(`open` + `onOpenChange`)이나 비제어형(Trigger·Closer가 바로 열고 닫음) 중 하나로 쓴다.
 * 비동기 작업이 끝난 뒤 닫거나 저장 전 닫기를 거절하는 등, 앱이 열림을 정해야 할 때 제어형을 쓴다.
 *
 * - Trigger는 `true`, Closer·Esc·허용된 바깥 클릭(`closeOutside`)은 `false`를 `onOpenChange`로 한 번 요청하고, 부모가 반영한 `open`만 보여 준다.
 *   거절한 닫기는 모달과 내부 포커스를 그대로 둔다. Content의 `onCancel`에서 먼저 `preventDefault`하면 Esc는 요청하지 않는다.
 * - 초기 `open=true`와 부모의 직접 변경도 반영하며, 이때는 `onOpenChange`를 부르지 않는다.
 * - `onOpen`·`onClose`는 두 모드 모두 실제로 열리고 닫힐 때마다 한 번 알린다(초기 `open=true` 포함).
 * - 브라우저가 요청을 거치지 않고 닫으면(연속 Esc 등) 닫기를 한 번 요청하고, 부모가 열림을 유지하면 다시 연다.
 * - 제어형/비제어형은 첫 마운트에 정해진다(`useControllableValue`의 규칙). 비제어 알림·기본값 prop은 두지 않는다.
 */
type DialogOpenProps =
	| { open: boolean; onOpenChange: (open: boolean) => void }
	| { open?: never; onOpenChange?: never };

export type DialogRootProps = {
	id?: string;
	closeOutside?: boolean;
	keepMounted?: boolean;
	onOpen?: () => void;
	onClose?: () => void;
} & DialogOpenProps;

const DialogRoot = ({
	closeOutside = false,
	keepMounted = false,
	id,
	onOpen,
	onClose,
	children,
	...openProps
}: PropsWithChildren<DialogRootProps>) => {
	const contentId = useResolvedId(id);
	const dialog = useRef<HTMLDialogElement>(null);

	const [isControlled] = useState(() => openProps.open !== undefined);
	const [mountChildren, setMountChildren] = useState(false);
	const [titleId, setTitleId] = useState<string | null>(null);
	const [descriptionId, setDescriptionId] = useState<string | null>(null);

	const show = () => {
		if (!keepMounted) setMountChildren(true);

		dialog.current?.showModal();
		onOpen?.();
	};

	const hide = () => {
		dialog.current?.close();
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
		closeOutside,
		contentId,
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
	onCancel,
	...props
}: DialogContentProps) => {
	const ctx = useCtx(DialogContext);

	const outsidePress = useOutsidePress<HTMLDialogElement>({
		enabled: ctx.closeOutside,
		onOutsidePress: ctx.close,
	});

	// 중첩 시 내부 dialog의 cancel·close가 React 트리를 타고 올라오므로 자기 이벤트만 처리한다.
	const handleClose = (event: SyntheticEvent<HTMLDialogElement>) => {
		if (event.target !== event.currentTarget) return;
		ctx.handleClosed();
	};

	// 제어형의 Esc는 네이티브 닫기를 막고 요청으로 바꾼다. 취소 불가한 Esc는 close 이벤트에서 요청한다.
	const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
		onCancel?.(event);
		if (event.target !== event.currentTarget) return;
		if (!ctx.isControlled || event.defaultPrevented) return;
		if (!event.nativeEvent.cancelable) return;

		event.preventDefault();
		ctx.close();
	};

	const handlePointerDown = (event: PointerEvent<HTMLDialogElement>) => {
		onPointerDown?.(event);
		outsidePress.onPointerDown(event);
	};

	const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
		onClick?.(event);
		outsidePress.onClick(event);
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

export type DialogTitleProps = ComponentPropsWithoutRef<"h2">;

const Title = ({ id: idProp, ...props }: DialogTitleProps) => {
	const id = useResolvedId(idProp);
	const { setTitleId } = useCtx(DialogContext);

	useLayoutEffect(() => {
		setTitleId(id);
		return () => setTitleId(null);
	}, [id, setTitleId]);

	return <h2 {...props} id={id} />;
};

export type DialogDescriptionProps = ComponentPropsWithoutRef<"p">;

const Description = ({ id: idProp, ...props }: DialogDescriptionProps) => {
	const id = useResolvedId(idProp);
	const { setDescriptionId } = useCtx(DialogContext);

	useLayoutEffect(() => {
		setDescriptionId(id);
		return () => setDescriptionId(null);
	}, [id, setDescriptionId]);

	return <p {...props} id={id} />;
};

export const Dialog = Object.assign(DialogRoot, {
	Trigger,
	Content,
	Closer,
	Title,
	Description,
});
