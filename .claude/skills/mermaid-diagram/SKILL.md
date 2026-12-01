---
name: mermaid-diagram
description: src/ 디렉토리를 분석해 컴포넌트 의존성 관계, 상태 흐름, 데이터 흐름을 Mermaid 다이어그램으로 시각화하고, docs/architecture/index.html을 생성한 뒤 브라우저로 바로 연다. 사용자가 "아키텍처 시각화", "구조 다이어그램", "컴포넌트 관계도", "의존성 그래프", "상태 흐름 그려줘", "프로젝트 구조 보여줘"처럼 코드 구조를 그림으로 보고 싶어 할 때는 Mermaid를 명시하지 않아도 이 스킬을 사용한다.
---

# Mermaid 아키텍처 다이어그램 생성

목표: `src/`의 실제 코드를 읽고, **컴포넌트 간 의존성 관계**(가장 중요)와 **상태 흐름**을
Mermaid로 그려 `docs/architecture/index.html` 한 파일로 만든 뒤 브라우저에서 연다.
다이어그램은 강의·리뷰에서 "코드가 실제로 이렇게 생겼다"를 보여주는 용도이므로,
추측이 아니라 코드에서 확인한 관계만 그린다.

## 1. src/ 분석

1. `find src -type f | sort`로 파일 목록을 얻는다.
   아키텍처와 무관한 파일(`test-setup.ts`, `*.css`, `*.test.*`, `*.d.ts`)은 제외한다.
2. 각 파일의 `import` 문을 모아 **모듈 의존성**을 만든다. 외부 패키지(react 등)는 노드로 그리지 않는다.
3. 각 컴포넌트의 JSX를 읽고 **렌더 관계**를 파악한다.
   - import와 렌더는 다를 수 있다. 예: 부모가 자식 컴포넌트를 `sidebar={<X />}`처럼
     ReactNode props(슬롯)로 레이아웃에 주입하면, 레이아웃은 X를 import하지 않지만 화면상으로는 감싼다.
     이 구분을 놓치면 화면 구조가 틀리게 그려지므로 슬롯 주입은 별도 화살표로 표시한다.
4. 컴포넌트를 분류한다.
   - 엔트리: `main.tsx`, `App`
   - 컨테이너: Context 훅(`useXxx()`)을 직접 호출
   - 프레젠테이션: props만 사용
5. 상태를 수집한다.
   - Context: state(`useState`), 초기 로드(`useEffect`), 액션 함수, 액션이 호출하는 API 함수
   - 각 컴포넌트의 `useState`
   - props로 내려가는 값과 위로 올라가는 콜백(`onX`), 그리고 콜백이 바꾸는 state

## 2. 다이어그램 구성 (중요도 순)

### ① 컴포넌트 의존성 (필수)
`flowchart TD`
- 계층별 `subgraph`: Entry / Components / Context / API / Types / External(백엔드)
- 화살표 의미를 일관되게 쓰고 범례로 설명한다.
  - `-->` import + 렌더
  - `==>|slot 이름|` ReactNode 슬롯 주입
  - `-.->|useXxx|` Context 훅 사용
  - `-.-` 타입 import (`types/`는 많이 참조되어 선이 엉키므로 흐린 점선으로 구분)
- `classDef`로 엔트리/컨테이너/프레젠테이션/Context/API/타입/외부 색을 구분한다.

### ② 상태 흐름 (가능하면)
- `flowchart LR`: 상태 계층(서버 데이터=Context / UI 선택 상태=App useState / 폼 로컬 상태)과
  props 하향(값), 콜백 상향(`onX`) 흐름
- `sequenceDiagram`: 대표 사용자 동작 1~2개(예: 저장, 삭제)를
  컴포넌트 → Context 액션 → API → 백엔드 → setState → 리렌더 순서로

### ③ 데이터 흐름 (가능하면)
상태 흐름이 "누가 무엇을 바꾸는가"라면, 데이터 흐름은 "도메인 데이터가 어디서 와서 어떤 모양으로 어디로 가는가"다.
- `flowchart TD` 전체 경로: 저장소(db/서버) → API 조회 → Context state → 화면 표시(파생 값 포함)
  → 폼 입력 → Context 액션 → API 쓰기 → 응답 → state 반영. 읽기/쓰기/표시를 `subgraph`로 나눈다.
- `flowchart LR` 생성 1건의 **데이터 형태 변화**: 폼 값 → 액션 인자 → 요청 body(클라이언트가 추가하는 필드)
  → 서버가 추가하는 필드(id 등) → 응답 타입 → state 갱신 방식
- `sequenceDiagram` 초기 로드: `alt/else`로 성공·실패 분기와 loading/error 상태 변화
- CRUD 표: 동작 / 시작 지점 / Context 액션 / HTTP 메서드·경로 / 요청 데이터 / 응답 / state 반영
- 서버가 필드를 생성하는지 등은 `package.json`의 백엔드 도구·버전과 샘플 데이터(`db.json` 등)로 확인한다.

### ④ 파일 요약 표
파일 / 분류 / 역할 / 주요 의존성. 다이어그램에 다 담기지 않는 정보를 보조한다.

코드에서 발견한 구조적 문제(예: 상태가 초기화되지 않는 흐름)가 있으면 다이어그램 아래
"참고" 상자로 짧게 적는다. 고치지는 않는다.

## 3. HTML 생성: `docs/architecture/index.html`

- 단일 HTML 파일. Mermaid는 CDN에서 **버전을 고정**해 로드한다(버전이 바뀌어 렌더가 깨지는 것 방지).
  ```html
  <script src="https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.min.js"></script>
  <script>mermaid.initialize({ startOnLoad: true, theme: 'default', securityLevel: 'loose' });</script>
  ```
  다이어그램은 `<pre class="mermaid">...</pre>`에 넣는다.
- 구성: 제목·생성일 → 범례 → ① 의존성 → ② 상태 흐름 → ③ 데이터 흐름 → ④ 파일 표
- 각 다이어그램 위에 한국어 설명 1~2줄. UI 문구는 한국어.
- Mermaid 파싱 에러를 피하려면:
  - 괄호·콜론·슬래시·`<>`가 들어간 라벨은 `["..."]`로 감싼다
  - HTML 안이므로 라벨의 `<`, `>`는 `&lt;`, `&gt;`로 쓰거나 피한다
  - 노드 ID는 영문/숫자만 사용
- 이미 파일이 있으면 덮어쓴다(항상 현재 코드 기준).
- 오프라인에서는 CDN 로드가 안 되므로, 사용자가 오프라인 환경이라고 하면
  `mermaid.min.js`를 `docs/architecture/`에 내려받아 상대경로로 참조한다.

## 4. 검증

- 1단계에서 수집한 모든 파일·컴포넌트가 ① 다이어그램에 빠짐없이 등장하는지 대조한다.
- 다이어그램 블록의 문법을 확인한다. `npx` 사용이 가능하면 각 블록을 `.mmd`로 꺼내
  `npx -y @mermaid-js/mermaid-cli -i x.mmd -o x.svg`로 렌더 테스트한다
  (첫 실행은 Chromium 다운로드로 느릴 수 있음). 실패하면 에러 메시지대로 고친다.
  도구를 쓸 수 없으면 위 파싱 규칙을 기준으로 직접 검토한다.

## 5. 브라우저 열기

OS에 맞는 명령으로 연다.
```bash
case "$(uname)" in
  Darwin) open docs/architecture/index.html ;;
  Linux)  xdg-open docs/architecture/index.html ;;
  *)      start docs/architecture/index.html ;;  # Windows(Git Bash)
esac
```

마지막으로 사용자에게 생성 경로, 그린 다이어그램 목록, 발견한 참고 사항을 짧게 보고한다.
