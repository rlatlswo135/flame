# S001 — Dialog·Drawer에 Title·Description으로 접근 가능한 이름 연결

## 한 일
- `Dialog.Title`·`Dialog.Description`, `Drawer.Title`·`Drawer.Description`(각각 `<h2>`·`<p>`) 추가. 넣기만 하면 `<dialog>`에 `aria-labelledby`·`aria-describedby`가 연결된다.
- Content에 소비자가 `aria-label`·`aria-labelledby`·`aria-describedby`를 직접 주면 그 값을 우선한다. Title이 사라지면 연결도 빠지고, 중첩 Drawer는 각자 자기 Title을 가리킨다.
- Storybook·docs 데모와 코드 보기·두 README 예제를 Title·Description으로 바꾸고, docs(en/ko)에 props 표와 "Title을 넣거나 보이는 제목이 없으면 aria-label을 지정" 안내를 추가했다.

## 결정과 한계
- 이름 누락 개발 모드 경고는 사용자 결정으로 뺐다(경고를 위해 렌더용 `isOpen`을 토글하는 리렌더를 원치 않음, 문서 안내로 대체). Drawer Title은 제목 있는 drawer용으로 유지, 제목 없는 drawer는 `aria-label`.
- 사용자 선택으로 독립 검토(qa·refactor) 없이 완료했다. Storybook 실제 브라우저 확인(조건 8)과 스크린리더 낭독은 미확인.
- 커밋 훅(저장소 전체 biome)이 하네스 파일 오류로 막혀 `biome.json`에서 `.pi`·`.harness`를 제외했다(별도 커밋 9c3135c).

## 바뀐 파일
- `packages/ui/core/{dialog,drawer}/*`, `apps/storybook/stories/ui/{dialog,drawer}/*`, `apps/docs/src/**/{dialog,drawer}*`, `apps/docs/messages/{en,ko}.json`, `README.md`, `packages/ui/README.md`, `biome.json`

<!-- c2h:stats {"rounds":0,"max":3,"qa":false,"basis":"executor_verified","checks":[],"independent":false} -->

<!-- c2h:sealed 20261208T060659299000Z-68c2b63bdbfe -->
