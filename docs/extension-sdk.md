# Osta 확장 SDK · 하위 호환성 규격 (manifest 3)

Osta 확장은 VSCode 확장처럼 `.wlx` 꾸러미 하나로 **화면(`ui/`)**과 **PC 쪽 호스트(`host/host.mjs`)**를 담아 배포합니다.
앱과 스토어가 계속 패치되더라도 기존 확장이 깨지지 않도록 아래 계약을 유지합니다.

---

## 1. 빠른 시작 (`init` · `pack`)

```bash
# 새 확장 템플릿 생성 (CSP 준수 외부 JS + 호스트 엔트리 포함)
node --experimental-strip-types packages/plugin-sdk/src/cli.ts init ./my-ext --id my-ext --name "내 확장"

# 꾸러미(.wlx) 빌드 + manifest 검증 + CSP 인라인 스크립트 검사
node --experimental-strip-types packages/plugin-sdk/src/cli.ts pack ./my-ext

# SDK 독립 배포 산출물(dist/*.mjs + dist/*.d.ts) 빌드
node packages/plugin-sdk/build.mjs
```

---

## 2. 호환성 계약 (Breaking Change 금지 규칙)

1. **Additive-Only API 원칙**:
   - 화면 브릿지(`window.osta` / `window.withlab`)와 호스트 API(`OstaHost` / `WithlabHost`)는 **새 메서드·선택 필드 추가만 허용**하며, 기존 메서드·반환 필드·이벤트 형식은 삭제하거나 의미를 바꾸지 않습니다.
2. **네임스페이스 영구 호환**:
   - 화면 브릿지: `window.osta`가 정식 API이며, `window.withlab`은 기존 확장 호환용 영구 별칭으로 동일 객체를 노출합니다.
   - 호스트 SDK: `@withlab/plugin-sdk/host`에서 `osta` / `OstaHost`와 `withlab` / `WithlabHost`를 함께 내보냅니다.
3. **기능 감지 (Capability Discovery)**:
   - 화면: `window.osta.apiVersion`, `window.osta.capabilities.includes(...)`
   - 호스트: `osta.data.apiVersion`, `hasCapability('secrets', osta)`
   - 새 기능을 쓰는 확장은 `host.minApp`을 명시하거나 `hasCapability()`로 안전하게 폴백합니다.
4. **앱 버전 호환 (`host.minApp`) 및 다중 버전 서빙**:
   - 확장은 필요한 최소 앱 버전을 `manifest.json`의 `host.minApp`에 적습니다(예: `"0.1.248"`).
   - 중앙 서버(`GET /api/store`)는 클라이언트의 `x-withlab-version` 헤더를 보고, 최신 승인 버전의 `minApp`이 클라이언트보다 높으면 **그 앱에서 돌아가는 마지막 승인 호환 버전**을 자동으로 내려줍니다(`latestIncompatible`로 앱 업데이트 안내 포함).
   - 데스크톱 앱도 설치·자동 업데이트 시 `host.minApp`을 재검사해 구버전 앱에서 기존 확장을 덮어써 깨뜨리지 않습니다.
5. **호스트 기동 레이스 보호**:
   - 확장 호스트가 `starting` 상태일 때 화면에서 `host.call(...)`을 보내면 즉시 실패하지 않고 최대 10초간 `ready`를 기다린 뒤 호출을 전달합니다.
   - 호스트 `activate()` 안에서 오래 걸리는 폴링·동기화는 백그라운드 비동기로 돌려 `ready`를 빠르게 끝내는 것을 권장합니다.

---

## 3. 보안 · CSP 규칙

- 모든 `manifest 3` 확장 화면에는 `script-src 'self'` CSP가 적용됩니다.
- **HTML 안의 인라인 `<script>...</script>`는 실행이 차단**되므로 반드시 외부 `.js` 파일(`<script src="./app.js"></script>`)로 분리해야 합니다.
- `withlab-ext pack`이 인라인 `<script>`를 자동으로 검출해 패키징 단계에서 알려 줍니다.

---

## 4. API 안정성 경계 (Core vs 1st-Party)

| 구분 | API | 대상 |
|---|---|---|
| **Core Stable (서드파티 권장)** | `data`, `ui`, `busy`, `status`, `service`, `claude`, `tools`, `secrets`, `workspace`, `notify`, `window.osta.(theme\|copy\|host\|user\|token\|notify\|openExternal\|askClaude\|on)` | 모든 팀·서드파티 확장 |
| **1st-Party / 특수 기능** | `boards` (`team-boards`), `capture.run` / `capture.render`, `app.activity({ kind: 'review' })`, `window.osta.view.mount` | 해라·시각 보드 등 Osta 전용 통합 확장 (사용 시 `hasCapability()` 확인 권장) |

---

## 5. 스토어 관리자 롤백 · 원격 중지 · 키 로테이션 · 대규모 조회

승인 배포한 버전에 문제가 생기면 관리자는 이미 승인된 이전 정상 버전으로 팀 스토어 기본 버전(`current_bundle`)을 즉시 되돌리거나, 긴급 원격 중지(Kill-Switch)를 발동할 수 있습니다:

- **관리자 롤백**: `POST /api/store/:id/bundle/:version/activate` (감사 로그 `store-bundle-activate` + 팀 전체 `store-changed` 브로드캐스트)
- **긴급 원격 중지 (Kill-Switch)**: `POST /api/store/revocations` (`{ pluginId, version: "*" | "1.2.3", reason }`) · `DELETE /api/store/revocations/:id` — 연결된 모든 클라이언트가 해당 확장을 즉시 비활성화하고 호스트를 중지합니다.
- **Multi-key JWKS 로테이션**: `node src/cli.ts rotate-plugin-key` — 새 서명 키를 활성화하면서도 과거 공개키를 `/.well-known/jwks.json`에 보존해 기존에 서명된 모든 `.wlx` 꾸러미가 깨지지 않습니다.
- **대규모 카탈로그 API**: `GET /api/store/search?q=&category=&cursor=&limit=` (페이지네이션) · `POST /api/store/updates` (설치된 플러그인만 대상 경량 업데이트/킬스위치 조회)
- **퍼블리셔 네임스페이스 & 지연 실행 & 우아한 종료**:
  - `id`는 기존 플랫 형식(`haera`)과 상용 퍼블리셔 형식(`publisher.plugin-id`)을 모두 지원합니다.
  - `host.activationEvents` (`["onPage"]` 등)로 필요할 때만 호스트를 기동하고, 종료/업데이트 시 `deactivate()` 훅에 최대 3초 정리 유예를 보장합니다.
  - ABI 호환 보호를 위해 `.node`/`.dll`/`.dylib`/`.so` 네이티브 바이너리는 꾸러미에 포함할 수 없습니다.
- 개별 PC에서도 스토어 상세 화면의 **「v<이전> 으로 되돌리기」**로 로컬 롤백이 가능합니다.
