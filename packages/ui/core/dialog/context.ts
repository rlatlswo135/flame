import {
	createContext,
	type Dispatch,
	type RefObject,
	type SetStateAction,
} from "react";

type DialogContextValue = {
	dialog: RefObject<HTMLDialogElement | null>;
	contentId: string;
	/** 사용자 요청. 비제어형은 바로 전환하고 제어형은 onOpenChange로 알린다. */
	open: () => void;
	close: () => void;
	isControlled: boolean;
	renderChildren: boolean;
	handleClosed: () => void;
	titleId: string | null;
	setTitleId: Dispatch<SetStateAction<string | null>>;
	descriptionId: string | null;
	setDescriptionId: Dispatch<SetStateAction<string | null>>;

	closeOutside?: boolean;
};

export const DialogContext = createContext<DialogContextValue | null>(null);
