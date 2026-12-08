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
