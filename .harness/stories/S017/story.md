# S017 — Drawer·Toast 애니메이션·스타일을 헤드리스로 전환

## 계획과 범위

승인 전에는 이 문서를 보강할 수 있다. **승인 후에는 전체 파일을 동결한다.**
상태·완료 체크·승인 근거를 나중에 이 파일에 덧붙이지 않는다. 범위 변경은 기존 승인의 재사용이 아니다.

### 한눈에
- 바뀌는 점: `Drawer`와 `Toast`(`Toaster`)가 기본 슬라이드/페이드 애니메이션과 레이아웃 인라인 스타일을 주입하지 않고, `data-state`(`open`/`closed`)와 `data-placement`만 노출한다. 소비자가 CSS 퇴장 애니메이션을 붙이면 끝난 뒤 닫히고, CSS가 없으면 바로 닫힌다.
- 작업 흐름:
  1. `Drawer`·`Toaster`에서 `animation` prop(`ToastAnimation` 포함)·기본 keyframe·인라인 스타일(및 `Toaster`의 레이아웃용 중간 `<div>`)을 제거하고 `data-state`/`data-placement`와 CSS 퇴장 대기·취소 로직을 구현한다.
  2. `packages/ui` 단위 테스트를 CSS 퇴장·즉시 닫힘·퇴장 중 재열림·`prefers-reduced-motion` 기준으로 갱신한다.
  3. Storybook과 `apps/docs`의 Drawer·Toast 데모에 소비자 CSS 예제를 적용하고 문서(ko/en API 표·코드 스니펫·설명)를 맞춘 뒤 빌드·브라우저로 확인한다.
- 내가 정할 것: 없음

### 사용자 요구와 가치
- 요청 원문:
  - 후보 메모([candidates/S017.md](../candidates/S017.md), 출처: S014 진행 중 executor에서 전달된 사용자 결정 `20261217T222138440000Z-144c87a3cd2d`): “기본 keyframe·인라인 스타일 제거”, “`data-state` (`open`/`closed`) 노출”, “소비자 CSS 퇴장 애니메이션이 끝날 때까지 `dialog.close()`를 미루는 방식 유지”, “S014 단위 4의 퇴장 중 재열림 취소 로직(`e705ca3`) 재사용 가능”, “공개 API(`animation` prop) 변경이 있어 문서(`apps/docs` drawer·toast)와 Storybook 예제 영향 있음 (`S012` 문서 정리 순서 검토 여지)”
  - 이번 대화 사용자 결정:
    1. “S016 먼저 계획 (Drawer·Toast 헤드리스 전환 후 S012 문서 정리)” → 후속 정정: “원격 c2h-pause/S016에 다른 스토리가 이미 있어. 지금 계획 중인 헤드리스 전환을 S017로 바꿔줘.”
    2. “완전 제거 — data-state 기반 CSS 방식으로 단일화 (breaking)”
    3. “Toaster도 인라인 스타일 전면 제거하고 data-placement 노출”
    4. “Storybook 예제 + apps/docs 데모·문서(drawer/toast)까지 S016에 포함” (스토리 번호 `S017`로 적용)
- 사용자 목표: `flame-ui`는 스타일 없는(headless) 컴포넌트 라이브러리지만 `Drawer`와 `Toast`만 기본 WAAPI 애니메이션과 위치·크기 인라인 스타일을 강제 주입해 소비자 CSS와 충돌하고 일관성이 깨진다. 두 컴포넌트의 스타일·애니메이션 제어권을 소비자의 CSS로 넘기되, 네이티브 `<dialog>` top layer와 명령형 `toast()`에서 소비자가 퇴장 애니메이션을 자연스럽게 구현할 수 있도록 `data-state` 전환과 퇴장 완료 대기·재열림 취소 동작만 라이브러리가 책임진다.

### 기존 코드와 제약
- `packages/ui/core/drawer/drawer.tsx`:
  - `DrawerProps`에 `animation?: DrawerAnimation | false`가 있고, 미지정 시 `getDefaultAnimation(placement)`(250ms 슬라이드 WAAPI)을 실행한다.
  - `Drawer.Content`의 `<dialog>`에 `data-placement={ctx.placement}`가 이미 있으나, `style={{ maxHeight: "100%", maxWidth: "100%", ...placementStyle[ctx.placement], ...style }}`로 `width`/`height`/`margin*` 인라인 스타일을 주입한다.
  - `exiting` ref와 `cancelExit()`로 제어형 퇴장 중 `open: false -> true` 전환 시 퇴장을 취소하고 `onOpen`/`onClose`를 추가 호출하지 않는 동작(S014, `e705ca3`)이 구현돼 있다.
  - `prefersReducedMotion()`(`packages/ui/core/utils.ts`)이 참이면 애니메이션 없이 바로 닫는다.
- `packages/ui/core/drawer/context.ts`, `packages/ui/core/drawer/drawer.test.tsx`:
  - `drawer.test.tsx`는 `beforeEach`에서 `prefers-reduced-motion: reduce`를 `true`로 고정하고, 퇴장 테스트에서 `HTMLDialogElement.prototype.animate`/`getAnimations`를 스텁한다.
- `packages/ui/core/toast/toast.tsx`, `packages/ui/core/toast/store.tsx`, `packages/ui/core/index.ts`:
  - `ToasterProps`에 `animation?: ToastAnimation | false`가 있고, `packages/ui/core/index.ts`가 `ToastAnimation` 타입을 공개 export한다.
  - 미지정 시 `getDefaultAnimation(placement)`(250ms translateY+opacity WAAPI)을 실행한다.
  - `Toaster`는 `<section data-toast-container>`에 `style={{ inset: 0, position: "fixed", pointerEvents: "none" }}`를, 내부 레이아웃용 중간 `<div>`에 `style={{ gap: 8, display: "flex", position: "absolute", flexDirection: "column", ...style, ...placementStyle[placement] }}`를, `ToastItem` 래퍼 `<div>`에 `style={{ pointerEvents: "auto" }}`를 주입하며 `data-placement`·`data-state`는 노출하지 않는다.
  - `toastStore`는 항목 상태를 `"active" | "exiting"`으로 관리하고, `toast.dismiss`·타임아웃·클릭 시 `markExiting` 뒤 퇴장 완료 시 `remove(id)`를 호출한다. S004(hover/focus 일시정지)·S005(미리 마운트된 `aria-live="polite"` 컨테이너, `Toast`는 `role`/`aria-live` 미부착, `prefers-reduced-motion` 시 즉시 닫힘) 동작을 유지해야 한다.
- `packages/ui/core/toast/toast.test.tsx`:
  - `renderToaster`가 `<Toaster animation={false} />`를 넘기고, 순서 테스트가 `[data-toast-container]`의 `firstElementChild?.children`을 참조하며, 퇴장·동작 줄이기 테스트가 `Element.prototype.animate`를 스텁한다.
- `packages/ui/core/dialog/dialog.tsx`:
  - 애니메이션·인라인 스타일이 없으며, 이번 스토리 변경 대상이 아니다.
- `apps/storybook/stories/ui/drawer/{drawer.examples.tsx,drawer.stories.tsx}`, `apps/storybook/stories/ui/toast/{toast.examples.tsx,toast.stories.tsx}`:
  - Drawer 예제 전체(`Default`, `Placement`, `CustomControls`, `WithForm`, `Nested`, `Controlled`)가 `Drawer.Content`의 기존 인라인 도킹 스타일(`baseContentStyle`, `PLACEMENT_SIZE`)을 전제하고, `ControlledExample`은 250ms 기본 퇴장 중 100ms 시점 재열림을 시연한다.
  - Storybook 설명에 WAAPI·`animation` prop 안내가 남아 있다.
- `apps/docs/src/layouts/Layout.astro`, `apps/docs/src/components/demos/{drawer-demo.tsx,toast-demo.tsx}`, `apps/docs/src/styles/globals.css`, `apps/docs/src/pages/[locale]/docs/components/{drawer,toast}/index.astro`, `apps/docs/messages/{ko,en}.json`:
  - `Layout.astro`의 `<Toaster client:load placement="bottom-right" className="flex flex-col gap-2 p-4" />`와 `drawer-demo.tsx`가 기존 인라인 스타일을 전제한다.
  - `drawer/index.astro`, `toast/index.astro`, `messages/{ko,en}.json`에 `animation` prop과 기존 내장 스타일·애니메이션 전제 설명(`placement`, `dismissId` 등) 및 `demoCode`가 들어 있다.
- 참고 제약(`.harness/lessons.md`): `pnpm @storybook exec tsc -b`는 스토리 옆에 `.js`/`.js.map`/tsbuildinfo를 남기므로 실행 시 산출물을 정리해야 한다.

### 범위 / 제외 범위
- 범위:
  - `packages/ui` — `Drawer`:
    - `animation` prop, `DrawerAnimation` 타입, `getDefaultAnimation` 제거.
    - `Drawer.Content`(`<dialog>`)의 모든 주입 인라인 스타일(`maxHeight`, `maxWidth`, `placementStyle`) 제거. 소비자 `style`·`className` 등 props만 그대로 전달.
    - `Drawer.Content`(`<dialog>`)에 `data-state="open" | "closed"` 노출(`data-placement` 유지).
    - 닫힐 때 먼저 `data-state="closed"`로 전환한 뒤, `<dialog>` 자체에 실행 중인 소비자 CSS 퇴장 애니메이션/트랜지션이 있으면 모두 끝난 뒤 `dialog.close()`를 호출하고, 없거나 `getAnimations` 미지원 환경이거나 `prefers-reduced-motion: reduce`이면 즉시 `dialog.close()` 호출.
    - 퇴장 중 다시 열리면(제어형 `open: false -> true` 및 비제어형 재열림) `data-state="open"`으로 되돌리고 대기 중이던 `dialog.close()`를 취소해 모달을 유지하며 추가 `onOpen`/`onClose`를 발생시키지 않음.
    - 비제어형에서 브라우저 강제 닫기(취소 불가 `cancel` 등)로 `close` 이벤트가 직접 발생하면 `data-state="closed"`로 동기화하고 대기 중인 퇴장 콜백을 무효화함.
    - 기존 S001(Title/Description 라벨링)·S008(Trigger 핸들러/ref 합성)·S014(제어형 open/onOpenChange, 닫기 거절 시 퇴장 미시작, 중첩 모달 독립, 제어형 브라우저 강제 닫기 복구, `keepMounted={false}` 시 퇴장 완료 후 자식 언마운트) 동작 유지.
  - `packages/ui` — `Toast` / `Toaster`:
    - `Toaster`의 `animation` prop, `getDefaultAnimation`, `ToastAnimation` 타입 및 `packages/ui/core/index.ts`의 `ToastAnimation` export 제거.
    - `Toaster`의 기존 레이아웃용 중간 `<div>`와 모든 주입 인라인 스타일(`inset`, `position`, `pointerEvents`, `gap`, `display`, `flexDirection`, `placementStyle`) 제거. 소비자가 넘긴 `style`/`className`/속성을 `<section data-toast-container>`에 그대로 전달하고, 각 토스트 항목 래퍼 `<div>`를 `<section data-toast-container>`의 직계 자식으로 렌더링.
    - `<section data-toast-container>`에 `data-placement={placement}` 노출(기본 `"bottom-left"`).
    - 각 토스트 항목 래퍼 `<div>`에 `data-state="open" | "closed"` 노출(`status === "active"`면 `"open"`, `"exiting"`이면 `"closed"`).
    - 퇴장 시(`timeout`, 클릭, `Toast.Closer`, `toast.dismiss`) `data-state="closed"`로 전환한 뒤, 해당 토스트 항목 래퍼 자체에 실행 중인 소비자 CSS 퇴장 애니메이션/트랜지션이 있으면 완료 후 `toastStore.remove(id)` 호출(애니메이션이 취소·실패로 끝나도 제거). 없거나 `getAnimations` 미지원 환경이거나 `prefers-reduced-motion: reduce`이면 즉시 제거.
    - 기존 S003(`toast.dismiss`, `Toast.Closer`)·S004(hover/focus 일시정지·재개)·S005(미리 마운트된 live region, `Toast`에 `role`/`aria-live` 미부착, 동작 줄이기 즉시 닫힘) 동작 유지.
  - `packages/ui` 테스트: `drawer.test.tsx`, `toast.test.tsx`를 새 헤드리스 API·직계 자식 DOM·CSS 퇴장 대기·즉시 닫힘(`prefers-reduced-motion` 꺼짐/켜짐 분리)·재열림 취소·비정상 종료·`data-state`/`data-placement`/인라인 스타일 미주입 기준으로 갱신.
  - `apps/storybook`: Drawer 전체 스토리(`Default`, `Placement`, `CustomControls`, `WithForm`, `Nested`, `Controlled`)와 Toast 전체 스토리에 소비자 CSS(배치 + `data-state` 등장/퇴장 애니메이션 + `prefers-reduced-motion`)를 추가해 정상 표시·동작하게 하고 스토리 설명을 새 API로 갱신.
  - `apps/docs`: `Layout.astro`, `drawer-demo.tsx`, `toast-demo.tsx`, `globals.css`(또는 데모 CSS), `drawer/index.astro`, `toast/index.astro`, `messages/{ko,en}.json`에서 `animation` prop을 제거하고 `data-placement`·`data-state` 기반 헤드리스 사용법(복사 가능한 `demoCode` 스니펫·`<dialog>` UA 스타일 해제 안내·`placement`/`dismissId` 등 관련 설명 문구 포함)과 동작하는 데모 스타일을 반영.
- 제외 범위:
  - `Dialog`, `Accordion`, `Popover`, `Tooltip`, `Select`, `Tabs`, `Funnel` 등 다른 컴포넌트의 스타일·애니메이션·API 변경.
  - `packages/ui/package.json` 버전 번호 변경 및 npm 배포.
  - S012에 속한 다른 컴포넌트 문서 정리(`Accordion` triggerProps/heading, `Select.Label`, `Funnel` 스텝 포커스 안내, S001~S014 전체 API 반영 점검).
  - S015의 Playwright 크로스브라우저 검증 환경 구축.

### 계획에서 정한 것
- `Toaster`의 기존 레이아웃용 중간 `<div>`를 제거하고 각 토스트 항목 래퍼 `<div>`(`data-state`)를 `<section data-toast-container>`의 직계 자식으로 렌더링한다. 이유: `<Toaster className="flex flex-col gap-2" />`나 `[data-toast-container] > [data-state="closed"]` 같은 소비자 CSS가 중간 래퍼에 막히지 않고 바로 동작해야 한다.
- `Toast`의 `data-state`는 각 토스트 항목 래퍼 `<div>` 한 곳에만 붙이고, `Drawer`(`<dialog>`)와 `Toast`(항목 래퍼 `<div>`) 모두 해당 요소 자체의 애니메이션/트랜지션만 관찰한다(자식 `subtree` 제외). 이유: `<Toast>` 중복 매칭을 막고 내부 로딩 스피너 같은 자식 무한 애니메이션 때문에 닫히지 않는 문제를 방지한다.
- `Element.prototype.getAnimations`가 없는 환경(`happy-dom` 등)에서는 실행 중인 퇴장 애니메이션이 없는 것으로 간주해 즉시 닫힘/제거하고, `Toast` 퇴장 애니메이션 `finished`가 취소·실패로 거부돼도 `toastStore.remove(id)`로 정리한다. 이유: 비브라우저 테스트 환경 크래시와 유령 토스트 잔류를 막는다.
- `prefers-reduced-motion: reduce`가 켜져 있으면 소비자가 CSS에 `@media (prefers-reduced-motion: reduce)`를 빠뜨렸더라도 라이브러리가 퇴장 애니메이션을 기다리지 않고 즉시 `dialog.close()` / `toastStore.remove(id)`를 호출한다. 이유: S005의 동작 줄이기 보장 유지.
- `placement` prop 기본값은 기존과 동일(`Drawer`: `"right"`, `Toaster`: `"bottom-left"`)하며, 스타일 주입 없이 `data-placement` 속성으로만 노출한다. 이유: 소비자가 `[data-placement="..."]` 선택자로 기존 방향 개념을 그대로 스타일링할 수 있게 한다.
- `Drawer.Content` 닫힌 초기 상태의 `data-state`는 `"closed"`다. 이유: `"open" | "closed"` 두 값으로 일관되게 유지해 CSS 선택자 작성을 단순화한다.
- `Drawer`는 재열림·강제 닫기가 아닌 이유로 퇴장 애니메이션이 취소·실패돼도 `dialog.close()`로 정상 종료한다(재열림 시에만 닫기를 취소). 모드와 무관하게 네이티브 `close` 이벤트 시 대기 중인 퇴장 콜백을 무효화하고, 제어형 강제 닫기 거절(열림 유지) 시 `data-state="open"`을 유지하며 그 외 닫힘 완료 시 `data-state="closed"`로 동기화한다. 이유: CSS 퇴장 취소 시 top layer 고착과 강제 닫기 직후 재열림 오작동을 막는다.
- 비제어형 `Drawer`에서 이미 열려 있고 퇴장 중이 아닐 때의 `open()`, 이미 닫혀 있거나 퇴장 중일 때의 `close()`는 추가 `showModal()`/`onOpen`/중복 퇴장 없이 무시(no-op)한다. 이유: 열린 `<dialog>`의 `InvalidStateError`와 중복 콜백을 방지한다.
- `apps/docs` API 표에서는 `Drawer.Content`(`contentProps`)와 `Toaster`(`toasterProps`) 설명에 `data-state`·`data-placement`(및 직계 자식 `[data-state]` 래퍼) 안내를 반영하고, 기존 `drawer/index.astro`의 `"onClick"` 타입 오기는 S017 변경 범위가 아니므로 `S012` 전체 API 점검으로 둔다.
- `Drawer`·`Toaster`의 `animation` prop 제거는 breaking 변경이지만 S005와 동일하게 패키지 버전은 올리지 않고 문서·예제에서 새 방식을 안내한다.

### 의존 스토리 / 남은 결정
- 의존 스토리: `S014` (완료)
- 남은 결정: 없음

### 완료 조건
1. **Drawer 헤드리스 마크업 및 즉시 닫힘**:
   - Given `prefers-reduced-motion`이 꺼져 있고 소비자 CSS 애니메이션이 없는 `Drawer`가 렌더링돼 있을 때
   - When 열기 전·열림(`Trigger` 클릭 또는 제어형 `open=true`)·닫힘(`Closer`/Esc/`closeOutside` 또는 제어형 `open=false`)을 거치면
   - Then `Drawer.Content`(`<dialog>`)에 라이브러리가 주입한 인라인 `style`(`width`, `height`, `margin*`, `maxWidth`, `maxHeight`)이 없고, `data-placement`가 설정된 방향을 표시하며, `data-state`는 닫힘 시 `"closed"`·열림 시 `"open"`이고, 닫힘 요청 시 퇴장 대기 없이 즉시 `dialog.close()`되어 `open` 속성이 제거되고 `onClose`가 한 번 호출된다. 비제어형에서 이미 열려 있고 퇴장 중이 아닐 때의 `open()`과 이미 닫혀 있을 때의 `close()`는 추가 `showModal()`·`onOpen`·`onClose` 없이 무시된다.
2. **Drawer 소비자 CSS 퇴장 대기 및 재열림 취소**:
   - Given `Drawer.Content`에 `[data-state="closed"]` 소비자 CSS 퇴장 애니메이션(또는 트랜지션)이 적용돼 있고 `prefers-reduced-motion`이 꺼져 있을 때
   - When 열려 있는 Drawer를 닫으면
   - Then 즉시 `data-state="closed"`로 바뀌되 `<dialog>` 자체의 퇴장 애니메이션이 끝날 때까지 `<dialog>`는 열린 상태(`open` 속성 유지, `keepMounted={false}`여도 자식 유지)와 `onClose` 미호출 상태를 유지하다가, 애니메이션 종료(또는 재열림·강제 닫기가 아닌 외부 취소·실패) 직후 `dialog.close()`와 `onClose` 1회 호출(및 `keepMounted={false}` 시 자식 언마운트)이 일어난다. 퇴장 중 중복 `close()`는 중복 퇴장을 시작하지 않는다.
   - And When 퇴장 애니메이션이 끝나기 전에 제어형 `open`이 `true`로 되돌아가거나(또는 비제어형에서 다시 열면)
   - Then `data-state="open"`으로 복귀하고 대기 중이던 닫기가 취소되어 퇴장 시간이 지나도 `<dialog>`가 닫히지 않으며 추가 `onOpen`·`onClose`가 호출되지 않는다.
   - And When 제어형에서 닫기 요청을 부모가 거절하면(`open`이 `true` 유지)
   - Then `data-state`는 `"open"`을 유지하고 퇴장 애니메이션이 시작되지 않으며 모달과 내부 포커스가 유지된다.
   - And When 제어형·비제어형과 무관하게 브라우저 강제 닫기로 `close` 이벤트가 직접 발생하면
   - Then 대기 중인 퇴장 콜백은 무효화되어 직후 재열림된 모달을 닫지 않으며, 제어형에서 부모가 닫기를 거절해 열림을 유지할 때는 `data-state="open"`을 유지하고, 그 외 닫힘 완료 시에는 `data-state="closed"`로 동기화된다.
3. **Toaster 헤드리스 마크업 및 즉시 제거**:
   - Given `prefers-reduced-motion`이 꺼져 있고 소비자 CSS 애니메이션이 없는 `<Toaster placement="top-right" className="custom" style={{ zIndex: 50 }} />`가 마운트돼 있을 때
   - When `toast(<div>알림</div>)`으로 토스트를 띄운 뒤 클릭·`Toast.Closer`·`toast.dismiss`·타임아웃으로 닫으면
   - Then `<section data-toast-container>`는 `data-placement="top-right"`와 소비자 `className`/`style`만 가지며 라이브러리 주입 인라인 스타일(`fixed`, `inset`, `pointerEvents`, `gap`, `10px` 등)과 레이아웃용 중간 `<div>`가 없고, 각 토스트 항목 래퍼 `<div>`가 `<section>`의 직계 자식으로 주입 인라인 스타일 없이 렌더링되며, 활성 중 `data-state="open"`이었다가 닫힘 시 대기 없이 즉시 DOM에서 제거된다.
4. **Toaster 소비자 CSS 퇴장 대기 및 기존 동작 보존**:
   - Given 토스트 항목 래퍼에 `[data-state="closed"]` 소비자 CSS 퇴장 애니메이션(또는 트랜지션)이 적용돼 있고 `prefers-reduced-motion`이 꺼져 있을 때
   - When 토스트를 닫으면(클릭·`Toast.Closer`·`toast.dismiss(id)`·`toast.dismiss()`·타임아웃)
   - Then 항목의 `data-state`가 `"closed"`로 바뀌어 애니메이션 종료(또는 취소·실패) 전까지 DOM에 남아 있다가 종료 직후 제거되며, 퇴장 중 중복 닫기·새 토스트 추가가 겹쳐도 퇴장 처리가 중복되지 않고, 여러 토스트를 함께 닫을 때는 각 항목이 자기 애니메이션 종료 시점에 개별 제거된다.
   - And hover/포커스 자동 닫힘 일시정지·재개(퇴장 시작 시 남은 활성 토스트 타이머 재개 포함)와 미리 마운트된 `aria-live="polite"` 컨테이너 동작이 유지된다.
5. **동작 줄이기(`prefers-reduced-motion: reduce`) 즉시 닫힘**:
   - Given OS/브라우저가 `prefers-reduced-motion: reduce`이고 소비자 CSS에 퇴장 애니메이션이 지정돼 있을 때
   - When `Drawer`를 닫거나 `Toast`를 닫으면
   - Then 퇴장 애니메이션 완료를 기다리지 않고 Drawer는 즉시 `dialog.close()`되고 Toast는 즉시 DOM에서 제거된다.
6. **공개 API 제거 및 빌드·예제·문서 정합성**:
   - Given `packages/ui`, `apps/storybook`, `apps/docs` 전체 워크스페이스에서
   - When 타입·빌드·테스트(`pnpm @ui test -- --run`, `pnpm build`, `pnpm @storybook build-storybook`)를 실행하고 Storybook과 docs의 Drawer·Toast 페이지를 브라우저로 열어 조작하면
   - Then `DrawerProps`·`ToasterProps`에 `animation` prop이 없고 `flame-ui`에서 `ToastAnimation`이 export되지 않으며, 빌드·테스트가 통과한다. Storybook에서는 `Drawer` 6개 스토리(Default·Placement·CustomControls·WithForm·Nested·Controlled, 4방향 슬라이드·제어형 100ms 재열림 포함)와 `Toast` 스토리(Default·Closer·Dismiss·PauseOnHover·Placement, 4방향 배치·애니메이션·닫기·일시정지 포함)가 동작하고, `apps/docs`(`/ko/docs/components/drawer`, `/ko/docs/components/toast` 및 `/en/...`)에서는 4방향 Drawer 슬라이드 데모와 `bottom-right` Toast 배치·애니메이션·닫기 데모, 그리고 ko/en API 표(`Drawer.Content` `contentProps`·`Toaster` `toasterProps`의 `data-state`·`data-placement`·직계 자식 래퍼 안내 포함)·`demoCode`·설명(`placement`·`dismissId` 포함)이 새 헤드리스 API와 일치한다.

### Design
- 화면 작업: 있음 — 라이브러리 컴포넌트 자체는 인라인 스타일을 제거하지만, Storybook과 `apps/docs`의 Drawer·Toast 데모에 소비자 CSS 배치·슬라이드/페이드 애니메이션 예제를 적용해야 한다.

### 검증 계획
FLOW **시나리오 우선 테스트**를 따른다. 코드 파일 수가 아니라 사용자 흐름·실패 위험으로 정한다.

| 시나리오 | 사전 상태·데이터 | 행동 순서 | 관찰 가능한 기대 결과 | 실패·경계·복구 갈래 | 수준·담당·명령/절차 |
| --- | --- | --- | --- | --- | --- |
| Drawer 헤드리스 속성·즉시 닫힘 | `prefers-reduced-motion` 꺼짐 + CSS 애니메이션 없는 Drawer(제어/비제어) | 열기 → 속성/인라인 스타일 확인 → 닫기(Closer/Esc/backdrop) | 주입 인라인 style 없음, `data-placement`·`data-state`(closed→open→closed), 즉시 `open` 제거·`onClose` 1회 | `getAnimations` 미지원 환경 즉시 닫힘, `keepMounted={false}` 언마운트, 비제어형 중복 `open`/`close` no-op, 제어형 닫기 거절 시 `data-state="open"` 유지, 제어형·비제어형 강제 닫기 `data-state` 복구, 중첩 Drawer 독립 | executor 단위/컴포넌트 · `pnpm @ui test -- --run` |
| Drawer CSS 퇴장 대기·재열림 취소 | `<dialog>`에 실행 중인 퇴장 애니메이션 스텁(및 Storybook 실제 CSS) | 닫기 → 종료 전 상태 확인 → (a) 종료 완료 (b) 종료 전 재열림 | (a) 종료 전 `open`·`data-state="closed"` 유지, 종료 후 `close`·`onClose` 1회 (b) `data-state="open"` 복귀, 종료 후에도 열린 채 `onClose` 0회 | 중복 닫기 시 1회 처리, 비재열림 퇴장 애니메이션 취소·실패 시 고착 없이 닫힘, 제어형·비제어형 퇴장 중 강제 닫기 후 재열림 시 구 콜백 무효화, `prefers-reduced-motion: reduce` 시 대기 없이 즉시 닫힘 | executor 단위/컴포넌트(`pnpm @ui test -- --run`) + QA 브라우저(Storybook `ui/Drawer` 전체 스토리) |
| Toaster 헤드리스 속성·CSS 퇴장·기존 동작 | `prefers-reduced-motion` 꺼짐 + Toaster/toast 항목(CSS 없음 / CSS 퇴장 있음) | 토스트 표시 → 직계 자식 DOM·속성/인라인 스타일 확인 → 닫기(클릭/Closer/dismiss/timeout) | `<section data-toast-container data-placement>`와 직계 자식 항목 래퍼에 주입 인라인 style 없음, `data-state` open→closed, CSS 없으면 즉시 제거·있으면 종료 후 제거 | `getAnimations` 미지원 환경 즉시 제거, 퇴장 애니메이션 취소·실패 시에도 제거, 중복 dismiss/클릭, 전체 dismiss 시 개별 종료 제거, hover/focus 일시정지·재개, live region 유지, `prefers-reduced-motion: reduce` 시 즉시 제거 | executor 단위/컴포넌트(`pnpm @ui test -- --run`) + QA 브라우저(Storybook `ui/Toast` Default·Closer·Dismiss·PauseOnHover·Placement) |
| 공개 API 제거 및 Storybook/docs 데모·문서 | 전체 모노레포 | `pnpm build`·`pnpm @storybook build-storybook` 실행, docs `/ko/docs/components/drawer`·`toast`와 `/en/...` 확인 | `animation` prop/`ToastAnimation` 미노출, 빌드 에러 0, docs 데모 4방향 Drawer·Toast 위치/애니메이션 정상 동작, API 표·`demoCode`·설명에 `animation` 제거 및 `data-state`/`data-placement` 반영 | Tailwind/Astro CSS와 `<dialog>` `all: revert` 충돌 여부, 다크 모드 가독성·배치 깨짐 여부 | executor 빌드(`pnpm build`, `pnpm @storybook build-storybook`) + QA 브라우저(docs + Storybook) |

- executor: 기존 Vitest + Testing Library(`happy-dom`) 패턴(`packages/ui/core/drawer/drawer.test.tsx`, `packages/ui/core/toast/toast.test.tsx`)을 따른다. 기본 테스트는 `prefers-reduced-motion`을 끈 상태에서 실행해 AC 1·3(CSS 없음 즉시 닫힘)과 AC 5(동작 줄이기 즉시 닫힘)를 분리 검증한다. 실행 명령: `pnpm @ui test -- --run`, `pnpm build`, `pnpm @storybook build-storybook`, `pnpm lint`. (`pnpm @storybook exec tsc -b` 실행 시 `.harness/lessons.md`에 따라 생성된 `.js`/`.js.map`/tsbuildinfo 산출물을 정리한다.)
- 추가 unit/컴포넌트 테스트가 필요한 이유·대상: `Drawer`와 `Toaster`는 CSS `getAnimations()`/종료 대기·재열림 취소·중복 닫기·비정상 종료·`prefers-reduced-motion` 분기 상태 머신이 핵심이므로 `drawer.test.tsx`와 `toast.test.tsx`에서 검증한다. docs 정적 페이지나 Storybook 예제 자체의 unit test는 추가하지 않는다.
- QA 담당: 사용자가 검토 대상으로 QA를 고르면 QA가 위 완료 조건 1~6을 실제 브라우저(Storybook과 docs)에서 검증한다(실제 CSS `@keyframes`/transition 실행, `data-state` 커밋 타이밍, 4방향 Drawer 배치 및 전체 스토리, 제어형 100ms 재열림, Toast 배치·퇴장·hover/focus 일시정지, `prefers-reduced-motion: reduce` 에뮬레이션). QA 미선택·생략 시 `브라우저 미확인`으로 남는다.
- 환경·데이터·mock:
  - 대상 유형: `web`
  - 사전 빌드: `pnpm @ui build`
  - Storybook 기동 명령 및 주소: `pnpm @storybook dev` → `http://localhost:6006` (`ui/Drawer` Default·Placement·CustomControls·WithForm·Nested·Controlled, `ui/Toast` Default·Closer·Dismiss·PauseOnHover·Placement)
  - Docs 기동 명령 및 주소: `pnpm @docs dev` → `http://localhost:3001/ko/docs/components/drawer`, `http://localhost:3001/ko/docs/components/toast` (영문 `/en/...` 포함)
  - 시드 데이터: 없음 (정적 프론트엔드 컴포넌트 데모)
- 사람 확인 필수 항목과 이유: 없음
- 학습: 불필요 (기존 컴포넌트 라이브러리 내 헤드리스 전환 작업이며 별도 학습 게이트 요구 없음)

## 완료 게이트 정의
- 정확한 스토리 revision의 사용자 구현 승인 (c2h_plan_next의 실행자·디자이너 인계 선택)
- 마지막 단위 뒤 사용자가 고른 역할의 종합 검토와 계획 대비 지적 반영 기록. 고르지 않은 역할은 `검토 생략(사용자 선택): 역할`로, 아무도 고르지 않았으면 executor 검증으로 기록
- executor 담당 시나리오의 자동 테스트·빌드 실제 증거 (독립 리뷰로 대체 불가)
- 화면으로 확인하는 완료 조건은 사용자가 QA를 골랐을 때 QA가 실제 브라우저로 검증한다. 고르지 않았으면 `브라우저 미확인`으로 기록 (executor 로그로 대체 불가)
- 사람 확인 필수 항목이 있으면 사용자 확인
- 고른 역할이 검토 요청 때 오프라인이면 오류. refactor 자문만으로 독립 정확성 검토를 받았다고 표현하지 않음
- 선택/상속된 학습 게이트 충족 또는 불필요 사유

## 진행 기록 위치
- `implementation.md`: 변경·검증·완료 게이트 결과·수동 확인과 `## 구현 판단`, `## 리뷰와 반영`(지적 ID → 반영/반영하지 않음 → 근거).
- `planning.md` / `impact.md`: 필요할 때만 쓰는 스토리별 영향 분석. 외부 스킬의 specs/*·공용 LATEST 경로를 사용하지 않는다.
- `records/`: 런타임·역할 기록(`checkpoint.md`는 직접 편집 금지, 보고서는 전송 후 불변).
- 완료되면 planner가 이 스토리에서 한 일만 `result.md`에 남기고 나머지 파일은 지워진다.
