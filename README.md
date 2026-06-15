# NAVER WORKS MCP

NAVER WORKS 계정을 OAuth로 연동해 **메일 · 드라이브 · 캘린더 · 주소록** 기능을 MCP(Model Context Protocol) 도구로 노출하는 로컬 stdio 서버입니다.

Claude Code, Codex CLI 등 MCP를 지원하는 클라이언트에서 NAVER WORKS 업무 기능을 자연어로 다룰 수 있습니다. 예를 들어 "받은편지함 최근 메일 정리해줘", "내일 오전 10시 회의 일정 만들어줘" 같은 요청을 실제 NAVER WORKS API 호출로 처리합니다.

> 초기 범위는 **OAuth만으로 접근 가능한 API**로 제한합니다. 서비스 계정(JWT) 기반 기능은 포함하지 않습니다.

---

## 목차

- [무엇을 할 수 있나요](#무엇을-할-수-있나요)
- [사전 준비](#사전-준비)
- [1. NAVER WORKS 앱 등록 (OAuth 자격 증명 발급)](#1-naver-works-앱-등록-oauth-자격-증명-발급)
- [2. 설치 및 빌드](#2-설치-및-빌드)
- [3. 환경 변수 설정 (.env)](#3-환경-변수-설정-env)
- [4. MCP 클라이언트에 등록](#4-mcp-클라이언트에-등록)
- [5. 최초 인증 (OAuth)](#5-최초-인증-oauth)
- [제공 도구 목록](#제공-도구-목록)
- [다른 PC로 이식하기](#다른-pc로-이식하기)
- [문제 해결](#문제-해결)
- [보안 주의사항](#보안-주의사항)

---

## 무엇을 할 수 있나요

| 영역 | 기능 |
|------|------|
| **메일** | 폴더 조회, 메일 목록/본문 조회, 메일 발송(파일·이미지 첨부), 첨부파일 다운로드, 읽음/플래그 변경 |
| **드라이브** | 내 드라이브·공용 드라이브 파일 목록 조회, 파일 다운로드 |
| **캘린더** | 캘린더 목록, 일정 조회/생성/수정/삭제 |
| **주소록** | 연락처 목록·상세 조회, 연락처 생성/수정/삭제, 태그 조회 |

---

## 사전 준비

- **Node.js 20 이상** (`node -v`로 확인)
- **NAVER WORKS 계정** 및 [NAVER WORKS Developer Console](https://dev.worksmobile.com/) 접근 권한
- MCP 클라이언트 (예: [Claude Code](https://claude.com/claude-code))

---

## 1. NAVER WORKS 앱 등록 (OAuth 자격 증명 발급)

[NAVER WORKS Developer Console](https://dev.worksmobile.com/)에서 앱을 생성하고 아래 값을 준비합니다.

1. **OAuth 2.0 Client ID / Client Secret** 발급
2. **Redirect URL** 등록 → `http://localhost:5932/callback`
   - 포트(`5932`)는 임의 값입니다. 바꾸려면 `.env`의 `NAVERWORKS_REDIRECT_PORT`와 등록 Redirect URL을 동일하게 맞추세요.
3. **OAuth Scope** 설정 → 최소 `mail file calendar contact`
   - Scope 참조: <https://developers.worksmobile.com/kr/docs/auth-scope>
4. **Access Token 유효기간**, **Refresh Token Retention(On)** 설정 권장

> 참고 문서
> - 개발자 콘솔: <https://dev.worksmobile.com/>
> - API 문서 포털: <https://developers.worksmobile.com/kr/docs/api>
> - OAuth Endpoint: `https://auth.worksmobile.com/oauth2/v2.0`
> - API Base URL: `https://www.worksapis.com/v1.0`

---

## 2. 설치 및 빌드

```bash
git clone https://github.com/jskim414/naverworks-mcp.git
cd naverworks-mcp

npm install
npm run build      # TypeScript → dist/ 컴파일
```

빌드 결과물은 `dist/index.js`이며, MCP 클라이언트는 이 파일을 실행합니다.

기타 스크립트:

```bash
npm run dev        # tsx로 소스 직접 실행 (개발용)
npm test           # vitest 테스트
npm run typecheck  # 타입 체크만
```

---

## 3. 환경 변수 설정 (.env)

`.env.example`을 복사해 `.env`를 만들고 1단계에서 발급받은 값을 채웁니다.

```bash
cp .env.example .env
```

```dotenv
# 발급받은 값 입력 (필수)
NAVERWORKS_CLIENT_ID=your_client_id
NAVERWORKS_CLIENT_SECRET=your_client_secret

# Redirect 설정 (개발자 콘솔에 등록한 값과 일치해야 함)
NAVERWORKS_REDIRECT_PORT=5932
NAVERWORKS_REDIRECT_URI=http://localhost:5932/callback

# 아래 토큰 값은 비워두세요. 최초 인증 시 서버가 자동으로 채웁니다.
NAVERWORKS_ACCESS_TOKEN=
NAVERWORKS_REFRESH_TOKEN=
NAVERWORKS_TOKEN_EXPIRES_AT=

NAVERWORKS_SCOPES=mail file calendar contact
```

> ⚠️ `.env`에는 Client Secret과 토큰 등 민감정보가 저장되며 `.gitignore`로 git 추적에서 제외됩니다. **절대 커밋하지 마세요.**

---

## 4. MCP 클라이언트에 등록

### Claude Code (권장)

```bash
claude mcp add naverworks node /절대경로/naverworks-mcp-build/dist/index.js \
  -e NAVERWORKS_ENV_FILE=/절대경로/naverworks-mcp-build/.env
```

Windows 예시:

```bash
claude mcp add naverworks node C:/Users/<USER>/.../naverworks-mcp-build/dist/index.js \
  -e NAVERWORKS_ENV_FILE=C:/Users/<USER>/.../naverworks-mcp-build/.env
```

등록 확인 후 Claude Code 세션을 다시 시작합니다.

```bash
claude mcp list
claude mcp remove naverworks   # 등록 해제 시
```

### 일반 MCP 클라이언트 (mcp.json)

```json
{
  "mcpServers": {
    "naverworks": {
      "command": "node",
      "args": ["/절대경로/naverworks-mcp-build/dist/index.js"],
      "env": {
        "NAVERWORKS_ENV_FILE": "/절대경로/naverworks-mcp-build/.env"
      }
    }
  }
}
```

- `args` 경로는 빌드 산출물 `dist/index.js`의 **절대경로**여야 합니다.
- `NAVERWORKS_ENV_FILE`을 지정하면 해당 경로의 `.env`를 사용합니다. 생략하면 실행 디렉터리의 `.env`를 찾습니다.

연결 확인: MCP 도구에서 `naverworks_health` 또는 `naverworks_auth_status`를 호출합니다.

---

## 5. 최초 인증 (OAuth)

MCP 클라이언트에서 아래 흐름으로 인증합니다. 인증이 끝나면 토큰이 `.env`에 자동 저장되고, 만료 시 Refresh Token으로 자동 갱신됩니다.

**방법 A — 콜백 자동 대기 (간편)**

1. `naverworks_auth_start`를 `waitForCallback: true`로 호출
2. 반환된 `authorizationUrl`을 브라우저에서 열고 NAVER WORKS 로그인 & 권한 동의
3. `http://localhost:5932/callback`으로 리다이렉트되면 서버가 토큰을 `.env`에 저장
4. `naverworks_auth_status`로 인증 상태 확인 (`authenticated: true`)

**방법 B — 수동 코드 교환 (콜백 포트 충돌 시)**

1. `naverworks_auth_start`를 `waitForCallback: false`로 호출 → `authorizationUrl`만 반환
2. 브라우저에서 로그인 후, 리다이렉트된 주소창의 `code=...` 값을 복사
3. `naverworks_auth_exchange`에 `code`를 전달하면 토큰이 `.env`에 저장됨
4. `naverworks_auth_status`로 확인

로그아웃(토큰 폐기): `naverworks_auth_logout`

---

## 제공 도구 목록

### 인증
- `naverworks_auth_start` — 인증 URL 생성 (옵션: 콜백 대기 후 토큰 저장)
- `naverworks_auth_exchange` — authorization code를 토큰으로 교환·저장
- `naverworks_auth_status` — 로컬 토큰 상태 확인 (토큰 값은 노출하지 않음)
- `naverworks_auth_logout` — 저장된 토큰 폐기
- `naverworks_health` — 서버 동작 점검

### 메일
- `naverworks_mail_list_folders` — 메일 폴더 목록
- `naverworks_mail_list` — 폴더 내 메일 목록 (페이지네이션, 미열람/첨부 필터)
- `naverworks_mail_get` — 메일 본문 조회 (스레드 포함 옵션)
- `naverworks_mail_send` — 메일 발송 (파일·이미지 첨부 지원)
- `naverworks_mail_download_attachment` — 첨부파일 다운로드
- `naverworks_mail_update_flags` — 읽음/플래그 등 상태 변경

### 드라이브
- `naverworks_drive_get_my_drive` — 내 드라이브 정보
- `naverworks_drive_list_root_files` — 내 드라이브 최상위 파일 목록
- `naverworks_drive_list_files` — 폴더 내 파일 목록
- `naverworks_drive_download_file` — 파일 다운로드
- `naverworks_sharedrive_list` — 공용 드라이브 목록
- `naverworks_sharedrive_list_root_files` — 공용 드라이브 최상위 파일 목록
- `naverworks_sharedrive_list_files` — 공용 드라이브 폴더 내 파일 목록
- `naverworks_sharedrive_download_file` — 공용 드라이브 파일 다운로드

### 캘린더
- `naverworks_calendar_list` — 캘린더 목록
- `naverworks_calendar_get_default` — 기본 캘린더 조회
- `naverworks_calendar_list_events` — 일정 목록
- `naverworks_calendar_get_event` — 일정 상세
- `naverworks_calendar_create_event` — 일정 생성
- `naverworks_calendar_update_event` — 일정 수정
- `naverworks_calendar_delete_event` — 일정 삭제

### 주소록
- `naverworks_contact_list` — 연락처 목록
- `naverworks_contact_get` — 연락처 상세
- `naverworks_contact_create` — 연락처 생성
- `naverworks_contact_update` — 연락처 수정
- `naverworks_contact_delete` — 연락처 삭제
- `naverworks_contact_list_tags` — 연락처 태그 목록

---

## 다른 PC로 이식하기

토큰과 시크릿이 담긴 `.env`는 git에 포함되지 않으므로, 새 PC에서는 다음을 다시 설정합니다.

1. 리포지토리 클론 → `npm install` → `npm run build`
2. `.env.example`을 복사해 `.env` 생성, `CLIENT_ID` / `CLIENT_SECRET` 입력
3. MCP 클라이언트에 등록 (경로는 새 PC 기준 절대경로)
4. `naverworks_auth_start`로 재인증 (토큰은 PC마다 새로 발급받는 것이 정상)

---

## 문제 해결

| 증상 | 원인 / 해결 |
|------|-------------|
| `EADDRINUSE: address already in use ::1:5932` | 콜백 포트가 사용 중. 이전 인증 리스너가 떠 있거나 다른 프로세스가 점유. **방법 B(수동 코드 교환)**로 진행하거나 포트를 변경(콘솔 Redirect URL도 함께 변경) |
| 콜백 페이지가 "연결할 수 없음"으로 표시 | 정상일 수 있음. 주소창의 `code=...` 값을 복사해 `naverworks_auth_exchange`에 전달 |
| `authenticated: false` | 미인증 상태. `naverworks_auth_start`부터 다시 진행 |
| `invalid_client` 등 OAuth 오류 | `.env`의 `CLIENT_ID`/`CLIENT_SECRET`, 콘솔의 Redirect URL·Scope 설정 확인 |
| MCP 도구가 보이지 않음 | `npm run build` 후 클라이언트 세션 재시작, 경로가 `dist/index.js` 절대경로인지 확인 |

---

## 보안 주의사항

- `.env`에는 **Client Secret과 OAuth 토큰**이 평문으로 저장됩니다. 로컬 개발용으로만 취급하고 절대 공유·커밋하지 마세요. (`.gitignore`에 포함됨)
- 실수로 토큰/시크릿이 외부에 노출되었다면, 즉시 NAVER WORKS 개발자 콘솔에서 **Client Secret을 재발급**하고 기존 토큰을 폐기하세요.
- `dist/`, `node_modules/`, `docs/`는 `.gitignore`로 제외됩니다.

---

## 기술 스택

- Runtime: Node.js 20+
- Language: TypeScript
- MCP SDK: `@modelcontextprotocol/sdk`
- Validation: `zod`
- Test: `vitest`
- Transport: MCP stdio

---

## 라이선스

[MIT License](./LICENSE)
