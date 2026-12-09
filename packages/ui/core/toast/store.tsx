import type { ReactNode } from "react";

type ToastStatus = "active" | "exiting";

type Toast = {
	id: number;
	content: ReactNode;
	status: ToastStatus;
};

type DismissTimer = {
	remaining: number;
	running?: {
		timeoutId: ReturnType<typeof setTimeout>;
		startedAt: number;
	};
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
const timers = new Map<number, DismissTimer>();
const pausingIds = new Set<number>();

const startTimer = (id: number) => {
	const timer = timers.get(id);
	if (!timer) return;
	const startedAt = Date.now();
	const timeoutId = setTimeout(() => {
		toastStore.markExiting(id);
		toastStore.signal();
	}, timer.remaining);
	timer.running = { timeoutId, startedAt };
};

const stopTimer = (timer: DismissTimer) => {
	const { running } = timer;
	if (!running) return;
	clearTimeout(running.timeoutId);
	timer.remaining -= Date.now() - running.startedAt;
	delete timer.running;
};

const clearTimer = (id: number) => {
	clearTimeout(timers.get(id)?.running?.timeoutId);
	timers.delete(id);
};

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
			clearTimer(id);
			return { ...t, status: "exiting" as const };
		});
	},
	remove: (id: number) => {
		clearTimer(id);
		toasts = toasts.filter((t) => t.id !== id);
	},
	pause: (id: number) => {
		const wasRunning = pausingIds.size === 0;
		pausingIds.add(id);
		if (wasRunning) {
			for (const timer of timers.values()) stopTimer(timer);
		}
	},
	resume: (id: number) => {
		if (!pausingIds.delete(id)) return;
		if (pausingIds.size === 0) {
			for (const timerId of timers.keys()) startTimer(timerId);
		}
	},
	reset: () => {
		for (const timerId of timers.keys()) clearTimer(timerId);
		pausingIds.clear();
		toasts = [];
	},
	getSnapshot: () => toasts,
};

const show = (content: ReactNode, options?: ToastOptions): number => {
	const id = ++_id;

	timers.set(id, { remaining: options?.timeout ?? 3000 });
	const isPaused = pausingIds.size > 0;
	if (!isPaused) startTimer(id);

	toastStore.unshift({ id, content, status: "active" });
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
