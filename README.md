# C-Log — 팀 프로젝트 변경 검토 · 맥락 로그

- **작성자:** 박연후 (`202402567`)
- **교과목:** 비즈니스시스템분석및설계 개인 프로젝트 시제품

## 화면 구성 (4개 메뉴)
1. `#intro` — **시작 안내:** 서비스 소개, 페이지별 역할 안내, 프로젝트 선택/생성
2. `#project` — **프로젝트 설정 · 지도:** 프로젝트 목표·원칙·금지선·DB·AI 기준 수정 및 결정 연결 지도 확인
3. `#simulate` — **새 기능 검토:** 4관점(사용자·DB·AI·협업) 레이더 시뮬레이션 및 타협 스위치 조정 후 결정 등록
4. `#decisions` — **결정 관리 · 공유:** 결정 상태·내용 수정, 팀 공유 문구(카톡·노션) 및 AI 코딩툴 프롬프트 복사

## 실행 및 GitHub Pages 배포
- 로컬 확인: `python3 -m http.server 8123` → `http://localhost:8123/#intro`
- GitHub Pages 배포: Public 저장소(예: `c-log-202402567`) 루트에 파일(`index.html`, `styles.css`, `app.js`, `README.md`) 업로드 후 **Settings → Pages → Branch: `main` / `/ (root)` → Save**
