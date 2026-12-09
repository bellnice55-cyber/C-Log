/* ==========================================================================
   C-Log — 4-Page Minimal Flat Application
   Routes:
     1) #intro     — 시작 안내 (오프닝 페이지: 서비스 소개 & 메뉴별 안내)
     2) #project   — 프로젝트 설정 · 지도 (기준 수정 & 원칙-결정-금지선 연결 지도)
     3) #simulate  — 새 기능 검토 (4관점 레이더 & 타협 스위치 시뮬레이션)
     4) #decisions — 결정 관리 · 공유 (상태/내용 수정 & 팀 공유 문구·AI 프롬프트 복사)
   Strict 6-Color Flat Palette: #111827, #FFFFFF, #F3F4F6/#6B7280, #2563EB, #0F766E, #DC2626
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "c_log_state_v1";
  const PROJECT_COLORS = ["#2563EB", "#0F766E", "#111827", "#DC2626"];

  const STATUS_META = {
    pending: { label: "검토 대기", badgeClass: "badge-gray", accent: "#6B7280" },
    approved: { label: "승인", badgeClass: "badge-solid-blue", accent: "#2563EB" },
    deferred: { label: "보류", badgeClass: "badge-red", accent: "#DC2626" },
    completed: { label: "반영 완료", badgeClass: "badge-solid-teal", accent: "#0F766E" }
  };

  const SCHEMA_META = {
    new_table: { label: "테이블 신설", badgeClass: "badge-red" },
    alter_column: { label: "컬럼 수정", badgeClass: "badge-blue" },
    none: { label: "스키마 유지", badgeClass: "badge-teal" }
  };

  const DEFER_TIMING_OPTIONS = [
    "2차 배포 (v2.0)",
    "다음 스프린트",
    "핵심 지표 검증 이후",
    "시점 미정"
  ];

  const COMPROMISE_LEVERS = [
    {
      id: "hitl",
      title: "AI 자동 반영 → 사용자 확인 후 확정",
      effect: "AI 신뢰 +18 · 기술 +8",
      delta: { user: 4, tech: 8, ai: 18, collab: 4 },
      ruleText: "AI는 초안만 제안하고 최종 저장·적용은 사용자가 확인 후 확정(Human-in-the-loop).",
      schemaEffect: null
    },
    {
      id: "no_schema",
      title: "DB 신설 → 기존 JSON·로컬 저장 축소",
      effect: "기술 +24 · 협업 +16 · 가치 -5",
      delta: { user: -5, tech: 24, ai: 2, collab: 16 },
      ruleText: "신규 테이블 신설 대신 기존 JSON 컬럼 또는 localStorage 임시 저장으로 최소 구현.",
      schemaEffect: "none"
    },
    {
      id: "evidence",
      title: "AI 출력에 ‘판단 근거’ 표시 강제",
      effect: "AI 신뢰 +16 · 가치 +12",
      delta: { user: 12, tech: -2, ai: 16, collab: -4 },
      ruleText: "점수·결과만 노출하지 않고 JSON 응답에 1~2줄 근거(reason)를 강제 포함.",
      schemaEffect: null
    },
    {
      id: "fallback",
      title: "실시간 외부 연동 → 규칙 폴백·복사 대체",
      effect: "기술 +15 · 협업 +14",
      delta: { user: -4, tech: 15, ai: 6, collab: 14 },
      ruleText: "외부 실시간 API 연동 대신 내장 규칙 폴백과 원클릭 복사로 대체.",
      schemaEffect: null
    },
    {
      id: "narrow_scope",
      title: "전체 기능 → 핵심 1개 흐름으로 한정",
      effect: "협업 +18 · 기술 +10",
      delta: { user: -4, tech: 10, ai: 4, collab: 18 },
      ruleText: "부가 옵션을 덜어내고 핵심 사용자 시나리오 1개만 우선 구현.",
      schemaEffect: null
    },
    {
      id: "defer_v2",
      title: "현 범위 보류 → v2.0 백로그 이관",
      effect: "기술 +28 · 협업 +22 · 가치 -18",
      delta: { user: -18, tech: 28, ai: 12, collab: 22 },
      ruleText: "금지선 충돌 또는 고마찰 항목은 현 범위에서 제외하고 차기 버전으로 이관.",
      schemaEffect: "none"
    }
  ];

  // --------------------------------------------------------------------------
  // Seed Data (3 Sample Projects)
  // --------------------------------------------------------------------------
  function createInitialState() {
    return {
      version: 5,
      activeProjectId: "P1",
      nextProjectSeq: 4,
      nextDecisionSeq: 104,
      projects: [
        {
          id: "P1",
          code: "P1",
          color: "#2563EB",
          name: "HUFS AI 강의 추천 웹앱",
          stage: "캡스톤 · AI+DB",
          goal: "키워드와 전공만으로 3초 안에 납득 가능한 근거가 있는 강의 추천을 제공한다.",
          principles: [
            "근거 없는 블랙박스 AI 점수 단독 노출 금지",
            "기존 핵심 ERD(Users·Lectures·RecommendLogs) 안정성 유지",
            "가입·설정 없이 키워드로 즉시 체험 가능"
          ],
          forbidden: [
            "합의 없는 신규 테이블 다중 추가·관계 분리 금지",
            "실시간 사용자 리뷰 재학습(RAG) 조기 도입 금지"
          ],
          dbSchemaText:
            "Users(id, name, role, dept)\nLectures(id, title, dept, professor, credits)\nRecommendLogs(id, user_id, input_prompt, result_json, created_at)",
          aiSpec: "입력: { dept, keywords } → 출력 JSON: [{ lecture_id, title, match_score, reason }]",
          quickProposals: [
            {
              label: "샘플 1 · 학년 필터 + 즐겨찾기 폴더",
              title: "학년별 추천 필터링 및 유저별 즐겨찾기 폴더 추가",
              proposer: "프론트엔드 팀원",
              rawText: "추천 결과에서 학년별로 필터링하고, 유저마다 즐겨찾기 폴더를 여러 개 만들어 강의를 저장하자. AI 추천도 학년 정보를 반영하자."
            },
            {
              label: "샘플 2 · AI 자동 시간표 확정 저장",
              title: "AI가 공강을 고려해 시간표를 자동 확정·저장",
              proposer: "기획 팀원",
              rawText: "AI가 추천한 강의를 자동으로 시간표 DB에 바로 확정 저장하고 빈 시간에 맞춰 과목을 알아서 교체해 주자."
            },
            {
              label: "샘플 3 · 학점·학과 배지 색상 구분",
              title: "기존 Lectures 컬럼 기반 학점·학과 배지 표시",
              proposer: "프론트엔드 팀원",
              rawText: "이미 있는 Lectures의 credits와 dept 컬럼만 써서 카드 배지 색상을 구분하고 안내 툴팁을 넣자."
            }
          ],
          decisions: [
            {
              id: "D-101",
              updatedAt: "2026-12-06 14:20",
              title: "추천 결과 학년별 필터링 및 즐겨찾기 폴더",
              proposer: "프론트엔드 팀원",
              rawText: "추천 결과에서 학년별 필터링과 유저별 즐겨찾기 폴더 기능을 추가하자.",
              status: "pending",
              schemaChange: "none",
              affectedDb: "로컬 즐겨찾기 축소 적용 (기존 스키마 유지)",
              affectedAi: "입력 컨텍스트에 선택적 학년 힌트 추가",
              baseScores: { user: 84, tech: 36, ai: 54, collab: 40 },
              finalScores: { user: 75, tech: 70, ai: 60, collab: 74 },
              levers: ["no_schema", "narrow_scope"],
              summary: "신규 테이블 대신 로컬 즐겨찾기 + 단일 필터로 축소해 가치(75)와 기술 안정(70) 확보.",
              decisionReason: "회의에서 로컬 즐겨찾기 축소안 제안 예정",
              deferTiming: "",
              linkedPrincipleIdx: 1,
              linkedForbiddenIdx: 0,
              keywords: ["필터", "즐겨찾기", "폴더", "학년", "추천", "로컬"]
            },
            {
              id: "D-102",
              updatedAt: "2026-12-05 11:05",
              title: "AI 추천 카드에 ‘추천 근거 한 줄 요약’ 강제 출력",
              proposer: "기획 팀원",
              rawText: "추천 점수만 띄우지 말고 AI 출력 JSON에 한 줄 근거 요약을 강제 포함하자.",
              status: "approved",
              schemaChange: "alter_column",
              affectedDb: "RecommendLogs.result_json 내부 reason 키 확장",
              affectedAi: "출력 JSON에 reason_summary 필수 키 추가",
              baseScores: { user: 78, tech: 68, ai: 62, collab: 64 },
              finalScores: { user: 90, tech: 66, ai: 78, collab: 60 },
              levers: ["evidence"],
              summary: "근거 강제 스위치로 사용자 가치(90)·AI 신뢰(78) 상승.",
              decisionReason: "핵심 신뢰 원칙에 직결되어 반영 승인",
              deferTiming: "",
              linkedPrincipleIdx: 0,
              linkedForbiddenIdx: -1,
              keywords: ["근거", "요약", "추천", "json", "신뢰"]
            },
            {
              id: "D-103",
              updatedAt: "2026-12-03 10:30",
              title: "학생 댓글·별점 게시판 및 실시간 RAG 재학습",
              proposer: "AI 팀원",
              rawText: "댓글·별점 게시판을 만들고 후기를 벡터DB에 실시간 반영해 추천 모델을 재학습하자.",
              status: "deferred",
              schemaChange: "none",
              affectedDb: "보류 결정으로 현재 스키마 유지",
              affectedAi: "RAG 파이프라인 재설계 리스크 차단",
              baseScores: { user: 72, tech: 24, ai: 34, collab: 26 },
              finalScores: { user: 54, tech: 52, ai: 46, collab: 48 },
              levers: ["defer_v2"],
              summary: "금지선 충돌 및 기술·협업 마찰 과다로 v2.0 이관.",
              decisionReason: "기술 안정(24) 경고 확인 후 팀 합의로 보류",
              deferTiming: "2차 배포 (v2.0)",
              linkedPrincipleIdx: 1,
              linkedForbiddenIdx: 1,
              keywords: ["댓글", "별점", "rag", "재학습", "실시간"]
            }
          ]
        },
        {
          id: "P2",
          code: "P2",
          color: "#0F766E",
          name: "AI 직무 면접 코칭 챗봇",
          stage: "전공 팀플 · 멀티턴 AI",
          goal: "지원자가 모의 질문에 답하면 수정 가능한 구체적 첨삭 근거를 즉시 제공한다.",
          principles: [
            "AI 첨삭은 항상 사용자 확인 후 확정(자동 덮어쓰기 금지)",
            "원문 인용 + 구체적 개선 포인트 함께 제시",
            "질문·답변 세션 맥락 유실 방지"
          ],
          forbidden: [
            "사용자 확인 없는 AI 자동 이력서 덮어쓰기 금지",
            "응답 지연이 큰 멀티모달 실시간 채점 조기 도입 금지"
          ],
          dbSchemaText:
            "Users(id, email, target_role)\nSessions(id, user_id, resume_text, created_at)\nQALogs(id, session_id, question, answer, feedback_json)",
          aiSpec: "입력: { target_role, resume_text, answer } → 출력 JSON: { strengths[], improvements[], evidence_quotes[] }",
          quickProposals: [
            {
              label: "샘플 1 · 실시간 음성 STT + 발음 채점",
              title: "마이크 음성 실시간 STT 변환 및 발음 AI 채점",
              proposer: "AI 팀원",
              rawText: "마이크로 말하면 실시간 STT로 변환해서 발음·말속도까지 AI가 자동 채점해 주자."
            },
            {
              label: "샘플 2 · 답변 자동 윤문 후 즉시 덮어쓰기",
              title: "AI가 답변을 자동 수정해 QALogs에 바로 덮어쓰기",
              proposer: "기획 팀원",
              rawText: "AI가 더 좋은 표현으로 답변을 자동으로 고쳐서 바로 최종본으로 덮어쓰기 저장하자."
            }
          ],
          decisions: [
            {
              id: "D-201",
              updatedAt: "2026-12-04 13:10",
              title: "답변 첨삭 시 원문 근거 표시 + 사용자 수동 채택",
              proposer: "PM",
              rawText: "자동 덮어쓰기 대신 원문 근거를 띄우고 사용자가 체크한 제안만 반영하자.",
              status: "completed",
              schemaChange: "none",
              affectedDb: "기존 QALogs.feedback_json 확장 (스키마 유지)",
              affectedAi: "evidence_quotes[] 강제 포함 + 사용자 확정 적용",
              baseScores: { user: 80, tech: 70, ai: 58, collab: 66 },
              finalScores: { user: 96, tech: 76, ai: 92, collab: 66 },
              levers: ["hitl", "evidence"],
              summary: "사용자 확인 + 근거 강제로 AI 신뢰 92점 달성.",
              decisionReason: "사용자 테스트 검증 후 반영 완료",
              deferTiming: "",
              linkedPrincipleIdx: 0,
              linkedForbiddenIdx: 0,
              keywords: ["자동", "확인", "근거", "첨삭", "수정", "신뢰"]
            },
            {
              id: "D-202",
              updatedAt: "2026-12-04 09:20",
              title: "실시간 음성 STT 채점 및 비언어 분석",
              proposer: "AI 팀원",
              rawText: "실시간 마이크 STT와 말속도 멀티모달 분석을 추가하자.",
              status: "deferred",
              schemaChange: "none",
              affectedDb: "보류로 스키마 유지",
              affectedAi: "STT 오인식 및 지연 리스크 차단",
              baseScores: { user: 76, tech: 26, ai: 32, collab: 28 },
              finalScores: { user: 58, tech: 54, ai: 44, collab: 50 },
              levers: ["defer_v2"],
              summary: "음성 지연 리스크로 텍스트 코칭 완성 후 v2.0 이관.",
              decisionReason: "데모 안정성 확보를 위해 v2.0 보류",
              deferTiming: "2차 배포 (v2.0)",
              linkedPrincipleIdx: 2,
              linkedForbiddenIdx: 1,
              keywords: ["음성", "실시간", "멀티모달", "채점", "자동"]
            }
          ]
        },
        {
          id: "P3",
          code: "P3",
          color: "#111827",
          name: "팀플 회의록 · 액션 추출기",
          stage: "사이드 · 협업 AI",
          goal: "긴 회의록에서 할 일·담당자·금지선을 10초 만에 뽑아 공유 문구로 만든다.",
          principles: [
            "AI가 뽑은 할 일은 담당자 확인 전 자동 배정 금지",
            "카카오톡·노션 붙여넣기 1클릭 호환 유지",
            "API 장애 시 규칙 기반 핵심 문장 추출 폴백 제공"
          ],
          forbidden: [
            "동의 없는 외부 메신저·캘린더 자동 발송 금지",
            "개인 연락처·민감 대화 원문 영구 저장 금지"
          ],
          dbSchemaText:
            "Meetings(id, project_name, summary_text, created_at)\nActionItems(id, meeting_id, owner_role, task_text, status)",
          aiSpec: "입력: { transcript } → 출력 JSON: { decisions[], action_items[], forbidden_rules[] }",
          quickProposals: [
            {
              label: "샘플 1 · 카톡·슬랙 봇 실시간 자동 발송",
              title: "회의 종료 즉시 슬랙·카톡 봇으로 팀원 자동 멘션 발송",
              proposer: "백엔드 팀원",
              rawText: "웹훅과 카톡 API를 연결해 AI가 추출한 할 일을 팀원들에게 자동으로 바로 전송하자."
            }
          ],
          decisions: [
            {
              id: "D-301",
              updatedAt: "2026-12-05 14:00",
              title: "회의록 내 ‘확정 금지선’ 태그 분리 및 상단 고정",
              proposer: "PM",
              rawText: "보류·금지 결정을 별도 JSON 키로 뽑아 검토 후 복사하게 하자.",
              status: "approved",
              schemaChange: "alter_column",
              affectedDb: "Meetings.forbidden_json 컬럼 추가",
              affectedAi: "forbidden_rules[] 출력 키 추가 + 확인 후 저장",
              baseScores: { user: 86, tech: 68, ai: 66, collab: 70 },
              finalScores: { user: 90, tech: 76, ai: 84, collab: 74 },
              levers: ["hitl"],
              summary: "사용자 확인 스위치 결합으로 반복 논쟁 방지 기능 승인.",
              decisionReason: "P2의 사용자 확인 패턴을 차용해 승인",
              deferTiming: "",
              linkedPrincipleIdx: 0,
              linkedForbiddenIdx: -1,
              keywords: ["금지선", "태그", "보류", "확인", "자동"]
            }
          ]
        }
      ]
    };
  }

  // --------------------------------------------------------------------------
  // Runtime State & Storage
  // --------------------------------------------------------------------------
  let storageAvailable = true;
  let state = null;

  const ui = {
    route: "start",
    selectedNodeId: null,
    simForm: { title: "", proposer: "팀원", rawText: "", engineMode: "rule", error: "" },
    simDraft: null,
    simSubmitting: false,
    decisionsFilter: { status: "all", schema: "all", query: "" },
    editingDecisionId: null, // Explicitly tracks which decision card's edit drawer is open
    projectModalMode: "edit", // 'edit' | 'create'
    modalContext: null
  };

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, Math.round(n)));

  function loadState() {
    try {
      window.localStorage.setItem("__clog_test__", "1");
      window.localStorage.removeItem("__clog_test__");
      storageAvailable = true;
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.projects) && parsed.projects.length) return parsed;
      }
    } catch (e) {
      storageAvailable = false;
    }
    const init = createInitialState();
    saveState(init);
    return init;
  }

  function saveState(next) {
    state = next;
    if (storageAvailable) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (e) {
        storageAvailable = false;
      }
    }
    updateStorageUI();
  }

  function updateStorageUI() {
    const banner = document.getElementById("storageWarningBanner");
    const side = document.getElementById("sidebarStorageIndicator");
    if (!banner || !side) return;
    if (!storageAvailable) {
      banner.classList.remove("hidden");
      side.innerHTML = '<span class="dot dot-red"></span><span>세션 임시 저장</span>';
    } else {
      banner.classList.add("hidden");
      side.innerHTML = '<span class="dot dot-teal"></span><span>브라우저 자동 저장</span>';
    }
  }

  function getActiveProject() {
    return state.projects.find((p) => p.id === state.activeProjectId) || state.projects[0];
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function truncate(str, max) {
    const s = String(str || "").trim();
    return s.length > max ? s.slice(0, max - 1) + "…" : s;
  }

  function formatNow() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function parseDbSchema(text) {
    return String(text || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line) => {
        const m = line.match(/^([A-Za-z0-9가-힣_\-]+)\s*\(([^)]*)\)/);
        return m ? { name: m[1].trim(), columns: m[2].split(",").map((c) => c.trim()).filter(Boolean) } : { name: line, columns: [] };
      });
  }

  function showToast(msg, type) {
    const box = document.getElementById("toastContainer");
    if (!box) return;
    const t = document.createElement("div");
    t.className = `toast ${type === "warn" ? "toast-warn" : ""}`;
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(() => {
      t.style.opacity = "0";
      t.style.transition = "opacity 0.2s ease";
      setTimeout(() => t.remove(), 220);
    }, 2400);
  }

  // --------------------------------------------------------------------------
  // 4-Lens Simulation Engine
  // --------------------------------------------------------------------------
  function extractKeywords(text) {
    const pool = [
      "폴더", "즐겨찾기", "북마크", "필터", "학년", "추천", "근거", "요약", "자동", "확정",
      "시간표", "댓글", "별점", "rag", "재학습", "실시간", "음성", "stt", "멀티모달", "채점",
      "덮어쓰기", "카톡", "슬랙", "연동", "캘린더", "봇", "배지", "툴팁", "색상",
      "금지선", "태그", "난이도", "스위치", "로컬", "수정", "확인", "신뢰"
    ];
    const lower = String(text || "").toLowerCase();
    return pool.filter((kw) => lower.includes(kw));
  }

  function findCrossProjectMatch(rawCombined, currentProjectId) {
    const queryKws = extractKeywords(rawCombined);
    if (!queryKws.length) return null;
    const matches = [];
    state.projects.forEach((proj) => {
      if (proj.id === currentProjectId) return;
      proj.decisions.forEach((dec) => {
        const decKws = dec.keywords && dec.keywords.length ? dec.keywords : extractKeywords(`${dec.title} ${dec.rawText}`);
        const overlap = queryKws.filter((k) => decKws.includes(k));
        if (overlap.length) matches.push({ project: proj, decision: dec, strength: overlap.length });
      });
    });
    matches.sort((a, b) => b.strength - a.strength);
    return matches[0] || null;
  }

  function detectConflicts(rawCombined, project) {
    const lower = rawCombined.toLowerCase();
    const conflicts = [];
    const rules = [
      { kws: ["폴더", "즐겨찾기", "게시판", "댓글", "별점", "시간표"], matchRule: ["테이블", "erd", "스키마"] },
      { kws: ["자동", "덮어쓰기", "알아서", "바로 저장", "확정 저장", "교체"], matchRule: ["자동", "확인", "덮어쓰기", "근거", "블랙박스"] },
      { kws: ["rag", "재학습", "벡터", "음성", "멀티모달", "실시간"], matchRule: ["rag", "재학습", "멀티모달", "지연", "실시간"] },
      { kws: ["카톡", "슬랙", "봇", "자동 발송", "캘린더"], matchRule: ["자동 발송", "외부", "동의"] }
    ];

    (project.forbidden || []).forEach((line, idx) => {
      const l = line.toLowerCase();
      for (const r of rules) {
        if (r.kws.some((k) => lower.includes(k)) && r.matchRule.some((m) => l.includes(m))) {
          conflicts.push({ type: "forbidden", idx, text: line });
          break;
        }
      }
    });
    (project.principles || []).forEach((line, idx) => {
      const l = line.toLowerCase();
      for (const r of rules) {
        if (r.kws.some((k) => lower.includes(k)) && r.matchRule.some((m) => l.includes(m))) {
          conflicts.push({ type: "principle", idx, text: line });
          break;
        }
      }
    });
    return conflicts;
  }

  function runSimulation(input, project) {
    const combined = `${input.title} ${input.rawText}`;
    const lower = combined.toLowerCase();
    const tables = parseDbSchema(project.dbSchemaText);
    const allCols = tables.flatMap((t) => t.columns.map((c) => c.toLowerCase()));

    let user = 72, tech = 82, ai = 78, collab = 78;
    let originalSchemaChange = "none";
    const dbNotes = [];
    const aiNotes = [];
    const autoLevers = [];

    const hasNewTable = ["폴더", "즐겨찾기", "북마크", "게시판", "댓글", "별점", "알림", "시간표"].some((k) => lower.includes(k));
    const hasNewCol = ["학년", "필터", "가중치", "난이도", "근거", "태그", "점수", "카테고리"].some((k) => lower.includes(k));
    const hasHeavyAi = ["rag", "재학습", "벡터", "음성", "stt", "멀티모달", "자동 교체", "자동 확정", "덮어쓰기"].some((k) => lower.includes(k));
    const hasPromptAi = ["추천", "ai", "프롬프트", "요약", "근거", "첨삭", "추출", "채점", "자동"].some((k) => lower.includes(k));
    const hasExternal = ["카톡", "슬랙", "봇", "웹훅", "캘린더", "외부 api", "실시간 발송"].some((k) => lower.includes(k));
    const isUiOnly =
      ["배지", "색상", "툴팁", "문구", "이미 있는", "기존 컬럼"].some((k) => lower.includes(k)) &&
      !hasNewTable && !hasHeavyAi && !hasExternal;

    if (hasNewTable) {
      originalSchemaChange = "new_table";
      user += 10; tech -= 38; collab -= 28;
      dbNotes.push("신규 테이블·관계 신설 필요");
      autoLevers.push("no_schema");
    }
    if (hasNewCol && !isUiOnly) {
      if (originalSchemaChange === "none") originalSchemaChange = "alter_column";
      user += 8; tech -= 16; collab -= 12;
      const t0 = tables[0] ? tables[0].name : "MainTable";
      dbNotes.push(lower.includes("학년") && !allCols.includes("grade") ? `${t0}.grade 컬럼 추가 필요` : `${t0} 컬럼/JSON 확장 필요`);
    }
    if (hasHeavyAi) {
      user += 6; tech -= 18; ai -= 40; collab -= 22;
      aiNotes.push("자동 확정·재학습·멀티모달 등 고위험 AI 변경");
      autoLevers.push("hitl");
    } else if (hasPromptAi && !isUiOnly) {
      user += 8; ai -= 14; collab -= 8;
      aiNotes.push("AI 입력 조건 또는 출력 JSON 수정");
      if (lower.includes("근거") || lower.includes("이유")) autoLevers.push("evidence");
    }
    if (hasExternal) {
      user += 4; tech -= 28; ai -= 12; collab -= 26;
      dbNotes.push("외부 연동 예외 처리 추가");
      autoLevers.push("fallback");
    }
    if (isUiOnly) {
      user += 6; tech = Math.max(tech, 88); ai = Math.max(ai, 86); collab = Math.max(collab, 88);
      dbNotes.push("기존 DB 컬럼 재사용");
      aiNotes.push("AI 입출력 변경 없음");
    }

    const baseScores = {
      user: clamp(user, 15, 96),
      tech: clamp(tech, 15, 96),
      ai: clamp(ai, 15, 96),
      collab: clamp(collab, 15, 96)
    };
    const conflicts = detectConflicts(combined, project);
    const crossMatch = findCrossProjectMatch(combined, project.id);

    return {
      title: input.title.trim(),
      proposer: input.proposer.trim() || "팀원",
      rawText: input.rawText.trim(),
      baseScores,
      originalSchemaChange,
      affectedDbBase: dbNotes.length ? dbNotes.join(" · ") : "기존 DB 스키마 유지",
      affectedAiBase: aiNotes.length ? aiNotes.join(" · ") : "AI 변경 경미",
      activeLevers: Array.from(new Set(autoLevers)),
      conflicts,
      crossMatch,
      manualSchemaOverride: null,
      saveStatus: conflicts.some((c) => c.type === "forbidden") && baseScores.tech < 40 ? "deferred" : "approved",
      deferTiming: DEFER_TIMING_OPTIONS[0],
      decisionReason: ""
    };
  }

  function computeSimulatedOutcome(draft) {
    const scores = clone(draft.baseScores);
    let schemaChange = draft.manualSchemaOverride || draft.originalSchemaChange;
    const activeLeverObjs = COMPROMISE_LEVERS.filter((l) => draft.activeLevers.includes(l.id));

    activeLeverObjs.forEach((lv) => {
      scores.user = clamp(scores.user + lv.delta.user, 12, 98);
      scores.tech = clamp(scores.tech + lv.delta.tech, 12, 98);
      scores.ai = clamp(scores.ai + lv.delta.ai, 12, 98);
      scores.collab = clamp(scores.collab + lv.delta.collab, 12, 98);
      if (!draft.manualSchemaOverride && lv.schemaEffect) schemaChange = lv.schemaEffect;
    });

    const hasHitl = draft.activeLevers.includes("hitl");
    const hasNoSchema = draft.activeLevers.includes("no_schema");
    const hasEvidence = draft.activeLevers.includes("evidence");
    const hasDefer = draft.activeLevers.includes("defer_v2");

    const lenses = [
      {
        role: "사용자",
        score: scores.user,
        pro: hasEvidence ? "근거 노출로 추천·응답 신뢰 상승" : hasDefer ? "핵심 기능 완성도 유지" : "맞춤 제어·편의 향상",
        con: hasDefer ? "요청 기능 추후 제공 안내 필요" : hasNoSchema ? "로컬 저장 시 기기 간 동기화 불가" : scores.ai < 60 ? "오답 발생 시 신뢰 하락 위험" : "화면 요소 증가 주의"
      },
      {
        role: "DB · 백엔드",
        score: scores.tech,
        pro: schemaChange === "none" ? "기존 ERD 유지로 안전한 반영" : "명시적 스키마 확장 합의",
        con: schemaChange === "new_table" ? `${draft.affectedDbBase} — API 연쇄 수정` : schemaChange === "alter_column" ? `${draft.affectedDbBase} — 응답 호환 확인` : "정식 DB 이전 시 필드명 통일 필요"
      },
      {
        role: "AI · 모델",
        score: scores.ai,
        pro: hasHitl ? "사용자 확인 후 확정으로 오작동 차단" : hasEvidence ? "JSON 근거 포함으로 검증 용이" : "기존 파이프라인 재활용",
        con: scores.ai < 60 ? `${draft.affectedAiBase}` : "출력 JSON 파싱 예외 폴백 필요"
      },
      {
        role: "PM · 협업",
        score: scores.collab,
        pro: draft.crossMatch ? `${draft.crossMatch.project.code} 유사 검증 사례 활용 가능` : activeLeverObjs.length ? `스위치 ${activeLeverObjs.length}개로 합의점 확보` : "기준선 내 빠른 진행 가능",
        con: draft.conflicts.length && !hasDefer && !hasHitl && !hasNoSchema ? `금지선·원칙 충돌 해소 필요` : "확정 스펙을 팀·AI 프롬프트로 공유 필요"
      }
    ];

    const avg = Math.round((scores.user + scores.tech + scores.ai + scores.collab) / 4);
    const affectedDbFinal = hasNoSchema ? `스키마 유지(로컬/JSON 축소)` : hasDefer ? "보류로 스키마 유지" : draft.affectedDbBase;
    const affectedAiFinal = hasHitl ? `${draft.affectedAiBase} + 사용자 확인` : hasEvidence ? `${draft.affectedAiBase} + 근거 강제` : draft.affectedAiBase;
    const summary = activeLeverObjs.length
      ? `타협 스위치 ${activeLeverObjs.length}개 적용 → 평균 ${avg}점 (기술 ${draft.baseScores.tech}→${scores.tech}, AI ${draft.baseScores.ai}→${scores.ai})`
      : `원안 평균 ${avg}점 (가치 ${scores.user} · 기술 ${scores.tech} · AI ${scores.ai} · 협업 ${scores.collab})`;

    return { scores, schemaChange, activeLeverObjs, lenses, avg, affectedDbFinal, affectedAiFinal, summary };
  }

  // --------------------------------------------------------------------------
  // Share & AI Prompt Compilers
  // --------------------------------------------------------------------------
  function compileHumanDecisionBrief(project, dec) {
    const levers = (dec.levers || [])
      .map((id) => COMPROMISE_LEVERS.find((l) => l.id === id))
      .filter(Boolean)
      .map((l) => `- ${l.title}`)
      .join("\n");
    const lines = [
      `[${project.name}] 기획 결정 공유 (${dec.id})`,
      `• 안건: ${dec.title}`,
      `• 상태: ${STATUS_META[dec.status].label} | DB: ${SCHEMA_META[dec.schemaChange].label}`,
      `• 4관점 점수: 가치 ${dec.finalScores.user} · 기술 ${dec.finalScores.tech} · AI ${dec.finalScores.ai} · 협업 ${dec.finalScores.collab}`,
      ``,
      `[적용한 타협 조건]`,
      levers || "- 원안 기준 적용",
      ``,
      `[변경 범위]`,
      `- DB: ${dec.affectedDb}`,
      `- AI: ${dec.affectedAi}`,
      `- 사유: ${dec.decisionReason && dec.decisionReason.trim() ? dec.decisionReason.trim() : dec.summary}`
    ];
    if (dec.status === "deferred") lines.push(`- 추후 반영 시점: ${dec.deferTiming || DEFER_TIMING_OPTIONS[0]}`);
    return lines.join("\n");
  }

  function compileAiDecisionPrompt(project, dec) {
    const rules = (dec.levers || [])
      .map((id) => COMPROMISE_LEVERS.find((l) => l.id === id))
      .filter(Boolean)
      .map((l) => `- ${l.ruleText}`)
      .join("\n");
    return [
      `# AI 구현 가드레일 — ${project.name} (${dec.id})`,
      `아래 원칙·금지선·확정 스펙 범위 안에서만 구현하세요.`,
      ``,
      `## 목표`,
      project.goal,
      ``,
      `## 원칙 (DO)`,
      ...(project.principles || []).map((p) => `- ${p}`),
      ``,
      `## 금지선 (DON'T)`,
      ...(project.forbidden || []).map((f) => `- ${f}`),
      ``,
      `## 기준 DB & AI 입출력`,
      project.dbSchemaText,
      project.aiSpec,
      ``,
      `## 이번 결정 스펙: ${dec.title}`,
      `- 상태: ${STATUS_META[dec.status].label} | DB: ${SCHEMA_META[dec.schemaChange].label}`,
      `- DB 범위: ${dec.affectedDb}`,
      `- AI 범위: ${dec.affectedAi}`,
      rules || "- 기존 스키마 및 원칙 유지"
    ].join("\n");
  }

  function compileMasterProjectPrompt(project) {
    const decLines = project.decisions
      .map((d) => `- [${d.id} · ${STATUS_META[d.status].label} · ${SCHEMA_META[d.schemaChange].label}] ${d.title}: ${d.decisionReason || d.summary}`)
      .join("\n");
    return [
      `# 프로젝트 전체 AI 가드레일 — ${project.name}`,
      ``,
      `## 핵심 목표`,
      project.goal,
      ``,
      `## 기획 원칙 (DO)`,
      ...(project.principles || []).map((p) => `- ${p}`),
      ``,
      `## 금지선 (DON'T)`,
      ...(project.forbidden || []).map((f) => `- ${f}`),
      ``,
      `## DB 테이블 기준`,
      project.dbSchemaText,
      ``,
      `## AI 입출력 기준`,
      project.aiSpec,
      ``,
      `## 등록된 결정 (${project.decisions.length}건)`,
      decLines || "- 없음"
    ].join("\n");
  }

  // --------------------------------------------------------------------------
  // Flat 6-Color SVG Renderers
  // --------------------------------------------------------------------------
  function buildCausalGraphSvg(project, selectedNodeId) {
    const principles = (project.principles || []).slice(0, 3);
    const decisions = (project.decisions || []).slice(0, 4);
    const forbiddens = (project.forbidden || []).slice(0, 3);

    const nodes = [];
    const edges = [];
    const colX = { p: 14, d: 266, f: 522 };
    const colW = { p: 222, d: 226, f: 224 };
    const nodeH = 54;
    const gapY = 14;

    principles.forEach((txt, i) => {
      nodes.push({
        id: `P_${i}`, type: "principle", x: colX.p, y: 38 + i * (nodeH + gapY), w: colW.p, h: nodeH,
        tag: `원칙 ${i + 1}`, title: truncate(txt, 16), fullText: txt, accent: "#0F766E"
      });
    });

    decisions.forEach((dec, i) => {
      const st = STATUS_META[dec.status] || STATUS_META.pending;
      nodes.push({
        id: dec.id, type: "decision", x: colX.d, y: 38 + i * (nodeH + gapY), w: colW.d, h: nodeH,
        tag: `${dec.id} · ${st.label}`, title: truncate(dec.title, 16), decision: dec, accent: st.accent
      });
      const pIdx = dec.linkedPrincipleIdx >= 0 && dec.linkedPrincipleIdx < principles.length ? dec.linkedPrincipleIdx : 0;
      if (principles.length) edges.push({ from: `P_${pIdx}`, to: dec.id, kind: "align" });
      if (dec.linkedForbiddenIdx >= 0 && dec.linkedForbiddenIdx < forbiddens.length) {
        edges.push({ from: dec.id, to: `F_${dec.linkedForbiddenIdx}`, kind: "guard" });
      } else if (forbiddens.length && dec.status === "deferred") {
        edges.push({ from: dec.id, to: "F_0", kind: "guard" });
      }
    });

    forbiddens.forEach((txt, i) => {
      nodes.push({
        id: `F_${i}`, type: "forbidden", x: colX.f, y: 38 + i * (nodeH + gapY), w: colW.f, h: nodeH,
        tag: `금지선 ${i + 1}`, title: truncate(txt, 16), fullText: txt, accent: "#DC2626"
      });
    });

    const connected = new Set();
    if (selectedNodeId) {
      connected.add(selectedNodeId);
      edges.forEach((e) => {
        if (e.from === selectedNodeId) connected.add(e.to);
        if (e.to === selectedNodeId) connected.add(e.from);
      });
    }

    const maxRows = Math.max(principles.length, decisions.length, forbiddens.length, 2);
    const svgH = 48 + maxRows * (nodeH + gapY);
    const nodeMap = {};
    nodes.forEach((n) => (nodeMap[n.id] = n));

    const edgeSvg = edges
      .map((e) => {
        const a = nodeMap[e.from], b = nodeMap[e.to];
        if (!a || !b) return "";
        const x1 = a.x + a.w, y1 = a.y + a.h / 2, x2 = b.x, y2 = b.y + b.h / 2, cx = (x1 + x2) / 2;
        const hi = !selectedNodeId || e.from === selectedNodeId || e.to === selectedNodeId;
        const col = e.kind === "guard" ? "#DC2626" : "#2563EB";
        return `<path class="svg-edge ${hi ? "" : "dimmed"}" d="M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}" fill="none" stroke="${col}" stroke-width="${hi && selectedNodeId ? 2.4 : 1.6}" ${e.kind === "guard" ? 'stroke-dasharray="5 3"' : ""} />`;
      })
      .join("");

    const nodeSvg = nodes
      .map((n) => {
        const isSel = selectedNodeId === n.id;
        const dim = selectedNodeId && !connected.has(n.id);
        return `
          <g class="svg-node ${dim ? "dimmed" : ""}" data-graph-node="${escapeHtml(n.id)}" role="button" tabindex="0">
            <rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="7" fill="#FFFFFF" stroke="${isSel ? n.accent : "#D1D5DB"}" stroke-width="${isSel ? 2.4 : 1.2}" />
            <rect x="${n.x}" y="${n.y}" width="5" height="${n.h}" rx="2" fill="${n.accent}" />
            <text x="${n.x + 14}" y="${n.y + 19}" font-size="10.5" font-weight="800" fill="${n.accent}">${escapeHtml(n.tag)}</text>
            <text x="${n.x + 14}" y="${n.y + 38}" font-size="11.5" font-weight="700" fill="#111827">${escapeHtml(n.title)}</text>
          </g>
        `;
      })
      .join("");

    return {
      svg: `
        <svg class="causal-svg" viewBox="0 0 760 ${svgH}" aria-label="결정 연결 지도">
          <text x="14" y="21" font-size="11.5" font-weight="800" fill="#0F766E">기획 원칙</text>
          <text x="266" y="21" font-size="11.5" font-weight="800" fill="#111827">등록된 결정</text>
          <text x="522" y="21" font-size="11.5" font-weight="800" fill="#DC2626">금지선</text>
          ${edgeSvg}
          ${nodeSvg}
        </svg>
      `,
      nodes,
      nodeMap
    };
  }

  function buildRadarSvg(baseScores, finalScores) {
    const cx = 170, cy = 136, R = 84;
    const pt = (val, deg) => {
      const rad = ((deg - 90) * Math.PI) / 180;
      const r = (clamp(val, 0, 100) / 100) * R;
      return `${(cx + r * Math.cos(rad)).toFixed(1)},${(cy + r * Math.sin(rad)).toFixed(1)}`;
    };
    const poly = (s) => [pt(s.user, 0), pt(s.tech, 90), pt(s.ai, 180), pt(s.collab, 270)].join(" ");
    const rings = [25, 50, 75, 100]
      .map((p) => `<polygon points="${[pt(p, 0), pt(p, 90), pt(p, 180), pt(p, 270)].join(" ")}" fill="none" stroke="#E5E7EB" stroke-width="1" />`)
      .join("");
    const dots = [
      { v: finalScores.user, a: 0 }, { v: finalScores.tech, a: 90 },
      { v: finalScores.ai, a: 180 }, { v: finalScores.collab, a: 270 }
    ]
      .map((d) => {
        const [x, y] = pt(d.v, d.a).split(",");
        return `<circle cx="${x}" cy="${y}" r="4.2" fill="#2563EB" stroke="#FFFFFF" stroke-width="1.5" />`;
      })
      .join("");

    return `
      <svg class="radar-svg" viewBox="0 0 340 272" aria-label="4관점 레이더">
        ${rings}
        <line x1="${cx}" y1="${cy - R}" x2="${cx}" y2="${cy + R}" stroke="#D1D5DB" stroke-width="1" />
        <line x1="${cx - R}" y1="${cy}" x2="${cx + R}" y2="${cy}" stroke="#D1D5DB" stroke-width="1" />
        <polygon points="${poly(baseScores)}" fill="none" stroke="#DC2626" stroke-width="2" stroke-dasharray="5 3" />
        <polygon points="${poly(finalScores)}" fill="rgba(37,99,235,0.12)" stroke="#2563EB" stroke-width="2.5" />
        ${dots}
        <text x="${cx}" y="24" text-anchor="middle" font-size="11.5" font-weight="800" fill="#111827">사용자 가치 (${finalScores.user})</text>
        <text x="${cx + R + 9}" y="${cy + 3}" text-anchor="start" font-size="11" font-weight="800" fill="#111827">DB·기술</text>
        <text x="${cx + R + 9}" y="${cy + 17}" text-anchor="start" font-size="10.5" font-weight="700" fill="#2563EB">(${finalScores.tech})</text>
        <text x="${cx}" y="256" text-anchor="middle" font-size="11.5" font-weight="800" fill="#111827">AI 신뢰 (${finalScores.ai})</text>
        <text x="${cx - R - 9}" y="${cy + 3}" text-anchor="end" font-size="11" font-weight="800" fill="#111827">협업 효율</text>
        <text x="${cx - R - 9}" y="${cy + 17}" text-anchor="end" font-size="10.5" font-weight="700" fill="#2563EB">(${finalScores.collab})</text>
      </svg>
    `;
  }

  // --------------------------------------------------------------------------
  // Router (Start Screen + 4 Workspace Pages)
  // --------------------------------------------------------------------------
  const ROUTES = {
    start: { title: "시작 화면", isStartScreen: true },
    intro: { title: "시작 안내", render: renderIntroView },
    project: { title: "프로젝트 설정 · 지도", render: renderProjectView },
    simulate: { title: "새 기능 검토", render: renderSimulateView },
    decisions: { title: "결정 관리 · 공유", render: renderDecisionsView }
  };

  function getRouteFromHash() {
    const raw = (window.location.hash || "#start").replace(/^#/, "").split("?")[0];
    return ROUTES[raw] ? raw : "start";
  }

  function navigate(route) {
    if (!ROUTES[route]) route = "start";
    ui.route = route;
    if (window.location.hash !== `#${route}`) window.location.hash = `#${route}`;
    else renderApp();
  }

  function syncShell() {
    const p = getActiveProject();
    const sel = document.getElementById("projectSwitcher");
    if (sel) {
      sel.innerHTML = state.projects
        .map((x) => `<option value="${escapeHtml(x.id)}" ${x.id === p.id ? "selected" : ""}>[${escapeHtml(x.code)}] ${escapeHtml(x.name)}</option>`)
        .join("");
    }
    const dot = document.getElementById("topbarProjectDot");
    if (dot) dot.style.background = p.color;
    const pname = document.getElementById("topbarProjectName");
    if (pname) pname.textContent = `[${p.code}] ${p.name}`;
  }

  function renderApp() {
    ui.route = getRouteFromHash();
    const startEl = document.getElementById("startScreen");
    const shellEl = document.getElementById("appShell");

    if (ui.route === "start") {
      startEl?.classList.remove("hidden");
      shellEl?.classList.add("hidden");
      window.scrollTo(0, 0);
      return;
    }

    startEl?.classList.add("hidden");
    shellEl?.classList.remove("hidden");

    syncShell();
    updateStorageUI();

    document.querySelectorAll("#mainNav .nav-item").forEach((el) => {
      el.classList.toggle("active", el.dataset.route === ui.route);
    });
    const bc = document.getElementById("breadcrumbCurrent");
    if (bc) bc.textContent = ROUTES[ui.route].title;

    const main = document.getElementById("appMain");
    if (main) {
      main.innerHTML = ROUTES[ui.route].render();
      bindRouteEvents(ui.route);
    }
  }

  // --------------------------------------------------------------------------
  // Page 1: #intro — 시작 안내 (오프닝 페이지)
  // --------------------------------------------------------------------------
  function renderIntroView() {
    const active = getActiveProject();

    return `
      <div class="stack-lg">
        <!-- 사이트 소개 히어로 -->
        <section class="intro-hero">
          <span class="intro-tag">CHANGE &amp; CONTEXT LOG FOR TEAM PROJECTS</span>
          <h1>C-Log — 팀 프로젝트 변경 검토 · 맥락 로그</h1>
          <p>
            팀에서 나오는 기능 제안을 <strong>사용자 · DB · AI · 협업 4가지 관점</strong>으로 시뮬레이션해 현실적인 타협점을 찾고,
            확정된 원칙과 결정을 <strong>팀원 공유 문구</strong>와 <strong>AI 코딩툴 프롬프트</strong>로 바로 내보내는 도구입니다.
          </p>
          <div class="intro-actions">
            <button type="button" class="btn btn-primary" data-go="project">프로젝트 설정 · 지도 열기 →</button>
            <button type="button" class="btn btn-on-dark" data-go="simulate">새 기능 바로 검토하기</button>
          </div>
        </section>

        <!-- 페이지별 안내 3카드 -->
        <section class="grid-3" aria-label="페이지 안내">
          <div class="guide-card">
            <span class="guide-step">01 · 기준 설정 및 맥락 확인</span>
            <h2>프로젝트 설정 · 지도</h2>
            <p>프로젝트의 핵심 목표, 기획 원칙, 금지선, DB·AI 기준을 수정하고 현재 등록된 결정들과의 연결 관계를 지도로 봅니다.</p>
            <div><button type="button" class="btn btn-outline btn-sm" data-go="project">이동하기 →</button></div>
          </div>

          <div class="guide-card">
            <span class="guide-step">02 · 시뮬레이션 및 등록</span>
            <h2>새 기능 검토</h2>
            <p>새로운 기능 아이디어를 입력해 4관점 점수와 원칙 충돌 여부를 확인하고, 타협 스위치로 조정한 뒤 결정 목록에 등록합니다.</p>
            <div><button type="button" class="btn btn-outline btn-sm" data-go="simulate">이동하기 →</button></div>
          </div>

          <div class="guide-card">
            <span class="guide-step">03 · 상태 수정 및 내보내기</span>
            <h2>결정 관리 · 공유</h2>
            <p>등록된 결정의 상태(대기·승인·보류·완료)와 내용을 수정하고, 카카오톡 공유 문구 및 AI 코딩툴용 프롬프트를 복사합니다.</p>
            <div><button type="button" class="btn btn-outline btn-sm" data-go="decisions">이동하기 →</button></div>
          </div>
        </section>

        <!-- 프로젝트 빠른 선택 -->
        <section class="card stack-md">
          <div class="card-head" style="margin-bottom:0;">
            <h2 class="card-title">프로젝트 선택 (${state.projects.length}개)</h2>
            <button type="button" class="btn btn-outline btn-sm" id="introNewProjBtn">+ 새 프로젝트 만들기</button>
          </div>
          <div class="grid-3">
            ${state.projects
              .map((p) => {
                const isCur = p.id === active.id;
                return `
                  <button type="button" class="project-pick-card ${isCur ? "active" : ""}" data-pick-proj="${escapeHtml(p.id)}">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                      <span class="badge" style="border-color:${p.color};color:${p.color};">${escapeHtml(p.code)} · ${escapeHtml(p.stage)}</span>
                      ${isCur ? `<span class="badge badge-solid-blue">선택됨</span>` : ""}
                    </div>
                    <strong style="font-size:14.5px;margin-top:4px;">${escapeHtml(p.name)}</strong>
                    <span class="muted-sm">결정 ${p.decisions.length}건</span>
                  </button>
                `;
              })
              .join("")}
          </div>
        </section>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // Page 2: #project — 프로젝트 설정 · 지도 (명확한 수정 버튼 + 연결 지도)
  // --------------------------------------------------------------------------
  function renderProjectView() {
    const p = getActiveProject();
    const tables = parseDbSchema(p.dbSchemaText);
    const validIds = [
      ...(p.principles || []).map((_, i) => `P_${i}`),
      ...(p.decisions || []).map((d) => d.id),
      ...(p.forbidden || []).map((_, i) => `F_${i}`)
    ];
    if (!ui.selectedNodeId || !validIds.includes(ui.selectedNodeId)) {
      ui.selectedNodeId = p.decisions[0] ? p.decisions[0].id : validIds[0] || null;
    }

    const graph = buildCausalGraphSvg(p, ui.selectedNodeId);
    const selNode = graph.nodeMap[ui.selectedNodeId] || graph.nodes[0] || null;

    return `
      <div class="stack-lg">
        <div class="page-bar">
          <h1>프로젝트 설정 · 지도</h1>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline" id="openEditProjectBtn">프로젝트 기준 수정</button>
            <button type="button" class="btn btn-primary" data-go="simulate">+ 새 기능 검토</button>
          </div>
        </div>

        <!-- 현재 프로젝트 기준 요약 카드 (즉시 수정 버튼 제공) -->
        <section class="card stack-md">
          <div class="card-head" style="margin-bottom:0;">
            <div>
              <span class="badge badge-blue" style="margin-bottom:4px;">${escapeHtml(p.code)} · ${escapeHtml(p.stage)}</span>
              <h2 class="card-title" style="font-size:17px;">${escapeHtml(p.name)}</h2>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" id="openEditProjectBtn2">기준 수정</button>
          </div>

          <div class="info-block">
            <h4>핵심 목표</h4>
            <p>${escapeHtml(p.goal)}</p>
          </div>

          <div class="grid-2">
            <div>
              <div style="font-size:12px;font-weight:800;color:var(--teal);margin-bottom:6px;">기획 원칙 (${(p.principles || []).length})</div>
              <ul class="rule-list">
                ${(p.principles || []).map((x) => `<li>${escapeHtml(x)}</li>`).join("")}
              </ul>
            </div>
            <div>
              <div style="font-size:12px;font-weight:800;color:var(--red);margin-bottom:6px;">금지선 (${(p.forbidden || []).length})</div>
              <ul class="rule-list forbidden">
                ${(p.forbidden || []).map((x) => `<li>${escapeHtml(x)}</li>`).join("")}
              </ul>
            </div>
          </div>

          <div class="grid-2">
            <div class="info-block">
              <h4>DB 테이블 (${tables.length}개)</h4>
              <p style="font-family:ui-monospace,monospace;font-size:12px;white-space:pre-line;">${escapeHtml(p.dbSchemaText)}</p>
            </div>
            <div class="info-block">
              <h4>AI 입출력</h4>
              <p>${escapeHtml(p.aiSpec)}</p>
            </div>
          </div>
        </section>

        <!-- 결정 연결 지도 + 선택 항목 -->
        <section class="grid-project">
          <div class="card">
            <div class="card-head">
              <h2 class="card-title">결정 연결 지도</h2>
              <span class="badge badge-gray">결정 ${p.decisions.length}건</span>
            </div>
            <div class="graph-box">${graph.svg}</div>
          </div>

          <div class="card stack-sm">
            <div class="card-head" style="margin-bottom:2px;">
              <h2 class="card-title">선택 항목</h2>
              ${selNode ? `<span class="badge badge-gray">${escapeHtml(selNode.tag)}</span>` : ""}
            </div>
            ${renderNodeDetail(selNode)}
          </div>
        </section>
      </div>
    `;
  }

  function renderNodeDetail(node) {
    if (!node) return `<p class="muted-sm">항목을 선택하세요.</p>`;

    if (node.type === "principle") {
      return `
        <div class="alert-bar alert-teal"><strong>${escapeHtml(node.fullText)}</strong></div>
        <button type="button" class="btn btn-outline btn-sm" id="nodeEditRuleBtn">원칙 수정하기</button>
      `;
    }
    if (node.type === "forbidden") {
      return `
        <div class="alert-bar alert-red"><strong>${escapeHtml(node.fullText)}</strong></div>
        <button type="button" class="btn btn-outline btn-sm" id="nodeEditRuleBtn">금지선 수정하기</button>
      `;
    }

    const d = node.decision;
    const st = STATUS_META[d.status];
    const sc = SCHEMA_META[d.schemaChange];
    return `
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <span class="badge ${st.badgeClass}">${st.label}</span>
        <span class="badge ${sc.badgeClass}">DB: ${sc.label}</span>
      </div>
      <strong style="font-size:15px;">${escapeHtml(d.title)}</strong>
      <div class="info-block">
        <h4>사유</h4>
        <p>${escapeHtml(d.decisionReason || d.summary)}</p>
      </div>
      <div class="info-block">
        <h4>4관점 점수</h4>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:4px;font-size:12.5px;">
          <span>가치 <strong>${d.finalScores.user}</strong></span>
          <span>기술 <strong>${d.finalScores.tech}</strong></span>
          <span>AI 신뢰 <strong>${d.finalScores.ai}</strong></span>
          <span>협업 <strong>${d.finalScores.collab}</strong></span>
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button type="button" class="btn btn-outline btn-sm" data-jump-edit-dec="${escapeHtml(d.id)}">이 결정 수정하기</button>
        <button type="button" class="btn btn-primary btn-sm" data-open-brief="${escapeHtml(d.id)}" data-brief-tab="human">공유 문구</button>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // Page 3: #simulate — 새 기능 검토 (군더더기 설명 없는 깔끔한 시뮬레이터)
  // --------------------------------------------------------------------------
  function renderSimulateView() {
    const p = getActiveProject();
    const f = ui.simForm;
    const draft = ui.simDraft;
    const outcome = draft ? computeSimulatedOutcome(draft) : null;

    return `
      <div class="stack-lg">
        <div class="page-bar">
          <h1>새 기능 검토</h1>
          <span class="badge badge-blue">[${escapeHtml(p.code)}] ${escapeHtml(p.name)}</span>
        </div>

        <div class="grid-sim">
          <!-- 입력 영역 -->
          <section class="stack-md">
            <div class="card stack-md">
              <h2 class="card-title">기능 제안 입력</h2>

              ${
                p.quickProposals && p.quickProposals.length
                  ? `<div class="chip-row">
                      ${p.quickProposals.map((q, i) => `<button type="button" class="chip-btn" data-sim-sample="${i}">${escapeHtml(q.label)}</button>`).join("")}
                    </div>`
                  : ""
              }

              <form id="simInputForm" class="form-grid" novalidate>
                <div class="field">
                  <label for="simTitle">제목</label>
                  <input id="simTitle" class="input" type="text" placeholder="기능 제목 입력" value="${escapeHtml(f.title)}" />
                </div>
                <div class="field">
                  <label for="simRawText">내용</label>
                  <textarea id="simRawText" class="textarea" rows="4" placeholder="추가하거나 변경하려는 기능 내용을 입력하세요.">${escapeHtml(f.rawText)}</textarea>
                </div>
                <div class="field">
                  <label for="simProposer">제안자</label>
                  <input id="simProposer" class="input" type="text" value="${escapeHtml(f.proposer)}" />
                </div>

                ${f.error ? `<div class="alert-bar alert-red" role="alert">${escapeHtml(f.error)}</div>` : ""}

                <div style="display:flex;gap:8px;">
                  <button type="submit" class="btn btn-primary" style="flex:1;">검토 실행 →</button>
                  <button type="button" class="btn btn-ghost" id="simResetFormBtn">초기화</button>
                </div>
              </form>
            </div>

            ${
              draft && draft.crossMatch
                ? `<div class="card stack-sm" style="border-color:var(--blue);">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                      <strong style="font-size:13px;color:var(--blue);">유사 프로젝트 결정</strong>
                      <span class="badge badge-gray">${escapeHtml(draft.crossMatch.project.code)}</span>
                    </div>
                    <strong style="font-size:13.5px;">${escapeHtml(draft.crossMatch.decision.title)}</strong>
                    <p class="muted-sm">${escapeHtml(draft.crossMatch.decision.summary)}</p>
                    ${
                      draft.crossMatch.decision.levers && draft.crossMatch.decision.levers.length
                        ? `<button type="button" class="btn btn-outline btn-sm" data-apply-cross-levers="${escapeHtml(draft.crossMatch.decision.levers.join(","))}">동일 타협 스위치 적용</button>`
                        : ""
                    }
                  </div>`
                : ""
            }
          </section>

          <!-- 결과 영역 -->
          <section>
            ${draft ? renderSimResult(draft, outcome) : renderSimPlaceholder(p)}
          </section>
        </div>
      </div>
    `;
  }

  function renderSimPlaceholder(p) {
    return `
      <div class="card" style="min-height:340px;display:flex;align-items:center;justify-content:center;">
        <div class="empty-state" style="border:none;">
          <h3>기능 제안을 입력하고 검토를 실행하세요</h3>
          ${p.quickProposals && p.quickProposals.length ? `<button type="button" class="btn btn-primary btn-sm" data-sim-sample-run="0">샘플 1 바로 실행 →</button>` : ""}
        </div>
      </div>
    `;
  }

  function renderSimResult(draft, outcome) {
    const sc = SCHEMA_META[outcome.schemaChange];
    const rows = [
      { label: "사용자 가치", b: draft.baseScores.user, c: outcome.scores.user, col: "#2563EB" },
      { label: "DB·기술 안정", b: draft.baseScores.tech, c: outcome.scores.tech, col: "#0F766E" },
      { label: "AI 신뢰", b: draft.baseScores.ai, c: outcome.scores.ai, col: "#111827" },
      { label: "협업 효율", b: draft.baseScores.collab, c: outcome.scores.collab, col: "#2563EB" }
    ];

    return `
      <div class="card stack-md">
        ${
          draft.conflicts.length
            ? `<div class="alert-bar alert-red"><strong>원칙·금지선 충돌:</strong> ${draft.conflicts.map((c) => `“${escapeHtml(c.text)}”`).join(" · ")}</div>`
            : `<div class="alert-bar alert-teal"><strong>원칙·금지선 충돌 없음</strong></div>`
        }

        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <h2 class="card-title" style="font-size:17px;">${escapeHtml(draft.title)}</h2>
          <div style="display:flex;gap:6px;">
            <span class="badge badge-solid-blue">평균 ${outcome.avg}점</span>
            <span class="badge ${sc.badgeClass}">DB: ${sc.label}</span>
          </div>
        </div>

        <!-- 레이더 + 점수 -->
        <div class="radar-stage">
          <div class="radar-svg-wrap">
            ${buildRadarSvg(draft.baseScores, outcome.scores)}
            <div class="radar-legend">
              <span class="legend-item"><span class="swatch" style="background:var(--red);"></span>원안</span>
              <span class="legend-item"><span class="swatch" style="background:var(--blue);"></span>조정안</span>
            </div>
          </div>

          <div class="axis-bars">
            ${rows
              .map((r) => {
                const diff = r.c - r.b;
                const dSpan = diff > 0 ? `<span class="delta-up">+${diff}</span>` : diff < 0 ? `<span class="delta-down">${diff}</span>` : "";
                return `
                  <div class="axis-row">
                    <div class="axis-meta"><span>${r.label}</span><span>${r.b} → <strong>${r.c}</strong>${dSpan}</span></div>
                    <div class="bar-track"><div class="bar-fill" style="width:${r.c}%;background:${r.col};"></div></div>
                  </div>
                `;
              })
              .join("")}
          </div>
        </div>

        <!-- 타협 스위치 -->
        <div>
          <div class="card-head" style="margin-bottom:8px;">
            <strong style="font-size:13.5px;">타협 스위치 (${outcome.activeLeverObjs.length}개 선택)</strong>
            <button type="button" class="btn btn-ghost btn-sm" id="clearLeversBtn">선택 해제</button>
          </div>
          <div class="lever-grid">
            ${COMPROMISE_LEVERS.map((lv) => {
              const on = draft.activeLevers.includes(lv.id);
              return `
                <button type="button" class="lever-card ${on ? "active" : ""}" data-toggle-lever="${lv.id}">
                  <span class="lever-switch" aria-hidden="true"></span>
                  <span>
                    <span class="lever-title">${escapeHtml(lv.title)}</span>
                    <span class="lever-effect">${escapeHtml(lv.effect)}</span>
                  </span>
                </button>
              `;
            }).join("")}
          </div>
        </div>

        <!-- 4관점 요약 -->
        <div>
          <strong style="font-size:13.5px;display:block;margin-bottom:8px;">4관점 검토</strong>
          <div class="lens-grid">
            ${outcome.lenses
              .map(
                (l) => `
                  <div class="lens-card">
                    <div class="lens-head">
                      <span class="lens-role">${l.role}</span>
                      <span class="badge ${l.score >= 70 ? "badge-teal" : l.score >= 50 ? "badge-gray" : "badge-red"}">${l.score}점</span>
                    </div>
                    <div class="lens-line">${escapeHtml(l.pro)}</div>
                    <div class="lens-line con">${escapeHtml(l.con)}</div>
                  </div>
                `
              )
              .join("")}
          </div>
        </div>

        <!-- 결정 등록 -->
        <div class="edit-drawer">
          <div class="form-row-2">
            <div class="field">
              <label for="simSaveStatus">결정 상태</label>
              <select id="simSaveStatus" class="select">
                <option value="pending" ${draft.saveStatus === "pending" ? "selected" : ""}>검토 대기</option>
                <option value="approved" ${draft.saveStatus === "approved" ? "selected" : ""}>승인</option>
                <option value="deferred" ${draft.saveStatus === "deferred" ? "selected" : ""}>보류</option>
                <option value="completed" ${draft.saveStatus === "completed" ? "selected" : ""}>반영 완료</option>
              </select>
            </div>
            <div class="field">
              <label for="simSchemaOverride">DB 스키마 영향</label>
              <select id="simSchemaOverride" class="select">
                <option value="none" ${outcome.schemaChange === "none" ? "selected" : ""}>스키마 유지</option>
                <option value="alter_column" ${outcome.schemaChange === "alter_column" ? "selected" : ""}>컬럼 수정</option>
                <option value="new_table" ${outcome.schemaChange === "new_table" ? "selected" : ""}>테이블 신설</option>
              </select>
            </div>
          </div>

          <div class="field ${draft.saveStatus === "deferred" ? "" : "hidden"}" id="simDeferTimingWrap">
            <label for="simDeferTiming">추후 반영 시점</label>
            <select id="simDeferTiming" class="select">
              ${DEFER_TIMING_OPTIONS.map((o) => `<option value="${escapeHtml(o)}" ${draft.deferTiming === o ? "selected" : ""}>${escapeHtml(o)}</option>`).join("")}
            </select>
          </div>

          <input id="simDecisionReason" class="input" type="text" placeholder="결정 사유 메모 (선택)" value="${escapeHtml(draft.decisionReason)}" />

          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="saveSimDecisionBtn" style="flex:1;">결정 목록에 등록 →</button>
            <button type="button" class="btn btn-outline" id="previewDraftBriefBtn">공유 문구 미리보기</button>
          </div>
        </div>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // Page 4: #decisions — 결정 관리 · 공유 (직관적인 [수정] 버튼!)
  // --------------------------------------------------------------------------
  function renderDecisionsView() {
    const p = getActiveProject();
    const f = ui.decisionsFilter;
    const decs = p.decisions || [];

    const counts = {
      all: decs.length,
      pending: decs.filter((d) => d.status === "pending").length,
      approved: decs.filter((d) => d.status === "approved").length,
      deferred: decs.filter((d) => d.status === "deferred").length,
      completed: decs.filter((d) => d.status === "completed").length
    };

    const filtered = decs.filter((d) => {
      if (f.status !== "all" && d.status !== f.status) return false;
      if (f.schema !== "all" && d.schemaChange !== f.schema) return false;
      if (f.query.trim()) {
        const q = f.query.trim().toLowerCase();
        if (!`${d.id} ${d.title} ${d.affectedDb} ${d.decisionReason}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    return `
      <div class="stack-lg">
        <div class="page-bar">
          <h1>결정 관리 · 공유</h1>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline" id="decisionsMasterPromptBtn">프로젝트 전체 AI 프롬프트</button>
            <button type="button" class="btn btn-primary" data-go="simulate">+ 새 기능 검토</button>
          </div>
        </div>

        <div class="status-tabs">
          ${[
            { k: "all", l: "전체" }, { k: "pending", l: "검토 대기" },
            { k: "approved", l: "승인" }, { k: "deferred", l: "보류" }, { k: "completed", l: "반영 완료" }
          ]
            .map((t) => `<button type="button" class="status-tab ${f.status === t.k ? "active" : ""}" data-dec-filter="${t.k}">${t.l} (${counts[t.k]})</button>`)
            .join("")}
        </div>

        <div class="form-row-2">
          <select id="decSchemaFilter" class="select" aria-label="DB 스키마 필터">
            <option value="all" ${f.schema === "all" ? "selected" : ""}>DB 영향: 전체</option>
            <option value="none" ${f.schema === "none" ? "selected" : ""}>스키마 유지</option>
            <option value="alter_column" ${f.schema === "alter_column" ? "selected" : ""}>컬럼 수정</option>
            <option value="new_table" ${f.schema === "new_table" ? "selected" : ""}>테이블 신설</option>
          </select>
          <input id="decQueryFilter" class="input" type="search" placeholder="결정 제목 · 사유 검색" value="${escapeHtml(f.query)}" />
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state"><h3>조건에 맞는 결정이 없습니다</h3><button type="button" class="btn btn-primary btn-sm" id="resetDecFiltersBtn">전체 보기</button></div>`
            : `<div class="stack-sm">
                ${filtered.map((d) => renderDecisionItem(d)).join("")}
              </div>`
        }
      </div>
    `;
  }

  function renderDecisionItem(d) {
    const st = STATUS_META[d.status];
    const sc = SCHEMA_META[d.schemaChange];
    const isEditing = ui.editingDecisionId === d.id;

    return `
      <article class="decision-row-card">
        <div class="decision-head">
          <div class="decision-head-main">
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:5px;">
              <span class="badge badge-gray" style="font-family:ui-monospace,monospace;">${escapeHtml(d.id)}</span>
              <span class="badge ${st.badgeClass}">${st.label}</span>
              <span class="badge ${sc.badgeClass}">DB: ${sc.label}</span>
              ${d.status === "deferred" && d.deferTiming ? `<span class="badge badge-red">추후: ${escapeHtml(d.deferTiming)}</span>` : ""}
            </div>
            <strong style="font-size:15.5px;display:block;word-break:keep-all;">${escapeHtml(d.title)}</strong>
            <p class="muted-sm" style="margin-top:3px;word-break:keep-all;">${escapeHtml(d.decisionReason || d.summary)}</p>
          </div>

          <div class="decision-head-actions">
            <button type="button" class="btn ${isEditing ? "btn-dark" : "btn-outline"} btn-sm" data-toggle-edit-dec="${escapeHtml(d.id)}">
              ${isEditing ? "수정 닫기" : "상태 · 내용 수정"}
            </button>
            <button type="button" class="btn btn-outline btn-sm" data-open-brief="${escapeHtml(d.id)}" data-brief-tab="human">팀 공유 문구</button>
            <button type="button" class="btn btn-primary btn-sm" data-open-brief="${escapeHtml(d.id)}" data-brief-tab="ai">AI 프롬프트</button>
          </div>
        </div>

        ${
          isEditing
            ? `<div class="edit-drawer">
                <div class="field">
                  <label for="title_${escapeHtml(d.id)}">결정 제목</label>
                  <input id="title_${escapeHtml(d.id)}" class="input" type="text" value="${escapeHtml(d.title)}" />
                </div>
                <div class="form-row-2">
                  <div class="field">
                    <label for="st_${escapeHtml(d.id)}">진행 상태</label>
                    <select id="st_${escapeHtml(d.id)}" class="select dec-status-sel" data-dec-id="${escapeHtml(d.id)}">
                      <option value="pending" ${d.status === "pending" ? "selected" : ""}>검토 대기</option>
                      <option value="approved" ${d.status === "approved" ? "selected" : ""}>승인</option>
                      <option value="deferred" ${d.status === "deferred" ? "selected" : ""}>보류</option>
                      <option value="completed" ${d.status === "completed" ? "selected" : ""}>반영 완료</option>
                    </select>
                  </div>
                  <div class="field">
                    <label for="sc_${escapeHtml(d.id)}">DB 스키마 영향</label>
                    <select id="sc_${escapeHtml(d.id)}" class="select">
                      <option value="none" ${d.schemaChange === "none" ? "selected" : ""}>스키마 유지</option>
                      <option value="alter_column" ${d.schemaChange === "alter_column" ? "selected" : ""}>컬럼 수정</option>
                      <option value="new_table" ${d.schemaChange === "new_table" ? "selected" : ""}>테이블 신설</option>
                    </select>
                  </div>
                </div>
                <div class="field ${d.status === "deferred" ? "" : "hidden"}" id="defWrap_${escapeHtml(d.id)}">
                  <label for="def_${escapeHtml(d.id)}">추후 반영 시점</label>
                  <select id="def_${escapeHtml(d.id)}" class="select">
                    ${DEFER_TIMING_OPTIONS.map((o) => `<option value="${escapeHtml(o)}" ${d.deferTiming === o ? "selected" : ""}>${escapeHtml(o)}</option>`).join("")}
                  </select>
                </div>
                <div class="field">
                  <label for="rsn_${escapeHtml(d.id)}">결정 사유</label>
                  <input id="rsn_${escapeHtml(d.id)}" class="input" type="text" value="${escapeHtml(d.decisionReason || "")}" placeholder="비워두면 기본 요약이 유지됩니다." />
                </div>
                <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-primary btn-sm" data-save-dec="${escapeHtml(d.id)}">변경 내용 저장</button>
                  <button type="button" class="btn btn-danger btn-sm" data-delete-dec="${escapeHtml(d.id)}">삭제</button>
                </div>
              </div>`
            : ""
        }
      </article>
    `;
  }

  // --------------------------------------------------------------------------
  // Route Event Bindings
  // --------------------------------------------------------------------------
  function bindRouteEvents(route) {
    document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => navigate(b.dataset.go)));

    if (route === "intro") {
      document.getElementById("introNewProjBtn")?.addEventListener("click", () => openProjectModal("create"));
      document.querySelectorAll("[data-pick-proj]").forEach((btn) => {
        btn.addEventListener("click", () => {
          switchActiveProject(btn.dataset.pickProj);
          navigate("project");
        });
      });
    }

    if (route === "project") {
      document.getElementById("openEditProjectBtn")?.addEventListener("click", () => openProjectModal("edit"));
      document.getElementById("openEditProjectBtn2")?.addEventListener("click", () => openProjectModal("edit"));
      document.getElementById("nodeEditRuleBtn")?.addEventListener("click", () => openProjectModal("edit"));

      document.querySelectorAll("[data-graph-node]").forEach((el) => {
        el.addEventListener("click", () => { ui.selectedNodeId = el.dataset.graphNode; renderApp(); });
      });

      document.querySelectorAll("[data-jump-edit-dec]").forEach((btn) => {
        btn.addEventListener("click", () => {
          ui.decisionsFilter = { status: "all", schema: "all", query: "" };
          ui.editingDecisionId = btn.dataset.jumpEditDec;
          navigate("decisions");
        });
      });

      document.querySelectorAll("[data-open-brief]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const p = getActiveProject();
          const d = p.decisions.find((x) => x.id === btn.dataset.openBrief);
          if (d) openDecisionBriefModal(p, d, btn.dataset.briefTab || "human");
        });
      });
    }

    if (route === "simulate") {
      const p = getActiveProject();
      const sync = () => {
        ui.simForm.title = document.getElementById("simTitle")?.value || "";
        ui.simForm.proposer = document.getElementById("simProposer")?.value || "팀원";
        ui.simForm.rawText = document.getElementById("simRawText")?.value || "";
      };
      ["simTitle", "simProposer", "simRawText"].forEach((id) => {
        document.getElementById(id)?.addEventListener("input", sync);
      });

      const runSample = (idx) => {
        const q = (p.quickProposals || [])[idx];
        if (!q) return;
        ui.simForm.title = q.title;
        ui.simForm.proposer = q.proposer;
        ui.simForm.rawText = q.rawText;
        ui.simForm.error = "";
        ui.simDraft = runSimulation(ui.simForm, p);
        renderApp();
      };

      document.querySelectorAll("[data-sim-sample]").forEach((b) => b.addEventListener("click", () => runSample(Number(b.dataset.simSample))));
      document.querySelectorAll("[data-sim-sample-run]").forEach((b) => b.addEventListener("click", () => runSample(Number(b.dataset.simSampleRun))));

      document.getElementById("simResetFormBtn")?.addEventListener("click", () => {
        ui.simForm.title = ""; ui.simForm.rawText = ""; ui.simForm.error = ""; ui.simDraft = null;
        renderApp();
      });

      document.getElementById("simInputForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        sync();
        if (!ui.simForm.rawText.trim()) {
          ui.simForm.error = "기능 제안 내용을 입력해 주세요.";
          renderApp();
          return;
        }
        if (!ui.simForm.title.trim()) ui.simForm.title = truncate(ui.simForm.rawText.trim(), 30);
        ui.simForm.error = "";
        ui.simDraft = runSimulation(ui.simForm, p);
        renderApp();
      });

      if (ui.simDraft) bindSimDraftEvents(p);
    }

    if (route === "decisions") {
      const p = getActiveProject();

      document.getElementById("decisionsMasterPromptBtn")?.addEventListener("click", () => openMasterPromptModal(p));

      document.querySelectorAll("[data-dec-filter]").forEach((b) => {
        b.addEventListener("click", () => { ui.decisionsFilter.status = b.dataset.decFilter; renderApp(); });
      });
      document.getElementById("decSchemaFilter")?.addEventListener("change", (e) => { ui.decisionsFilter.schema = e.target.value; renderApp(); });
      document.getElementById("decQueryFilter")?.addEventListener("input", (e) => {
        ui.decisionsFilter.query = e.target.value;
        const pos = e.target.selectionStart;
        renderApp();
        const el = document.getElementById("decQueryFilter");
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
      document.getElementById("resetDecFiltersBtn")?.addEventListener("click", () => {
        ui.decisionsFilter = { status: "all", schema: "all", query: "" };
        renderApp();
      });

      document.querySelectorAll("[data-toggle-edit-dec]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.toggleEditDec;
          ui.editingDecisionId = ui.editingDecisionId === id ? null : id;
          renderApp();
        });
      });

      document.querySelectorAll(".dec-status-sel").forEach((s) => {
        s.addEventListener("change", () => {
          document.getElementById(`defWrap_${s.dataset.decId}`)?.classList.toggle("hidden", s.value !== "deferred");
        });
      });

      document.querySelectorAll("[data-open-brief]").forEach((b) => {
        b.addEventListener("click", () => {
          const dc = p.decisions.find((x) => x.id === b.dataset.openBrief);
          if (dc) openDecisionBriefModal(p, dc, b.dataset.briefTab || "human");
        });
      });

      document.querySelectorAll("[data-save-dec]").forEach((b) => {
        b.addEventListener("click", () => {
          const id = b.dataset.saveDec;
          const next = clone(state);
          const pr = next.projects.find((x) => x.id === next.activeProjectId);
          const dc = pr?.decisions.find((x) => x.id === id);
          if (!dc) return;

          const newTitle = document.getElementById(`title_${id}`).value.trim();
          const newSt = document.getElementById(`st_${id}`).value;
          const newSc = document.getElementById(`sc_${id}`).value;
          const rsn = document.getElementById(`rsn_${id}`).value.trim();
          const defTime = document.getElementById(`def_${id}`)?.value || "";

          if (newTitle) dc.title = newTitle;
          dc.status = newSt;
          dc.schemaChange = newSc;
          dc.decisionReason = !rsn && (newSt === "deferred" || newSt === "approved") ? dc.summary : rsn;
          dc.deferTiming = newSt === "deferred" ? defTime : "";
          dc.updatedAt = formatNow();

          saveState(next);
          ui.editingDecisionId = null;
          renderApp();
          showToast(`${id} 수정 사항이 저장되었습니다.`);
        });
      });

      document.querySelectorAll("[data-delete-dec]").forEach((b) => {
        b.addEventListener("click", () => {
          const id = b.dataset.deleteDec;
          if (!window.confirm(`${id} 결정을 삭제할까요?`)) return;
          const next = clone(state);
          const pr = next.projects.find((x) => x.id === next.activeProjectId);
          if (pr) pr.decisions = pr.decisions.filter((x) => x.id !== id);
          saveState(next);
          ui.editingDecisionId = null;
          renderApp();
          showToast(`${id} 결정을 삭제했습니다.`, "warn");
        });
      });
    }
  }

  function bindSimDraftEvents(project) {
    const draft = ui.simDraft;
    if (!draft) return;

    document.querySelectorAll("[data-toggle-lever]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.dataset.toggleLever;
        if (draft.activeLevers.includes(id)) draft.activeLevers = draft.activeLevers.filter((x) => x !== id);
        else { draft.activeLevers.push(id); if (id === "defer_v2") draft.saveStatus = "deferred"; }
        draft.manualSchemaOverride = null;
        renderApp();
      });
    });
    document.getElementById("clearLeversBtn")?.addEventListener("click", () => {
      draft.activeLevers = []; draft.manualSchemaOverride = null; renderApp();
    });
    document.querySelectorAll("[data-apply-cross-levers]").forEach((b) => {
      b.addEventListener("click", () => {
        draft.activeLevers = Array.from(new Set(b.dataset.applyCrossLevers.split(",").filter(Boolean)));
        draft.manualSchemaOverride = null;
        renderApp();
        showToast("유사 사례의 타협 스위치를 적용했습니다.");
      });
    });
    document.getElementById("simSaveStatus")?.addEventListener("change", (e) => {
      draft.saveStatus = e.target.value;
      document.getElementById("simDeferTimingWrap")?.classList.toggle("hidden", draft.saveStatus !== "deferred");
    });
    document.getElementById("simSchemaOverride")?.addEventListener("change", (e) => {
      draft.manualSchemaOverride = e.target.value; renderApp();
    });
    document.getElementById("simDeferTiming")?.addEventListener("change", (e) => { draft.deferTiming = e.target.value; });
    document.getElementById("simDecisionReason")?.addEventListener("input", (e) => { draft.decisionReason = e.target.value; });

    document.getElementById("previewDraftBriefBtn")?.addEventListener("click", () => {
      const outcome = computeSimulatedOutcome(draft);
      openDecisionBriefModal(
        project,
        {
          id: `D-${state.nextDecisionSeq}`, title: draft.title, proposer: draft.proposer, rawText: draft.rawText,
          status: draft.saveStatus, schemaChange: outcome.schemaChange, affectedDb: outcome.affectedDbFinal,
          affectedAi: outcome.affectedAiFinal, baseScores: draft.baseScores, finalScores: outcome.scores,
          levers: [...draft.activeLevers], summary: outcome.summary,
          decisionReason: draft.decisionReason.trim() || outcome.summary,
          deferTiming: draft.saveStatus === "deferred" ? draft.deferTiming : ""
        },
        "human"
      );
    });

    document.getElementById("saveSimDecisionBtn")?.addEventListener("click", () => {
      if (ui.simSubmitting) return;
      ui.simSubmitting = true;
      const outcome = computeSimulatedOutcome(draft);
      const next = clone(state);
      const target = next.projects.find((x) => x.id === next.activeProjectId);
      const newId = `D-${next.nextDecisionSeq}`;
      const now = formatNow();
      const firstF = draft.conflicts.find((c) => c.type === "forbidden");
      const firstP = draft.conflicts.find((c) => c.type === "principle");

      target.decisions.unshift({
        id: newId, updatedAt: now, title: draft.title, proposer: draft.proposer, rawText: draft.rawText,
        status: draft.saveStatus, schemaChange: outcome.schemaChange,
        affectedDb: outcome.affectedDbFinal, affectedAi: outcome.affectedAiFinal,
        baseScores: draft.baseScores, finalScores: outcome.scores, levers: [...draft.activeLevers],
        summary: outcome.summary, decisionReason: draft.decisionReason.trim() || outcome.summary,
        deferTiming: draft.saveStatus === "deferred" ? draft.deferTiming : "",
        linkedPrincipleIdx: firstP ? firstP.idx : 0, linkedForbiddenIdx: firstF ? firstF.idx : -1,
        keywords: extractKeywords(`${draft.title} ${draft.rawText}`)
      });
      next.nextDecisionSeq += 1;
      saveState(next);

      ui.simDraft = null; ui.simForm.title = ""; ui.simForm.rawText = ""; ui.simSubmitting = false;
      ui.decisionsFilter = { status: "all", schema: "all", query: "" };
      showToast(`${newId} 결정이 등록되었습니다.`);
      navigate("decisions");
    });
  }

  // --------------------------------------------------------------------------
  // Modals & Helpers
  // --------------------------------------------------------------------------
  function switchActiveProject(pid) {
    if (!state.projects.some((p) => p.id === pid)) return;
    const next = clone(state);
    next.activeProjectId = pid;
    saveState(next);
    ui.selectedNodeId = null; ui.simDraft = null; ui.editingDecisionId = null;
    ui.simForm.title = ""; ui.simForm.rawText = ""; ui.simForm.error = "";
    ui.decisionsFilter = { status: "all", schema: "all", query: "" };
    showToast(`[${getActiveProject().code}] ${getActiveProject().name} 선택됨`);
    renderApp();
  }

  function openProjectModal(mode) {
    ui.projectModalMode = mode;
    const titleEl = document.getElementById("projectModalTitle");
    const submitEl = document.getElementById("pmSubmitBtn");

    if (mode === "edit") {
      const p = getActiveProject();
      titleEl.textContent = "프로젝트 기준 수정";
      submitEl.textContent = "수정 내용 저장";
      document.getElementById("pmName").value = p.name;
      document.getElementById("pmStage").value = p.stage;
      document.getElementById("pmGoal").value = p.goal;
      document.getElementById("pmPrinciples").value = (p.principles || []).join("\n");
      document.getElementById("pmForbidden").value = (p.forbidden || []).join("\n");
      document.getElementById("pmDb").value = p.dbSchemaText;
      document.getElementById("pmAi").value = p.aiSpec;
    } else {
      titleEl.textContent = "새 프로젝트 만들기";
      submitEl.textContent = "프로젝트 생성";
      document.getElementById("projectModalForm").reset();
      document.getElementById("pmStage").value = "MVP 기획 · AI+DB";
    }
    document.getElementById("projectModal").classList.remove("hidden");
  }

  function closeProjectModal() {
    document.getElementById("projectModal").classList.add("hidden");
  }

  function resetAllToSample() {
    saveState(createInitialState());
    ui.selectedNodeId = null; ui.simDraft = null; ui.editingDecisionId = null;
    ui.decisionsFilter = { status: "all", schema: "all", query: "" };
    showToast("기본 샘플 데이터로 초기화했습니다.");
    renderApp();
  }

  function exportJsonBackup() {
    const blob = new Blob([JSON.stringify({ exportedAt: formatNow(), app: "C-Log", studentId: "202402567", ...state }, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "c-log-backup.json";
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
    showToast("백업 파일을 저장했습니다.");
  }

  function copyText(text, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(msg || "복사되었습니다.")).catch(() => fallbackCopy(text, msg));
    } else fallbackCopy(text, msg);
  }

  function fallbackCopy(text, msg) {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); showToast(msg || "복사되었습니다."); } catch (e) { showToast("직접 복사해 주세요.", "warn"); }
    ta.remove();
  }

  function openDecisionBriefModal(project, decision, mode) {
    ui.modalContext = { type: "decision", project, decision, mode: mode || "human" };
    document.getElementById("briefModalTabs").classList.remove("hidden");
    document.getElementById("briefModalTitle").textContent = decision.title;
    renderBriefModalBody();
    document.getElementById("briefModal").classList.remove("hidden");
  }

  function openMasterPromptModal(project) {
    ui.modalContext = { type: "master", project, mode: "ai" };
    document.getElementById("briefModalTabs").classList.add("hidden");
    document.getElementById("briefModalTitle").textContent = `${project.name} — 전체 AI 프롬프트`;
    document.getElementById("briefModalText").value = compileMasterProjectPrompt(project);
    document.getElementById("briefModal").classList.remove("hidden");
  }

  function renderBriefModalBody() {
    const ctx = ui.modalContext;
    if (!ctx || ctx.type !== "decision") return;
    document.querySelectorAll("#briefModalTabs .modal-tab").forEach((b) => b.classList.toggle("active", b.dataset.briefMode === ctx.mode));
    document.getElementById("briefModalText").value =
      ctx.mode === "ai" ? compileAiDecisionPrompt(ctx.project, ctx.decision) : compileHumanDecisionBrief(ctx.project, ctx.decision);
  }

  const closeBriefModal = () => document.getElementById("briefModal").classList.add("hidden");

  function init() {
    state = loadState();
    updateStorageUI();

    document.getElementById("projectSwitcher")?.addEventListener("change", (e) => switchActiveProject(e.target.value));
    document.getElementById("openNewProjectBtn")?.addEventListener("click", () => openProjectModal("create"));
    document.getElementById("mobileNewProjectBtn")?.addEventListener("click", () => openProjectModal("create"));
    document.getElementById("closeProjModalBtn")?.addEventListener("click", closeProjectModal);
    document.getElementById("closeProjModalBtn2")?.addEventListener("click", closeProjectModal);
    document.getElementById("projectModal")?.addEventListener("click", (e) => { if (e.target.id === "projectModal") closeProjectModal(); });

    document.getElementById("projectModalForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("pmName").value.trim();
      const goal = document.getElementById("pmGoal").value.trim();
      if (!name || !goal) return;

      const stage = document.getElementById("pmStage").value.trim() || "AI+DB 프로젝트";
      const principles = document.getElementById("pmPrinciples").value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      const forbidden = document.getElementById("pmForbidden").value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      const db = document.getElementById("pmDb").value.trim() || "Items(id, title, created_at)";
      const ai = document.getElementById("pmAi").value.trim() || "입력 { query } → 출력 JSON { result, reason }";

      const next = clone(state);
      if (ui.projectModalMode === "edit") {
        const p = next.projects.find((x) => x.id === next.activeProjectId);
        if (p) {
          p.name = name;
          p.stage = stage;
          p.goal = goal;
          p.principles = principles.length ? principles : ["근거 없는 AI 결과 단독 노출 금지"];
          p.forbidden = forbidden.length ? forbidden : ["사용자 확인 없는 자동 저장 금지"];
          p.dbSchemaText = db;
          p.aiSpec = ai;
        }
        saveState(next);
        closeProjectModal();
        renderApp();
        showToast("프로젝트 기준이 수정되었습니다.");
      } else {
        const seq = next.nextProjectSeq || next.projects.length + 1;
        const newId = `P${seq}`;
        next.projects.push({
          id: newId, code: newId, color: PROJECT_COLORS[(seq - 1) % PROJECT_COLORS.length],
          name, stage, goal,
          principles: principles.length ? principles : ["근거 없는 AI 결과 단독 노출 금지"],
          forbidden: forbidden.length ? forbidden : ["사용자 확인 없는 자동 저장 금지"],
          dbSchemaText: db, aiSpec: ai,
          quickProposals: [{ label: "샘플 1 · AI 결과에 근거 문장 추가", title: "AI 출력에 근거 문장 강제 포함", proposer: "PM", rawText: "AI 생성 결과에 근거 문장을 함께 표시하고 확인 후 저장하자." }],
          decisions: []
        });
        next.nextProjectSeq = seq + 1;
        next.activeProjectId = newId;
        saveState(next);
        closeProjectModal();
        ui.selectedNodeId = null; ui.simDraft = null;
        showToast(`[${newId}] ${name} 생성 완료`);
        navigate("project");
      }
    });

    document.getElementById("copyMasterPromptTopBtn")?.addEventListener("click", () => openMasterPromptModal(getActiveProject()));
    document.getElementById("exportJsonTopBtn")?.addEventListener("click", exportJsonBackup);
    document.getElementById("resetSampleTopBtn")?.addEventListener("click", resetAllToSample);

    document.getElementById("closeBriefModalBtn")?.addEventListener("click", closeBriefModal);
    document.getElementById("closeBriefModalBtn2")?.addEventListener("click", closeBriefModal);
    document.getElementById("briefModal")?.addEventListener("click", (e) => { if (e.target.id === "briefModal") closeBriefModal(); });
    document.querySelectorAll("#briefModalTabs .modal-tab").forEach((b) => {
      b.addEventListener("click", () => { if (!ui.modalContext) return; ui.modalContext.mode = b.dataset.briefMode; renderBriefModalBody(); });
    });
    document.getElementById("copyBriefModalBtn")?.addEventListener("click", () => {
      copyText(document.getElementById("briefModalText").value, "복사되었습니다.");
    });

    window.addEventListener("hashchange", renderApp);
    const rawHash = (window.location.hash || "").replace(/^#/, "").split("?")[0];
    if (rawHash && !ROUTES[rawHash]) {
      window.location.hash = "#start";
    }
    renderApp();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
