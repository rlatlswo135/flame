import { createContext } from "react";

export type TabsOrientation = "horizontal" | "vertical";
export type TabsActivation = "auto" | "manual";

type TabsContextValue = {
	selected: string;
	select: (value: string) => void;
	orientation: TabsOrientation;
	activation: TabsActivation;

	getTabId: (value: string) => string;
	getPanelId: (value: string) => string;

	/** 선택된 탭이 없을 때 Tab 키로 진입할 수 있도록 대신 탭 순서에 넣을 탭의 value */
	fallbackTabStop: string | null;
	setFallbackTabStop: (value: string | null) => void;
};

export const TabsContext = createContext<TabsContextValue | null>(null);
