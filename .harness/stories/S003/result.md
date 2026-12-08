# S003 — Toast를 코드와 닫기 버튼으로 닫기 (`toast.dismiss`, `Toast.Closer`)

## 한 일
- `toast()`가 토스트 id(숫자)를 반환하고, `toast.dismiss(id)`로 하나, `toast.dismiss()`로 전부 닫는다. 없는·이미 닫힌·닫히는 중인 id는 무시하고 남은 타이머를 정리한다.
- 클릭·`Toast.Closer`·`toast.dismiss`·타이머 모든 닫힘이 같은 경로(스토어 exiting → Toaster 애니메이션)를 타고, 겹쳐도 닫힘 애니메이션은 한 번만 실행된다(`exitingIds`).
- `Toast.Closer`(형태는 `Dialog.Closer`와 같음, Root 없는 토스트에서도 동작) 추가. 렌더된 Closer가 있으면 그 토스트는 본문 클릭으로 닫히지 않고, 자동 닫힘 타이머는 유지된다.
- Storybook `Closer`·`Dismiss` 스토리, docs(en/ko) API 표(`returns`, `toast.dismiss(id?)`, `Toast.Closer`)·데모 닫기 버튼·안내 문구.

## 결정과 한계
- 종합 검토는 qa만(사용자 선택). 검토 생략(사용자 선택): refactor. qa 결함 0건, 조건 1·3·8·9는 브라우저 미실행이며 executor 자동 테스트로만 확인됨.
- `toast()`가 숫자를 반환하므로 `useEffect(() => toast(...))` 단축형은 타입 오류가 난다(중괄호 본문으로 써야 함). docs에는 아직 안내가 없다.
- 닫은 뒤 포커스 이동은 범위 밖. 단위 4 커밋(`43b90b6`)에 `tsc -b` 산출물 `.js`가 섞여 단위 5(`4154c04`)에서 제거.

## 바뀐 파일
- `packages/ui/core/toast/{store.tsx,toast.tsx,context.ts,toast.test.tsx}`, `apps/storybook/stories/ui/toast/toast.{examples,stories}.tsx`, `apps/docs/messages/{en,ko}.json`, `apps/docs/src/components/demos/toast-demo.tsx`, `apps/docs/src/pages/[locale]/docs/components/toast/index.astro`

<!-- c2h:stats {"rounds":1,"max":3,"qa":true,"basis":"reviewed","checks":["qa"]} -->

<!-- c2h:sealed 20261208T093129709000Z-be9b37040938 -->
