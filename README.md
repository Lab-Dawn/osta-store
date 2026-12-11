# Osta Developer Docs & Public Store

Osta용 **스킬(`skill`) · 에이전트(`agent`) · 확장 플러그인(`manifest 3`, `.wlx`)** 공식 개발자 문서(`llms.txt`), `@osta/plugin-sdk` 배포, 그리고 개인 사용자용 공개 스토어 카탈로그(`catalog.json`) 저장소입니다.

## AI 에이전트용 문서 (`llms.txt`)

Cursor, Claude Code, Codex 등 AI 코딩 도구에 아래 주소만 전달하면 Osta 소스를 분석하지 않고도 공식 규격대로 스킬·에이전트·확장을 제작할 수 있습니다.

- **인덱스 (`llms.txt`)**: https://lab-dawn.github.io/osta-store/llms.txt
- **전체 본문 1회 조회 (`llms-full.txt`)**: https://lab-dawn.github.io/osta-store/llms-full.txt
- **공개 카탈로그 (`catalog.json`)**: https://lab-dawn.github.io/osta-store/catalog.json

## SDK 설치 및 빠른 시작

```bash
# @osta/plugin-sdk 설치 (Node >= 20)
npm i -g https://github.com/Lab-Dawn/osta-store/releases/download/sdk-v0.1.0/osta-plugin-sdk-0.1.0.tgz

# 새 manifest 3 확장 프로젝트 생성
osta-ext init ./my-ext --id my-ext --name "내 확장"

# manifest·CSP 검증 및 .wlx 꾸러미 빌드
osta-ext pack ./my-ext
```

## 공개 스토어 등록 (PR)

만든 스킬·에이전트·확장을 전 세계 Osta 개인 사용자에게 공개하려면 [CONTRIBUTING.md](./CONTRIBUTING.md)를 참고해 `catalog.json`에 항목을 추가하는 Pull Request를 올려 주세요.
