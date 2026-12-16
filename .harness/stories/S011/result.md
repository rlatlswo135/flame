# S011 — Dialog·Drawer를 닫으면 브라우저가 원래 버튼으로 포커스를 되돌린다

## 한 일
- Dialog·Drawer가 닫힐 때 직접 포커스를 되돌리던 `useReturnFocus` 호출과 컨텍스트 `restoreFocus`를 제거하고, 미사용이 된 `packages/ui/hooks/use-return-focus.ts`를 삭제했다. 복귀는 네이티브 `<dialog>`(showModal) 동작에 맡긴다. (b77240e)
- 공개 API·초기 포커스·닫기 순서·애니메이션은 바꾸지 않았다.

## 결정과 한계
- `tsc --noEmit`은 `configs/index.ts`의 기존 TS5097 2건으로 실패(변경 전과 동일, 이번 범위 밖).
- 다른 브라우저 엔진(Safari·Firefox)의 네이티브 복귀는 검증 범위 밖으로 미확인.
- Chromium에서 Dialog 닫기 버튼·Esc·바깥 클릭, Drawer(right) 닫기 버튼·Esc 모두 원래 버튼으로 복귀해 Enter로 다시 열 수 있었다.

<!-- c2h:stats {"rounds":1,"max":3,"qa":true,"basis":"reviewed","checks":["qa"],"at":"2026-12-16T14:38:53.386Z","team":{"planner":{"agent":"pi","model":"openai/gpt-6.3-astra","effort":"medium"},"executor":{"agent":"claude","model":"claude-opus-5-5","effort":"medium"},"qa":{"agent":"pi","model":"openai/gpt-6.1-terra","effort":"medium"},"refactor":{"agent":"pi","model":"openai/gpt-6.2-sol","effort":"medium"}}} -->

<!-- c2h:sealed 20261216T143853386000Z-cbba064b4647 -->
