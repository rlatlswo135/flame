"use client";

import {
	type ComponentPropsWithoutRef,
	type KeyboardEvent,
	type MouseEvent,
	type PropsWithChildren,
	useCallback,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import {
	type ControllableValueProps,
	useControllableValue,
} from "@/hooks/use-controllable-value";
import { useCtx } from "@/hooks/use-ctx";
import { useResolvedId } from "@/hooks/use-resolved-id";
import {
	type TabsActivation,
	TabsContext,
	type TabsOrientation,
} from "./context";

/**
 * 선택값은 제어형(`value` + `onChange`)이나 비제어형(`defaultValue`, 생략 시 `''`) 중 하나로 쓴다.
 * 규칙은 `useControllableValue`를 따른다. `initialTab`은 `defaultValue`의 호환 별칭이며 둘 중 하나만 준다.
 */
type TabsValueProps =
	| (ControllableValueProps<string> & { initialTab?: never })
	| {
			value?: never;
			defaultValue?: never;
			initialTab?: string;
			onChange?: (value: string) => void;
	  };

export type TabsRootProps = TabsValueProps & {
	/** 방향키 축. vertical이면 ↑/↓로 이동한다. */
	orientation?: TabsOrientation;
	/**
	 * auto: 방향키로 포커스를 옮기면 바로 선택된다.
	 * manual: 방향키는 포커스만 옮기고 Enter/Space(클릭)로 선택한다. 패널이 무겁거나 선택에 부수효과가 있을 때 쓴다.
	 */
	activation?: TabsActivation;
};

const TabsRoot = ({
	value,
	defaultValue,
	initialTab,
	onChange,
	orientation = "horizontal",
	activation = "auto",
	children,
}: PropsWithChildren<TabsRootProps>) => {
	const baseId = useResolvedId();

	const [selected, select] = useControllableValue(
		{
			value,
			defaultValue: defaultValue ?? initialTab,
			onChange,
		} as ControllableValueProps<string>,
		"",
	);
	const [fallbackTabStop, setFallbackTabStop] = useState<string | null>(null);

	const getTabId = useCallback(
		(value: string) => `${baseId}-tab-${toIdPart(value)}`,
		[baseId],
	);

	const getPanelId = useCallback(
		(value: string) => `${baseId}-panel-${toIdPart(value)}`,
		[baseId],
	);

	const context = {
		selected,
		select,
		orientation,
		activation,
		getTabId,
		getPanelId,
		fallbackTabStop,
		setFallbackTabStop,
	};

	return <TabsContext value={context}>{children}</TabsContext>;
};

export type TabsListProps = ComponentPropsWithoutRef<"div">;

const List = ({ onKeyDown, children, ...props }: TabsListProps) => {
	const { select, orientation, activation, setFallbackTabStop } =
		useCtx(TabsContext);

	const list = useRef<HTMLDivElement>(null);

	// 선택된 탭이 없으면(initialTab 미지정 등) 모든 탭이 tabIndex=-1이 되어 Tab 키로 들어올 수 없다.
	// 그때는 첫 번째 탭을 대신 탭 순서에 넣는다. 탭 구성이 바뀔 수 있어 매 렌더마다 확인한다.
	useLayoutEffect(() => {
		if (!list.current) return;

		const tabs = getEnabledTabs(list.current);
		const hasSelectedTab = tabs.some(isSelectedTab);
		const firstTabValue = tabs[0]?.dataset.value ?? null;

		setFallbackTabStop(hasSelectedTab ? null : firstTabValue);
	});

	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		onKeyDown?.(event);

		const tabs = getEnabledTabs(event.currentTarget);
		const currentIndex = tabs.findIndex((tab) => tab === event.target);
		const isFocusOnTab = currentIndex !== -1;

		if (!isFocusOnTab) return;

		const nextIndex = getNextIndex({
			key: event.key,
			currentIndex,
			count: tabs.length,
			orientation,
			// 상속·자체 지정을 모두 반영하도록 키 입력 순간의 실제 CSS 방향을 읽는다.
			isRtl: getComputedStyle(event.currentTarget).direction === "rtl",
		});

		if (nextIndex === null) return;

		// 방향키의 기본 동작(페이지 스크롤)을 막는다.
		event.preventDefault();

		const nextTab = tabs[nextIndex];
		const nextValue = nextTab.dataset.value;

		nextTab.focus();

		const shouldSelectOnFocus = activation === "auto";
		if (shouldSelectOnFocus && nextValue !== undefined) select(nextValue);
	};

	const isVertical = orientation === "vertical";

	return (
		<div
			{...props}
			ref={list}
			role="tablist"
			// horizontal은 tablist의 기본값이라 생략한다.
			aria-orientation={isVertical ? "vertical" : undefined}
			data-orientation={orientation}
			onKeyDown={handleKeyDown}
		>
			{children}
		</div>
	);
};

export type TabsItemProps = ComponentPropsWithoutRef<"button"> & {
	value: string;
};

const Item = ({ value, onClick, ...props }: TabsItemProps) => {
	const { selected, select, getTabId, fallbackTabStop } = useCtx(TabsContext);

	const isSelected = value === selected;
	const isFallbackTabStop = value === fallbackTabStop;

	// roving tabindex: 탭 목록 전체가 Tab 정지점 하나가 되고, 탭 사이는 방향키로 이동한다.
	const isTabStop = isSelected || isFallbackTabStop;

	const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
		onClick?.(event);
		select(value);
	};

	return (
		<button
			type="button"
			{...props}
			role="tab"
			id={getTabId(value)}
			tabIndex={isTabStop ? 0 : -1}
			aria-selected={isSelected}
			data-selected={isSelected}
			data-value={value}
			onClick={handleClick}
		/>
	);
};

export type TabsPanelProps = ComponentPropsWithoutRef<"div"> & {
	value: string;
	/** 선택되지 않은 동안에도 DOM에 남겨 둔다(hidden). 패널 내부 상태를 유지해야 할 때 쓴다. */
	keepMounted?: boolean;
};

const Panel = ({
	value,
	keepMounted = false,
	tabIndex = 0,
	children,
	...props
}: TabsPanelProps) => {
	const { selected, getTabId, getPanelId } = useCtx(TabsContext);

	const isSelected = value === selected;
	const shouldRender = isSelected || keepMounted;

	if (!shouldRender) return null;

	return (
		<div
			{...props}
			role="tabpanel"
			id={getPanelId(value)}
			aria-labelledby={getTabId(value)}
			// 패널 안에 포커스 가능한 요소가 없어도 키보드로 패널에 도달해 내용을 읽을 수 있게 한다.
			tabIndex={tabIndex}
			hidden={!isSelected}
			data-selected={isSelected}
		>
			{children}
		</div>
	);
};

export const Tabs = Object.assign(TabsRoot, { List, Item, Panel });

/** value에 공백 등이 있어도 id로 쓸 수 있게 한다. (aria-labelledby는 공백으로 id를 구분한다) */
const toIdPart = (value: string) =>
	encodeURIComponent(value).replace(/%/g, "_");

const isSelectedTab = (tab: HTMLElement) =>
	tab.getAttribute("aria-selected") === "true";

const getEnabledTabs = (list: HTMLElement) => {
	const tabs = Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]'));

	return tabs.filter((tab) => {
		// 패널 안에 중첩된 다른 Tabs의 탭은 제외한다.
		const belongsToThisList = tab.closest('[role="tablist"]') === list;
		const isDisabled =
			tab.hasAttribute("disabled") ||
			tab.getAttribute("aria-disabled") === "true";

		return belongsToThisList && !isDisabled;
	});
};

type GetNextIndexParams = {
	key: string;
	currentIndex: number;
	count: number;
	orientation: TabsOrientation;
	isRtl: boolean;
};

/** 이동 키가 아니면 null. 끝에서는 반대편으로 순환한다. 가로 RTL에서는 좌우가 반대다. */
const getNextIndex = ({
	key,
	currentIndex,
	count,
	orientation,
	isRtl,
}: GetNextIndexParams) => {
	const isVertical = orientation === "vertical";
	const [prevKey, nextKey] = isVertical
		? ["ArrowUp", "ArrowDown"]
		: isRtl
			? ["ArrowRight", "ArrowLeft"]
			: ["ArrowLeft", "ArrowRight"];

	if (key === nextKey) return (currentIndex + 1) % count;
	if (key === prevKey) return (currentIndex - 1 + count) % count;
	if (key === "Home") return 0;
	if (key === "End") return count - 1;

	return null;
};
