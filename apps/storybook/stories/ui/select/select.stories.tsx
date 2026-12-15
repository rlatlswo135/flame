import type { Meta, StoryObj } from "@storybook/react-vite";
import { Select } from "flame-ui";
import {
	ControlledSelect,
	DisabledOptionExample,
	ExternalFormExample,
	FormSubmitExample,
	FullCustomExample,
	TabOrderExample,
	TabOrderFullCustomExample,
	TabOrderPortalExample,
	TabOrderTransitionExample,
	UncontrolledFormExample,
} from "./select.examples";

type Story = StoryObj<typeof meta>;

const meta = {
	title: "ui/Select",
	component: Select,
	parameters: {
		docs: {
			description: {
				component:
					"A select built on `@floating-ui/react` (peer dependency). Controlled with `value`/`onChange`, or uncontrolled with `defaultValue`. Works with forms via `name`/`form`, supports portal rendering, focus management, and transition animations. Use function children on `Select.Options` for full custom rendering. See [Floating UI docs](https://floating-ui.com) for positioning options.",
			},
		},
	},
	argTypes: {
		value: {
			control: false,
			description:
				"Currently selected value (controlled). The interactive demo manages this with `useState`.",
			table: {
				type: { summary: "string" },
			},
		},
		defaultValue: {
			control: false,
			description:
				"Initial value when uncontrolled (omit `value`). Fixed at first mount; a connected form reset restores it. Cannot be combined with `value`.",
			table: {
				type: { summary: "string" },
				defaultValue: { summary: '""' },
			},
		},
		name: {
			control: false,
			description:
				"Submits the current value with the connected `<form>` under this name.",
			table: {
				type: { summary: "string" },
			},
		},
		form: {
			control: false,
			description:
				"Id of the `<form>` to connect to. Takes precedence over a surrounding form; with no matching form, Select joins no form.",
			table: {
				type: { summary: "string" },
			},
		},
		onChange: {
			description: "Callback fired when an option is selected.",
			table: {
				type: { summary: "(value: string) => void" },
			},
		},
		transition: {
			control: "boolean",
			description:
				"Enable transition. Pass `true` for default fade or `UseTransitionStylesProps` for custom. Respects `prefers-reduced-motion`: when the user prefers reduced motion, the transition is skipped and it opens and closes instantly.",
			table: {
				type: { summary: "boolean | UseTransitionStylesProps" },
				defaultValue: { summary: "false" },
			},
		},
		options: {
			description:
				"Forwarded to `useFloating()`. Controls placement, middleware, strategy, etc.",
			table: {
				type: { summary: "UseFloatingOptions" },
			},
		},
		dismiss: {
			description:
				"Options for `useDismiss()` interaction hook. Controls ESC key and outside click behavior.",
			table: {
				type: { summary: "UseDismissProps" },
			},
		},
		role: {
			description: "Options for `useRole()` interaction hook.",
			table: {
				type: { summary: "UseRoleProps" },
			},
		},
	},
	// value/onChange는 ControlledSelect가 useState로 관리한다. meta args는 타입 충족용이며
	// render에서 버려진다(컨트롤은 argTypes에서 control:false 처리).
	args: {
		value: "",
		onChange: () => {},
	},
	render: ({ value, onChange, children, ...props }) => (
		<ControlledSelect {...props} />
	),
} satisfies Meta<typeof Select>;

export const Default: Story = {
	parameters: {
		docs: {
			source: {
				code: `
const [value, setValue] = useState("");

<Select value={value} onChange={setValue}>
  <Select.Trigger>
    <button type="button">{value || "과일을 선택하세요"}</button>
  </Select.Trigger>
  <Select.Options>
    <Select.Option value="apple">사과</Select.Option>
    <Select.Option value="banana">바나나</Select.Option>
    <Select.Option value="cherry">체리</Select.Option>
  </Select.Options>
</Select>`,
			},
		},
	},
};

export const WithTransition: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Enable default fade transition. Pass `UseTransitionStylesProps` to customize duration, initial styles, etc.",
			},
			source: {
				code: `
const [value, setValue] = useState("");

<Select value={value} onChange={setValue} transition>
  <Select.Trigger>
    <button type="button">{value || "과일을 선택하세요"}</button>
  </Select.Trigger>
  <Select.Options>
    <Select.Option value="apple">사과</Select.Option>
    <Select.Option value="banana">바나나</Select.Option>
    <Select.Option value="cherry">체리</Select.Option>
  </Select.Options>
</Select>`,
			},
		},
	},
	args: {
		transition: true,
	},
};

export const FullCustom: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Use function children on `Select.Options` for full control over rendering. Receives `floating` and `interactions` from Floating UI, allowing direct use of custom styles and any Floating UI component.",
			},
			source: {
				code: `
const [value, setValue] = useState("");

<Select value={value} onChange={setValue}>
  <Select.Trigger>
    <button type="button">{value || "과일을 선택하세요"}</button>
  </Select.Trigger>
  <Select.Options>
    {({ floating, interactions }) => (
      <ul
        ref={floating.refs.setFloating}
        style={floating.floatingStyles}
        {...interactions.getFloatingProps()}
      >
        <Select.Option value="apple">사과</Select.Option>
        <Select.Option value="banana">바나나</Select.Option>
        <Select.Option value="cherry">체리</Select.Option>
      </ul>
    )}
  </Select.Options>
</Select>`,
			},
		},
	},
	render: () => <FullCustomExample />,
};

export const TabOrder: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Open the list, move with the arrow keys, then press `Tab` (or `Shift+Tab`): the option you pointed at is selected, the list closes, and focus moves to the button after (or before) the trigger.",
			},
			source: {
				code: `
<button type="button">앞</button>
<Select value={value} onChange={setValue}>
  <Select.Trigger>
    <button type="button">{value || "과일을 선택하세요"}</button>
  </Select.Trigger>
  <Select.Options>
    <Select.Option value="apple">사과</Select.Option>
    <Select.Option value="banana">바나나</Select.Option>
    <Select.Option value="cherry">체리</Select.Option>
  </Select.Options>
</Select>
<button type="button">뒤</button>`,
			},
		},
	},
	render: () => <TabOrderExample />,
};

export const TabOrderFullCustom: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Same `Tab`/`Shift+Tab` behavior with function children. Closing by selecting or `Escape` returns focus to the trigger; clicking another button outside leaves focus on that button.",
			},
			source: {
				code: `
<button type="button">앞</button>
<Select value={value} onChange={setValue}>
  <Select.Trigger>
    <button type="button">{value || "과일을 선택하세요"}</button>
  </Select.Trigger>
  <Select.Options>
    {({ floating, interactions }) => (
      <ul
        ref={floating.refs.setFloating}
        style={floating.floatingStyles}
        {...interactions.getFloatingProps()}
      >
        <Select.Option value="apple">사과</Select.Option>
        <Select.Option value="banana">바나나</Select.Option>
        <Select.Option value="cherry">체리</Select.Option>
      </ul>
    )}
  </Select.Options>
</Select>
<button type="button">뒤</button>`,
			},
		},
	},
	render: () => <TabOrderFullCustomExample />,
};

export const TabOrderPortal: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Same `Tab`/`Shift+Tab` behavior when `Select.Options` is rendered in a portal: focus follows the trigger's position in the page, not the portal's.",
			},
			source: {
				code: `
<button type="button">앞</button>
<Select value={value} onChange={setValue}>
  <Select.Trigger>
    <button type="button">{value || "과일을 선택하세요"}</button>
  </Select.Trigger>
  <Select.Options portal>
    <Select.Option value="apple">사과</Select.Option>
    <Select.Option value="banana">바나나</Select.Option>
    <Select.Option value="cherry">체리</Select.Option>
  </Select.Options>
</Select>
<button type="button">뒤</button>`,
			},
		},
	},
	render: () => <TabOrderPortalExample />,
};

export const TabOrderTransition: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Same `Tab`/`Shift+Tab` behavior while the closing transition is still running.",
			},
			source: {
				code: `
<button type="button">앞</button>
<Select value={value} onChange={setValue} transition>
  <Select.Trigger>
    <button type="button">{value || "과일을 선택하세요"}</button>
  </Select.Trigger>
  <Select.Options>
    <Select.Option value="apple">사과</Select.Option>
    <Select.Option value="banana">바나나</Select.Option>
    <Select.Option value="cherry">체리</Select.Option>
  </Select.Options>
</Select>
<button type="button">뒤</button>`,
			},
		},
	},
	render: () => <TabOrderTransitionExample />,
};

export const DisabledOption: Story = {
	parameters: {
		docs: {
			description: {
				story:
					'`disabled` on `Select.Option` keeps it visible but not selectable: arrow keys, Home/End, typeahead and hover skip it, and clicking it does not select it or close the list. It gets `aria-disabled="true"` and `data-disabled`.',
			},
			source: {
				code: `
<Select value={value} onChange={setValue}>
  <Select.Trigger>
    <button type="button">{value || "과일을 선택하세요"}</button>
  </Select.Trigger>
  <Select.Options>
    <Select.Option value="apple">사과</Select.Option>
    <Select.Option value="banana" disabled>바나나 (품절)</Select.Option>
    <Select.Option value="cherry">체리</Select.Option>
  </Select.Options>
</Select>`,
			},
		},
	},
	render: () => <DisabledOptionExample />,
};

export const FormSubmit: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"With `name`, the current `value` is submitted with the surrounding `<form>` (a hidden input is rendered after the children). Without `name`, nothing is submitted. When controlled, a form reset does not change the value and does not call `onChange`: reset it yourself in the form's `onReset` if needed.",
			},
			source: {
				code: `
<form onSubmit={handleSubmit}>
  <Select name="fruit" value={value} onChange={setValue}>
    <Select.Trigger>
      <button type="button">{value || "과일을 선택하세요"}</button>
    </Select.Trigger>
    <Select.Options>
      <Select.Option value="apple">사과</Select.Option>
      <Select.Option value="banana">바나나</Select.Option>
      <Select.Option value="cherry">체리</Select.Option>
    </Select.Options>
  </Select>
  <button type="submit">제출</button>
  <button type="reset">초기화</button>
</form>`,
			},
		},
	},
	render: () => <FormSubmitExample />,
};

export const UncontrolledForm: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"Without `value`, Select keeps the value itself (`defaultValue`, `''` when omitted). `Select.Value` shows the current value, or the result of its function child. Resetting the connected form restores the default value without calling `onChange`.",
			},
			source: {
				code: `
<form onSubmit={handleSubmit}>
  <Select name="fruit">
    <Select.Trigger>
      <button type="button">
        <Select.Value>{(value) => value || "선택"}</Select.Value>
      </button>
    </Select.Trigger>
    <Select.Options>
      <Select.Option value="apple">사과</Select.Option>
      <Select.Option value="banana">바나나</Select.Option>
      <Select.Option value="cherry">체리</Select.Option>
    </Select.Options>
  </Select>
  <button type="submit">제출</button>
  <button type="reset">초기화</button>
</form>`,
			},
		},
	},
	render: () => <UncontrolledFormExample />,
};

export const ExternalForm: Story = {
	parameters: {
		docs: {
			description: {
				story:
					"`form` connects Select to a `<form>` by id, taking precedence over a surrounding form. If no form has that id, Select joins no form. Its value is submitted with that form, and resetting that form restores `defaultValue`.",
			},
			source: {
				code: `
<Select name="fruit" form="external-fruit-form" defaultValue="banana">
  <Select.Trigger>
    <button type="button">
      <Select.Value />
    </button>
  </Select.Trigger>
  <Select.Options>
    <Select.Option value="apple">사과</Select.Option>
    <Select.Option value="banana">바나나</Select.Option>
    <Select.Option value="cherry">체리</Select.Option>
  </Select.Options>
</Select>
<form id="external-fruit-form" onSubmit={handleSubmit}>
  <button type="submit">제출</button>
  <button type="reset">초기화</button>
</form>`,
			},
		},
	},
	render: () => <ExternalFormExample />,
};

export default meta;
