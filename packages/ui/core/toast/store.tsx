import type { ReactNode } from "react";

type ToastStatus = "active" | "exiting";

type Toast = {
	id: number;
	timeoutId: NodeJS.Timeout;
	content: ReactNode;
	status: ToastStatus;
};

type ToastAnimation = {
	enter: Keyframe[];
	exit: Keyframe[];
	options?: KeyframeAnimationOptions;
};

type ToastOptions = {
	timeout?: number;
};

let _id = 0;
let toasts: Toast[] = [];
const listeners: Set<() => void> = new Set();

export const toastStore = {
	subscribe: (listener: () => void) => {
		listeners.add(listener);
		return () => {
			listeners.delete(listener);
		};
	},
	signal: () => {
		for (const lt of listeners) {
			lt();
		}
	},
	unshift: (toast: Toast) => {
		toasts = [toast, ...toasts];
	},
	markExiting: (id: number) => {
		toasts = toasts.map((t) => {
			if (t.id !== id || t.status !== "active") return t;
			clearTimeout(t.timeoutId);
			return { ...t, status: "exiting" as const };
		});
	},
	remove: (id: number) => {
		const filteredToast: Toast[] = [];

		toasts.forEach((t) => {
			if (t.id === id) {
				clearTimeout(t.timeoutId);
			} else {
				filteredToast.push(t);
			}
		});
		toasts = filteredToast;
	},
	reset: () => {
		toasts.forEach((t) => {
			clearTimeout(t.timeoutId);
		});
		toasts = [];
	},
	getSnapshot: () => toasts,
};

const show = (content: ReactNode, options?: ToastOptions): number => {
	const id = ++_id;

	const timeoutId = setTimeout(() => {
		toastStore.markExiting(id);
		toastStore.signal();
	}, options?.timeout ?? 3000);

	toastStore.unshift({ id, content, timeoutId, status: "active" });
	toastStore.signal();

	return id;
};

const dismiss = (id?: number) => {
	const targetIds = id === undefined ? toasts.map((t) => t.id) : [id];

	for (const targetId of targetIds) {
		toastStore.markExiting(targetId);
	}
	toastStore.signal();
};

export const toast = Object.assign(show, { dismiss });

export type { ToastAnimation };
