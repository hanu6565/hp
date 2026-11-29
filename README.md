# 금막창 홈페이지

모바일 우선 브랜드 홈페이지입니다. 최신 v23의 세 소스 스크롤 펼침, 선택·조합 기능 제거, 누룩 문구 정정을 포함합니다.

## 빌드와 배포
- Node.js 22.12 이상
- `npm run build` → 압축 폰트 검증·복원 → `dist/`
- 빌드는 저장소의 라이선스 포함 `vendor/runtime`을 사용하므로 의존성 다운로드가 필요하지 않습니다.
- Vercel 설정: Framework Other, Build `npm run build`, Output `dist`. `vercel.json`의 설치 명령을 사용합니다.
- 미리보기: `npm run preview` (로컬 서버)

## 공개 사이트의 안전 범위
운영 DB·관리자 인증이 아직 연결되지 않았습니다. 공개 HTTP/HTTPS 호스트에서는 관리자 화면을 차단하고, 이름·연락처 입력 대신 승인된 이메일/카카오 문의 채널만 제공합니다. 회원가입·로그인과 개발용 관리자 링크도 공개 화면에 표시하지 않습니다. 로컬 파일/localhost에는 기존 데모가 유지됩니다. 실제 문의의 서버 접수·관리, 개인정보 처리/보유 정책은 별도 연결이 필요합니다. 가맹 조건은 확인 전 검토용 예시로 표시합니다.

한글 폰트는 GitHub 웹 업로드 파일 수 제한에 맞춰 `assets/fonts.tar.gz`로 보관합니다. `scripts/unpack-fonts.mjs`가 빌드 전에 `public/fonts`로 복원하고 각 파일의 SHA-256을 확인합니다.

## 콘텐츠·라이선스
누룩 자체를 금막창에서 직접 제조한다고 표현하지 않습니다. 사진은 승인된 기존 파일을 유지하며 막장 사진은 승인된 AI 연출 이미지입니다. 폰트·런타임 라이선스는 LICENSES.txt 및 docs/*OFL.txt, vendor/를 확인하세요.

## 검수
`npm run verify`, `node scripts/verify-sauce-fan.mjs`, `node scripts/verify-sauce-photos.mjs`, `node scripts/verify-nuruk-copy.mjs`. 온라인 접수와 운영 인증을 연결하기 전에는 실데이터 모드로 전환하지 않습니다.
