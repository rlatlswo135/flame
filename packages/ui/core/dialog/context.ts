import {
	createContext,
	type Dispatch,
	type RefObject,
	type SetStateAction,
} from "react";

type DialogContextValue = {
	dialog: RefObject<HTMLDialogElement | null>;
	contentId: string;
	open: () => void;
	close: () => void;
	restoreFocus: () => void;
	isOpen: boolean;
	setIsOpen: Dispatch<SetStateAction<boolean>>;
	titleId: string | null;
	setTitleId: Dispatch<SetStateAction<string | null>>;
	descriptionId: string | null;
	setDescriptionId: Dispatch<SetStateAction<string | null>>;

	closeOutside?: boolean;
	keepMounted?: boolean;
	onClose?: () => void;
};

export const DialogContext = createContext<DialogContextValue | null>(null);
