# S014 — Accordion·Funnel·Dialog·Drawer를 부모 상태로 제어할 수 있다

## 한 일
- Accordion: `single`이면 `value: string | null`, 아니면 `string[]`로 열린 항목을 부모가 제어한다(`value`+`onChange`, Item에 키 `value`). 사용자 조작은 요청만 하고 부모가 반영한 값만 보인다.
- Funnel: `value`+`onChange`로 단계를 제어한다. Prev·Next·jump는 범위 안에서만 요청하고, 무효 제어값이면 아무 단계도 그리지 않는다.
- Dialog·Drawer: `open`+`onOpenChange`로 제어한다. Trigger·Closer·Esc·허용된 바깥 클릭은 한 번씩 요청하고, 거절된 닫기는 모달·포커스를 유지한다(Drawer는 퇴장도 하지 않는다). `onOpen`·`onClose`는 실제 전환에만 알리고, Drawer는 퇴장 중 다시 열리면 퇴장을 취소한다. 중첩 모달에서 내부 닫힘이 외부 `onClose`를 부르던 결함도 고쳤다.
- Storybook 네 컴포넌트에 반영/거절·요청값·부모 직접 변경을 확인하는 `Controlled` 예제를 추가했다.

## 결정과 한계
- 키보드로 열기·Closer/바깥 클릭으로 닫기 수락·퇴장 중 화면은 브라우저 미확인. `onCancel.preventDefault()`·중첩 모달·비제어 Esc 시나리오는 Storybook에 필요한 조작부가 없어 단위 테스트로만 확인했다.
- 부모가 `open`을 false→true로 바꾼 직후 지연된 close 이벤트가 닫기를 재요청할 가능성은 미수정·브라우저 미확인이다(리팩터 메모).
- Drawer·Toast 기본 애니메이션·인라인 스타일의 헤드리스 전환은 범위 밖이라 별도 스토리 후보로 planner에 넘겼다.

## 바뀐 파일
- `packages/ui/core/{accordion,funnel,dialog,drawer}/`
- `apps/storybook/stories/ui/{accordion,funnel,dialog,drawer}/`, `apps/storybook/stories/ui/controlled-panel.tsx`

<!-- c2h:stats {"rounds":1,"max":3,"qa":true,"basis":"reviewed","checks":["qa"],"at":"2026-12-17T22:40:07.299Z","team":{"planner":{"agent":"pi","model":"openai/gpt-6.3-astra","effort":"medium"},"executor":{"agent":"claude","model":"claude-opus-5-5","effort":"medium"},"qa":{"agent":"pi","model":"openai/gpt-6.1-terra","effort":"medium"},"refactor":{"agent":"pi","model":"openai/gpt-6.2-sol","effort":"medium"}}} -->

<!-- c2h:sealed 20261217T224007299000Z-12f450d56d7b -->
