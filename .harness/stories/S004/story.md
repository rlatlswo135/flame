# S004 — Toast 자동 닫힘 타이머를 hover·포커스 중 일시정지

## 계획과 범위

### 사용자 요구와 가치
- 토스트를 읽거나 닫기 버튼으로 가는 도중에 토스트가 사라지지 않는다. 마우스를 올려 두거나 키보드 포커스가 토스트 안에 있는 동안은 자동 닫힘이 멈춘다(WCAG 2.2.1 시간 조절).
- 출처: index.md의 "flame-ui 남은 a11y/UX 개선" 목록 중 S004. 원문 파일(`~/Desktop/flame-ui-remaining-a11y-prompt.md`)은 현재 없어 **미확인**이며, index.md 제목과 사용자 답변(아래 '사용자가 정한 것')을 기준으로 한다.

### 기존 코드와 제약
- 타이머는 `packages/ui/core/toast/store.tsx`의 `show()`가 토스트마다 `setTimeout(…, options?.timeout ?? 3000)`으로 한 번 걸고 `timeoutId`만 저장한다. 시작 시각·남은 시간은 저장하지 않으므로 지금은 멈췄다 이어갈 수 없다.
- 닫힘은 전부 `toastStore.markExiting(id)`(타이머 정리 + `status: "exiting"`) → `Toaster`의 `exitToast`(닫힘 애니메이션 뒤 `remove`) 한 경로다(`store.tsx`, `packages/ui/core/toast/toast.tsx`). 이 경로와 `exitingIds`의 "닫힘 애니메이션 한 번" 보장은 S003에서 만든 것이고 유지해야 한다.
- 토스트 하나의 DOM 래퍼는 `toast.tsx`의 `ToastItem`의 `<div style={{ pointerEvents: "auto" }} onClick=…>`이다. 바깥 `section`은 화면 전체를 덮고 `pointerEvents: "none"`이며 토스트 사이 간격은 8px다. hover·포커스를 받을 수 있는 곳은 이 래퍼다.
- 닫힌 토스트는 DOM에서 제거된다. 제거되는 요소에서는 브라우저가 `mouseleave`·`focusout`을 보내지 않을 수 있다(이 프로젝트 브라우저에서 **미확인**). 그래서 "가리키던 토스트가 닫힘"을 완료 조건으로 따로 둔다.
- 테스트는 `packages/ui/core/toast/toast.test.tsx`(vitest + Testing Library + user-event, `vi.useFakeTimers({ shouldAdvanceTime: true })`, `<Toaster animation={false} />`) 패턴을 따른다. 실행은 `pnpm @ui exec vitest run`(`pnpm @ui test`는 `vitest` watch 모드라 끝나지 않는다). 테스트마다 afterEach에서 `toastStore.reset()`을 부르므로, reset 뒤에는 멈춤 상태와 남은 시간이 다음 테스트로 넘어가지 않아야 한다.
- hover·포커스로 타이머를 멈추는 기존 패턴은 `packages/ui`에 없다(`onMouseEnter`·`onPointerEnter`·`pointerType` 검색 결과 없음).
- 문서: `apps/docs/messages/{en,ko}.json`의 `toast.props.fnTimeout`("자동 해제 시간 (밀리초)"), Storybook `apps/storybook/stories/ui/toast/toast.stories.tsx`의 컴포넌트 설명.

### 범위 / 제외 범위
- 범위
  - 마우스가 어느 토스트 위에 있거나 키보드·프로그램 포커스가 어느 토스트 안에 있으면, 떠 있는 **모든** 토스트의 자동 닫힘 타이머가 멈춘다.
  - 둘 다 아니게 되면 각 토스트가 **남은 시간**부터 다시 흐른다.
  - 문서(en/ko `fnTimeout` 설명)와 Storybook 컴포넌트 설명에 "hover·포커스 중에는 멈춘다"를 한 문장 추가한다.
  - Storybook `ui/Toast`에 `PauseOnHover` 스토리 하나를 추가한다: 한 화면에서 일반 토스트(timeout 5초)와 `Toast.Closer`가 든 토스트(timeout 5초)를 각각 띄우는 버튼 두 개. 이유: 기존 스토리는 두 종류를 한 화면에 띄울 수 없고 Closer 토스트가 60초라 조건 4·7·8을 브라우저에서 볼 수 없다.
- 제외
  - 멈춤을 끄는 옵션(`pauseOnHover: false` 등), 멈춤 상태를 알려 주는 표시·콜백·data 속성.
  - 창이 포커스를 잃거나 탭이 숨겨졌을 때의 멈춤.
  - 토스트 영역으로 포커스를 옮기는 단축키, 닫은 뒤 포커스 이동, live region 방식(S005), reduced-motion(S006).
  - `PauseOnHover` 외의 새 Storybook 스토리, docs 데모 변경.

### 사용자가 정한 것
- 멈춤 범위: 토스트 하나에 hover·포커스가 있으면 떠 있는 토스트 **전부** 멈춘다.
- 재개 방식: 전체 시간을 다시 세지 않고 **남은 시간부터** 이어간다.

### 계획에서 정한 것
- hover 영역은 토스트 각각의 영역이다. 토스트 사이 8px 간격이나 빈 화면은 hover가 아니다. 이유: 바깥 컨테이너가 화면 전체라서 영역을 넓히면 항상 멈춘다.
- hover와 포커스는 "또는"이다. 마우스가 떠나도 포커스가 토스트 안에 남아 있으면 계속 멈춘다(반대도 같다). 이유: 둘 중 하나라도 있으면 사용자가 토스트를 쓰는 중이다.
- 터치는 hover로 치지 않는다(마우스 포인터만). 이유: 터치 뒤에는 브라우저가 hover 상태를 남겨 두는 경우가 있어, 한 번 누른 뒤 토스트가 계속 멈춰 있게 된다.
- 멈춘 동안 새로 뜬 토스트도 멈춘 채로 시작하고, 재개되면 자기 timeout 전체를 센다. 이유: "전부 멈춤"과 같은 규칙이다.
- 멈춘 동안에도 클릭·`Toast.Closer`·`toast.dismiss`는 바로 닫는다. 이미 닫히는 중인 토스트는 멈춤의 영향을 받지 않고 그대로 사라진다. 이유: 멈춤은 자동 닫힘에만 해당한다.
- 멈춤의 원인이던 토스트가 닫히기 시작하면(닫힘 애니메이션이 끝나기를 기다리지 않고) 그 토스트로 인한 멈춤은 끝난다. 닫히는 중인 토스트 위의 hover·포커스는 멈춤 원인으로 치지 않는다. 이유: 사라질 토스트 때문에 나머지가 남아 있으면 안 된다.
- hover·포커스 중에 `Toaster`가 화면에서 사라지면(언마운트) 멈춤도 풀린다. 이유: 토스트 목록은 `Toaster` 밖에 살아 있어, 풀리지 않으면 이후 토스트가 영원히 닫히지 않는다.
- 멈춤은 항상 켜져 있고 끄는 옵션은 없다. 이유: 접근성 기본 동작이고, 필요해지면 옵션은 나중에 싸게 더할 수 있다.
- Storybook 설명 문장은 컴포넌트 설명과 `Closer` 스토리 설명("The auto-dismiss timer still runs.") 두 곳에서 새 동작과 맞춘다. 이유: 닫기 버튼에 포커스가 있어도 타이머가 흐른다고 읽히면 안 된다.
- 공개 API(`toast`, `toast.dismiss`, `Toaster`·`Toast` props)는 바뀌지 않는다.

### 의존 스토리 / 남은 결정
- 의존: S003(완료) — 닫힘 경로·`Toast.Closer`.
- 남은 결정: 없음

### 완료 조건
1. Given timeout 3초 토스트 A가 뜬 지 2초가 지났을 때 When 마우스를 A 위에 올리고 10초를 기다리면 Then A가 그대로 보인다.
2. Given 조건 1의 상태에서 When 마우스를 토스트 밖으로 옮기면 Then A는 약 1초 뒤(3초가 아니라 남은 시간 뒤)에 사라진다. 0.9초 시점에는 보이고 1.1초 시점에는 닫힘이 시작돼 있다(자동 테스트 기준).
3. Given timeout 3초 토스트 A·B가 떠 있을 때 When 마우스를 A 위에만 올리고 10초를 기다리면 Then A와 B 모두 그대로 보이고, 마우스를 밖으로 옮기면 둘 다 각자의 남은 시간 뒤에 사라진다.
4. Given `Toast.Closer` 버튼이 든 토스트 A와 일반 토스트 B가 떠 있을 때 When 키보드 포커스가 A의 닫기 버튼에 들어가 10초가 지나면 Then A와 B 모두 보이고, 포커스가 토스트 밖 요소로 나가면 각자의 남은 시간 뒤에 사라진다.
5. Given 포커스가 토스트 안 버튼에 있고 마우스도 그 토스트 위에 있을 때 When 마우스만 밖으로 옮기고 10초를 기다리면 Then 토스트가 그대로 보인다(포커스가 남아 있어서).
6. Given 마우스가 토스트 A 위에 있어 멈춘 동안 When 새 토스트 C(timeout 3초)를 띄우고 10초를 기다리면 Then C도 그대로 보이고, 마우스를 밖으로 옮기면 C는 약 3초 뒤에 사라진다. 2.9초 시점에는 보이고 3.1초 시점에는 닫힘이 시작돼 있다(자동 테스트 기준).
7. Given 닫기 버튼이 든 토스트 A와 일반 토스트 B가 떠 있고 마우스가 A의 닫기 버튼 위에 있을 때 When 그 버튼을 클릭해 A가 사라지고 마우스가 어느 토스트 위에도 있지 않으면 Then B는 남은 시간 뒤에 사라진다(영원히 남지 않는다).
8. Given 조건 7과 같은 토스트에서 포커스가 A의 닫기 버튼에 있을 때 When Enter로 A를 닫으면 Then B는 남은 시간 뒤에 사라진다.
9. Given 마우스가 토스트 A 위에 있어 멈춘 동안 When `toast.dismiss()`를 부르면 Then 모든 토스트가 바로 닫히고, 그 뒤 새로 띄운 토스트는(마우스가 그 위에 없으면) 자기 timeout 뒤에 정상적으로 사라진다.
10. Given 터치 입력으로 `Toast.Closer`가 든 토스트의 본문을 한 번 눌렀을 때 When timeout이 지나면 Then 토스트가 사라진다(터치로는 멈추지 않는다).
11. Given 마우스가 토스트 A 위에 있어 멈춘 동안 When `Toaster`를 언마운트했다가 다시 마운트하고 새 토스트(timeout 3초)를 띄우면 Then 그 토스트는 약 3초 뒤에 사라진다.
12. Given 기존 S003 동작(클릭 닫기, Closer, `toast.dismiss`, 닫힘 애니메이션 한 번) When 기존 테스트를 실행하면 Then 전부 통과한다.

### 검증 계획

| 시나리오 | 사전 상태·데이터 | 행동 순서 | 관찰 가능한 기대 결과 | 실패·경계·복구 갈래 | 수준·담당·명령/절차 |
| --- | --- | --- | --- | --- | --- |
| hover로 멈추고 남은 시간부터 재개 | timeout 3초 토스트 1개 | 2초 경과 → hover → 10초 → 벗어남 → 0.9초/1.1초 | 멈춘 동안 보임, 벗어난 뒤 약 1초에 닫힘 | 전체 3초를 다시 세면 실패(조건 2) | executor · `toast.test.tsx` fake timer (조건 1·2) / QA 브라우저 |
| 하나에 hover하면 전부 멈춤 | 토스트 2개 | A에 hover → 10초 → 벗어남 | 둘 다 남고, 벗어나면 각자 남은 시간 뒤 닫힘 | 멈춘 동안 뜬 새 토스트(조건 6) | executor 테스트 (조건 3·6) / QA 브라우저 |
| 포커스로 멈춤 | Closer 든 토스트 + 일반 토스트, 토스트 밖 버튼 | Closer에 포커스 → 10초 → 포커스 밖으로 | 포커스 동안 둘 다 남고 나가면 닫힘 | hover만 벗어나고 포커스는 남은 경우(조건 5) | executor 테스트 (조건 4·5) / QA 브라우저(키보드) |
| 멈춤 원인 토스트가 닫힘 | Closer 든 A + 일반 B | A의 Closer를 마우스 클릭 / 포커스 후 Enter | B가 남은 시간 뒤 닫힘 | 제거된 요소에서 leave·focusout이 오지 않아 멈춤이 안 풀리는 경우 | executor 테스트 (조건 7·8). 이 중 하나는 기존 `닫힘 애니메이션` describe의 animate mock(닫힘 완료를 보류) 아래에 두어, A의 닫힘 애니메이션이 끝나기 전에도 B의 남은 시간이 흐르는지 확인한다 / QA 브라우저(실제 이벤트 동작 확인) |
| 멈춘 동안 코드로 닫기 | 토스트 2개, hover 중 | `toast.dismiss()` → 새 토스트 | 바로 닫히고 새 토스트는 정상 타이머 | 멈춤 상태가 다음 토스트에 남는 경우 | executor 테스트 (조건 9) |
| 멈춘 채 Toaster가 사라짐 | 토스트 1개, hover 중 | Toaster 언마운트 → 다시 마운트 → 새 토스트 | 새 토스트가 자기 timeout 뒤 닫힘 | 멈춤 상태가 다음 마운트·다음 테스트로 넘어가는 경우 | executor 테스트 (조건 11) |
| 터치는 멈추지 않음 | Closer 든 토스트 | 터치 포인터로 본문 누름 → timeout 경과 | 사라짐 | — | executor 테스트 (조건 10, user-event `pointerType: "touch"`) |

- executor: 기존 `toast.test.tsx` 패턴(fake timer, `animation={false}`)에 `describe("자동 닫힘 일시정지")`를 추가한다. 선택적 TDD의 첫 RED는 조건 1("hover 중 10초가 지나도 남는다")이며, 현재는 3초에 사라지므로 실패한다. 조건 10 테스트는 통과만 보지 말고, 터치에도 멈추게 만든 구현에서는 실패하는지(테스트 환경에서 터치와 마우스가 실제로 구별되는지) 먼저 확인한다. 구별할 수 없으면 조건 10은 `미확인`으로 보고한다. 명령: `pnpm @ui exec vitest run`(전체 통과), `pnpm build`, Storybook 타입 검사(`pnpm @storybook exec tsc -b` — `.harness/lessons.md`대로 산출물 `.js`를 지우고 파일 단위로 `git add`).
- 추가 unit/컴포넌트 테스트가 필요한 이유·대상: 타이머 멈춤·재개는 시간 경계가 핵심이라 fake timer 컴포넌트 테스트로 확인한다(위 표). 스토어 내부 함수 단위 테스트는 따로 두지 않는다.
- QA 담당: 사용자가 검토 대상으로 QA를 고르면 QA가 완료 조건 1~8을 실제 브라우저의 `PauseOnHover` 스토리에서 검증한다. 스토리의 timeout은 5초이므로 조건의 '3초'는 5초로, '남은 시간'은 5초에서 멈추기 전 흐른 시간을 뺀 값으로 읽는다. 조건 7은 A가 사라진 뒤 마우스를 빈 화면으로 옮긴 다음부터 B를 관찰한다(A가 사라지며 B가 마우스 아래로 올 수 있다). 조건 9~12는 executor 자동 테스트로 확인한다. QA 미선택 시 `브라우저 미확인`으로 남는다.
- 환경·데이터·mock: 대상 유형 `web`. 기동 `pnpm @storybook dev`, 주소 http://localhost:6006 , 화면은 `ui/Toast`의 `PauseOnHover` 스토리(이 스토리에서 추가. 버튼을 여러 번 눌러 토스트 여러 개). 시드 데이터·mock 없음. `.harness/qa-env.json`은 없다.
- 사람 확인 필수 항목과 이유: 없음
- 학습: 불필요 (기존 컴포넌트의 동작 추가)

## 완료 게이트 정의
- 정확한 스토리 revision의 사용자 구현 승인 (c2h_plan_next의 실행자 인계 선택)
- 마지막 단위 뒤 사용자가 고른 역할의 종합 검토와 계획 대비 지적 반영 기록. 고르지 않은 역할은 `검토 생략(사용자 선택): 역할`로, 아무도 고르지 않았으면 executor 검증으로 기록
- executor 담당 시나리오의 자동 테스트·빌드 실제 증거
- 화면으로 확인하는 완료 조건은 사용자가 QA를 골랐을 때 QA가 실제 브라우저로 검증한다. 고르지 않았으면 `브라우저 미확인`으로 기록
