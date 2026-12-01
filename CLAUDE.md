# CLAUDE.md

이 파일은 이 저장소에서 작업하는 Claude Code에게 프로젝트 맥락을 제공합니다.

## 프로젝트 목적

React 19 + TypeScript + Vite 기반의 **노트 CRUD 앱 실습(강의용) 프로젝트**.
백엔드는 JSON Server(`db.json`)로 대체하며, 강의를 진행하며 기능을 점진적으로 추가하는 것이 목적이다.
(예: `src/types/note.ts`의 `tags` 필드는 "강의에서 추가할 것"으로 표시되어 있음)

## 명령어

| 명령어           | 설명                                                      |
| ---------------- | --------------------------------------------------------- |
| `npm run dev`    | Vite(5173) + JSON Server(3001) 동시 실행 (`concurrently`) |
| `npm run server` | JSON Server만 실행                                        |
| `npm run build`  | `tsc` 타입체크 후 `vite build`                            |
| `npm run lint`   | ESLint (`--fix` 포함 → 파일을 자동 수정함)                |
| `npm run format` | Prettier 전체 포맷                                        |
| `npm test`       | Vitest 1회 실행 (`npm run test:watch`는 감시 모드)        |

- 단일 테스트: `npx vitest run <파일경로>` 또는 `npx vitest run -t "<테스트명>"`
- 테스트 파일은 **아직 없음** (jsdom + jest-dom, `globals: true` 환경만 구성됨)

## 커밋 규칙

husky 훅이 커밋 시 자동 검사한다 (설정: `commitlint.config.js`, `package.json`의 `lint-staged`).

- `pre-commit`: stage된 `ts/tsx`에 `eslint --fix` + `prettier`, `js/json/css/md/html`에 `prettier`.
  ESLint 에러가 있으면 커밋 실패
- `commit-msg`: 형식 `타입: 제목` + 빈 줄 + **본문 최소 2줄** (트레일러 `Co-Authored-By:` 등은 줄 수 제외)
  - 타입: `feat` `fix` `docs` `style` `refactor` `perf` `test` `build` `ci` `chore` `revert` `init`
  - 제목·본문은 한국어로 작성 (관례, 검사 대상 아님). 대소문자 제한 없음 (`subject-case` 꺼짐)
- 한 줄 `-m`은 실패하므로 `-m`을 여러 번 쓰거나 heredoc으로 작성

## 기술 스택

React 19 · TypeScript 5 (strict, `noUnused*`) · Vite 6 · Tailwind CSS v4 (`@tailwindcss/vite`, config 파일 없음)
· 상태관리 React Context · 네이티브 `fetch` + JSON Server · Vitest + Testing Library · ESLint 9 flat + Prettier

## 디렉터리 구조

```
db.json                      # JSON Server 데이터 (dev 중 저장/삭제 시 실제 파일이 변경됨)
src/
├── main.tsx / App.tsx       # 엔트리 / UI 선택 상태 보유 + 화면 조립
├── index.css                # Tailwind import + @theme 디자인 토큰
├── types/note.ts            # Note 인터페이스
├── api/notes.ts             # fetch 기반 CRUD 함수
├── context/NotesContext.tsx # NotesProvider + useNotes 훅
└── components/              # Layout, NoteList, NoteItem, NoteEditor
```

## 상태관리 방식

상태는 **3계층**으로 분리한다. 새 상태를 추가할 때 어느 계층인지 먼저 정한다.

| 계층              | 위치                              | 예                                          |
| ----------------- | --------------------------------- | ------------------------------------------- |
| 서버 데이터       | `NotesContext`                    | `notes`, `loading`, `error`                 |
| UI 선택 상태      | `App`의 `useState` → props로 전달 | `selectedNoteId`, `isCreating`              |
| 폼 초안/로컬 상태 | 각 컴포넌트 `useState`            | `NoteEditor`의 `title`, `content`, `saving` |

- 파생 값은 저장하지 않고 렌더 시 계산 (`notes.find((n) => n.id === selectedNoteId)`)
- 배열 갱신은 항상 함수형 업데이트 + 불변 연산: 추가 `[...prev, x]`, 수정 `map`, 삭제 `filter`
- Context 액션은 **API 성공 후** 로컬 state 갱신 (낙관적 업데이트 없음)
- 초기 로드는 Provider 마운트 시 `useEffect`에서 1회. `useMemo`/`useCallback` 미사용
- Context는 `createContext<T | null>(null)` + 훅에서 null 체크 후 throw, Provider·훅은 같은 파일

## API 호출 패턴 (`src/api/notes.ts`)

- 리소스당 파일 1개, **엔드포인트당 `async` 함수 1개**, 반환 타입 명시 (`Promise<Note>` 등)
- `const res = await fetch(...)` → `if (!res.ok) throw new Error('Failed to ...')` → `return res.json()`
- 생성 `POST`, 수정 `PATCH`(부분 수정), 삭제 `DELETE`(반환 `void`)
- `createdAt`/`updatedAt`는 **클라이언트에서** ISO 문자열로 생성해 전송
- 입력 타입: 생성 `Omit<Note, 'id' | 'createdAt' | 'updatedAt'>`, 수정 `Partial<Note>`
- 컴포넌트는 API를 직접 호출하지 않는다 → 반드시 Context 액션을 거친다
- Context에서는 `import * as api from '../api/notes'`로 네임스페이스 import

## 컴포넌트 구현 패턴

- **named export 함수 컴포넌트** (`export function X`). `App`만 default export
- Props는 컴포넌트 바로 위에 `interface XxxProps`로 정의하고 인자에서 구조분해
- 역할 구분
  - 컨테이너: `useNotes()`를 직접 호출 (`NoteList`, `NoteEditor`)
  - 프레젠테이션: props만 사용 (`Layout`, `NoteItem`)
  - 레이아웃은 `ReactNode` 슬롯(`sidebar`, `main`) 주입 방식
- 로딩/에러/빈 상태는 **early return** (훅 호출 이후에 위치)
- 비동기 핸들러: `setSaving(true)` → `try/catch/finally` → 실패 시 `console.error(e)`
- **에러 처리는 `console.error`만 사용한다. `alert` 금지.** Context 액션의 Promise는 호출하는
  컨테이너 컴포넌트의 `handleX`에서 `try/catch`로 반드시 처리 (예: `NoteList.handleDelete`)
- 카드 내부 버튼은 `e.stopPropagation()`으로 부모 클릭 차단
- JSX 섹션 주석은 한국어 `{/* 헤더 */}`, UI 문구도 한국어, 날짜는 `toLocaleDateString('ko-KR')`
- 스타일: Tailwind 유틸리티 인라인, 색상은 `@theme` 토큰(`bg-card`, `text-muted-foreground` 등),
  버튼 공통 `rounded-xl text-sm font-semibold cursor-pointer hover:opacity-75`

## 네이밍 패턴

| 대상               | 규칙                                         | 예                                       |
| ------------------ | -------------------------------------------- | ---------------------------------------- |
| 컴포넌트 파일/이름 | PascalCase, 파일명 = 컴포넌트명              | `NoteItem.tsx`                           |
| Props 타입         | `컴포넌트명 + Props`                         | `NoteItemProps`                          |
| 콜백 props         | `on` + 동사                                  | `onSelect`, `onDelete`, `onDone`         |
| 내부 이벤트 핸들러 | `handle` + 동사                              | `handleSave`, `handleNewNote`            |
| API 함수           | `fetch/create/update/delete` + 리소스        | `fetchNotes`, `createNote`, `deleteNote` |
| Context 액션       | API와 **같은 이름** (`create/update/delete`) | `createNote`, `updateNote`, `deleteNote` |
| Context / 훅       | `XxxContext`, `XxxProvider`, `useXxx`        | `NotesProvider`, `useNotes`              |
| 선택 ID            | `selectedXxxId: string \| null`              | `selectedNoteId`                         |
| 실패 메시지        | API는 영어 `Failed to ...`, UI는 한국어      |                                          |

> CRUD 동사는 계층과 관계없이 `create/update/delete`로 통일한다 (`add/edit/remove` 사용 금지).
> Context 안에서는 `api.createNote`처럼 네임스페이스로 API 함수와 구분된다.

- 코드 포맷(Prettier): 세미콜론 O, 작은따옴표, 2칸, trailing comma `all`, printWidth 100

## ⚠️ 일관성 없는 패턴 (수정 전 확인 필요)

새 코드에서 어느 쪽을 따를지 정해지지 않은 부분. 임의로 통일하지 말고 사용자에게 확인한다.

1. **boolean 네이밍**: `isSelected`, `isCreating`은 `is` 접두사, `loading`, `saving`은 접두사 없음
2. **에러 처리 위치**: 초기 조회 실패만 Context `error` state로 화면에 표시하고,
   생성/수정/삭제 실패는 컴포넌트에서 `console.error`로만 처리
3. **Context 액션 시그니처**: `createNote(title, content)`(개별 인자) vs `updateNote(id, updates)`(객체),
   API `createNote`는 객체를 받음. 또 `Partial<Note>`라서 `id`/`createdAt`까지 수정 가능
4. **스타일 지정 방식**: 대부분 Tailwind 클래스지만 `Layout`에서만 인라인 `style` 사용
   - `fontFamily: 'Boogaloo'` → `@theme`에 `--font-display`가 있으니 `font-display`로 쓸 수 있음
   - `height: calc(100vh - 65px)` → 헤더 높이를 하드코딩 (`h-[...]`도 아님)
5. **디자인 토큰 미사용**: `--radius` 토큰은 정의만 되어 있고 실제로는 `rounded-xl/2xl/3xl` 직접 사용.
   그림자 `shadow-[0_2px_12px_rgba(0,0,0,0.07)]` 류 임의값이 여러 파일에 반복
6. **핸들러 정의**: 대부분 `handleX` 함수로 분리하지만 `NoteItem`의 삭제 버튼은 JSX 인라인 화살표 함수
7. **파일/폴더 단·복수**: `types/note.ts`(단수) vs `api/notes.ts`(복수), `components/`(복수) vs `context/`(단수)
8. **API 설정**: `API_URL`이 하드코딩 (`.env`는 gitignore에 있지만 `import.meta.env` 미사용).
   요청마다 `headers`를 반복 작성하고 공통 fetch 헬퍼 없음

## 알려진 동작상 문제

- 새 노트 저장 후 `handleDone`이 `isCreating=false`만 하고 새 노트를 선택하지 않아 빈 화면으로 돌아감
- 선택된 노트를 삭제해도 `selectedNoteId`가 초기화되지 않음
- `NoteEditor`의 동기화 `useEffect`는 deps를 `[selectedNoteId, isCreating]`로 제한 (`eslint-disable-line`)
