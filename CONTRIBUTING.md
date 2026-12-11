# Osta 공개 스토어 등록 가이드 (PR)

Osta 공개 스토어는 GitHub Pull Request 리뷰를 통해 검증된 스킬·에이전트·확장 플러그인만 `catalog.json`에 반영합니다.

## 1. 등록 전 체크리스트
- **공식 규격 준수**: [docs/store-authoring.md](./docs/store-authoring.md) 및 [docs/extension-sdk.md](./docs/extension-sdk.md)
- **에이전트 (`agent`)**: 단일 `.md` 파일 1개, 외부 스킬·개인 경로 의존 금지
- **스킬 (`skill`)**: `SKILL.md` 필수, 최대 60개 파일·512KB 이하, 개인 경로·키체인 직접 접근 금지
- **확장 (`manifest 3`, `.wlx`)**:
  - `osta-ext pack` 통과 (인라인 `<script>` 금지, 네이티브 바이너리 `.node`/`.dll`/`.dylib`/`.so` 금지)
  - `.wlx` 파일을 본인 공개 저장소의 GitHub Releases에 업로드하고 SHA-256 계산:
    ```bash
    shasum -a 256 my-ext-1.0.0.wlx
    ```

## 2. `catalog.json` 수정 및 검증
1. 이 저장소를 포크하고 `catalog.json`의 `extensions`, `skills`, 또는 `agents` 배열에 항목을 추가합니다.
2. 로컬 검증 스크립트를 실행합니다:
   ```bash
   node scripts/validate-catalog.mjs
   ```
3. Pull Request를 열면 GitHub Actions가 자동으로 스키마·해시 형식·보안 규칙을 검증합니다.
4. 메인테이너 검토 후 머지되면 Osta 개인 모드 스토어에 자동 반영됩니다.
