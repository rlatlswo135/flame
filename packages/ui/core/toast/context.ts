"use client";

import { createContext, type Dispatch, type SetStateAction } from "react";

// Title·Description이 Toast(Root) 안에서만 쓰이도록 확인하는 용도다.
export const ToastContext = createContext(false);

type ToastItemContextValue = {
	dismiss: () => void;
	setCloserCount: Dispatch<SetStateAction<number>>;
};

export const ToastItemContext = createContext<ToastItemContextValue | null>(
	null,
);
