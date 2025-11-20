<!-- d7d4fd49-f8a1-44fc-ba08-b7854d272093 6fb5aada-cf2a-4cbd-903c-ebfce1a78107 -->
# 메모 상세 보기 구현 계획

1. **상세 상태 및 핸들러 추가 (`src/app/page.tsx`)**

- `selectedMemoForView` 상태와 `handleOpenDetail`, `handleCloseDetail` 함수를 추가해 `MemoList`로 전달합니다.
- 상세 모달에서 편집 버튼을 누르면 기존 `handleEditMemo` 흐름과 자연스럽게 연결되도록 조합합니다.

2. **상세 모달 컴포넌트 작성 (`src/components/MemoDetailModal.tsx`)**

- 포털/오버레이 구조로 제목·본문·태그·메타 정보를 출력하고 닫기, 편집, 삭제 버튼을 배치합니다.
- `ESC` 키 이벤트와 배경 클릭 시 `onClose`가 호출되도록 `useEffect`와 오버레이 레이어를 구성합니다.

3. **메모 카드 클릭 트리거 확장 (`src/components/MemoList.tsx`, `src/components/MemoItem.tsx`)**

- 새로운 `onSelect` prop을 받아 카드 전체(기존 편집/삭제 버튼 제외) 클릭 시 상세 모달을 띄웁니다.
- 리스트에서 `onSelectMemo`를 내려 주고, 키보드 접근성(버튼 역할) 및 hover 스타일을 맞춰 사용자 경험을 보완합니다.

### To-dos

- [x] page.tsx에 상세 모달 상태/핸들러 추가
- [x] MemoDetailModal 컴포넌트 구현
- [x] MemoList/Item에 onSelect 전달 및 클릭 처리