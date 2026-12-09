# S007 — Popover는 기본으로 포커스를 가두지 않고, `modal`을 주면 가둔다

## 한 일
- `Popover.Content`에 `modal?: boolean`(기본 `false`)을 추가했다. 기본은 열리면 포커스를 Content 안(포커스할 요소가 없으면 `section` 자체)으로 옮기되 가두지 않고, 바깥을 `aria-hidden`/`inert`로 가리지 않으며, Tab으로 빠져나가면 닫힌다(breaking, 버전은 그대로).
- `modal`을 주면 이전처럼 포커스를 가두고 바깥을 가린다. ESC로 닫으면 두 모드 모두 트리거로 포커스가 돌아온다. `modal`은 Select에는 생기지 않고, 함수 children에서는 적용되지 않는다.
- Storybook에 `FocusNonModal`·`FocusModal`·`FocusPortal` 예제를 추가했다. docs(en/ko)의 props 표에 `modal`을 넣고, 페이지·데모 문구에서 "포커스 트래핑"을 빼 새 기본값을 설명했다.

## 결정과 한계
- QA가 브라우저에서 완료 조건 1~9(포털 Tab 순서·docs 언어 전환기 포함)를 모두 기대대로 관찰했다(지적 0건). 검증 도구의 복사본 무결성 재확인이 거절돼 최종 판정은 blocked였지만, 사용자가 관찰 결과로 완료를 확인했다. 검토 생략(사용자 선택): refactor
- 스크린리더 실제 낭독은 미확인(계획상). 바깥 클릭으로 닫을 때의 포커스 위치는 Floating UI 기본 동작 그대로이고 보장하지 않는다.

## 바뀐 파일
- `packages/ui/core/popover/{popover.tsx, popover.test.tsx}`
- `apps/storybook/stories/ui/popover/{popover.examples.tsx, popover.stories.tsx}`
- `apps/docs/messages/{en,ko}.json`, `apps/docs/src/pages/[locale]/docs/components/popover/index.astro`

<!-- c2h:stats {"rounds":1,"max":3,"qa":true,"basis":"reviewed","checks":["qa"],"at":"2026-12-09T09:26:23.289Z","team":{"planner":{"agent":"claude","model":"claude-fable-5-2","effort":"medium"},"executor":{"agent":"claude","model":"claude-opus-5-5","effort":"medium"},"qa":{"agent":"pi","model":"openai/gpt-6.1-terra","effort":"medium"},"refactor":{"agent":"pi","model":"openai/gpt-6.2-sol","effort":"medium"}}} -->

<!-- c2h:sealed 20261209T092623288000Z-2dfee6850924 -->
