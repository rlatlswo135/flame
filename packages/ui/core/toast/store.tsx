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
	const timeoutId = setTimeout(
		() => toastStore.markExiting(id),
		timer.remaining,
	);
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

// 목록을 바꾸는 메서드는 바꾼 뒤 직접 알린다. 바뀐 것이 없으면 알리지 않는다.
const commit = (next: Toast[]) => {
	toasts = next;
	for (const listener of listeners) listener();
};

export const toastStore = {
	subscribe: (listener: () => void) => {
		listeners.add(listener);
		return () => {
			listeners.delete(listener);
		};
	},
	unshift: (toast: Toast) => {
		commit([toast, ...toasts]);
	},
	/** id가 없으면 전체가 대상이다. 이미 퇴장 중인 토스트는 그대로 둔다. */
	markExiting: (id?: number) => {
		let changed = false;
		const next = toasts.map((t) => {
			const isTarget = id === undefined || t.id === id;
			if (!isTarget || t.status !== "active") return t;
			clearTimer(t.id);
			changed = true;
			return { ...t, status: "exiting" as const };
		});
		if (changed) commit(next);
	},
	remove: (id: number) => {
		clearTimer(id);
		const next = toasts.filter((t) => t.id !== id);
		if (next.length !== toasts.length) commit(next);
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

	return id;
};

const dismiss = (id?: number) => toastStore.markExiting(id);

export const toast = Object.assign(show, { dismiss });

export type { ToastAnimation };
