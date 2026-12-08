"use client";

import { createContext, type Dispatch, type SetStateAction } from "react";

type ToastContextValue = {
	id: string;
};

export const ToastContext = createContext<ToastContextValue | null>(null);

type ToastItemContextValue = {
	dismiss: () => void;
	setCloserCount: Dispatch<SetStateAction<number>>;
};

export const ToastItemContext = createContext<ToastItemContextValue | null>(
	null,
);
