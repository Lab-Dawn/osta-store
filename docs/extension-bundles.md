# withlab 확장 꾸러미 (manifest 3)

2026-12-08. `docs/plugins.md`(manifest 2)를 넓힌다. 2단계(꾸러미, 스토어, 승인과 서명, 로컬 화면, 개발 모드, §14)와 3단계(호스트, 호스트 API, 데몬 넓히기, 앱이 그려 주는 부품, §15)까지 만들었다. 해라 옮기기(§9)는 4단계다.

## 1. 무엇을 하려는가

확장이 자기 화면과 PC 에서 도는 코드를 꾸러미 하나에 실어 온다. VSCode 확장처럼 앱은 그 꾸러미를 받아 자기 안에서 띄운다. 확장이 웹서버를 따로 둘 필요가 없다.

지금(manifest 2)은 확장 화면이 `service` 웹 주소를 webview 로 여는 방식뿐이다. 그래서 해라처럼 화면과 PC 쪽 동작(자동화, 리뷰 파일, 캡처)이 많은 기능은 앱 본체에 들어가 있고, 고칠 때마다 앱을 새로 배포해야 한다.
지난 60일 동안 해라 화면 커밋은 52개, main 쪽 해라 코드 커밋은 56개였고, 화면 커밋 가운데 30개가 main 쪽도 함께 고쳤다. 화면만 옮겨서는 모자라고, PC 쪽 코드도 확장이 실어 와야 한다.

목표는 하나다. 해라를 고쳐 내보낼 때 앱 배포 없이 팀 스토어에 새 버전을 올리는 것으로 끝나야 한다.

## 2. 두 겹

| 겹 | 도는 곳 | 할 수 있는 것 | 누가 올릴 수 있나 |
|---|---|---|---|
| 화면(`ui`) | 앱 안의 webview(샌드박스, `withlab-ext://<id>/`) | 다리(`window.withlab`)로 동의한 권한만 | 누구나(지금 확장과 같다) |
| 호스트(`host`) | 확장마다 따로 띄우는 Node 프로세스(Electron `utilityProcess`) | Node 가 할 수 있는 것 전부와 앱이 빌려주는 호스트 API | 관리자가 승인한 버전만 돈다 |

호스트는 Node 로 돌아 파일과 프로세스에 그대로 닿는다. 가둘 방법이 없으므로 앱은 호스트 코드를 가두려 하지 않고, 회사 관리자가 승인해 서명한 버전만 돌린다(§5).
비밀번호, 토큰 같은 비밀은 호스트에도 주지 않는 것을 기본으로 하고, 앱이 직접 넣는다(§7-2).

## 3. 꾸러미 형식

꾸러미는 zip 파일 하나(`<id>-<버전>.wlx`)다.

```
manifest.json          manifest 3
ui/                    화면 번들(빌드한 결과). index.html 이 들어가는 곳
host/host.js           호스트 코드(한 파일로 묶은 ESM). 없으면 화면만 있는 확장
assets/                아이콘 등
```

```jsonc
{
  "manifest": 3,
  "id": "haera", "name": "해라", "version": "2.0.0", "author": "withlab",
  "description": "...", "category": "협업",
  "service": "http://192.168.210.150:3040",   // 있으면 지금처럼 토큰의 aud, AI 도구 호출, MCP 의 기준. 없어도 된다

  "ui": {
    "pages": [{ "name": "해라", "path": "/index.html", "menu": "main", "icon": "assets/menu.svg" }],   // menu: main(주 메뉴), more(더 보기), none(링크로만)
    "widgets": [{ "name": "내 이슈", "path": "/widget.html", "height": 180 }]
  },
  "host": { "main": "host/host.js", "minApp": "0.1.170" },

  "ai": { "mcp": { "url": "/api/mcp" }, "instructions": "..." },   // manifest 2 그대로. 호스트가 등록하는 도구는 §7-4
  "auth": { "kind": "user-token", "...": "..." },                  // manifest 2 그대로
  "permissions": ["host", "claude-sessions", "capture", "secrets", "workspace", "notifications"]
}
```

- 꾸러미 안의 모든 경로는 꾸러미 안쪽 상대 경로여야 한다(`..`, 절대 경로, 심볼릭 링크는 검증에서 막는다).
- 크기는 압축해서 20MB, 풀어서 60MB, 파일 2,000개까지다.
- `host.minApp` 보다 낮은 앱은 그 버전을 받지 않고 지난 버전을 계속 쓴다(호스트 API 가 아직 없는 앱에서 깨지지 않게).
- manifest 1, 2 는 지금처럼 그대로 동작한다.

## 4. 만들기와 올리기

- `@withlab/plugin-sdk` 에 `withlab-ext` 명령을 둔다.
  - `withlab-ext pack` 은 manifest 를 검증하고 `ui/`, `host/` 를 묶어 `.wlx` 를 만든다.
  - `withlab-ext dev <폴더>` 는 개발 중인 확장을 내 앱에 바로 붙인다(§10).
- 화면 부품은 `@withlab/ui`(`packages/ui`)로 쓴다. 앱의 `renderer/src/ui` 와 아이콘을 그대로 다시 내보내는 얇은 패키지다. 부품을 고칠 곳은 지금처럼 앱의 `renderer/src/ui` 이고, 이 저장소 안의 확장은 같은 부품과 색 토큰을 쓴다.
  화면 진입점에서 `import '@withlab/ui/styles.css'` 를 부르고, 맨 위 부품에서 `useWithlabTheme()` 을 부르면 앱의 밝게 · 어둡게를 따라간다.
  `Markdown` 은 앱의 파일 미리보기(`window.withlab.files`)에 기대서 아직 넣지 않았다(해라를 옮길 때 다룬다). 저장소 밖에서 쓰도록 사내 패키지로 내놓는 것은 아직이다.
- 올리기는 앱의 「팀 스토어에 올리기 › 꾸러미 파일」에서 `.wlx` 파일을 고른다(`POST /api/store/bundle`, content-type `application/vnd.withlab.bundle+zip`). 지금의 웹 주소, manifest 주소 올리기는 그대로 둔다.
  manifest 주소로는 manifest 3 을 올리지 못하고, 꾸러미 확장을 manifest 주소로 덮어쓰지도 못한다.
- 서버(`apps/server/src/store-bundles.ts`)는 꾸러미를 받아 다시 검증하고 sha256 을 직접 센 뒤 디스크(`<서버 데이터>/ext-bundles/<팀>/<id>/<버전>.wlx`, `BUNDLES_DIR`)에 둔다.
  DB 는 버전마다 `store_bundles` 한 줄(버전, manifest, 해시, 크기, 호스트, 승인, 서명)이고, `store_plugins.current_bundle` 이 지금 설치되는 버전을 가리킨다(`014_store_bundles.sql`).
- 같은 버전 번호로 다시 올리거나 더 낮은 버전을 올리면 거절한다. 버전은 올라가기만 한다.

## 5. 관리자 승인과 서명

- 호스트가 없는 꾸러미는 올리면 바로 쓸 수 있다(지금 확장과 같다).
- 호스트가 있는 꾸러미는 「승인 기다림」 상태로 올라간다. 팀 스토어에는 보이지만 설치, 업데이트는 되지 않는다.
- 관리자는 스토어 상세에서 바뀐 파일 목록과 호스트 코드 크기, 권한, 지난 승인 버전과의 차이를 보고 승인한다(`GET …/bundle/<버전>/review`, `POST …/approve`). 올리기, 승인, 내리기는 audit_log 에 남긴다.
  담당자와 관리자는 승인 대기 버전을 받아 볼 수 있고 내릴 수 있다. 팀원은 승인된 버전만 받는다.
- 승인하면 서버가 회사 서명 키(지금 확장 토큰에 쓰는 Ed25519 키, `plugin-tokens.ts`)로 서명해 둔다. 서명하는 글은 `approvalPayload`(plugin-sdk `bundle.ts`)로
  `withlab-bundle-approval:v1` 머리 뒤에 팀, id, 버전, sha256, 호스트 여부를 한 줄씩 적은 것이다. 머리가 있어 JWT 서명 입력과 섞이지 않는다. 호스트가 없는 꾸러미는 올리는 즉시 같은 방법으로 서명한다.
- 앱은 호스트를 띄우기 전에 그 서명을 회사 공개키(`/.well-known/jwks.json`)로 확인하고, 내려받은 파일의 sha256 이 서명된 값과 같은지 본다. 하나라도 어긋나면 호스트를 띄우지 않고 화면에 까닭을 보인다.
- 설치 동의 화면에는 「이 확장은 이 PC 에서 코드를 실행합니다(관리자 승인: <이름>, <날짜>)」를 보인다. 호스트가 새로 생기거나 권한이 늘면 다시 동의를 받는다(지금 `addedConsent` 를 넓힌다).
- 로그인 없이 혼자 쓰는 앱(회사 서버 없음)은 스토어가 없으므로 개발 모드(§10)로만 호스트를 돌린다.

## 6. 앱에서 받고 풀기

- 설치나 업데이트 때 앱이 `GET /api/store/<id>/bundle/<버전>` 으로 꾸러미를 받는다(로그인한 사람, 그 팀 것만).
- `<데이터>/extensions/<id>/<버전>/` 에 임시 이름으로 푼 뒤 이름을 바꿔 끼운다. 받은 원본(`.withlab-bundle.wlx`)과 확인한 정보(`.withlab-bundle.json`)도 그 폴더에 남긴다.
  바로 전 버전 하나를 남겨 「v<이전> 으로 되돌리기」를 할 수 있게 한다. 되돌릴 때는 남긴 원본의 해시가 받을 때와 같은지 다시 보고, 되돌린 버전은 더 새 버전이 나올 때까지 다시 받지 않는다(`skipVersion`).
- 업데이트하면 화면을 다시 읽고 호스트를 다시 띄운다. 호스트가 일을 하고 있으면(§7-6 `busy()`) 끝날 때까지 기다렸다가 바꾼다. 해라 자동화가 도는 중에 갈아끼우지 않기 위해서다.
- 확장의 데이터는 버전 폴더가 아니라 `<데이터>/extensions-data/<id>/` 에 둔다. 버전을 바꾸거나 되돌려도 남는다. 확장을 지울 때 「데이터도 지우기」를 고르면 지운다.

## 7. 호스트

### 7-1. 띄우기

- 확장마다 `utilityProcess.fork` 하나. 앱의 시작 코드(`out/main/ext-host.js`, 소스 `src/ext-host/boot.ts`)가 호스트 API 를 만든 뒤 확장의 `host.main` 을 읽는다. `host.main` 이 `activate(withlab)` 를 내보내면 그것을 부른다. `.mjs` 면 ES 모듈로 읽는다.
- 환경 변수는 비우고 `PATH`, `HOME`, 언어 값(윈도우는 `SystemRoot` 등 실행에 꼭 필요한 값)만 준다. 작업 폴더는 그 확장의 데이터 폴더(`<데이터>/extensions-data/<id>`)다.
- 앱과는 `process.parentPort` 로 말한다. 화면 메서드와 busy 는 30초, 도구는 2분(`long` 이면 15분) 제한이 있고, 호스트가 늦게 답해도 앱 화면은 멈추지 않는다.
- 띄우기 전에 풀어 둔 꾸러미 파일 전부를 받을 때 확인한 해시와 다시 견준다. 하나라도 다르면 띄우지 않고 「풀어 둔 파일이 받을 때와 달라요」로 보인다.
- 호스트가 죽으면 10분 안에 세 번까지 다시 띄운다. 그래도 죽으면 끄고 알림을 띄운다. 앱, 터미널, Claude Code 는 그대로 돈다.
- 끈 확장, 승인되지 않은 버전, `minApp` 이 맞지 않는 버전은 띄우지 않는다.

### 7-2. 호스트 API (`@withlab/plugin-sdk/host`)

호스트 코드는 `import { withlab } from '@withlab/plugin-sdk/host'` 로 앱 기능을 부른다. 권한마다 열리는 것이 다르다.

| 묶음 | 권한 | 하는 일 |
|---|---|---|
| `withlab.data` | (늘) | 데이터 폴더 경로, 앱 버전, 플랫폼 |
| `withlab.ui` | (늘) | 화면이 부르는 메서드 등록(`handle`), 화면에 이벤트 보내기(`emit`)(§8-3) |
| `withlab.busy`, `withlab.status` | (늘) | 지금 바꾸면 안 되는 일을 하는지 알려 줄 함수, 확장 목록에 보일 상태 한 줄(§7-6) |
| `withlab.service` | `service` 가 있을 때 | 그 확장의 서비스 부르기(`request(path)`, `mcp(tool)`). 토큰은 앱이 붙이고 호스트에 주지 않는다. service 밖 주소, `authorization`, `cookie` 머리는 받지 않는다 |
| `withlab.claude` | `claude-sessions` | 세션 만들기(`create`, 자리 `ext:<id>`, 주인 `<id>[-<kind>]:<키>`, `prompt` 를 주면 첫 말도 보낸다), 말 보내기, 재우기, 닫기, 목록, 진행 상황(`live`), 상태와 답 소식(`on`). 이 확장이 만든 세션만 다룬다. 세션 계정과 모델은 `options` 로 넘긴다 |
| `withlab.tools` | `claude-tools` | Claude 에 줄 도구 등록과 처리(§7-4) |
| `withlab.capture` | `capture` | 숨은 창 열기(`open`, 저장소 `persist:ext-<id>-capture-<profile>`), 단계 밟기(`step`, 해라 캡처와 같은 단계), 찍기(`shot`, 2배 크기 WebP 를 데이터 폴더 `captures/` 에), `eval`, `url`, `close`, 글을 그림으로(`render`, 스크립트와 바깥 주소 없이), WebP 로 줄이기(`webp`, 데이터 폴더 안 파일만). 대상은 숨은 창 id 또는 이 확장이 띄운 브라우저 부품 id |
| `withlab.secrets` | `secrets` | 이 확장 몫의 키체인 칸(`get`, `set`, `has`). `set(이름, 값, { writeOnly: true })` 로 쓴 칸은 다시 읽지 못하고, 다시 써도 풀리지 않는다. 로그인 계정은 `account:<이름>` 칸에 `{ user, password, loginUrl }` 를 writeOnly 로 두면 `capture.step({ login: 이름 })` 에서 앱이 화면에 넣는다. `as` 를 함께 주면 밟은 단계 기록과 결과 글에는 그 이름을 쓴다(칸 이름에 앞붙이를 단 확장용) |
| `withlab.workspace` | `workspace` | 작업 메뉴에 폴더 더하기, 폴더 고르기 창, 세션을 작업 화면에서 열기, 그 세션 옆 패널에 브라우저 열기(이 확장이 만든 세션이나 사람의 작업 세션만. 다른 확장의 세션은 안 된다), 새 세션 입력칸에 글 넣기(`prompt`) |
| `withlab.notify` | `notifications` | 앱 알림 |
| `withlab.app` | (늘) | `app_screen` 결과에 붙일 이 확장 화면의 한 줄(`setScreen`). 확장이 알린 글이라고 밝혀 붙인다 |

키체인 칸 이름은 `ext:<id>:<이름>` 이다(이름은 영문, 숫자, `. : _ -` 80자). 다른 확장의 칸과 앱 칸에는 닿지 않는다. 칸 목록과 writeOnly 표시는 앱 데이터 폴더(`extensions-secrets/<id>.json`)에 두고, 값은 키체인에만 둔다.
`app_navigate` 로 확장 화면에 온 요청을 호스트가 받는 일반 길은 아직 없다. 해라 이슈 열기(`app_navigate` 의 `haera_issue`)만 앱이 해라 화면을 연 뒤 해라 호스트의 `openIssue` 를 부른다.

### 7-3. 앱이 지키는 것

- 확장 id 는 호스트 프로세스가 말하는 값을 믿지 않는다. 앱이 띄운 프로세스와 그 포트로 정한다.
- 확장 토큰, Claude 계정 토큰, SSH 비밀번호는 호스트에 가지 않는다.
- 원격 팀원이 보낸 말로 시작된 턴에서는 이 확장의 도구도 끈다(지금 `withlab-ext` 규칙 그대로).

### 7-4. Claude 도구

- 호스트가 `withlab.tools.register([{ name, description, inputSchema, readOnly, long, run }])` 로 도구를 올리면 지금의 `withlab-ext` 서버에 `<id>__<name>` 으로 더해진다. Claude 에는 `mcp__withlab-ext__haera__capture` 처럼 보인다. 호스트가 돌 때만 목록에 있다.
- 부르면 데몬에서 앱(main)으로 오고, 앱은 그 확장 호스트에 넘긴다(`plugin-tools.ts` 의 길에 「호스트」 갈래를 더했다). `run(input, { sessionId })` 이 글을 돌려주면 글로, `{ content, isError }` 면 그대로(글과 그림만) Claude 에 간다.
- `long: true` 는 오래 걸리는 도구다. 데몬은 이 표시가 있는 도구를 15분까지 기다린다(아니면 2분).
- `withlab.tools.gate(fn)`: 이 확장이 만든 세션에서 Claude 가 도구(어느 도구든)를 부르기 직전에 앱이 묻는다. `tool` 은 Claude 가 보는 이름 그대로다(`mcp__withlab-ext__<id>__<name>`, `mcp__withlab__<name>`, `Bash` …). 까닭 글을 돌려주면 그 글로 막는다. 사람의 작업 세션과 다른 확장의 세션에서는 묻지 않는다.
- 도구 이름이 바뀌므로 해라 자동화 지시문도 새 이름으로 바꿨다. 옛 이름(`mcp__withlab__haera_*`)을 넘겨 주는 길은 만들지 않는다(2026-12-09 결정: 업데이트 때 해라 자동화를 꺼 두므로 옛 이름을 부를 자동화 세션이 없다). 업데이트 전에 띄워 둔 세션이 옛 이름을 부르면 「없는 도구」가 되고, Claude 는 도구 목록에서 새 이름을 찾아 이어 간다.

### 7-5. 데몬

해라 전용으로 박아 둔 값을 확장마다 쓸 수 있게 넓힌다. 데몬과 주고받는 형식이 바뀌므로 `DAEMON_VERSION` 을 올린다.

- 세션 자리 `place: 'haera'` 를 `place: 'ext:<id>'` 로 넓혔다. 이미 있는 `haera` 세션은 `ext:haera` 로 읽는다(`extOfPlace`).
- 주인 `haera:<키>`, `haera-review:<키>` 는 그대로 쓰되, 「이 확장의 사용법을 빼는 세션」을 주인 앞부분 대신 세션의 자리로 정한다. 자리가 없는 옛 해라 세션은 주인 앞부분으로 본다.
- 같은 주인의 세션을 다시 주는 것은 자리가 같은 확장일 때만이다(다른 확장이 같은 주인 이름을 대도 받지 못한다).
- 자동화 임시 폴더 정리(`reapAutomationOrphans`)는 해라 폴더와 확장마다 호스트에 알려 준 임시 폴더(`withlab.data.tmpDir` = `extensions-data/<id>/tmp`)를 본다.
- 확장 세션이 일하는 중이면 데몬 바꿔 끼우기를 기다린다(해라 자동화 세션과 같다).

### 7-6. 호스트가 앱에 알려 주는 것

- `busy()`: 지금 바꾸면 안 되는 일을 하고 있는지. 팀 스토어 새 버전으로 바꾸기 전에 본다(바쁘면 다음 확인 때 바꾼다). 앱을 끌 때는 묻지 않고 호스트를 끈다.
- 상태: 스토어 상세의 「이 PC 에서 도는 코드」 칸에 「돌고 있어요, 띄우는 중이에요, 멈췄어요」와 호스트가 알린 한 줄, 멈춘 까닭이 보인다. 멈췄으면 「다시 띄우기」.

## 8. 화면

### 8-1. 띄우기

- `withlab-ext://<id>/<경로>` 를 앱이 `protocol.handle` 로 그 확장의 버전 폴더 `ui/` 에서 읽어 준다. 폴더 밖 경로는 404 다.
- webview 는 지금처럼 확장마다 partition(`persist:plugin-<id>`)이고, 샌드박스에 preload 는 다리(`plugin-bridge`)만 넣는다. 허용 목록(`lockDownWebviews`)에 이 주소를 더한다.
- 처리기는 확장마다 자기 저장소(partition)에만 단다. 그래서 한 확장의 화면은 다른 확장의 꾸러미 주소를 읽을 수 없다. 꾸러미 `ui/` 폴더 밖 경로(`..`, 인코딩한 `%2e%2e` 등)는 404 다.
- 응답에 CSP 를 붙인다(`cspFor`). 스크립트는 꾸러미 파일만(인라인, eval 은 막힌다), 스타일은 인라인도 된다, 그림은 data · blob 도 된다, `service` 가 있으면 `connect-src` 에 그 출처를 더한다.
- 이동은 같은 확장 주소 안에서만 한다. 밖으로 나가는 링크는 바깥 브라우저로 연다.
- 다리의 출처 확인은 `withlab-ext://<id>` 와 webview partition 의 id 가 같은지로 한다(지금 `service` 출처 확인과 같은 자리).

### 8-2. 테마

- 색 토큰(`--color-*`)은 `@withlab/ui/styles.css` 로 꾸러미에 함께 실린다. 앱은 밝게인지 어둡게인지만 알려 준다: 다리 `withlab.theme()`(권한 없이)과 바뀔 때 `withlab.on('theme', fn)`.
- 확장 화면도 색을 박아 넣지 않고 이 토큰을 쓴다(앱 화면 규칙과 같다).

### 8-3. 화면과 호스트

- 화면은 `withlab.host.call(method, ...args)` 로 자기 호스트를 부르고 `withlab.host.on(event, fn)` 로 이벤트를 받는다. 다른 확장의 호스트에는 닿지 않는다.
- 화면을 닫았다 열어도 상태는 호스트에 있으므로 이어진다.

### 8-4. 앱이 그려 주는 부품

webview 안에는 Claude 세션 화면(`ClaudeView`)과 다른 webview 를 넣을 수 없다. 화면이 자리를 알려 주면 앱이 webview 위 그 자리에 그린다.

```ts
const v = await withlab.view.mount({ kind: 'claude-session', sessionId }, el);   // el 의 자리와 크기를 따라간다
v.setVisible(false); v.unmount();
const b = await withlab.view.mount({ kind: 'browser', profile: 'review-<계정>', url }, el);
```

- `withlab.view.mount` 는 다리가 `ResizeObserver`, 스크롤, 짧은 주기로 그 요소의 사각형을 앱에 알리고, 앱 렌더러(`PluginFrame`)가 그 webview 위 그 자리에 부품을 덮어 그린다. 화면 안 대화상자가 그 자리를 덮을 때는 확장이 `setVisible(false)` 로 숨긴다. 화면이 다른 주소로 옮겨 가거나 닫히면 앱이 부품을 내린다.
- 브라우저 부품의 주소는 `navigate(url)` 로 바꾼다.
- `claude-session` 은 그 확장이 만든 세션만 그릴 수 있다.
- `browser` 는 확장마다 따로 저장소(`persist:ext-<id>-<profile>`)를 쓴다. 캡처, 주소, 계정 로그인, 단계 재현은 호스트 API(`withlab.capture`)로 그 브라우저 id 를 넘겨 앱이 한다. 지금의 「이 webview 의 주인이 이 창인가」 확인은 「이 브라우저 부품을 이 확장이 띄웠나」로 바뀐다.
- `withlab` MCP 의 `review_browser` 도구는 해라 확장 도구로 옮긴다.

## 9. 해라 옮기기

| 지금 | 옮겨 갈 곳 |
|---|---|
| `renderer/src/pages/Haera*.tsx`, `haera-api.ts` | 해라 확장 `ui/` |
| `main/haera-factory.ts`, `haera-local.ts`, `haera-repos.ts`, `haera-table.ts` | 해라 확장 `host/` |
| `main/haera-tools.ts`, `haera-scenes.ts` 의 창 띄우기와 찍기 | 앱의 `withlab.capture`(누구나 쓰는 기능으로). 해라 몫의 판단은 호스트로 |
| `main/haera-accounts.ts` | 앱의 `withlab.secrets`(writeOnly) |
| `shared/withlab-tools.ts` 의 `haera_*`, `review_browser` | 해라 호스트가 등록하는 도구 |
| `main/index.ts` 의 `haera:*` IPC(약 130줄), `nav-tools.ts` 의 해라 갈래, `App.tsx` 의 해라 메뉴 | 지운다. 메뉴는 manifest 의 `ui.pages` 로 |
| `samples/extensions/wraps/haera.json` | 해라 확장 꾸러미의 manifest |

- 데이터 옮기기(`main/haera-migrate.ts`, 테스트 `tests/haera-migrate.spec.ts`): 앱을 켤 때 확장 호스트를 띄우기 전에 앱이 한 번 한다.
  - 파일: `<데이터>/haera.json`, `haera-review/`, `haera-factory.json`, `haera-auto/` 를 `extensions-data/haera/` 아래로 옮긴다(복사가 아니라 옮기기. 새 자리에 이미 있으면 두지 않는다). 다 하면 `.from-app.json` 표시를 남기고 다시 하지 않는다.
  - 키체인: `haera-account:<스페이스>:<이름>` 을 `ext:haera:account:<스페이스>:<이름>`(writeOnly)과 `account-info:<스페이스>:<이름>`(아이디, 로그인 주소)으로, `haera-account:<스페이스>:_gitlab` 을 `ext:haera:gitlab:<스페이스>` 로 옮기고 옛 칸을 지운다. 확장이 이미 쓴 칸은 덮지 않는다. 로그에는 개수만 남긴다.
  - 화면 값: 앱 화면 localStorage 의 `haera-*`(마지막 스페이스, 이슈별 확인 표시, 리뷰 계정, 개발 서버 주소)는 창이 뜬 뒤 앱이 읽어 `extensions-data/haera/ui-carry.json` 에 두고 앱 화면에서 지운다. 확장 화면이 처음 뜰 때 호스트에서 한 번 받아 넣는다(이미 있는 값은 두고).
  - 리뷰 브라우저의 로그인 쿠키는 옮기지 않는다. 저장소 이름이 `persist:haera-review-<계정>` 에서 `persist:ext-haera-review-<계정>` 으로 바뀌어 한 번 다시 로그인한다(앱이 계정으로 넣으므로 사람이 할 일은 없다).
  - 옛 Haera(manifest 2) 확장을 지워도 이 데이터는 지우지 않는다. 꾸러미나 개발 중인 해라 확장을 지우면 그 확장 데이터와 키체인 칸을 지운다.
- 저장소: 해라 확장 소스는 이 저장소 `extensions/haera/` 에 둔다. 앱과 같은 테스트로 함께 검사하고, 배포만 따로 한다.
- 순서: 리뷰하기 화면을 먼저 옮겨 호스트 API 와 부품 덮어 그리기를 확인한다. 그다음 보드, AI 작업, 이슈 만들기를 옮기고, 마지막에 앱의 해라 코드를 지운다.

## 10. 개발 모드

- 스토어 「추가 › 주소로 추가 › 개발 중인 확장」에서 폴더를 고르면 그 폴더를 꾸러미 대신 쓴다(`withlab-ext dev` 명령은 아직 없다). 승인 없이 호스트를 띄운다(자기 PC 에서 자기 코드를 돌리는 것이므로). 목록에 「개발 중」으로 보인다.
- 화면은 `ui.devServer`(localhost 만)를 적으면 Vite 개발 서버를 바로 띄워 고치는 대로 바뀐다.
- 화면이나 manifest 를 고친 뒤에는 상세의 「폴더 다시 읽기」를 누른다. 호스트 폴더의 파일이 바뀌면 앱이 호스트를 알아서 다시 띄운다.
- 개발 중인 확장을 지워도 내 폴더는 건드리지 않는다.

## 11. 테스트

테스트는 사용자 옆에서 돈다는 규칙(`CLAUDE.md`)을 그대로 따른다.

- 꾸러미: 검증(경로 탈출, 크기, 버전), 서버 저장과 내려받기, 다른 팀이 받지 못하는지.
- 승인: 승인 전에는 설치되지 않는지, 서명이나 해시가 어긋나면 호스트가 뜨지 않는지.
- 화면: `withlab-ext://` 로 뜨는지, 폴더 밖 경로, 다른 확장의 다리와 호스트에 닿지 않는지, 테마가 따라가는지.
- 호스트: 죽으면 다시 뜨는지, 세 번 넘게 죽으면 꺼지고 앱은 그대로인지, 권한 없는 API 가 거절되는지, 다른 확장의 키체인 칸과 세션에 닿지 않는지.
- 도구: 호스트 도구를 가짜 claude 로 부르기, 원격 팀원 턴에서 꺼지는지, 옛 이름이 넘어가는지.
- 해라: `haera.spec.ts` 를 확장 화면을 보도록 바꿨다. 해라 화면은 `withlab-ext://haera/` 페이지(Playwright 에 페이지 하나로 보인다)에서, 앱이 덮어 그린 세션과 리뷰 브라우저는 앱 창의 `ext-overlays-haera` 안에서 찾는다. 확장 호스트에 넘길 시험용 환경 변수는 `WITHLAB_HOST_ENV`(이름 목록, 개발과 시험용. TOKEN, SECRET, KEY, PASS, KEYCHAIN 이 든 이름은 넘기지 않는다)로 준다.

## 12. 순서와 배포

1. 이 문서.
2. 꾸러미, 스토어 저장과 내려받기, 승인과 서명, `withlab-ext://` 화면, 다리 넓히기, 개발 모드, `@withlab/ui`.
3. 호스트(띄우기, API, 도구), 데몬 넓히기, 부품 덮어 그리기.
4. 해라 옮기기(리뷰하기부터). 2~4 를 묶어 앱을 한 번 배포한다. 해라 확장 첫 꾸러미를 함께 올리고 승인한다.
5. 휠 확대와 한글 단축키 수정을 해라 확장 새 버전으로 올려 앱 배포 없이 나가는지 확인한다.

앱 배포 전까지 운영 중인 앱은 지금의 해라를 그대로 쓴다. 새 앱은 해라 확장이 설치돼 있지 않으면 해라 메뉴를 보이지 않으므로, 팀 공용 설치로 해라 꾸러미를 먼저 올려 둔다.

옛 해라는 팀 스토어의 manifest 주소 항목(`…/wraps/haera.json`)으로 깔려 있다. 같은 항목에 해라 꾸러미를 올려 승인하면:

- 옛 앱(0.1.230 이하)은 꾸러미 항목을 업데이트 대상으로 보지 않으므로 지금의 해라를 그대로 쓴다.
- 새 앱은 manifest 주소로 깐 해라를, 같은 id 와 같은 주소의 스토어 항목이 꾸러미가 된 것을 보고 그 자리에서 꾸러미로 바꾼다(`team-store.ts checkVersions`). 지우고 다시 깔지 않으므로 해라 토큰, 옮긴 데이터, 키체인 칸이 그대로 남는다. 옛 해라 manifest 에는 권한이 없어 늘어난 권한(7개)의 동의 카드가 사람마다 한 번 뜨고, 「동의하고 업데이트」를 누르기 전까지 해라 메뉴는 보이지 않는다.
- 스토어에 그 주소 항목이 없이 주소로 바로 깐 사람은 바뀌지 않는다(다른 사람이 같은 id 의 꾸러미로 남의 확장을 바꾸지 못하게). 이런 사람은 해라를 지우지 말고 스토어에서 꾸러미를 설치하도록 따로 알려야 한다.

배포 순서: 중앙 서버(마이그레이션 `014_store_bundles.sql`, 꾸러미 API) → 해라 꾸러미(`extensions/haera`, `npm run pack`)를 관리자가 같은 스토어 항목에 올리고 바뀐 파일을 보고 승인 → 앱 배포(dist, release).

## 13. 정하지 않은 것

- 폰(안드로이드)에서 확장 화면을 보일지. 지금 폰은 원격으로 데스크톱 세션을 쓸 때만 확장 도구를 쓴다. 이번에는 데스크톱만 한다.
- 호스트의 메모리와 CPU 를 제한할지. 처음에는 확장 목록에 쓰는 양을 보이기만 한다.

## 14. 2단계에서 만든 것 (2026-12-08)

- plugin-sdk: manifest 3 타입과 검증(`index.ts`, 다시 검증해도 같은 결과), 꾸러미 읽기 · 쓰기 · 검증(`bundle.ts`, 바깥 라이브러리 없이), `withlab-ext pack`(`cli.ts`). 테스트 `tests/bundle.test.ts`.
- 중앙 서버: `store-bundles.ts`, `014_store_bundles.sql`. 테스트 `tests/store-bundles.test.ts`(다른 팀이 보지도 받지도 못하는지, 승인 전에는 받지 못하는지, 서명이 팀에 묶이는지 포함).
- 앱: `main/ext-bundles.ts`(받기, 해시 · 서명 확인, 풀기, 되돌리기, withlab-ext 처리기), `ext-bridge.ts`(꾸러미 출처, `theme`), `preload/plugin-bridge.ts`(`theme`, `on`), 스토어 화면(꾸러미 올리기, 승인 대기 검토 · 승인, 되돌리기, 개발 중인 확장). E2E `tests/ext-bundles.spec.ts`.
- `@withlab/ui`(`packages/ui`).
- 호스트 코드는 아직 돌리지 않는다. 호스트가 있는 꾸러미도 승인 · 설치까지만 되고, 3단계에서 띄운다.

## 15. 3단계에서 만든 것 (2026-12-08)

- plugin-sdk: 호스트 API 타입과 `withlab` 꺼내기, 앱과 주고받는 메시지(`src/host.ts`, `@withlab/plugin-sdk/host`).
- 앱:
  - `src/ext-host/boot.ts`: 호스트 시작 코드(빌드 진입점 `ext-host`).
  - `main/ext-host.ts`: 띄울지 판단(승인, 파일 해시, minApp), 띄우기, 다시 띄우기, 개발 중인 확장의 호스트 파일이 바뀌면 다시 띄우기, 부르기와 제한 시간.
  - `main/ext-host-api.ts`: 권한별 호스트 API.
  - `main/ext-views.ts`: 앱이 그려 주는 부품의 등록과 확인.
  - `plugin-tools.ts`: 호스트 도구. `ext-bridge.ts`, `preload/plugin-bridge.ts`: `host.call`, `host.on`, `view.mount`.
  - `PluginFrame.tsx`: 부품 덮어 그리기. 스토어 상세의 호스트 상태와 「다시 띄우기」. `nav-tools.ts`: `app_screen` 에 확장 화면 한 줄.
- 데몬: §7-5. `DAEMON_VERSION` 73.
- E2E: `tests/ext-host.spec.ts`(개발 중인 확장으로: 화면과 호스트, 환경 변수, 권한, 키체인 칸, 도구와 원격 턴, 세션과 다른 확장 막기, 세션 부품과 브라우저 부품, 숨은 창 찍기, 다시 띄우기와 끄기, 파일을 고치면 다시 띄우기, 지우기). `tests/ext-bundles.spec.ts` 에 승인된 호스트가 도는지와 풀어 둔 파일을 바꾸면 띄우지 않는지를 더했다.
- 아직 없는 것: `app_navigate` 를 호스트로 넘기기, 호스트의 메모리와 CPU 사용량 보이기(§13), `withlab-ext dev` 명령.

## 16. 4단계에서 만든 것 (2026-12-08)

- 해라 확장(`extensions/haera`): 화면(`src/ui`, 리뷰하기, 보드, AI 작업, 이슈 만들기, 자동화 설정)과 호스트(`src/host`: 자동화 `haera-factory.ts`, 설정과 리뷰 묶음 `haera-local.ts`, `haera-repos.ts`, `haera-table.ts`, `haera-evidence.ts`, 리뷰 브라우저, 도구). 도구는 `mcp__withlab-ext__haera__<이름>` 으로 보인다.
- 앱에서 지운 것: `main/haera-tools.ts`, `haera-scenes.ts`, `haera-accounts.ts`, `renderer/src/pages/Haera*.tsx`, `haera-api.ts`, `haera:*` IPC, 해라 메뉴, `withlab-tools.ts` 의 해라 도구 7개, 앱 CSS 의 해라 몫(확장 CSS 로 옮겼다).
- 앱에 더한 것:
  - `main/haera-migrate.ts`: 데이터, 키체인, 화면 값 옮기기(§9).
  - `ext-host-api.ts`: `workspace.openSession`, `openBrowser` 를 사람의 작업 세션에도 열 수 있게. `claude.list` 는 데몬에 바로 묻는다(데몬이 막 다시 붙었을 때 끊긴 세션이 「작업 중」으로 보이지 않게).
  - `capture-engine.ts`: login 단계의 보이는 이름 `as`.
  - 도구 게이트에 Claude 가 보는 전체 이름을 넘긴다(§7-4).
  - `nav-tools.ts`: `app_navigate` 의 `haera_issue` 는 해라 화면을 연 뒤 호스트의 `openIssue` 로.
  - `PluginFrame.tsx`: 세션 부품이 다 뜨기 전에 온 입력칸 칩을 모아 두었다가 넣는다.
  - `app-view.ts`: `app_screen` 의 요소 이름에서 `aria-hidden` 장식(확장 메뉴의 글자 아이콘)을 뺀다.
  - `ext-host.ts`: `WITHLAB_HOST_ENV`(§11).
- 해라 호스트에서 고친 것: 자동화 읽기(`poll`) 중에 온 다시 읽기 요청을 버리지 않고 끝난 뒤 한 번 더 읽는다. 리뷰 브라우저 재현은 기록의 보이는 이름으로 계정을 맞춘다.
- 테스트: `haera.spec.ts`(23개, 확장 화면으로), `haera-real.spec.ts`(확장으로 옮겼고 `RUN_CLAUDE=1` 일 때만 돈다. 이번에는 돌리지 않았다), `haera-migrate.spec.ts`(새로), `ext-host.spec.ts` 에 도구 게이트, `report.spec.ts` 는 해라 대신 개발 중인 확장이 `app.activity` 를 남긴다. 가짜 claude 는 옛 해라 도구 이름을 확장 이름으로 부르고, 여러 세션이 함께 커밋할 때 git 잠금을 기다린다.
- 아직 없는 것: 꾸러미 화면 아이콘(`ui.pages[].icon`)을 주 메뉴에 보이기(지금은 이름 첫 글자). 옛 도구 이름 넘기기는 만들지 않기로 했다(§7-4).

### main(0.1.230)을 합치며 옮긴 것 (2026-12-09)

- 에이전트 완료 확인(`reviewBy`, `haera_step_done` 의 `verify`, `checkGaps`)은 해라 확장으로 옮겼다. `haera_review_save` 는 그 이슈의 워크스페이스가 에이전트 확인이면 확인 기록 기준(`checkGaps`)으로 답한다. 자동화 지시문의 도구 이름은 확장 이름(`mcp__withlab-ext__haera__…`)이다.
- 숨은 창이 쌓이던 문제를 고친 것: 캡처는 앱의 `capture-engine.ts` 가 그대로 한도(`bounded`, 15분)를 건다. 장면 카드는 확장이 `capture.render` 로 그리므로 앱의 `render` 에 한도(90초)를 걸고, 화면 프로세스가 끝나면 실패로 돌려 창을 닫는다.
- 카드 그리기는 저장하지 않는 따로 저장소(`ext-<id>-render`)에서 한다. 전에는 기본 저장소에 그려 바깥 주소 막기(`onBeforeRequest`)가 앱의 기본 저장소에 걸렸고, 2배 확대 기록이 Preferences 에 카드마다 쌓였다. 옛 판이 남긴 기록은 앱이 뜰 때 `dropSceneZoom`(`haera-migrate.ts`)이 지운다.
- 테스트: `haera-windows.spec.ts` 는 해라 확장을 설치하고 확장 도구로 장면과 캡처를 부른다. `haera.spec.ts` 의 에이전트 확인 시험은 호스트 메서드(`wsSet`, `factoryPoll`, `factoryState`)를 부른다.
