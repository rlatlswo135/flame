import {
	createContext,
	type Dispatch,
	type RefObject,
	type SetStateAction,
} from "react";

type DrawerContextValue = {
	dialog: RefObject<HTMLDialogElement | null>;
	titleId: string | null;
	setTitleId: Dispatch<SetStateAction<string | null>>;
	descriptionId: string | null;
	setDescriptionId: Dispatch<SetStateAction<string | null>>;
	contentId: string;
	/** 사용자 요청. 비제어형은 바로 전환하고 제어형은 onOpenChange로 알린다. */
	open: () => void;
	close: () => void;
	isControlled: boolean;
	renderChildren: boolean;
	handleClosed: () => void;
	placement: "top" | "right" | "bottom" | "left";
	closeOutside?: boolean;
};

export const DrawerContext = createContext<DrawerContextValue | null>(null);
