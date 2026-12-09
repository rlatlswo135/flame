"use client";

import {
	type ComponentPropsWithRef,
	type FocusEvent,
	type PointerEvent,
	type ReactNode,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import type { ElementFnChildren } from "@/core/types";
import { useCtx } from "@/hooks/use-ctx";
import { Portal } from "@/primitives/portal";
import { cloneSingleElement, prefersReducedMotion } from "../utils";
import { ToastContext, ToastItemContext } from "./context";
import { type ToastAnimation, toast, toastStore } from "./store";

export type ToasterProps = {
	placement?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
	animation?: ToastAnimation | false;
} & ComponentPropsWithRef<"section">;

export const Toaster = ({
	placement = "bottom-left",
	animation,
	style,
	...props
}: ToasterProps) => {
	const elMap = useRef<Map<number, HTMLDivElement>>(new Map());
	const exitingIds = useRef<Set<number>>(new Set());

	const resolvedAnimation =
		animation === false ? null : (animation ?? getDefaultAnimation(placement));

	const toasts = useSyncExternalStore(
		toastStore.subscribe,
		toastStore.getSnapshot,
		toastStore.getSnapshot,
	);

	// 동작 줄이기면 소비자가 준 animation까지 건너뛴다(Drawer와 같다).
	const getPlayableAnimation = () =>
		prefersReducedMotion() ? null : resolvedAnimation;

	const exitToast = async (id: number) => {
		if (exitingIds.current.has(id)) return;
		exitingIds.current.add(id);

		const el = elMap.current.get(id);
		const animation = getPlayableAnimation();
		if (el && animation) {
			await el.animate(animation.exit, animation.options).finished;
		}
		elMap.current.delete(id);
		exitingIds.current.delete(id);
		toastStore.remove(id);
		toastStore.signal();
	};

	const onRefMount = (
		id: number,
		status: string,
		el: HTMLDivElement | null,
	) => {
		if (!el) return;

		if (status === "exiting") {
			exitToast(id);
			return;
		}

		if (!elMap.current.has(id)) {
			elMap.current.set(id, el);
			const animation = getPlayableAnimation();
			if (animation) el.animate(animation.enter, animation.options);
		}
	};

	return (
		<Portal>
			<section
				style={{
					inset: 0,
					position: "fixed",
					pointerEvents: "none",
				}}
				aria-live="polite"
				{...props}
				data-toast-container
				aria-label="notifications"
			>
				<div
					style={{
						gap: 8,
						display: "flex",
						position: "absolute",
						flexDirection: "column",
						...style,
						...placementStyle[placement],
					}}
				>
					{toasts.map((i) => (
						<ToastItem
							key={i.id}
							id={i.id}
							status={i.status}
							onRefMount={onRefMount}
						>
							{i.content}
						</ToastItem>
					))}
				</div>
			</section>
		</Portal>
	);
};

type ToastItemProps = {
	id: number;
	status: string;
	onRefMount: (id: number, status: string, el: HTMLDivElement | null) => void;
	children: ReactNode;
};

const ToastItem = ({ id, status, onRefMount, children }: ToastItemProps) => {
	const [closerCount, setCloserCount] = useState(0);
	const pauseReasons = useRef({ hover: false, focus: false });
	const [hasPauseReason, setHasPauseReason] = useState(false);
	const hasCloser = closerCount > 0;
	const pausesDismiss = hasPauseReason && status === "active";

	useEffect(() => {
		if (!pausesDismiss) return;
		toastStore.pause(id);
		return () => toastStore.resume(id);
	}, [pausesDismiss, id]);

	const dismiss = () => {
		toast.dismiss(id);
	};

	const handleClick = () => {
		if (hasCloser) return;
		dismiss();
	};

	const updatePauseReason = (reason: "hover" | "focus", active: boolean) => {
		const reasons = pauseReasons.current;
		reasons[reason] = active;
		setHasPauseReason(reasons.hover || reasons.focus);
	};

	// 터치 뒤에는 브라우저가 hover를 남겨 두므로 마우스 포인터만 hover로 친다.
	const handlePointerEnter = (e: PointerEvent) => {
		if (e.pointerType === "mouse") updatePauseReason("hover", true);
	};

	const handlePointerLeave = (e: PointerEvent) => {
		if (e.pointerType === "mouse") updatePauseReason("hover", false);
	};

	const handleFocus = () => {
		updatePauseReason("focus", true);
	};

	const handleBlur = (e: FocusEvent<HTMLDivElement>) => {
		const focusStaysInside = e.currentTarget.contains(e.relatedTarget);
		if (!focusStaysInside) updatePauseReason("focus", false);
	};

	return (
		<ToastItemContext value={{ dismiss, setCloserCount }}>
			{/** biome-ignore lint/a11y/noStaticElementInteractions: this is a toast wrapper */}
			<div
				ref={(el) => onRefMount(id, status, el)}
				style={{ pointerEvents: "auto" }}
				onClick={handleClick}
				onPointerEnter={handlePointerEnter}
				onPointerLeave={handlePointerLeave}
				onFocus={handleFocus}
				onBlur={handleBlur}
			>
				{children}
			</div>
		</ToastItemContext>
	);
};

export type ToastRootProps = ComponentPropsWithRef<"div">;

// 낭독은 Toaster 컨테이너(live region)가 맡으므로 Root는 role·aria-live를 붙이지 않는다.
const ToastRoot = ({ children, ...props }: ToastRootProps) => (
	<ToastContext value={true}>
		<div {...props}>{children}</div>
	</ToastContext>
);

export type ToastTitleProps = ComponentPropsWithRef<"div">;

const Title = ({ children, ...props }: ToastTitleProps) => {
	useCtx(ToastContext);
	return <div {...props}>{children}</div>;
};

export type ToastDescriptionProps = ComponentPropsWithRef<"div">;

const Description = ({ children, ...props }: ToastDescriptionProps) => {
	useCtx(ToastContext);
	return <div {...props}>{children}</div>;
};

export type ToastCloserProps = ElementFnChildren<{ close: () => void }>;

const Closer = ({ children }: ToastCloserProps) => {
	const { dismiss, setCloserCount } = useCtx(ToastItemContext);

	useLayoutEffect(() => {
		setCloserCount((count) => count + 1);
		return () => setCloserCount((count) => count - 1);
	}, [setCloserCount]);

	if (typeof children === "function") return children({ close: dismiss });

	return cloneSingleElement(children, { onClick: dismiss });
};

export const Toast = Object.assign(ToastRoot, {
	Title,
	Description,
	Closer,
});

const placementStyle = {
	"top-left": { top: "10px", left: "10px" },
	"top-right": { top: "10px", right: "10px" },
	"bottom-left": { bottom: "10px", left: "10px" },
	"bottom-right": { bottom: "10px", right: "10px" },
};

const getDefaultAnimation = (placement: string): ToastAnimation => {
	const offset = placement.startsWith("top") ? "-20px" : "20px";
	return {
		enter: [
			{ transform: `translateY(${offset})`, opacity: 0 },
			{ transform: "translateY(0)", opacity: 1 },
		],
		exit: [
			{ transform: "translateY(0)", opacity: 1 },
			{ transform: `translateY(${offset})`, opacity: 0 },
		],
		options: { duration: 250, easing: "ease-out" },
	};
};
