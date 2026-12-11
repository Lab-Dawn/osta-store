# Osta 공개 스토어 & 로컬 설치 가이드

Osta는 **사내 팀 스토어(`apps/server`)**와 **개인 사용자용 공개 스토어(`Lab-Dawn/osta-store`)**를 모두 지원합니다.
두 환경 모두 동일한 규격(`agent`, `skill`, `manifest 3` `.wlx`)을 사용합니다.

## 1. 개인 사용자(서버 미연결) 설치 방법
- **공개 스토어 카탈로그**: Osta 앱이 `https://lab-dawn.github.io/osta-store/catalog.json`을 읽어 검증된 스킬·에이전트·확장을 보여 줍니다.
- **로컬 `.wlx` 꾸러미 파일 직접 설치**: 스토어 › `+ 추가` › `꾸러미 파일(.wlx)`에서 로컬 파일을 선택해 권한 확인 후 설치합니다(VSCode의 `Install from VSIX...`와 동일).
- **개발 중인 폴더 즉시 테스트**: 스토어 › `+ 추가` › `개발 중인 확장`에서 `manifest.json` 폴더를 지정하면 빌드·승인 없이 즉시 테스트할 수 있습니다.

## 2. 공개 스토어 등록 방법 (GitHub PR)
1. `https://github.com/Lab-Dawn/osta-store`를 포크(Fork)합니다.
2. 확장(`.wlx`)은 본인 저장소의 GitHub Releases에 업로드하고 `sha256` 해시를 계산합니다(`shasum -a 256 my-ext-1.0.0.wlx`).
3. `catalog.json`의 `extensions`, `skills`, 또는 `agents` 배열에 항목을 추가해 Pull Request를 올립니다.
4. 자동 검증 CI(`validate-catalog.yml`) 통과 및 코드/권한 검토 후 머지되면 전 세계 Osta 개인 모드 스토어에 자동 반영됩니다.

## 3. 사내 도입 서버(`apps/server`)
사내 서버를 띄운 조직은 자체 주소에서 동일한 문서를 바로 제공합니다:
- `GET /llms.txt` — AI 에이전트용 목차 인덱스
- `GET /llms-full.txt` — 전체 규격 단일 마크다운
- `GET /docs/:name.md` — 개별 규격 원문
- `GET /sdk/osta-plugin-sdk.tgz` — 사내 폐쇄망용 SDK 패키지
