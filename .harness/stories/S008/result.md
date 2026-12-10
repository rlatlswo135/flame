# S008 — Trigger 계열 자식에 준 핸들러와 ref가 라이브러리 동작과 함께 살아남는다

## 한 일
- Dialog·Drawer `Trigger`/`Closer`, Accordion `Trigger`, Funnel `Next`/`Prev`, Toast `Closer`의 자식에 준 `on*` 핸들러가 덮어쓰이지 않고 라이브러리 핸들러와 함께 실행된다(`cloneSingleElement`에서 자식 → 라이브러리 순으로 합성). `aria-disabled`인 `Funnel.Next`에서도 자식 `onClick`은 실행된다.
- Popover·Tooltip·Select `Trigger`의 자식에 준 `on*` 핸들러와 `ref`가 살아남는다(`use-floating-base.ts`의 `useFloatingTriggerProps`: 함수형 `on*`만 Floating UI 합성에 넘기고 `ref`는 `useMergeRefs`로 위치 기준 ref와 병합). 핸들러가 아닌 props는 지금처럼 라이브러리 값이 이긴다.
- Storybook의 Dialog·Popover에 `ChildHandlerAndRef` 예제를 추가했다.

## 결정과 한계
- 핸들러 실행 순서는 계열마다 다르다: `cloneSingleElement` 계열은 자식 먼저, floating 계열은 라이브러리 먼저. `preventDefault()`로 라이브러리 동작을 취소하는 규약은 넣지 않았다. 무시되던 자식 `onClick`이 실행되기 시작하는 동작 변경이지만 버전은 그대로다.
- 조건 1·5·9·10은 QA가 브라우저에서 확인했다(지적 0건). 조건 2·3·4·6·7은 브라우저 미확인이고(예제에 해당 조합이 없음) 컴포넌트 테스트로만 확인했다(vitest 202 통과: 기존 188 + 신규 14).
- 독립 코드 리뷰는 없었다(팀에 reviewer 없음). docs·README 문구 반영은 S012에서 다룬다.

## 바뀐 파일
- `packages/ui/core/utils.ts`, `packages/ui/hooks/use-floating-base.ts`
- `packages/ui/core/{popover,tooltip,select}/*.tsx`와 `packages/ui/core/{dialog,drawer,accordion,funnel,toast,popover,tooltip,select}/*.test.tsx`
- `apps/storybook/stories/ui/{dialog,popover}/*.{examples,stories}.tsx`

<!-- c2h:stats {"rounds":1,"max":3,"qa":true,"basis":"reviewed","checks":["qa"],"at":"2026-12-10T06:15:33.223Z","team":{"planner":{"agent":"claude","model":"claude-fable-5-2","effort":"medium"},"executor":{"agent":"claude","model":"claude-opus-5-5","effort":"medium"},"qa":{"agent":"pi","model":"openai/gpt-6.1-terra","effort":"medium"},"refactor":{"agent":"pi","model":"openai/gpt-6.2-sol","effort":"medium"}}} -->

<!-- c2h:sealed 20261210T061533222000Z-1b3167930d0e -->
