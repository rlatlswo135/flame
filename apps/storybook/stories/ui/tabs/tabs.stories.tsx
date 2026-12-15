import type { Meta, StoryObj } from "@storybook/react-vite";
import { Tabs } from "flame-ui";
import {
	ControlledExample,
	RtlExample,
	WithOnChangeExample,
} from "./tabs.examples";

type Story = StoryObj<typeof meta>;

const meta = {
	title: "ui/Tabs",
	component: Tabs,
	parameters: {
		docs: {
			description: {
				component:
					"Tabs following the WAI-ARIA tabs pattern. `Tabs.List` is the `tablist` (arrow keys, Home/End, roving tabindex), `Tabs.Item` is each `tab`, and `Tabs.Panel` is the `tabpanel` linked to its tab. Uncontrolled with `defaultValue` (or its alias `initialTab`), or controlled with `value`/`onChange`. In a horizontal right-to-left list (inherited or set on `Tabs.List` via CSS `direction`), ArrowLeft/ArrowRight are swapped. Give `Tabs.List` an `aria-label` or `aria-labelledby`.",
			},
		},
	},
	argTypes: {
		value: {
			control: false,
			description:
				"Selected tab `value` (controlled). Requires `onChange`; the selection changes only when the parent updates it. Cannot be combined with `defaultValue`/`initialTab`.",
			table: {
				type: { summary: "string" },
			},
		},
		defaultValue: {
			control: false,
			description:
				"Initially selected tab `value` when uncontrolled. Fixed at first mount. Use either this or `initialTab`.",
			table: {
				type: { summary: "string" },
				defaultValue: { summary: '""' },
			},
		},
		initialTab: {
			control: "text",
			description:
				"Alias of `defaultValue` kept for compatibility. Use either this or `defaultValue`.",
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
				"Arrow key axis. `vertical` uses ArrowUp/ArrowDown and sets `aria-orientation`. In horizontal RTL, ArrowLeft moves to the next tab.",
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

export const Controlled: Story = {
	parameters: {
		controls: { disable: true },
		docs: {
			description: {
				story:
					"Controlled with `value`/`onChange`. `onChange` reports the requested tab; until the parent applies it, focus moves but the selection and panel stay. Here the request is held until you press the button.",
			},
			source: {
				code: `
const [value, setValue] = useState("home");
const [requested, setRequested] = useState("home");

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
<button type="button" onClick={() => setValue(requested)}>요청 반영</button>`,
			},
		},
	},
	render: () => <ControlledExample />,
};

export const Rtl: Story = {
	name: "RTL",
	parameters: {
		controls: { disable: true },
		docs: {
			description: {
				story:
					'Arrow keys follow the list\'s actual CSS `direction`, read on each key press. The first list inherits `dir="rtl"` (ArrowLeft = next); the second overrides it with `dir="ltr"` on `Tabs.List` (ArrowRight = next).',
			},
			source: {
				code: `
<div dir="rtl">
  <Tabs defaultValue="first">
    <Tabs.List aria-label="상속한 RTL">
      <Tabs.Item value="first">첫째</Tabs.Item>
      <Tabs.Item value="second">둘째</Tabs.Item>
      <Tabs.Item value="third">셋째</Tabs.Item>
    </Tabs.List>
    ...
  </Tabs>
  <Tabs defaultValue="first">
    <Tabs.List aria-label="LTR로 덮은 목록" dir="ltr">
      ...
    </Tabs.List>
  </Tabs>
</div>`,
			},
		},
	},
	render: () => <RtlExample />,
};

export default meta;
