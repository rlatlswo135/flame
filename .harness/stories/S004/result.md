# S004 — 토스트를 보거나 조작하는 동안 자동 닫힘이 멈춘다

## 한 일
- 토스트 하나에 마우스를 올리거나 키보드·프로그램 포커스가 토스트 안에 있으면 떠 있는 모든 토스트의 자동 닫힘이 멈추고, 둘 다 끝나면 각자 남은 시간부터 다시 흐른다(WCAG 2.2.1).
- 멈춘 동안 뜬 토스트는 멈춘 채 시작해 재개 뒤 자기 timeout 전체를 센다. 터치는 멈춤으로 치지 않는다.
- 멈춤의 원인이던 토스트가 닫히기 시작하거나 `Toaster`가 언마운트되면 멈춤이 풀린다. 클릭·`Toast.Closer`·`toast.dismiss`는 멈춘 동안에도 바로 닫는다. 공개 API는 그대로다.
- Storybook `ui/Toast`에 `PauseOnHover` 스토리를 더하고, Storybook·문서(en/ko)의 timeout·Closer 설명에 멈춤 동작을 적었다.

## 결정과 한계
- 사용자 결정: 하나에 hover·포커스하면 전부 멈춤, 재개는 남은 시간부터. 멈춤을 끄는 옵션은 두지 않았다.
- 조건 9~11(dismiss 중 멈춤, 터치, Toaster 재마운트)은 자동 테스트로만 확인했다(실기기 터치 미검증).
- 경과 시간을 `Date.now()` 차로 계산해 실행 중 시스템 시각이 바뀌면 남은 시간이 어긋날 수 있다(refactor 참고 사항, 계획 밖이라 반영 안 함).

## 바뀐 파일
- `packages/ui/core/toast/store.tsx`, `toast.tsx`, `toast.test.tsx`
- `apps/storybook/stories/ui/toast/toast.examples.tsx`, `toast.stories.tsx`, `apps/docs/messages/{en,ko}.json`

<!-- c2h:stats {"rounds":1,"max":3,"qa":true,"basis":"reviewed","checks":["qa","refactor"],"at":"2026-12-09T05:16:47.834Z","team":{"planner":{"agent":"claude","model":"claude-fable-5-2","effort":"medium"},"executor":{"agent":"claude","model":"claude-opus-5-5","effort":"medium"},"qa":{"agent":"pi","model":"openai/gpt-6.1-terra","effort":"medium"},"refactor":{"agent":"pi","model":"openai/gpt-6.2-sol","effort":"medium"}}} -->

<!-- c2h:sealed 20261209T051647833000Z-ae7421aa9a8f -->
