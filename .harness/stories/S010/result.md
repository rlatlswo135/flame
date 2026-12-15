# S010 — RTL 탭은 화살표 방향대로 움직이고, 부모가 탭 선택을 제어할 수 있다

## 한 일
- Tabs가 제어형(`value`+`onChange`)과 비제어형(`defaultValue`, 호환 별칭 `initialTab`)을 지원한다. 제어형에서는 클릭·방향키가 요청만 통지하고, 부모가 값을 바꿀 때 선택·패널이 바뀐다. 잘못된 prop 조합은 타입으로 거절한다.
- 가로 목록에서 키 입력 순간의 실제 CSS 방향(상속·List 자체 지정)을 읽어 RTL이면 ←가 다음, →가 이전이다. 세로·Home/End·disabled·manual 동작은 그대로다.
- Storybook ui/Tabs에 Controlled(요청 보류 후 반영)와 RTL(상속 RTL·LTR 덮기) 예제와 prop 설명을 추가했다.

## 결정과 한계
- 선택 상태는 S013 공용 `useControllableValue`를 재사용했다. refactor F1(훅 입력의 타입 단언 제거)은 사용자 선택으로 반영하지 않았다.
- 모바일·실기기 브라우저 검증은 실행하지 않았다.

## 바뀐 파일
- `packages/ui/core/tabs/tabs.tsx`, `packages/ui/core/tabs/tabs.test.tsx`
- `apps/storybook/stories/ui/tabs/tabs.stories.tsx`, `apps/storybook/stories/ui/tabs/tabs.examples.tsx`

<!-- c2h:stats {"rounds":1,"max":3,"qa":true,"basis":"reviewed","checks":["qa","refactor"],"at":"2026-12-15T21:38:29.395Z","team":{"planner":{"agent":"pi","model":"openai/gpt-6.3-astra","effort":"medium"},"executor":{"agent":"claude","model":"claude-opus-5-5","effort":"medium"},"qa":{"agent":"pi","model":"openai/gpt-6.1-terra","effort":"medium"},"refactor":{"agent":"pi","model":"openai/gpt-6.2-sol","effort":"medium"}}} -->

<!-- c2h:sealed 20261215T213829395000Z-4dd0e9ee540d -->
