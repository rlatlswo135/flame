# S001 — Dialog/Drawer Title·Description으로 접근 가능한 이름 연결

## 계획과 범위

### 사용자 요구와 가치
- 출처: `~/Desktop/flame-ui-remaining-a11y-prompt.md` 1단계.
- 지금은 `<dialog>`에 접근 가능한 이름이 없어 스크린리더가 다이얼로그·드로어를 열어도 무엇인지 알리지 못한다. 소비자가 제목·설명 compound를 넣기만 하면 라이브러리가 `aria-labelledby`·`aria-describedby`를 연결한다. 이름 누락을 런타임 경고로 알리지는 않고 문서에 명시한다(사용자 결정).

### 기존 코드와 제약
- `packages/ui/core/dialog/dialog.tsx`: `Content`(97–138행)가 `<dialog id={ctx.contentId} ref={ctx.dialog} {...props}>`를 렌더한다. `aria-labelledby`·`aria-describedby`는 어디에도 붙지 않는다. `keepMounted=false`(기본)면 닫힌 동안 children을 렌더하지 않는다(135행).
- `packages/ui/core/drawer/drawer.tsx`: `Content`(137–202행)가 같은 구조다. `keepMounted` 기본값은 `true`다(39행). Drawer 안에 Drawer를 중첩하는 예제가 있다(`apps/storybook/stories/ui/drawer/drawer.examples.tsx` 41–72행).
- `packages/ui/core/dialog/context.ts`, `packages/ui/core/drawer/context.ts`: Root가 만든 값을 compound가 `useCtx`로 읽는다.
- 재사용할 패턴 — `packages/ui/core/select/select.tsx`의 `Select.Label`(159–191행): `useResolvedId(idProp)`로 id를 정하고 `useLayoutEffect`에서 context의 `setLabelId(id)`로 등록, 언마운트 때 `null`로 되돌린다. Trigger 쪽은 소비자가 `aria-label`/`aria-labelledby`를 직접 줬으면(`hasOwnName`, 326–333행) 덮어쓰지 않는다(150–155행).
- id는 `packages/ui/hooks/use-resolved-id.ts`를 쓴다(`useId` 직접 호출 금지).
- 테스트: `packages/ui/core/dialog/dialog.test.tsx`는 happy-dom의 네이티브 `showModal`을 그대로 쓴다. `packages/ui/core/drawer/drawer.test.tsx`는 `beforeEach`에서 `showModal`·`close`·`matchMedia`를 모킹한다(vitest + happy-dom + user-event).
- 예제·문서 사용처: `apps/storybook/stories/ui/dialog/dialog.stories.tsx`, `apps/storybook/stories/ui/drawer/drawer.examples.tsx`·`drawer.stories.tsx`, `apps/docs/src/components/demos/dialog-demo.tsx`·`drawer-demo.tsx`, `apps/docs/src/pages/[locale]/docs/components/dialog/index.astro`·`drawer/index.astro`, `apps/docs/messages/en.json`·`ko.json`, `packages/ui/README.md`(41–57행 예제), 루트 `README.md`(32–48행의 같은 Dialog 예제).
- Storybook과 docs는 `flame-ui`의 `dist`를 쓴다(`packages/ui/package.json` exports). 예제 확인 전에 `packages/ui`를 빌드해야 한다.
- 열림 상태: 두 Root 모두 `if (!keepMounted) setIsOpen(true)`다(`dialog.tsx` 43행, `drawer.tsx` 71행). `isOpen`은 `keepMounted=false`일 때 children을 렌더할지 정하는 상태이며, 이 스토리에서 그 동작을 바꾸지 않는다.
- 코드 규칙(출처 문서): 복합 조건은 이름 있는 불리언으로, 핸들러는 return 위로, 소비자 핸들러는 덮어쓰지 않고 함께 실행, 스타일을 줄 수 없는 래퍼 요소를 끼우지 않는다, 버전을 임의로 올리지 않는다.

### 범위 / 제외 범위
- 범위
  - `Dialog.Title`, `Dialog.Description`, `Drawer.Title`, `Drawer.Description` compound 추가.
  - `Dialog.Content`·`Drawer.Content`가 마운트된 Title·Description의 id를 `aria-labelledby`·`aria-describedby`로 연결.
  - docs(en/ko) Dialog·Drawer 페이지에 "Title을 넣거나 `Content`에 `aria-label`을 줘서 이름을 붙여야 한다"는 안내 문구 추가.
  - 같은 변경에 맞춰 Storybook 예제, docs 데모·페이지·문구(en/ko), `packages/ui/README.md`와 루트 `README.md` 갱신.
- 제외
  - Trigger/Closer의 props·ref 병합(S008), `useReturnFocus` 정리(S011), reduced-motion(S006).
  - Title·Description의 render-function children, 요소를 바꾸는 `as`류 prop.
  - `package.json` 버전 변경.
  - 이름 누락 개발 모드 콘솔 경고(사용자 결정으로 제외). `open`·`handleClose`의 `isOpen` 처리와 개발 모드 판별 코드는 건드리지 않는다.

### 계획에서 정한 것
- Title은 `<h2>`, Description은 `<p>`를 렌더하고 각 요소의 네이티브 속성을 그대로 받는다. 이유: 다이얼로그 제목의 일반적인 기본값이고 래퍼 없이 className·style을 줄 수 있다. 다른 요소를 제목으로 쓰려는 소비자는 `Content`에 `aria-labelledby`를 직접 준다.
- Title·Description의 `id`는 소비자가 주면 그 값을, 없으면 자동 생성 값을 쓴다. 이유: `Select.Label`과 같은 규칙.
- 우선순위: `Content`에 소비자가 `aria-label` 또는 `aria-labelledby`를 줬으면 Title이 있어도 `aria-labelledby`를 추가하지 않는다. `aria-describedby`를 줬으면 Description이 있어도 덮어쓰지 않는다. 이유: 출처 문서의 요구이고 `Select`와 같은 규칙.
- 이름 누락은 런타임에서 경고하지 않는다(사용자 결정). 이유: 경고를 내려면 `keepMounted=true`에서도 렌더용 `isOpen`을 켜고 꺼야 해 불필요한 리렌더가 생기고, a11y 미준수를 콘솔 경고로 내보내는 것을 원치 않는다. 대신 docs에 명시한다.
- docs 안내 문구는 각 페이지의 컴포넌트 설명 가까이에 한두 문장으로 둔다(ko 예: "스크린리더가 다이얼로그를 알릴 수 있도록 `Dialog.Title`을 넣거나 `Dialog.Content`에 `aria-label`을 지정하세요."). en은 같은 뜻으로 쓴다. 이유: 문구는 나중에 싸게 바꿀 수 있다.
- Storybook `ui/Dialog` KeepMounted 스토리에는 `Dialog.Title`("Keep mounted")을 추가하고, `dialog.examples.tsx`의 `Count: {count}` 표시는 제목이 아니므로 그대로 둔다.
- 기존 Storybook·docs·README 예제의 제목·설명 요소(`<h1>`, `<h3>`, `<h2>`, `<p>`)는 Title·Description으로 바꾼다. 이유: 예제가 올바른 사용법을 보여 줘야 한다. 렌더되는 예제뿐 아니라 '코드 보기'에 쓰이는 문자열(Storybook `parameters.docs.source.code`, astro 페이지의 `demoCode`)도 함께 바꾸고, 제목이 없는 예제(Nested의 안쪽 drawer 등)에는 Title을 넣는다. `drawer.stories.tsx`의 `subcomponents`에도 Title·Description을 기존 패턴대로 추가한다.
- Breaking change 아님(추가만). 기존 소비자의 동작과 콘솔 출력은 바뀌지 않는다.

### 의존 스토리 / 남은 결정
- 의존 스토리: 없음
- 남은 결정: 없음

### 완료 조건
1. Given `Dialog.Content` 안에 `<Dialog.Title>결제 확인</Dialog.Title>`이 있을 때 When Trigger를 눌러 열면 Then `<dialog>`의 `aria-labelledby`가 그 제목 요소의 id와 같고, 접근 가능한 이름이 "결제 확인"인 dialog로 조회된다.
2. Given `Dialog.Content` 안에 `Dialog.Description`이 있을 때 When 열면 Then `<dialog>`의 `aria-describedby`가 그 설명 요소의 id와 같다.
3. Given `Dialog.Title`에 `id="my-title"`을 줬을 때 When 열면 Then 제목 요소의 id와 `<dialog>`의 `aria-labelledby`가 모두 `my-title`이다.
4. Given `Dialog.Content`에 `aria-label="직접 지정"`을 주고 안에 `Dialog.Title`도 있을 때 When 열면 Then `aria-label`은 그대로이고 `aria-labelledby`는 붙지 않는다. `aria-labelledby`를 직접 준 경우에는 그 값이 유지된다. `aria-describedby`를 직접 준 경우에는 Description이 있어도 그 값이 유지된다.
5. Given 열린 다이얼로그에서 Title이 조건부 렌더링으로 사라지면 Then `<dialog>`에서 `aria-labelledby`가 없어진다.
6. Given 바깥 Drawer와 그 안에 중첩된 Drawer가 각자 `Drawer.Title`을 가질 때 When 둘 다 열면 Then 각 `<dialog>`의 `aria-labelledby`가 자기 Title의 id를 가리킨다.
7. `Drawer`·`Drawer.Title`·`Drawer.Description`에서도 1(이름 연결)·2(설명 연결)·4(소비자 우선)가 같게 성립한다. 3·5는 같은 규칙이며 Dialog에서 확인한다.
8. Given Storybook `ui/Dialog`의 Default 스토리일 때 When "open dialog"를 누르면 Then 브라우저 접근성 트리에 이름이 "This is a dialog"인 dialog가 보이고, 여는 동안 콘솔에 오류(예외)가 없다. `ui/Drawer`의 Default 스토리에서 "open drawer"를 누르면 이름이 "Drawer"인 dialog가 보이고 콘솔 오류가 없다. (두 문구는 지금 스토리의 제목 문구이며 Title로 바꿀 때 그대로 둔다.)
9. Given `apps/docs`의 Dialog·Drawer 문서 페이지일 때 Then `Title`·`Description`의 props 표가 en·ko 모두에 있고 데모가 Title·Description을 쓴다. `packages/ui/README.md`와 루트 `README.md`의 Dialog 예제도 `Dialog.Title`을 쓴다. Dialog·Drawer 문서 페이지에 이름을 붙여야 한다는 안내 문구(Title 또는 `aria-label`)가 en·ko 모두에 보인다.

### 검증 계획

| 시나리오 | 사전 상태·데이터 | 행동 순서 | 관찰 가능한 기대 결과 | 실패·경계·복구 갈래 | 수준·담당·명령/절차 |
| --- | --- | --- | --- | --- | --- |
| 제목으로 이름이 붙는다 | Title·Description을 가진 Dialog / Drawer | Trigger 클릭 | 완료 조건 1·2·3 | Title 조건부 제거(5), 중첩 Drawer(6) | executor · 컴포넌트 테스트 · `packages/ui`에서 `pnpm exec vitest run` |
| 소비자가 준 이름을 지킨다 | Content에 `aria-label` / `aria-labelledby` / `aria-describedby` 직접 지정 + Title·Description | Trigger 클릭 | 완료 조건 4 | 세 속성 각각 | executor · 컴포넌트 테스트 · 같은 명령 |
| 실제 브라우저에서 이름이 읽힌다 | Storybook 실행 | `ui/Dialog` Default, `ui/Drawer` Default 열기 | 완료 조건 8 | 여는 동안 콘솔 오류 유무 | QA 브라우저 · 접근성 트리와 콘솔 확인 |
| 문서 반영 | docs 빌드 | Dialog·Drawer 문서 페이지 열람 | 완료 조건 9 | en·ko 둘 다(props 표, 안내 문구) | executor · 루트에서 `pnpm build`(`@ui build` 뒤 `@docs build`, 예전 dist로 빌드되지 않게) 통과 + 페이지 내용 확인 |

- executor: 기존 테스트 패턴을 따른다. Dialog는 `dialog.test.tsx`의 `renderDialog`와 happy-dom 네이티브 `showModal`, Drawer는 `drawer.test.tsx`의 `beforeEach` 모킹을 그대로 쓴다. 새 테스트는 대상 로직을 잠깐 깨서 실제로 실패하는지 확인한다. 선택적 TDD 첫 RED: "Title이 있으면 dialog가 그 이름으로 조회된다" — 연결 전이라 이름 없는 dialog로 실패해야 한다.
- 공통 검증 명령(`packages/ui`): `pnpm exec vitest run`(기존 136개 통과 유지), `pnpm exec biome check core hooks`(`tabs.tsx` info 1건은 기존), `pnpm exec tsc --noEmit`(`configs/index.ts` TS5097 2건은 기존). 예제를 고친 뒤 `pnpm build` 후 `apps/storybook`에서 `pnpm exec tsc --noEmit`.
- 추가 unit/컴포넌트 테스트가 필요한 이유·대상: 라이브러리의 공개 동작(ARIA 연결·우선순위)이 제품 그 자체이고 happy-dom으로 확인 가능하다.
- QA 담당: 사용자가 검토 대상으로 QA를 고르면 완료 조건 8을 실제 브라우저에서 검증한다(중첩은 조건 6의 컴포넌트 테스트가 맡는다). 미선택 시 `브라우저 미확인`.
- 환경·데이터·mock: 대상 유형 `web`. 기동: 루트에서 `pnpm @ui build` 후 `pnpm @storybook dev`. 주소 http://localhost:6006 (`?path=/story/ui-dialog--default`, `?path=/story/ui-drawer--default`). 시드 데이터 없음.
- 사람 확인 필수 항목과 이유: 없음. 실제 스크린리더(VoiceOver 등) 낭독은 이 스토리에서 확인하지 않으며 결과에 미확인으로 남긴다.
- 학습: 불필요
