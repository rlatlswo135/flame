# 스토리 목록

출처: `~/Desktop/flame-ui-remaining-a11y-prompt.md` (flame-ui 남은 a11y/UX 개선 8단계). 순서는 원문 단계 순서다.

- [S001 — Dialog/Drawer Title·Description으로 접근 가능한 이름 연결](S001/story.md) · 의존: 없음 · 진행 중
- S002 — Funnel 스텝 전환 시 포커스 이동 · 의존: 없음 · 예정
- S003 — Toast 닫기: `Toast.Close` compound와 코드용 dismiss API · 의존: 없음 · 예정
- S004 — Toast 자동 닫힘 타이머를 hover·포커스 중 일시정지 · 의존: S003 · 예정
- S005 — Toast live region 방식 정리(토스트별 role 삽입 vs 미리 마운트된 region) · 의존: S003 · 예정
- S006 — reduced-motion 일관성(Toast·Accordion·floating transition) · 의존: S005 · 예정
- S007 — Popover `modal` 옵션(포커스 이동·가두기) · 의존: 없음 · 예정
- S008 — Trigger 계열의 소비자 props·ref 병합(`cloneSingleElement`) · 의존: S001, S002 · 예정
- S009 — Select 잔여 항목(닫힐 때 포커스, disabled option, 폼 연동, Tab 갇힘) · 의존: 없음 · 예정
- S010 — Tabs RTL 방향키 반전과 controlled `value` · 의존: 없음 · 예정
- S011 — Dialog/Drawer `useReturnFocus` 중복 여부 실제 브라우저 확인 후 정리 · 의존: S001 · 예정
- S012 — 문서 정리(Accordion triggerProps 예제·heading 안내, `Select.Label` 설명, S001~S011 API 반영 점검) · 의존: S001~S011 · 예정
