# S013 — Select 값 관리와 폼 제출·초기화

## 한 일
- 내부 공용 훅 `useControllableValue`(packages/ui/hooks/use-controllable-value.ts)로 제어형(`value`+`onChange`)과 비제어형(`defaultValue`)의 값 관리 규칙을 정하고 Select Root에 적용했다. 이 규칙은 S010·S014가 재사용한다. (b248b9f)
- `<Select.Value>`가 현재 값을 표시한다. 자식 함수를 주면 그 결과를 표시한다. (39cd772)
- `form` prop을 추가하고 연결 폼(form ID → hidden input의 폼 → Trigger를 감싼 폼)의 reset을 구독한다. reset이 취소되지 않았으면 비제어형을 기본값으로 되돌리고, `onChange`는 부르지 않는다. (16be6e3)
- Storybook ui/Select에 FormSubmit 초기화 버튼과 UncontrolledForm·ExternalForm 예제를 추가했다. (a107269)

## 결정과 한계
- 조건 1의 기본 `tsc --noEmit` 명령은 원래 있던 `configs/index.ts` TS5097 오류로 실패한다(blocked). `--allowImportingTsExtensions`를 붙인 보조 검사는 통과했다. 사용자가 범위 밖 기존 오류로 보고 완료를 확인했다.
- Select보다 늦게 마운트되는 외부 폼은 Select가 리렌더되기 전까지 reset을 구독하지 못한다(계획 밖 경계).
- 모바일 크기와 보조기기 검증은 하지 않았다.

<!-- c2h:stats {"rounds":1,"max":3,"qa":true,"basis":"reviewed","checks":["qa"],"at":"2026-12-15T13:12:48.593Z","team":{"planner":{"agent":"pi","model":"openai/gpt-6.3-astra","effort":"medium"},"executor":{"agent":"claude","model":"claude-opus-5-5","effort":"medium"},"qa":{"agent":"pi","model":"openai/gpt-6.1-terra","effort":"medium"},"refactor":{"agent":"pi","model":"openai/gpt-6.2-sol","effort":"medium"}}} -->

<!-- c2h:sealed 20261215T131248592000Z-6c37f074e586 -->
