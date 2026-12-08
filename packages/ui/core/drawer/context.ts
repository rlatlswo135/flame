import {
	createContext,
	type Dispatch,
	type RefObject,
	type SetStateAction,
} from "react";

type DrawerContextValue = {
	dialog: RefObject<HTMLDialogElement | null>;
	isOpen: boolean;
	setIsOpen: Dispatch<SetStateAction<boolean>>;
	titleId: string | null;
	setTitleId: Dispatch<SetStateAction<string | null>>;
	descriptionId: string | null;
	setDescriptionId: Dispatch<SetStateAction<string | null>>;
	contentId: string;
	open: () => void;
	close: () => void;
	restoreFocus: () => void;
	placement: "top" | "right" | "bottom" | "left";
	closeOutside?: boolean;
	keepMounted?: boolean;
	onClose?: () => void;
};

export const DrawerContext = createContext<DrawerContextValue | null>(null);
