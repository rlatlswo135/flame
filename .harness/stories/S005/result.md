# S005 — 토스트는 미리 있는 live region으로 알리고, 모션 줄이기 설정이면 Toast·Accordion·floating이 움직이지 않는다

## 한 일
- `Toaster` 컨테이너가 처음부터 live region이다(`aria-live="polite"` 기본, 소비자가 `aria-live`로 바꿀 수 있음). 토스트는 이 안에 추가돼 글자 내용이 낭독된다.
- `Toast.Root`는 더 이상 `role`·`aria-live`·`aria-labelledby`·`aria-describedby`를 붙이지 않고, `Toast.Title`·`Toast.Description`은 자동 id를 붙이지 않는다(breaking, 버전은 그대로).
- OS의 동작 줄이기(prefers-reduced-motion)를 켜면 Toast 등장·퇴장, Accordion 펼침, `transition`을 켠 Tooltip·Popover·Select가 애니메이션 없이 바로 열리고 닫힌다. 소비자가 준 `animation`·`transition` 설정도 무시한다.
- `prefersReducedMotion()`(이벤트 시점)과 `usePrefersReducedMotion`(렌더 값, SSR 일치)을 둘 다 남기고 쓰는 시점을 주석으로 적었다. docs(en/ko)와 Storybook 설명 5곳을 갱신했다.

## 결정과 한계
- 동작 줄이기에서 floating은 `transition: null`을 돌려 open 값으로 바로 마운트·언마운트한다(`duration: 0` 안은 닫힘이 다음 tick으로 밀려 버림, 사용자 선택). `ToastContext`는 기존 테스트 유지를 위해 'Root 안인지' 확인용으로 남겼다.
- 스크린리더 실제 낭독은 미확인(계획상). 마운트 직후 effect 전 첫 열림에는 애니메이션이 한 번 재생될 수 있다(계획에서 허용).
- QA가 실제 브라우저에서 완료 조건 1~10을 모두 확인했다(지적 0건). 검토 생략(사용자 선택): refactor

## 바뀐 파일
- `packages/ui/core/toast/{toast.tsx, context.ts, toast.test.tsx}`, `packages/ui/core/accordion/*`, `packages/ui/core/popover/popover.test.tsx`
- `packages/ui/hooks/{use-floating-base.ts, use-prefers-reduced-motion.ts}`, `packages/ui/core/utils.ts`
- `apps/docs/messages/{en,ko}.json`, `apps/storybook/stories/ui/{toast,accordion,popover,select,tooltip}/*.stories.tsx`

<!-- c2h:stats {"rounds":1,"max":3,"qa":true,"basis":"reviewed","checks":["qa"],"at":"2026-12-09T07:27:53.112Z","team":{"planner":{"agent":"claude","model":"claude-fable-5-2","effort":"medium"},"executor":{"agent":"claude","model":"claude-opus-5-5","effort":"medium"},"qa":{"agent":"pi","model":"openai/gpt-6.1-terra","effort":"medium"},"refactor":{"agent":"pi","model":"openai/gpt-6.2-sol","effort":"medium"}}} -->

<!-- c2h:sealed 20261209T072753112000Z-afae1ed134c9 -->
