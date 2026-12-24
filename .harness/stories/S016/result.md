# S016 — 동작과 공개 API는 그대로 두고 packages/ui의 반복 판단을 한 곳으로 모았다

## 한 일
- 플로팅: Popover·Tooltip·Select가 콘텐츠 표시 여부를 각자 계산하지 않고 `useFloatingBase`가 돌려주는 `isMounted` 하나만 본다.
- Dialog·Drawer: 이름·설명 연결 규칙과 Title·Description의 ID 등록을 `hooks/use-dialog-labelling.ts` 한 곳에서 가져다 쓴다. Esc·퇴장 취소·`keepMounted`는 각 컴포넌트에 그대로 있다.
- Toast: 추가·퇴장 표시·삭제의 변경 알림을 저장소 안에서 끝낸다. 전체 닫기는 목록을 한 번만 순회하고 한 번만 알리며, 타이머 만료도 같은 닫기 경로를 쓴다.
- Select: 선택 위치 코드는 두고, 재열기와 닫힌 동안 값 변경 때의 포커스 테스트를 채웠다.

## 결정과 한계
- Select는 사용자 선택에 따라 테스트만 보강했다. 바뀐 것이 없는 Toast 닫기 요청(없는 ID·이미 퇴장 중)은 구독자에게 알리지 않는다.
- Tooltip 전환, Toast 일시정지 중 전체 닫기, Select의 닫힌 동안 값 변경 등은 Storybook에 조작부가 없어 컴포넌트 테스트로만 확인했다. Popover 전환 예제의 404 콘솔 오류 1건은 원인 미확인이다(동작 영향 없음).
- 검토 생략(사용자 선택): refactor

## 바뀐 파일
- `packages/ui/hooks/use-floating-base.ts`, `packages/ui/hooks/use-dialog-labelling.ts`
- `packages/ui/core/{popover,tooltip,select,dialog,drawer,toast}/`

<!-- c2h:stats {"rounds":2,"max":3,"qa":true,"basis":"reviewed","checks":["qa"],"at":"2026-12-24T14:26:18.580Z","team":{"planner":{"agent":"agy","model":"gemini-4-neon","effort":"high"},"executor":{"agent":"claude","model":"claude-opus-5-6","effort":"medium"},"qa":{"agent":"claude","model":"claude-sonnet-5-6","effort":"medium"},"refactor":{"agent":"pi","model":"openai/gpt-6.3-astra","effort":"medium"}}} -->

<!-- c2h:sealed 20261224T142618580000Z-1297f7958615 -->
