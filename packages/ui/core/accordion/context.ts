import { createContext, type Dispatch, type SetStateAction } from "react";

export type AccordionContextValue =
	| {
			mode: "controlled";
			isOpen: (key: string) => boolean;
			toggle: (key: string) => void;
	  }
	| {
			mode: "uncontrolled";
			single: boolean;
			activeItemId: string | null;
			setActiveItemId: Dispatch<SetStateAction<string | null>>;
	  }
	| { mode: "missing-controlled-value" };

type AccordionItemContextValue = {
	toggle: () => void;
	isExpanded: boolean;
	contentId: string;
};

export const AccordionContext = createContext<AccordionContextValue | null>(
	null,
);

export const AccordionItemContext =
	createContext<AccordionItemContextValue | null>(null);
