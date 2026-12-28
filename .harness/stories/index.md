# 스토리 목록

출처: `~/Desktop/flame-ui-remaining-a11y-prompt.md` (flame-ui 남은 a11y/UX 개선 8단계). 순서는 원문 단계 순서다.

- [S001 — Dialog/Drawer Title·Description으로 접근 가능한 이름 연결](S001/result.md) · 의존: 없음 · 완료
- [S003 — Toast를 코드와 닫기 버튼으로 닫기 (`toast.dismiss`, `Toast.Closer`)](S003/result.md) · 의존: 없음 · 완료
- [S004 — Toast 자동 닫힘 타이머를 hover·포커스 중 일시정지](S004/result.md) · 의존: S003 · 완료
- [S005 — Toast를 미리 마운트된 live region으로 알리기 + reduced-motion 일관성(Toast·Accordion·floating transition)](S005/result.md) · 의존: S003, S004 · 완료
- [S007 — Popover는 기본으로 포커스를 가두지 않고, `modal`을 주면 가둔다](S007/result.md) · 의존: 없음 · 완료
- [S008 — Trigger 계열 자식에 준 핸들러와 ref가 라이브러리 동작과 함께 살아남는다(Popover·Tooltip·Select Trigger 포함)](S008/result.md) · 의존: S001 · 완료
- [S009 — Select: Tab으로 고르고 넘어가기, disabled 옵션, `name`으로 폼 제출, render function에서도 포커스 복귀](S009/result.md) · 의존: 없음 · 완료
- [S013 — 값 관리 규칙과 Select 비제어 값·폼 제출·초기화](S013/result.md) · 의존: S009 · 완료
- [S010 — Tabs RTL 방향키 반전과 controlled `value`(S013의 값 관리 규칙을 따른다)](S010/result.md) · 의존: S013 · 완료
- [S014 — Accordion·Funnel·Dialog·Drawer에 제어형 추가](S014/result.md) · 의존: S013 · 완료
- [S011 — Dialog/Drawer `useReturnFocus` 중복 여부 실제 브라우저 확인 후 정리](S011/result.md) · 의존: S001 · 완료
- S012 — 문서 정리(Accordion triggerProps 예제·heading 안내, `Select.Label` 설명, Funnel 스텝 전환 포커스는 소비자가 처리한다는 안내와 예제(`autoFocus`는 button·input·select·textarea만 동작, 첫 스텝은 페이지 로드 때도 포커스를 가져감, 제목 포커스는 ref+effect), S001·S003~S005·S007~S011·S013·S014 API 반영 점검) · 의존: S001, S003~S005, S007~S011, S013, S014 · 예정
- S015 — Playwright로 Chromium·WebKit·Firefox 공통 검증 환경 구축 및 컴포넌트 호환성 확인 · 의존: S012 · 예정
- [S016 — packages/ui 구조 정리: Toast 퇴장 알림, 플로팅 표시 시점, Dialog·Drawer 이름 연결, Select 선택 위치 테스트](S016/result.md) · 의존: 없음 · 완료
- [S017 — Drawer·Toast 애니메이션·스타일을 헤드리스로 전환(기본 keyframe과 Drawer의 width/margin 인라인 스타일 제거, `data-state`(open/closed) 노출, 소비자 CSS 퇴장 애니메이션이 끝난 뒤 Drawer는 `dialog.close()`·Toast는 제거, S014의 퇴장 중 재열림 취소 로직(e705ca3) 재사용 검토, `animation` prop 공개 API 변경의 호환성과 apps/docs·storybook 예제 영향 확인)](S017/story.md) · 의존: S014 · 진행 중
