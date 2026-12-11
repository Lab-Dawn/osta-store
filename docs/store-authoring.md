# Osta 팀 스토어 제작 가이드 (AI-Ready Spec & Prompt)

> **대상 독자**: Osta 팀 스토어에 올릴 **에이전트(`agent`) · 스킬(`skill`) · 확장 플러그인(`manifest 3`, `.wlx`)**을 개발하는 **AI 코딩 에이전트(Claude / Gemini / Codex)** 및 팀원.
> **사용 방법**: 이 문서를 AI에게 주고 만들고 싶은 도구를 설명하면, AI가 Osta 스토어 검증 규칙·이식성·보안 원칙을 모두 지켜 바로 올릴 수 있는 상태로 제작한다.
> **근거 코드**: `packages/shared/src/store.ts`, `packages/plugin-sdk/src/index.ts`, `packages/plugin-sdk/src/bundle.ts`, `docs/extension-bundles.md`.
> **정책**: 확장 플러그인은 **`manifest 3` (`.wlx` 꾸러미) 단일 표준**만 사용한다 (`manifest 1·2`는 폐기 대상이며 신규 제작 금지).

---

## 0. 무엇으로 만들 것인가 (3초 의사결정 트리)

AI는 사용자 요청을 받으면 아래 표로 형태를 먼저 확정하고, 애매하면 1줄로 확인한다.

| 만들고 싶은 것 | 선택 유형 | 올리는 단위 | 언제 고르는가 |
| :--- | :---: | :--- | :--- |
| 전문 리뷰어 · 분석가 · 감사관 (독립 서브에이전트) | **에이전트 (`agent`)** | **단일 `<name>.md` 파일 1개** | 별도 역할·시스템 프롬프트·도구 제한(`disallowedTools`)으로 위임 호출할 때 |
| 다단계 작업 절차 + 보조 스크립트·템플릿 묶음 | **스킬 (`skill`)** | **`<name>/SKILL.md` + 보조 파일 최대 60개** | 현재 대화에서 절차·스크립트·체크리스트를 불러와 실행할 때 |
| 전용 UI · 로컬 호스트 · 사내 서비스/MCP 연동 앱 | **확장 플러그인 (`manifest 3`)** | **`.wlx` 꾸러미 zip 파일 1개** | Osta 안에서 뜨는 화면(`ui/`), 로컬 Node 호스트(`host/`), 사내 서비스(`service`)·AI 도구/MCP를 팀 스토어로 배포할 때 |

> **[절대 주의 — 가장 흔한 실수]**
> **에이전트(`agent`)는 단일 `.md` 파일 1개만 스토어에 올라간다.**
> 에이전트가 외부 스킬(`~/.claude/skills/...`)이나 보조 파일이 있어야만 작동하게 만들면, **다른 팀원이 스토어에서 에이전트만 설치했을 때 깨진다.**
> - 에이전트로 만들면 **모든 체크리스트·규칙·실행 절차를 `<name>.md` 1개 안에 자기완결(Self-Contained)로 내장**하라.
> - 스크립트·템플릿 파일 여러 개를 반드시 함께 배포해야 하면 **스킬(`skill`)**로 만들어라.

---

## 1. 에이전트 (`agent`) 제작 규약

### 1-1. 저장 위치 및 서버 하드 검증 (`checkDocFiles`)
- **업로드 인식 경로**: `~/.claude/agents/<name>.md` *(Osta 스토어의 「내 에이전트 올리기」는 글로벌 `~/.claude/agents/`를 읽는다. 프로젝트 `.claude/agents/`에만 두면 스토어 목록에 뜨지 않는다.)*
- **이름 규칙 (`DOC_NAME`)**: `^[a-z0-9][a-z0-9_-]{0,63}$` (영문 소문자·숫자·`-`·`_`, 1~64자)
- **파일 개수**: **반드시 `<name>.md` 단일 파일 1개**
- **크기 제한**: 최대 **512KB** (권장 5KB~40KB — 컨텍스트 효율 유지)
- **분류 (`CATEGORIES`)**: `개발` · `운영` · `문서` · `협업` · `기타` 중 하나 (미지정 시 `기타`)

### 1-2. 필수 YAML Frontmatter 형식
```markdown
---
name: my-agent-name
description: 언제 이 에이전트를 호출해야 하는지와 핵심 역할을 1~2문장(300자 이내)으로 명확히 작성. 스토어 카드 설명과 AI 자동 위임 트리거에 그대로 쓰인다.
disallowedTools: Write, Edit
---

# 에이전트 제목

(여기에 역할, 원칙, 체크리스트, 절차, 출력 포맷을 외부 파일 의존 없이 완결 작성)
```
- `description`은 300자 이내가 스토어 카드 요약에 깔끔히 담긴다.
- 리뷰·평가·조사 전용 에이전트는 실수로 코드를 건드리지 않도록 `disallowedTools: Write, Edit`를 명시한다.

### 1-3. 팀 공유 품질 규칙 (이식성)
1. **외부 스킬/문서 강제 의존 금지**: 다른 스킬 파일이 없는 팀원 PC에서도 단독 동작해야 한다. (선택적으로 *"프로젝트에 X 파일이 있으면 우선 참고하고, 없으면 아래 내장 기준을 따른다"* 형태로 폴백 작성)
2. **개인 경로 하드코딩 금지**: `/Users/<본인이름>/...`, `C:\Users\<본인이름>\...` 금지. 현재 작업 폴더 상대 경로나 `~` 사용.
3. **근거·오탐 분리 원칙**: 추측으로 보고하지 않고 직접 읽은 파일/측정 결과만 보고하며, 미확인 항목을 분리하는 지침을 포함한다.

---

## 2. 스킬 (`skill`) 제작 규약

### 2-1. 저장 위치 및 서버 하드 검증 (`checkDocFiles`)
- **업로드 인식 경로**: `~/.claude/skills/<name>/`
- **필수 진입 파일**: `SKILL.md` (없으면 업로드 거절)
- **이름 규칙 (`DOC_NAME`)**: `^[a-z0-9][a-z0-9_-]{0,63}$`
- **한도**: 최대 **60개 파일**, 묶음 전체 **512KB 이하**
- **경로 안전 규칙**: 모든 파일은 스킬 폴더 내부 상대 경로 (`..`, `.`, `\` 백슬래시, 앞 `/`, 콜론 `:` 금지)
- **스크립트 표시**: `.md`가 아닌 파일(`.mjs`, `.py`, `.sh` 등)이 1개라도 있으면 스토어에 `hasScripts: true` 경고가 표시된다. 꼭 필요한 스크립트만 넣고, 부작용 없는 안전한 코드만 담는다.

### 2-2. 필수 `SKILL.md` Frontmatter
```markdown
---
name: my-skill-name
description: 이 스킬을 언제 발동하고 무엇을 해주는지 1~2문장(300자 이내). 사용자가 쓰는 한국어/영어 자연어 트리거 표현을 포함한다.
---
```

### 2-3. 스크립트 포함 스킬의 이식성·보안 규칙
1. **의존성 탐색**: 스크립트 위치 기준(`__dirname/../../..`)으로 프로젝트 `node_modules`를 찾지 마라(글로벌 `~/.claude/skills/`에 설치되면 실패한다). 반드시 **`process.cwd()` 기준 탐색 → 스크립트 상대 경로 폴백 → 글로벌 폴백** 순으로 로드하라.
2. **OS 호환**: 맥/윈도우 모두 고려(`path.join`, Node 표준 모듈 또는 Python 3 표준 라이브러리 우선).
3. **비밀값 금지**: 토큰·비밀번호·키체인 값을 파일/로그/표준출력에 남기지 않는다. `security ... -w` 등으로 키체인을 직접 읽지 않는다(macOS 암호 팝업 유발).

---

## 3. 확장 플러그인 (`manifest 3` `.wlx` 단일 표준) 제작 규약

모든 Osta 확장 플러그인은 **`manifest 3` `.wlx` 꾸러미**로 제작한다.
Osta 앱 안에서 `withlab-ext://<id>/`로 UI를 직접 띄우고, 필요 시 로컬 Node 호스트(`host/`)와 기존 사내 서버(`service` · Osta EdDSA JWT · REST/MCP 도구)까지 하나의 꾸러미로 통합 연결한다.

### 3-1. 꾸러미 폴더 및 한도 (`BUNDLE_LIMITS`)
```
my-plugin/
├── manifest.json          # "manifest": 3 필수
├── ui/                    # 빌드된 정적 UI (index.html, 번들 JS/CSS)
├── host/host.mjs          # 선택: 한 파일로 번들된 ESM 호스트 (activate(osta) 내보냄)
└── assets/icon.svg        # 아이콘
```
- **크기·파일 한도**: 압축 `.wlx` **20MB 이하**, 해제 **60MB 이하**, 파일 **2,000개 이하** (zip64·심볼릭 링크·`..` 경로 금지)
- **경로 규칙 (`safePath`)**: 영문·숫자·`.`·`_`·`-`·`/` 만 허용 (`ui.pages[].path`는 `/`로 시작, `host.main`은 `/` 없이 상대 경로)
- **승인 규칙**:
  - `host` 없는 UI 전용 꾸러미: 올리면 즉시 서버가 서명해 팀원이 바로 설치 가능.
  - `host` 있는 꾸러미: 「승인 기다림」 상태로 올라가며 **관리자가 변경 파일·권한 검토 후 승인·서명**해야 팀원 설치 가능.

### 3-2. `manifest.json` (`manifest: 3`) 템플릿
```json
{
  "manifest": 3,
  "id": "my-ext",
  "name": "내 확장",
  "version": "1.0.0",
  "author": "팀명 또는 작성자",
  "description": "팀 스토어에 보일 짧은 설명",
  "category": "개발",
  "service": "https://optional-internal-service.local",
  "ui": {
    "pages": [{ "name": "내 확장", "path": "/index.html", "menu": "main", "icon": "/icon.svg" }]
  },
  "host": { "main": "host/host.mjs", "minApp": "0.1.240" },
  "permissions": ["claude-tools", "workspace", "notifications"]
}
```
- `service`는 기존 사내 API/MCP 서버를 연결할 때만 적는다(로컬 전용 확장은 생략). `service`를 쓸 때 `ai.tools[].call.url`·`ai.mcp.url`은 `service`와 동일 출처여야 하며, `readOnly: true`는 **`GET` 메서드에만** 허용된다.
- **AI 도구 설계 권장 기준** (`osta-ext pack`이 자동 경고): 확장당 `ai.tools`는 **12개 이하**로 유지하고 CRUD는 `action` 파라미터로 통합한다. 각 도구 `description`은 언제 호출해야 하는지 15자 이상으로 구체적으로 쓰고, 도구가 3개 이상이면 `ai.instructions`(최대 500자)에 사용 순서를 적는다. `readOnly: true`로 표시한 도구는 로컬 세션에서 승인 팝업 없이 자동 실행되며, 팀에 설치된 확장 도구가 40개(3개 이상 확장)를 넘으면 Osta가 자동으로 `ext_tools` 지연 로딩 모드로 전환한다.
- 사내 서비스 측 Osta 로그인 검증: `@withlab/plugin-sdk/server`의 `verifyWithlab(req, { company, service, jwks })` 사용.

### 3-3. 허용 권한 (`PERMISSIONS`) — 꼭 필요한 최소 권한만 선언
- **화면/공통 권한**: `user-profile`, `login-token`, `notifications`, `open-external`, `claude-prompt`
- **호스트 전용 권한 (`host` 있을 때만 허용)**: `claude-sessions`, `claude-tools`, `capture`, `secrets`, `workspace`, `team-boards`

### 3-4. UI · CSP · 보안 필수 규칙
1. **CSP 준수**: `ui/` 안의 스크립트는 번들 파일만 허용(**인라인 `<script>`·`eval()` 금지**). 인라인 `<style>`, `data:`/`blob:` 이미지는 허용.
2. **테마 추종**: 하드코딩 색상 대신 UI 패키지의 `--color-*` 토큰과 `window.osta.theme()` · `window.osta.on('theme', fn)` 사용.
3. **OS 팝업 금지**: 숨긴 창 테스트에서 앱이 죽을 수 있으므로 `<select>`, `<datalist>` 대신 커스텀 칩/카드 UI 사용.
4. **호스트 비밀값 보호**: 비밀번호/토큰은 `osta.secrets.set(key, val, { writeOnly: true })`로 저장하고, 로그·파일·Claude 도구 결과에 절대 노출 금지.
5. **로컬 개발 & 패키징**:
   - 스캐폴딩: `osta-ext init <폴더>`로 `manifest 3` 기본 뼈대 생성.
   - 개발 중: `ui.devServer: "http://localhost:5173"` 설정 후 Osta `스토어 › 추가 › 개발 중인 확장`에서 폴더 지정(승인 없이 로컬 테스트).
   - 배포 패키징: `osta-ext pack`으로 `<id>-<version>.wlx` 생성(버전은 항상 상승만 허용) → `store_ext(action: "upload")` 도구 또는 `스토어 › 팀 스토어에 올리기 › 꾸러미 파일`.

---

## 4. AI 자가 검증 체크리스트 (제작 완료 전 반드시 실행)

AI는 결과물을 완성한 뒤 사용자에게 보고하기 전에 아래 항목을 직접 확인한다:

- [ ] **유형 적합성**: 단일 `.md`로 충분하면 `agent`, 스크립트/다중 파일이 필요하면 `skill`, 전용 UI가 필요하면 `manifest 3`를 골랐는가?
- [ ] **자기완결성 (에이전트)**: 다른 스킬이나 로컬 파일 없이 `<name>.md` 1개만으로 100% 동작하는가?
- [ ] **저장 위치**: 에이전트는 `~/.claude/agents/<name>.md`, 스킬은 `~/.claude/skills/<name>/SKILL.md`에 놓였는가?
- [ ] **이름 & 크기**: `^[a-z0-9][a-z0-9_-]{0,63}$` 일치, frontmatter `description` 300자 이내, 용량 한도(에이전트·스킬 512KB / `.wlx` 20MB) 이내인가?
- [ ] **개인 경로 제거**: 파일 전체에 `/Users/<이름>` 등 개인 하드코딩 경로가 0건인가?
- [ ] **스크립트 이식성**: `process.cwd()` 기준으로 의존성을 찾고, 키체인/비밀값을 직접 읽지 않는가?
- [ ] **확장 규약 (플러그인 시)**: `readOnly`는 `GET`만, 인라인 `<script>`/`<select>` 없음, 최소 권한만 요청했는가?

---

## 5. 팀원용: AI에게 그대로 붙여넣는 요청 프롬프트 예시

### A. 새 에이전트 만들기
> `docs/store-authoring-guide-for-ai.md` 규격을 읽고, Osta 팀 스토어에 바로 올릴 수 있는 **「(역할 설명, 예: PR 보안 리뷰어)」 에이전트**를 만들어 줘. 외부 스킬 의존 없이 `~/.claude/agents/<name>.md` 단일 파일로 자기완결되게 작성하고, 자가 검증 체크리스트까지 확인해 줘.

### B. 새 스킬 만들기
> `docs/store-authoring-guide-for-ai.md` 규격을 읽고, Osta 팀 스토어에 바로 올릴 수 있는 **「(작업 설명, 예: 릴리스 노트 자동 생성)」 스킬**을 `~/.claude/skills/<name>/`에 만들어 줘. 다른 팀원 PC에서도 경로 에러 없이 동작하도록 이식성과 자가 검증 체크리스트를 확인해 줘.

### C. 새 확장 플러그인 (`.wlx`) 만들기
> `docs/store-authoring-guide-for-ai.md`와 `extensions/haera/` 구조를 참고해, Osta 팀 스토어용 `manifest 3` 확장 **「(기능 설명)」**을 만들어 줘. Osta UI 테마 토큰(`window.osta.theme`)과 최소 권한 원칙을 지키고, `osta-ext pack` 패키징까지 검증해 줘.
