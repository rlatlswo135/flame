# S009 — Select: Tab으로 고르고 넘어가기, disabled 옵션, `name`으로 폼 제출, render function에서도 포커스 복귀

## 한 일
- 열린 Select에서 Tab/Shift+Tab을 누르면 가리키던 옵션이 선택되고(Enter와 같은 `onChange` 규칙) 목록이 닫힌 뒤 Trigger의 다음/이전 요소로 포커스가 넘어간다. 가리키는 옵션이 없으면 선택 없이 닫고 넘어간다. 기본·render function·`portal`·`transition` 모두 같다(목록 keydown에서 Trigger로 포커스를 옮기고 기본 동작은 막지 않는다). 기본 분기 `FloatingFocusManager`는 비모달이 됐다.
- `Select.Option disabled`: `aria-disabled="true"`·`data-disabled`가 붙고 방향키·Home/End·타입어헤드·hover가 건너뛰며, 클릭·Enter·Space·Tab으로 선택되지 않고 목록도 닫히지 않는다. 클릭해도 DOM 포커스를 받지 않는다. 첫 옵션이 disabled이고 값이 없으면 첫 enabled 옵션을 가리킨다. 소비자 `onClick` 등은 그대로 호출된다.
- `Select name`: 주면 `children` 뒤에 hidden input 하나를 렌더해 현재 `value`가 감싼 `<form>` 제출에 실린다. 없으면 아무것도 렌더하지 않는다.
- render function children으로 그린 Select도 선택·Escape로 닫히면 포커스가 Trigger로 돌아온다(바깥 버튼 클릭으로 닫히면 그 버튼에 남는다). 마크업은 감싸지 않는다.
- Storybook에 `TabOrder`·`TabOrderFullCustom`·`TabOrderPortal`·`TabOrderTransition`·`DisabledOption`(onChange 호출 기록 표시)·`FormSubmit` 예제를 추가했다.

## 결정과 한계
- Tab 동작 변경과 비모달 전환은 동작 변경이지만 버전은 그대로다. 열린 동안 바깥을 스크린리더에서 가리지 않는다(APG와 같음). 선택된 값의 옵션이 disabled일 때의 열림 포커스는 보장하지 않는다.
- QA가 조건 1~9·11을 브라우저에서 확인했다(제품 결함 0건). 조건 10·12는 브라우저 예제가 없어 브라우저 미확인이고 컴포넌트 테스트로 확인했다(vitest 227 통과: 기존 202 + 신규 25). Tab의 실제 도착 위치는 user-event 한계로 컴포넌트 테스트에서는 확인하지 못하고 QA 브라우저로만 확인했다. 스크린리더 실제 낭독은 미확인.
- 독립 코드 리뷰는 없었다(팀에 reviewer 없음, refactor는 단위 3 자문만). docs·README 문구는 S012에서 다룬다.

## 바뀐 파일
- `packages/ui/core/select/select.tsx`, `packages/ui/core/select/context.ts`, `packages/ui/core/select/select.test.tsx`
- `apps/storybook/stories/ui/select/select.examples.tsx`, `apps/storybook/stories/ui/select/select.stories.tsx`

<!-- c2h:stats {"rounds":2,"max":3,"qa":true,"basis":"reviewed","checks":["qa"],"at":"2026-12-14T09:09:31.741Z","team":{"planner":{"agent":"claude","model":"claude-fable-5-2","effort":"medium"},"executor":{"agent":"claude","model":"claude-opus-5-5","effort":"medium"},"qa":{"agent":"pi","model":"openai/gpt-6.1-terra","effort":"medium"},"refactor":{"agent":"pi","model":"openai/gpt-6.2-sol","effort":"medium"}}} -->

<!-- c2h:sealed 20261214T090931739000Z-881d8fb897d9 -->
