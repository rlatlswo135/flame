import type { UseInteractionsReturn } from "@floating-ui/react";
import { createContext, type RefObject } from "react";
import type { FloatingBaseReturn } from "@/hooks/use-floating-base";

type SelectContextValue = FloatingBaseReturn & {
	value: string;
	onChange: (value: string) => void;
	interactions: UseInteractionsReturn;

	/** 방향키/hover로 현재 가리키고 있는 옵션의 인덱스 */
	activeIndex: number | null;
	/** 선택된 value가 목록의 몇 번째인지 Root에 알린다 (열릴 때 그 옵션으로 포커스하기 위함) */
	registerSelected: (value: string, index: number) => void;
	/** disabled 옵션의 인덱스를 Root에 알린다 (값이 없을 때 첫 enabled 옵션을 가리키기 위함). 해제 함수를 돌려준다 */
	registerDisabled: (index: number) => () => void;
	elementsRef: RefObject<(HTMLElement | null)[]>;
	labelsRef: RefObject<(string | null)[]>;

	/** Select.Label이 마운트돼 있을 때의 id */
	labelId: string | null;
	setLabelId: (id: string | null) => void;
};

export const SelectContext = createContext<SelectContextValue | null>(null);
