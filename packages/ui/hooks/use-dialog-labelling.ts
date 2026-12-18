import { useLayoutEffect } from "react";

type OwnLabelProps = {
	"aria-label"?: string;
	"aria-labelledby"?: string;
};

/**
 * 모달 Content의 이름·설명 연결을 정한다.
 * 소비자가 Content에 이름(aria-label·aria-labelledby)을 직접 주면 Title과 자동으로 잇지 않는다.
 * 직접 준 aria-describedby는 Content가 이 값 뒤에 props를 펼쳐 덮어쓴다.
 */
export const getDialogLabelling = (
	props: OwnLabelProps,
	titleId: string | null,
	descriptionId: string | null,
) => {
	const hasOwnName =
		props["aria-label"] != null || props["aria-labelledby"] != null;

	return {
		"aria-labelledby": hasOwnName ? undefined : (titleId ?? undefined),
		"aria-describedby": descriptionId ?? undefined,
	};
};

/** Title·Description이 자기 id를 Root에 알리고, 사라지면 지운다. */
export const useRegisterLabelId = (
	id: string,
	setId: (id: string | null) => void,
) => {
	useLayoutEffect(() => {
		setId(id);
		return () => setId(null);
	}, [id, setId]);
};
