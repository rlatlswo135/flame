# S001 구현

## 단위

| # | 볼 결정 | 제안 | 버린 대안과 이유 | 상태 | 커밋 |
| --- | --- | --- | --- | --- | --- |
| 1 | Dialog 이름·설명 연결을 어디서 들고 있을지 | `Dialog.Title`(`<h2>`)·`Dialog.Description`(`<p>`)이 `Select.Label`처럼 `useLayoutEffect`로 id를 Root context(`titleId`·`descriptionId` state)에 등록·해제하고, `Content`가 소비자 `aria-label`/`aria-labelledby`/`aria-describedby`가 없을 때만 붙인다 (조건 1–5) | Content가 children을 훑어 Title을 찾기: 컴포넌트로 감싸면 못 찾아서 버림 | 승인 | e8d3188 |
| 2 | Drawer에 같은 규칙 적용 | Dialog와 같은 Title·Description을 Drawer에도 둔다. Trigger/Closer처럼 컴포넌트마다 둔다 (조건 6·7) | 공용 Title 컴포넌트: context가 달라 오히려 배선이 늘어서 버림 | 승인 | a771ba6 |
| 3 | 예제·문서 갱신 | Storybook 예제·source 문자열·`drawer.stories.tsx` subcomponents, docs 데모·`demoCode`·props 표·이름 안내 문구(en/ko), 두 README의 제목/설명 요소를 Title·Description으로 바꾼다(기계적 일괄 수정, 조건 8·9) | 대안 없음(계획 결정) | 제안 | |

- 재계획(2026-12-08): 사용자가 이름 누락 경고를 범위에서 뺌 → 승인 철회 → 재승인. 경고·열림 감지 단위(구 단위 2)는 삭제.

## 구현 판단

- 단위 1: 연결 속성은 `aria-labelledby={labelledBy}`처럼 기본값으로 먼저 두고 소비자 `{...props}`를 뒤에 펼쳐 덮어쓰게 했다. `aria-label`만 준 경우는 `hasOwnName`으로 labelledby를 끈다(계획 "우선순위" 줄).
- 단위 1 TDD: 첫 RED는 컴포넌트 미존재였으므로 연결 없는 Title·Description을 먼저 두고 "이름이 '결제 확인'인 dialog를 찾을 수 없음" RED(4건) 확인 뒤 GREEN.

## 변경 파일

- 단위 1: `packages/ui/core/dialog/{dialog.tsx,context.ts,dialog.test.tsx}`
- 단위 2: `packages/ui/core/drawer/{drawer.tsx,context.ts,drawer.test.tsx}`
- 단위 3: `apps/storybook/stories/ui/dialog/dialog.stories.tsx`, `apps/storybook/stories/ui/drawer/{drawer.stories.tsx,drawer.examples.tsx}`, `apps/docs/src/components/demos/{dialog-demo,drawer-demo}.tsx`, `apps/docs/src/pages/[locale]/docs/components/{dialog,drawer}/index.astro`, `apps/docs/messages/{en,ko}.json`, `README.md`, `packages/ui/README.md`
- 범위 밖(사용자 선택): `biome.json` (`.pi`·`.harness` 제외)

## 검증 결과

| 완료 조건 | 근거 | 결과 |
| --- | --- | --- |
| 1·2·3·4·5 (Dialog) | `dialog.test.tsx` "접근 가능한 이름" 6개 | PASS (RED 4 → GREEN) |
| 6·7 (Drawer·중첩) | `drawer.test.tsx` "접근 가능한 이름" 5개 | PASS (RED 3 → GREEN) |
| 8 (Storybook 브라우저) | QA 담당 | 브라우저 미확인(검토 대상 선택에 따름) |
| 9 (docs·README) | 루트 `pnpm build` 통과, `dist/{en,ko}/docs/components/{dialog,drawer}`에 Title·Description props 표·데모 코드·안내 문구 확인, README 두 곳 `Dialog.Title` | PASS |

- `packages/ui`: vitest 147/147, tsc 기존 TS5097 2건만, biome 기존 info 1건만.
- `apps/storybook`: `pnpm exec tsc --noEmit` 통과(`pnpm build` 뒤).
- 스크린리더 실제 낭독: 미확인(계획대로).

## 리뷰와 반영

- 단위 2 논의: 사용자가 Drawer에서 Title·Description 필요성을 물음 → 제목 없는 drawer는 `Content aria-label`, 보이는 제목이 있을 때만 Title이라는 설명 뒤 유지로 결정.
- 커밋 환경: pre-commit(`pnpm lint`, 저장소 전체 biome)이 하네스 파일 error로 막혀, 사용자 선택으로 `biome.json`에 `.pi`·`.harness` 제외 추가(9c3135c, 스토리 범위 밖 설정).
