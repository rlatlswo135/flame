# S004 구현 기록

## 단위

| 번호 | 볼 결정 | 제안 | 버린 대안과 이유 | 상태 | 커밋 |
| --- | --- | --- | --- | --- | --- |
| 1 | 멈춤 상태와 남은 시간을 어디에 어떤 모양으로 둘지 + hover로 멈춤 | store의 `Toast`에 `remaining`·`startedAt`을 더하고, store가 멈춤 원인을 토스트 id의 `Set`으로 들고 있다(`toastStore.pause(id)`/`resume(id)`, 비면 재개). 각 `ToastItem`이 마우스 포인터(`pointerType === "mouse"`)의 enter/leave로 hover를 알고, `useEffect`에서 "hover 중이고 status가 active"일 때만 `pause(id)`, cleanup에서 `resume(id)`. 멈춘 동안 뜬 토스트는 타이머 없이 `remaining = timeout`으로 시작. `reset()`은 원인 Set도 비운다 | ① 원인 개수 카운터(pause/resume 횟수): leave가 빠지면 영영 안 풀림. ② `Toaster`가 ref로 원인을 들고 store에 on/off만 전달: 닫힘·언마운트 정리를 Toaster가 따로 챙겨야 함. effect cleanup이면 닫히기 시작(exiting)·언마운트(조건 7·8·11)가 같은 경로로 풀림 | 승인 | c423c9b |
| 2 | 포커스를 멈춤 원인으로 더하기 | 같은 `ToastItem` 래퍼에 `onFocus`/`onBlur`, blur의 `relatedTarget`이 래퍼 안이면 유지. effect 조건을 `(hover \|\| focus) && active`로 | 포커스를 `document`의 `focusin`으로 추적: 토스트가 여럿일 때 id 매핑이 더 복잡. 대안 없음에 가까움(기존 React 이벤트 패턴) | 대기 | |
| 3 | 문서·Storybook | en/ko `toast.props.fnTimeout`·Storybook 컴포넌트 설명·`Closer` 스토리 설명에 한 문장, `PauseOnHover` 스토리(일반 5초 / Closer 5초 버튼 2개) | 대안 없음(계획에서 정함) | 대기 | |

### 리팩터 원칙 (단위 1 회신)
- 시간 상태(남은 시간·실행 중 타이머)는 store에만 둔다. 실행 중일 때만 `running { timeoutId, startedAt }`이 있고, 멈추면 `remaining`만 남는다.
- 포커스는 ToastItem의 기존 멈춤 조건(`pausesDismiss`)에 합친다.

## 구현 판단
- 단위 1: 남은 시간·시작 시각을 `Toast` 객체가 아니라 store 모듈 안 `timers: Map<id, DismissTimer>`에 둔다(`Toast`에서 `timeoutId` 제거). 근거: 멈춤·재개 때 `Toast`를 바꾸면 `useSyncExternalStore` 스냅샷이 바뀌어 화면과 무관한 재렌더가 생긴다. "store가 들고 있다"는 단위 1 결정은 같다. 공개 API는 그대로(story.md '공개 API는 바뀌지 않는다').
- 단위 1: 조건 10 테스트는 `[TouchA>]`(누른 채 유지)로 쓴다. `[TouchA]`(누르고 떼기)는 user-event가 떼면서 leave를 보내 터치를 hover로 치는 구현에서도 통과했다(구별 불가 확인). 누른 채로 두면 그 구현에서 실패, 실제 구현에서 통과함을 확인했다.
- 단위 2: 포커스는 래퍼의 React `onFocus`/`onBlur`(포커스 진입·이탈 버블)로 추적하고, blur의 `relatedTarget`이 래퍼 안이면 유지한다. 조건 4 테스트는 user-event 동작 중 실제 시간이 흐르는 것(`shouldAdvanceTime`)을 피하려고 포커스를 먼저 넣은 뒤 시간을 밀고, 재개 뒤 2.5초 보임/3.1초 사라짐으로 본다. 남은 시간의 정밀 경계는 조건 2·6 테스트가 맡는다.
- 단위 2: 조건 8은 기존 `닫힘 애니메이션` describe(닫힘 완료 보류 mock) 안에 두어, A의 닫힘 애니메이션이 끝나기 전에도 B가 남은 시간 뒤 닫히기 시작함을 확인한다(story.md 검증 계획). 조건 7은 실제 클릭(포커스+hover 동시)으로 확인한다.

## 변경 파일

## 완료 조건별 결과

## 미실행

## 리뷰와 반영
