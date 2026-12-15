import { Tabs } from "flame-ui";
import { useState } from "react";

export const WithOnChangeExample = () => {
	const [selected, setSelected] = useState("home");

	return (
		<div>
			<Tabs initialTab="home" onChange={setSelected}>
				<Tabs.List aria-label="메뉴">
					<Tabs.Item value="home">홈</Tabs.Item>
					<Tabs.Item value="profile">프로필</Tabs.Item>
					<Tabs.Item value="settings">설정</Tabs.Item>
				</Tabs.List>
				<Tabs.Panel value="home">홈 내용</Tabs.Panel>
				<Tabs.Panel value="profile">프로필 내용</Tabs.Panel>
				<Tabs.Panel value="settings">설정 내용</Tabs.Panel>
			</Tabs>
			<p>선택된 탭: {selected}</p>
		</div>
	);
};

// 상위 요소의 dir="rtl"을 상속한 목록과, List에서 LTR로 덮은 목록을 나란히 보여 준다.
export const RtlExample = () => (
	<div dir="rtl" style={{ display: "grid", gap: 24 }}>
		<Tabs defaultValue="first">
			<Tabs.List aria-label="상속한 RTL">
				<Tabs.Item value="first">첫째</Tabs.Item>
				<Tabs.Item value="second">둘째</Tabs.Item>
				<Tabs.Item value="third">셋째</Tabs.Item>
			</Tabs.List>
			<Tabs.Panel value="first">첫째 내용 (← 다음 / → 이전)</Tabs.Panel>
			<Tabs.Panel value="second">둘째 내용</Tabs.Panel>
			<Tabs.Panel value="third">셋째 내용</Tabs.Panel>
		</Tabs>
		<Tabs defaultValue="first">
			<Tabs.List aria-label="LTR로 덮은 목록" dir="ltr">
				<Tabs.Item value="first">첫째</Tabs.Item>
				<Tabs.Item value="second">둘째</Tabs.Item>
				<Tabs.Item value="third">셋째</Tabs.Item>
			</Tabs.List>
			<Tabs.Panel value="first">첫째 내용 (→ 다음 / ← 이전)</Tabs.Panel>
			<Tabs.Panel value="second">둘째 내용</Tabs.Panel>
			<Tabs.Panel value="third">셋째 내용</Tabs.Panel>
		</Tabs>
	</div>
);

// 부모가 요청을 바로 반영하지 않고 보류했다가 버튼으로 반영한다.
// 반영 전에는 포커스만 요청한 탭으로 가고 선택·패널은 그대로다.
export const ControlledExample = () => {
	const [value, setValue] = useState("home");
	const [requested, setRequested] = useState("home");

	return (
		<div>
			<Tabs value={value} onChange={setRequested}>
				<Tabs.List aria-label="메뉴">
					<Tabs.Item value="home">홈</Tabs.Item>
					<Tabs.Item value="profile">프로필</Tabs.Item>
					<Tabs.Item value="settings">설정</Tabs.Item>
				</Tabs.List>
				<Tabs.Panel value="home">홈 내용</Tabs.Panel>
				<Tabs.Panel value="profile">프로필 내용</Tabs.Panel>
				<Tabs.Panel value="settings">설정 내용</Tabs.Panel>
			</Tabs>
			<p>선택된 탭: {value}</p>
			<p>요청된 탭: {requested}</p>
			<button type="button" onClick={() => setValue(requested)}>
				요청 반영
			</button>
		</div>
	);
};
