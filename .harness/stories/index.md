# 스토리 목록

출처: `~/Desktop/flame-ui-remaining-a11y-prompt.md` (flame-ui 남은 a11y/UX 개선 8단계). 순서는 원문 단계 순서다.

- [S001 — Dialog/Drawer Title·Description으로 접근 가능한 이름 연결](S001/result.md) · 의존: 없음 · 완료
- [S003 — Toast를 코드와 닫기 버튼으로 닫기 (`toast.dismiss`, `Toast.Closer`)](S003/result.md) · 의존: 없음 · 완료
- [S004 — Toast 자동 닫힘 타이머를 hover·포커스 중 일시정지](S004/result.md) · 의존: S003 · 완료
- [S005 — Toast를 미리 마운트된 live region으로 알리기 + reduced-motion 일관성(Toast·Accordion·floating transition)](S005/result.md) · 의존: S003, S004 · 완료
- [S007 — Popover는 기본으로 포커스를 가두지 않고, `modal`을 주면 가둔다](S007/result.md) · 의존: 없음 · 완료
- [S008 — Trigger 계열 자식에 준 핸들러와 ref가 라이브러리 동작과 함께 살아남는다(Popover·Tooltip·Select Trigger 포함)](S008/result.md) · 의존: S001 · 완료
- [S009 — Select: Tab으로 고르고 넘어가기, disabled 옵션, `name`으로 폼 제출, render function에서도 포커스 복귀](S009/result.md) · 의존: 없음 · 완료
- S013 — 값 관리 규칙(controlled·uncontrolled를 받는 방식: 기본값 prop 이름과 기존 `initial*`의 관계, 타입 모양, 공용 훅) 정하기 + Select uncontrolled 값과 폼 동작(`name`만으로 제출, 폼 reset 때 기본값 복원, controlled일 때 reset, `required`·`form` 재판단) · 의존: S009 · 예정
- S010 — Tabs RTL 방향키 반전과 controlled `value`(S013의 값 관리 규칙을 따른다) · 의존: S013 · 예정
- S014 — 값 관리 규칙을 나머지 컴포넌트(Accordion·Dialog·Drawer·Funnel 등)에 적용: 컴포넌트별로 둘 다 받을지 한쪽만 받을지 정하고 이유를 남긴다 · 의존: S013 · 예정
- S011 — Dialog/Drawer `useReturnFocus` 중복 여부 실제 브라우저 확인 후 정리 · 의존: S001 · 예정
- S012 — 문서 정리(Accordion triggerProps 예제·heading 안내, `Select.Label` 설명, Funnel 스텝 전환 포커스는 소비자가 처리한다는 안내와 예제(`autoFocus`는 button·input·select·textarea만 동작, 첫 스텝은 페이지 로드 때도 포커스를 가져감, 제목 포커스는 ref+effect), S001·S003~S005·S007~S011·S013·S014 API 반영 점검) · 의존: S001, S003~S005, S007~S011, S013, S014 · 예정
