import type { Meta, StoryObj } from "@storybook/react-vite";
import { Tabs } from "flame-ui";
import { WithOnChangeExample } from "./tabs.examples";

type Story = StoryObj<typeof meta>;

const meta = {
	title: "ui/Tabs",
	component: Tabs,
	parameters: {
		docs: {
			description: {
				component:
					"Tabs following the WAI-ARIA tabs pattern. `Tabs.List` is the `tablist` (arrow keys, Home/End, roving tabindex), `Tabs.Item` is each `tab`, and `Tabs.Panel` is the `tabpanel` linked to its tab. Selection state is managed internally via `initialTab`; optionally notify the parent via `onChange`. Give `Tabs.List` an `aria-label` or `aria-labelledby`.",
			},
		},
	},
	argTypes: {
		initialTab: {
			control: "text",
			description: "Initially selected tab `value`.",
			table: {
				type: { summary: "string" },
				defaultValue: { summary: '""' },
			},
		},
		onChange: {
			description: "Callback fired when the selected tab changes.",
			table: {
				type: { summary: "(value: string) => void" },
			},
		},
		orientation: {
			control: "inline-radio",
			options: ["horizontal", "vertical"],
			description:
				"Arrow key axis. `vertical` uses ArrowUp/ArrowDown and sets `aria-orientation`.",
			table: {
				type: { summary: '"horizontal" | "vertical"' },
				defaultValue: { summary: '"horizontal"' },
			},
		},
		activation: {
			control: "inline-radio",
			options: ["auto", "manual"],
			description:
				"`auto` selects a tab as soon as arrow keys focus it. `manual` only moves focus; Enter/Space selects.",
			table: {
				type: { summary: '"auto" | "manual"' },
				defaultValue: { summary: '"auto"' },
			},
		},
	},
	args: {
		initialTab: "home",
	},
	render: (props) => (
		<Tabs {...props}>
			<Tabs.List aria-label="메뉴">
				<Tabs.Item value="home">홈</Tabs.Item>
				<Tabs.Item value="profile">프로필</Tabs.Item>
				<Tabs.Item value="settings">설정</Tabs.Item>
			</Tabs.List>
			<Tabs.Panel value="home">홈 내용</Tabs.Panel>
			<Tabs.Panel value="profile">프로필 내용</Tabs.Panel>
			<Tabs.Panel value="settings">설정 내용</Tabs.Panel>
		</Tabs>
	),
} satisfies Meta<typeof Tabs>;

export const Default: Story = {
	parameters: {
		docs: {
			source: {
				code: `
<Tabs initialTab="home">
  <Tabs.List aria-label="메뉴">
    <Tabs.Item value="home">홈</Tabs.Item>
    <Tabs.Item value="profile">프로필</Tabs.Item>
    <Tabs.Item value="settings">설정</Tabs.Item>
  </Tabs.List>
  <Tabs.Panel value="home">홈 내용</Tabs.Panel>
  <Tabs.Panel value="profile">프로필 내용</Tabs.Panel>
  <Tabs.Panel value="settings">설정 내용</Tabs.Panel>
</Tabs>`,
			},
		},
	},
};

export const WithOnChange: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Use `onChange` to track the selected tab value in parent state.",
			},
			source: {
				code: `
const [selected, setSelected] = useState("home");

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
<p>선택된 탭: {selected}</p>`,
			},
		},
	},
	render: () => <WithOnChangeExample />,
};

export default meta;
