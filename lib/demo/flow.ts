/**
 * 흐름 시연용 mock 데이터 (TO-BE v10 · 11/25 팀 미팅 E2E 기준)
 *
 * 실제 업무는 Claude(Skill·MCP) + 슬랙/이메일 + 구글 드라이브에서 진행한다.
 * 이 웹 화면은 그 흐름을 역할별로 보여 주기 위한 것이며, 사용자가 직접 쓰지 않는다.
 * 대표 공고(A-01)와 회사 자료 값은 `자료/` 원본 기준이고, 그 밖의 공고·일정·요청 기록은 시연용 가상 데이터다.
 */

export type PersonaName = "서하늘" | "권도윤" | "문가람" | "오은재";

export const PERSONAS: { name: PersonaName; role: string; duty: string }[] = [
  { name: "서하늘", role: "사업운영 매니저", duty: "주 사용자 · 1차 판단 · 작성" },
  { name: "권도윤", role: "대표", duty: "최종 Go/No-go · 예외 승인" },
  { name: "문가람", role: "교육기획팀장", duty: "자료 공급 · 커리큘럼·강사" },
  { name: "오은재", role: "경영지원팀장", duty: "자료 공급 · 실적증명·인증·인사" },
];

/** 시연 기준일: 대표 공고 접수 후 입찰일(2026-11-02) 2주 전 시점으로 가정 */
export const DEMO_TODAY = "2026-10-19";

// ─────────────────────────────────────────────────────────────
// 메뉴와 역할별 접근
// ─────────────────────────────────────────────────────────────

export type MenuKey =
  | "home" | "discover" | "decide" | "materials" | "agent" | "requests"
  | "originals" | "draft" | "verify" | "retro" | "connect";

/** use = 사용, locked = 권한상 접근 불가, idle = 담당 업무 아님 */
export type MenuState = { state: "use"; note?: string } | { state: "locked" | "idle"; reason: string };

export const MENU: { key: MenuKey; href: string; label: string; group: string; where: string }[] = [
  { key: "home", href: "/", label: "내 할 일", group: "", where: "Claude 채팅 첫 화면" },
  { key: "discover", href: "/discover", label: "① 공고 탐색·추천", group: "11/25 확정 범위", where: "Claude 채팅 · 공고 추천 Skill" },
  { key: "decide", href: "/decide", label: "② 참여 판단", group: "11/25 확정 범위", where: "Claude 채팅 → 슬랙/이메일로 대표에게 전달" },
  { key: "materials", href: "/materials", label: "③ 공동 자료 리스트", group: "11/25 확정 범위", where: "구글 드라이브 문서" },
  { key: "agent", href: "/agent", label: "③ 로컬 에이전트", group: "11/25 확정 범위", where: "각자 PC에서 실행" },
  { key: "requests", href: "/requests", label: "④ 자료 요청·승인", group: "11/25 확정 범위", where: "슬랙 또는 이메일" },
  { key: "originals", href: "/originals", label: "⑤ 원본 폴더", group: "11/25 확정 범위", where: "구글 드라이브 권한 폴더" },
  { key: "draft", href: "/draft", label: "F5 초안 작성", group: "이후 단계 (v10 설계)", where: "Claude 채팅 · 작성 Skill" },
  { key: "verify", href: "/verify", label: "F6 출처 대조·승인", group: "이후 단계 (v10 설계)", where: "Claude 채팅 · 검수 Skill" },
  { key: "retro", href: "/retro", label: "F7 회고·환류", group: "이후 단계 (v10 설계)", where: "구글 드라이브 회고 문서" },
  { key: "connect", href: "/connect", label: "연결·Skill 관리", group: "설정", where: "Claude 설정 · 커넥터" },
];

const NOT_MINE = "담당 업무가 아닙니다";
const NO_AUTH = "접근 권한이 없습니다";

export const ACCESS: Record<PersonaName, Record<MenuKey, MenuState>> = {
  서하늘: {
    home: { state: "use" },
    discover: { state: "use", note: "추천 목록 확인 · 전체 열람" },
    decide: { state: "use", note: "1차 검토·추림" },
    materials: { state: "use", note: "리스트 관리·검수" },
    agent: { state: "use", note: "내 PC 폴더 + 관리 에이전트" },
    requests: { state: "use", note: "요청 발송·추적" },
    originals: { state: "use", note: "모든 권한 폴더 열람" },
    draft: { state: "use" },
    verify: { state: "use", note: "대조 리포트 확인" },
    retro: { state: "use" },
    connect: { state: "use", note: "Skill·리스트 운영 담당" },
  },
  권도윤: {
    home: { state: "use" },
    discover: { state: "use", note: "추천안 열람" },
    decide: { state: "use", note: "최종 Go/No-go" },
    materials: { state: "use", note: "열람" },
    agent: { state: "idle", reason: `${NOT_MINE} — 대표 PC 자료는 공급 대상이 아닙니다` },
    requests: { state: "idle", reason: `${NOT_MINE} — 요청은 서하늘이 담당자에게 보냅니다` },
    originals: { state: "use", note: "모든 권한 폴더 열람" },
    draft: { state: "idle", reason: `${NOT_MINE} — 작성은 서하늘, 대표는 예외만 검토합니다` },
    verify: { state: "use", note: "예외만 검토·최종 승인" },
    retro: { state: "use", note: "열람" },
    connect: { state: "idle", reason: `${NOT_MINE} — 운영은 서하늘이 맡습니다` },
  },
  문가람: {
    home: { state: "use" },
    discover: { state: "idle", reason: `${NOT_MINE} — 공고 검토는 서하늘·대표가 합니다` },
    decide: { state: "locked", reason: `${NO_AUTH} — 참여 결정은 서하늘(1차)·대표(최종)만 합니다` },
    materials: { state: "use", note: "내 담당 항목 확인·수정" },
    agent: { state: "use", note: "내 PC 폴더" },
    requests: { state: "use", note: "받은 요청 승인" },
    originals: { state: "use", note: "내 담당 폴더만" },
    draft: { state: "idle", reason: `${NOT_MINE} — 작성은 서하늘이 합니다` },
    verify: { state: "locked", reason: `${NO_AUTH} — 승인은 대표만 합니다` },
    retro: { state: "idle", reason: `${NOT_MINE} — 커리큘럼 관련 의견은 요청으로 전달됩니다` },
    connect: { state: "locked", reason: `${NO_AUTH} — Skill·연결 관리는 서하늘만 합니다` },
  },
  오은재: {
    home: { state: "use" },
    discover: { state: "idle", reason: `${NOT_MINE} — 공고 검토는 서하늘·대표가 합니다` },
    decide: { state: "locked", reason: `${NO_AUTH} — 참여 결정은 서하늘(1차)·대표(최종)만 합니다` },
    materials: { state: "use", note: "내 담당 항목 확인·수정" },
    agent: { state: "use", note: "내 PC 폴더" },
    requests: { state: "use", note: "받은 요청 승인 · 대외 발급" },
    originals: { state: "use", note: "내 담당 폴더만" },
    draft: { state: "idle", reason: `${NOT_MINE} — 작성은 서하늘이 합니다` },
    verify: { state: "locked", reason: `${NO_AUTH} — 승인은 대표만 합니다` },
    retro: { state: "idle", reason: `${NOT_MINE}` },
    connect: { state: "locked", reason: `${NO_AUTH} — Skill·연결 관리는 서하늘만 합니다` },
  },
};

// ─────────────────────────────────────────────────────────────
// ① 공고 탐색·추천 (F1·F2)
// ─────────────────────────────────────────────────────────────

export type FitLevel = "충족" | "부분" | "미충족" | "확인 필요";
export type FitFactor = { factor: string; level: FitLevel; basis: string };
export type Announcement = {
  id: string; type: string; org: string; title: string; deadline: string; budget: string;
  requiredDocs: number; fit: FitFactor[]; summary: string; prepLoad: "낮음" | "보통" | "높음";
  link: string; source: "원본(자료/)" | "시연용 가상";
};

const fit = (...rows: [string, FitLevel, string][]) => rows.map(([factor, level, basis]) => ({ factor, level, basis }));

export const ANNOUNCEMENTS: Announcement[] = [
  {
    id: "A-01", type: "교육 용역", org: "단국대학교 C-앵커",
    title: "시민체감형 지역문제 탐사·AI 활용기획 리빙랩 프로젝트 운영", deadline: "2026-11-02", budget: "47,200,000원(VAT 포함)",
    requiredDocs: 11, prepLoad: "보통", link: "자료/01_예시공고/입찰공고문(유의서 포함).hwp", source: "원본(자료/)",
    summary: "2개월, 40명 이상·30시간 이상 리빙랩 운영. 기술 80점(정량 신용등급 10) + 가격 20점, 기술 68점 미만은 협상 제외. 공동수급 불허.",
    fit: fit(
      ["사업 유형", "충족", "교육 용역 — 수행 실적 다수(수행실적_정리_v3.xlsx)"],
      ["유사 실적", "부분", "리빙랩 직접 실적 없음. 인접: H대학교 해커톤, 역량진단 솔루션"],
      ["참가 자격", "확인 필요", "'최근 3년' 기준일 공고에 명시 없음 → 발주처 질의 필요"],
      ["투입 인력", "부분", "연서진·길태오·표하람 가용 확인, 석다원·하예린 미확인"],
      ["필수 서류", "부분", "신용평가등급 확인서 미보유(정량 10점) → 발급 필요"],
    ),
  },
  {
    id: "A-02", type: "교육 용역", org: "○○시 평생학습관", title: "시민 생성형 AI 활용 교육 위탁 운영", deadline: "2026-11-06", budget: "38,000,000원",
    requiredDocs: 8, prepLoad: "낮음", link: "#", source: "시연용 가상",
    summary: "시민 대상 AI 활용 기초 교육 4개 반. 단독 제출, 유사 실적 3건 이상.",
    fit: fit(["사업 유형", "충족", "교육 용역"], ["유사 실적", "부분", "시민 대상 직접 실적 없음(교원·공공기관 직원 대상만)"], ["참가 자격", "확인 필요", "지역 소재 업체 조건 해석 필요"], ["투입 인력", "부분", "강사 2명 가용성 미확인"], ["필수 서류", "부분", "완납증명서 재발급"]),
  },
  {
    id: "A-03", type: "플랫폼·콘텐츠 구축", org: "○○진흥원", title: "공공 이러닝 플랫폼 기능 고도화", deadline: "2026-11-10", budget: "180,000,000원",
    requiredDocs: 14, prepLoad: "높음", link: "#", source: "시연용 가상",
    summary: "LMS 고도화·보안 인증 요구. 2025년 유사 사업 탈락 이력(요구사항 누락).",
    fit: fit(["사업 유형", "부분", "플랫폼 구축 실적 적음"], ["유사 실적", "미충족", "2025 이러닝 플랫폼 고도화 탈락(평가의견)"], ["참가 자격", "확인 필요", "보안 인증 보유 여부 확인 필요"], ["투입 인력", "미충족", "개발 인력 부족"], ["필수 서류", "부분", "보안 관련 증빙 미보유"]),
  },
  {
    id: "A-04", type: "교육 용역", org: "○○대학교 산학협력단", title: "재학생 AI 역량강화 교육 용역(2차년도)", deadline: "2026-11-12", budget: "65,000,000원",
    requiredDocs: 10, prepLoad: "보통", link: "#", source: "시연용 가상",
    summary: "1차년도 2위(3개 업체 중). 평가의견: 학과 특성 미반영, 차별성 불분명.",
    fit: fit(["사업 유형", "충족", "교육 용역"], ["유사 실적", "충족", "M·N대학교 이러닝"], ["참가 자격", "충족", "-"], ["투입 인력", "충족", "-"], ["필수 서류", "부분", "신용평가등급 확인서 필요"]),
  },
  {
    id: "A-05", type: "AI 바우처", org: "○○전담기관", title: "AI 바우처 공급기업 모집(하반기)", deadline: "2026-11-14", budget: "기업당 최대 2억원",
    requiredDocs: 9, prepLoad: "보통", link: "#", source: "시연용 가상",
    summary: "2025년 공급기업 선정 제외 이력(수요기업 맞춤 방안 일반적).",
    fit: fit(["사업 유형", "부분", "솔루션 공급 실적 일부"], ["유사 실적", "부분", "역량진단 솔루션 도입 사례"], ["참가 자격", "충족", "-"], ["투입 인력", "부분", "-"], ["필수 서류", "확인 필요", "솔루션 소개서 최신본 확인"]),
  },
  {
    id: "A-06", type: "컨설팅", org: "연구기관 T", title: "중소기업 AI 도입 진단·자문(2026)", deadline: "2026-11-18", budget: "52,000,000원",
    requiredDocs: 7, prepLoad: "낮음", link: "#", source: "시연용 가상",
    summary: "기존 자문 수행처 후속 사업.",
    fit: fit(["사업 유형", "충족", "연구기관 T 기술 자문 실적"], ["유사 실적", "충족", "-"], ["참가 자격", "충족", "-"], ["투입 인력", "부분", "자문 인력 일정 확인"], ["필수 서류", "충족", "-"]),
  },
  {
    id: "A-07", type: "교육 용역", org: "○○군청", title: "농업인 디지털 역량 교육", deadline: "2026-11-05", budget: "18,000,000원",
    requiredDocs: 8, prepLoad: "보통", link: "#", source: "시연용 가상",
    summary: "현장 순회 교육, 지역 업체 가점.",
    fit: fit(["사업 유형", "충족", "교육 용역"], ["유사 실적", "미충족", "농업인 대상 실적 없음"], ["참가 자격", "부분", "지역 업체 가점 해당 없음"], ["투입 인력", "부분", "-"], ["필수 서류", "충족", "-"]),
  },
  {
    id: "A-08", type: "R&D", org: "○○평가원", title: "AI 교육 콘텐츠 자동 생성 기술개발", deadline: "2026-11-20", budget: "300,000,000원",
    requiredDocs: 16, prepLoad: "높음", link: "#", source: "시연용 가상",
    summary: "연구개발 과제. 이번 범위(R&D 유형)는 MVP 제외.",
    fit: fit(["사업 유형", "미충족", "R&D 유형은 MVP 제외"], ["유사 실적", "부분", "기업부설연구소 보유"], ["참가 자격", "확인 필요", "-"], ["투입 인력", "미충족", "연구 인력 부족"], ["필수 서류", "미충족", "연구계획서 양식 별도"]),
  },
  {
    id: "A-09", type: "교육 용역", org: "○○공단", title: "신규 직원 AI 활용 교육(2026)", deadline: "2026-11-09", budget: "42,000,000원",
    requiredDocs: 9, prepLoad: "낮음", link: "#", source: "시연용 가상",
    summary: "2025년 같은 사업 우선협상대상자 선정 이력.",
    fit: fit(["사업 유형", "충족", "교육 용역"], ["유사 실적", "충족", "2025 같은 사업 선정"], ["참가 자격", "충족", "-"], ["투입 인력", "충족", "-"], ["필수 서류", "부분", "완납증명서 재발급"]),
  },
  {
    id: "A-10", type: "교육 용역", org: "○○상공회의소", title: "중소기업 재직자 데이터 리터러시 과정", deadline: "2026-11-13", budget: "29,000,000원",
    requiredDocs: 7, prepLoad: "낮음", link: "#", source: "시연용 가상",
    summary: "재직자 단기 과정 3회.",
    fit: fit(["사업 유형", "충족", "교육 용역"], ["유사 실적", "부분", "산업협회F 재직자 교육(데이터 리터러시 직접 과정 아님)"], ["참가 자격", "확인 필요", "회원사 대상 여부 확인"], ["투입 인력", "부분", "-"], ["필수 서류", "부분", "-"]),
  },
];

const SCORE: Record<FitLevel, number> = { 충족: 2, 부분: 1, "확인 필요": 1, 미충족: 0 };
/** 정렬은 Fit 요소별 충족도의 단순 합(정성 판정). 가중치·채택확률 산정 규칙은 팀 논의 예정 [미확인] */
export const fitRank = (a: Announcement) => a.fit.reduce((n, f) => n + SCORE[f.level], 0);
export const sortedAnnouncements = () => [...ANNOUNCEMENTS].sort((a, b) => fitRank(b) - fitRank(a) || a.deadline.localeCompare(b.deadline));

// ─────────────────────────────────────────────────────────────
// ② 참여 판단 (2단계)
// ─────────────────────────────────────────────────────────────

export type Decision = {
  id: string; first: { by: "서하늘"; at: string; pick: boolean; note: string };
  final?: { by: "권도윤"; at: string; result: "Go" | "No-go"; note: string };
};

export const DECISIONS: Decision[] = [
  { id: "A-01", first: { by: "서하늘", at: "2026-10-16", pick: true, note: "예산·유형 적합. 직접 실적 없음은 인접 경험(해커톤·역량진단)으로 서술. 신용등급 확인서 발급 필요." },
    final: { by: "권도윤", at: "2026-10-17", result: "Go", note: "참여. 리빙랩 직접 실적이 있는 것처럼 쓰지 말 것. '최근 3년' 기준은 발주처에 질의." } },
  { id: "A-09", first: { by: "서하늘", at: "2026-10-16", pick: true, note: "작년 선정 사업 후속. 준비 부담 낮음." },
    final: { by: "권도윤", at: "2026-10-17", result: "Go", note: "참여." } },
  { id: "A-04", first: { by: "서하늘", at: "2026-10-16", pick: true, note: "작년 2위. 평가의견(학과 특성·차별성) 반영하면 가능성 있음." } },
  { id: "A-06", first: { by: "서하늘", at: "2026-10-16", pick: true, note: "기존 수행처 후속." } },
  { id: "A-03", first: { by: "서하늘", at: "2026-10-16", pick: false, note: "개발 인력 부족, 작년 같은 사유 탈락." },
    final: { by: "권도윤", at: "2026-10-17", result: "No-go", note: "1차 의견 동의." } },
];

// ─────────────────────────────────────────────────────────────
// ③ 공동 자료 리스트 (F4) — 항목명만, 상세 내용 없음
// ─────────────────────────────────────────────────────────────

export type Sensitivity = "T1" | "T2" | "일반";
export type MaterialStatus = "Drive 업로드됨" | "로컬 PC에만 있음" | "미보유(발급 필요)" | "제안 사용 금지";
export type Material = {
  id: string; name: string; owner: PersonaName; usedFor: string; sensitivity: Sensitivity;
  status: MaterialStatus; location: string; updated: string; note?: string;
};

export const MATERIALS: Material[] = [
  { id: "M-01", name: "회사소개서 2025", owner: "서하늘", usedFor: "회사 개요·연혁·인원", sensitivity: "일반", status: "Drive 업로드됨", location: "Drive/공용/회사소개서_2025.pdf", updated: "2026-10-15", note: "서하늘·오은재 PC 동일 파일 → 1건 통합" },
  { id: "M-02", name: "수행실적 정리표", owner: "서하늘", usedFor: "유사 실적 목록", sensitivity: "일반", status: "Drive 업로드됨", location: "Drive/공용/수행실적_정리_v3.xlsx", updated: "2026-10-15", note: "통신대기업B 기간이 실적증명서와 다름(충돌 C-01)" },
  { id: "M-03", name: "실적증명서 — 통신대기업B", owner: "오은재", usedFor: "유사 실적 증빙", sensitivity: "T1", status: "로컬 PC에만 있음", location: "오은재 PC/경영지원/증빙/통신대기업B_실적증명서.pdf", updated: "2026-10-18", note: "발급일 표기 없음 — 공고는 6개월 이내 발급 요구" },
  { id: "M-04", name: "실적증명서 — 산업협회F", owner: "오은재", usedFor: "유사 실적 증빙", sensitivity: "T1", status: "Drive 업로드됨", location: "Drive/원본/오은재/산업협회F_실적증명서.pdf", updated: "2026-10-18" },
  { id: "M-05", name: "ISO 9001 인증서", owner: "오은재", usedFor: "회사 인증", sensitivity: "T1", status: "로컬 PC에만 있음", location: "오은재 PC/경영지원/인증/ISO9001_인증서.pdf", updated: "2026-10-18", note: "유효기간 2026-05-14 만료 — '유효 인증 보유' 주장 금지" },
  { id: "M-06", name: "벤처기업확인서", owner: "오은재", usedFor: "회사 인증", sensitivity: "T1", status: "로컬 PC에만 있음", location: "오은재 PC/경영지원/인증/벤처기업확인서.pdf", updated: "2026-10-18" },
  { id: "M-07", name: "기업부설연구소 인정서", owner: "오은재", usedFor: "회사 인증·연혁", sensitivity: "T1", status: "로컬 PC에만 있음", location: "오은재 PC/경영지원/인증/기업부설연구소_인정서.pdf", updated: "2026-10-18", note: "연혁(2021.08)과 인정일(2022-08-17) 다름(충돌 C-03)" },
  { id: "M-08", name: "상장 — AI교육경진대회 2024", owner: "오은재", usedFor: "수상 실적", sensitivity: "일반", status: "로컬 PC에만 있음", location: "오은재 PC/경영지원/인증/상장_AI교육경진대회_2024.pdf", updated: "2026-10-18", note: "연혁은 '대상', 상장은 '최우수상(2위)'(충돌 C-04)" },
  { id: "M-09", name: "4대보험 가입자 요약(2025-12)", owner: "오은재", usedFor: "임직원 수", sensitivity: "T1", status: "로컬 PC에만 있음", location: "오은재 PC/경영지원/인사/4대보험_가입자_요약_2512.xlsx", updated: "2026-10-18" },
  { id: "M-10", name: "재직자 AI 실무 과정 커리큘럼", owner: "문가람", usedFor: "교육 내용·시간", sensitivity: "일반", status: "로컬 PC에만 있음", location: "문가람 PC/교육기획/커리큘럼/ (판본 3개)", updated: "2026-10-17", note: "판본 3개 → 1개 항목으로 통합, 최신판 확인 필요(충돌 C-06)" },
  { id: "M-11", name: "강사 이력서 — 연서진", owner: "문가람", usedFor: "투입 인력", sensitivity: "T2", status: "Drive 업로드됨", location: "Drive/원본/문가람/연서진_이력서.pdf", updated: "2026-10-17" },
  { id: "M-12", name: "강사 이력서 — 길태오", owner: "문가람", usedFor: "투입 인력", sensitivity: "T2", status: "Drive 업로드됨", location: "Drive/원본/문가람/이력서_길태오(2025).docx", updated: "2026-10-17", note: "외부 강의 연 10회 이내 제약" },
  { id: "M-13", name: "강사 이력서 — 석다원", owner: "문가람", usedFor: "투입 인력", sensitivity: "T2", status: "로컬 PC에만 있음", location: "문가람 PC/교육기획/인력/이력서_석다원.docx", updated: "2026-10-17", note: "투입 가능 여부 미확인" },
  { id: "M-14", name: "강사 이력서 — 하예린", owner: "문가람", usedFor: "투입 인력", sensitivity: "T2", status: "로컬 PC에만 있음", location: "문가람 PC/교육기획/인력/이력서_하예린_최종.hwpx", updated: "2026-10-17", note: "휴대전화·자택주소 포함 → 제안서 노출 금지" },
  { id: "M-15", name: "강사 이력서 — 정다솔", owner: "문가람", usedFor: "투입 인력", sensitivity: "T2", status: "로컬 PC에만 있음", location: "문가람 PC/교육기획/인력/이력서_정다솔.docx", updated: "2026-10-17", note: "학력 표기 2가지(충돌 C-07)" },
  { id: "M-16", name: "지난 제안서 — 대학C 역량강화", owner: "서하늘", usedFor: "문체·구성 참고", sensitivity: "일반", status: "Drive 업로드됨", location: "Drive/공용/지난제안서/", updated: "2026-10-15" },
  { id: "M-17", name: "평가의견 3건", owner: "서하늘", usedFor: "회고·탈락 사유", sensitivity: "일반", status: "Drive 업로드됨", location: "Drive/공용/회고/", updated: "2026-10-15" },
  { id: "M-18", name: "신용평가등급 확인서", owner: "오은재", usedFor: "필수 제출 ⑨ · 정량 10점", sensitivity: "T1", status: "미보유(발급 필요)", location: "-", updated: "-" },
  { id: "M-19", name: "사업자등록증·법인등기부등본", owner: "오은재", usedFor: "필수 제출 ⑤", sensitivity: "T1", status: "미보유(발급 필요)", location: "-", updated: "-" },
  { id: "M-20", name: "국세·지방세 완납증명서", owner: "오은재", usedFor: "필수 제출 ⑥", sensitivity: "T1", status: "미보유(발급 필요)", location: "-", updated: "-" },
  { id: "M-21", name: "투자계약 주요조건 요약", owner: "권도윤", usedFor: "-", sensitivity: "T1", status: "제안 사용 금지", location: "대외비 — 리스트에 항목명만", updated: "2026-10-15", note: "대외비·공개 금지" },
];

/** T1은 담당자·서하늘·대표만, T2는 담당자·서하늘·대표만(임원·일반 분리). 일반은 전원 */
export function canSeeDetail(viewer: PersonaName, m: Material) {
  if (m.sensitivity === "일반") return true;
  return viewer === m.owner || viewer === "서하늘" || viewer === "권도윤";
}

export const DEDUP_LOG = [
  { at: "2026-10-18 09:05", action: "중복 통합", detail: "회사소개서_2025.pdf — 서하늘 PC·오은재 PC에서 같은 파일(내용 해시 동일) 발견 → 1건으로 통합" },
  { at: "2026-10-17 09:04", action: "판본 묶음", detail: "커리큘럼 3개 파일(hwpx 1·xlsx 2)을 1개 항목 아래 판본으로 묶음. 파일명 '최종_수정'으로 최신판을 정하지 않음 → 문가람 확인 요청" },
  { at: "2026-10-17 09:04", action: "등록 보류", detail: "'사업 실적 요약(메모).txt' — 출처(원본 파일)가 없어 리스트 등록 불가" },
  { at: "2026-10-16 09:03", action: "항목명 정리", detail: "'이력서_하예린_최종' → '강사 이력서 — 하예린' (상세 내용은 리스트에 적지 않음)" },
];

// ─────────────────────────────────────────────────────────────
// 충돌 판정 (우선순위 규칙: 실적증명서·발급 증빙 > 최신본, 불가 시 담당자 에스컬레이션)
// ─────────────────────────────────────────────────────────────

export const CONFLICTS = [
  { id: "C-01", item: "통신대기업B 수행 기간", values: "정리표 2023-11~2024-08 / 실적증명서 2022-11-01~2023-08-31", result: "자동 판정", adopted: "2022-11-01~2023-08-31 (실적증명서)", owner: "오은재" as PersonaName },
  { id: "C-02", item: "산업협회F 계약 금액", values: "24,000,000원 / 26,400,000원", result: "충돌 아님", adopted: "24,000,000원(VAT 별도) = 26,400,000원(VAT 포함)", owner: "오은재" as PersonaName },
  { id: "C-03", item: "기업부설연구소 설립", values: "연혁 2021.08 / 인정서 2022-08-17", result: "자동 판정", adopted: "2022-08-17 (인정서)", owner: "오은재" as PersonaName },
  { id: "C-04", item: "AI교육경진대회 수상", values: "연혁 '대상' / 상장 '최우수상(2위)'", result: "자동 판정", adopted: "최우수상(2위) (상장)", owner: "오은재" as PersonaName },
  { id: "C-05", item: "누적 수강생", values: "21,000명(2025-12) / 25,000명(지난 제안서)", result: "자동 판정", adopted: "21,000명(2025.12 기준) — 25,000명은 원본 없음", owner: "서하늘" as PersonaName },
  { id: "C-06", item: "커리큘럼 회차·시간", values: "hwpx 6회차 18h / 최종.xlsx 16h / 최종_수정.xlsx 16h(회차별 시간 다름)", result: "담당자 확인", adopted: "문가람 확인 대기", owner: "문가람" as PersonaName },
  { id: "C-07", item: "정다솔 학력", values: "경영공학 석사 / 산업공학 석사 (같은 이력서 안)", result: "담당자 확인", adopted: "문가람 확인 대기", owner: "문가람" as PersonaName },
  { id: "C-08", item: "임직원 수", values: "42명(2025-11 소개서) / 39명(지난 제안서) / 정규 38·인턴 2·파트 2(2025-12)", result: "담당자 확인", adopted: "기준일이 달라 오은재 확인 대기", owner: "오은재" as PersonaName },
];

// ─────────────────────────────────────────────────────────────
// 로컬 에이전트
// ─────────────────────────────────────────────────────────────

export const LOCAL_AGENTS: Record<"서하늘" | "문가람" | "오은재", { folders: string[]; schedule: string; lastRun: string; found: number; newSince: number; pendingUpload: number }> = {
  서하늘: { folders: ["~/Documents/사업운영/제안", "~/Documents/사업운영/회사소개"], schedule: "매일 09:00", lastRun: "2026-10-19 09:00", found: 9, newSince: 0, pendingUpload: 0 },
  문가람: { folders: ["~/Documents/교육기획/커리큘럼", "~/Documents/교육기획/인력"], schedule: "매일 09:00", lastRun: "2026-10-19 09:01", found: 11, newSince: 1, pendingUpload: 4 },
  오은재: { folders: ["~/Documents/경영지원/증빙", "~/Documents/경영지원/인증", "~/Documents/경영지원/인사"], schedule: "주 1회(월 09:00)", lastRun: "2026-10-19 09:02", found: 8, newSince: 0, pendingUpload: 6 },
};

// ─────────────────────────────────────────────────────────────
// ④ 필요자료 요청·승인 (F3) — 대표 공고 A-01
// ─────────────────────────────────────────────────────────────

export type RequestStatus = "승인·업로드 완료" | "회신 대기" | "발급 진행 중" | "요청 예정";
export type MaterialRequest = {
  id: string; to: PersonaName; channel: "슬랙" | "이메일" | "이메일(대외)"; kind: "보유(재사용)" | "미보유(발급)";
  item: string; fileHint?: string; sensitivity: Sensitivity; sentAt: string; due: string; status: RequestStatus; log: string;
};

export const REQUESTS: MaterialRequest[] = [
  { id: "R-01", to: "오은재", channel: "이메일", kind: "보유(재사용)", item: "실적증명서 — 산업협회F", fileHint: "산업협회F_실적증명서.pdf", sensitivity: "T1", sentAt: "2026-10-17", due: "2026-10-20", status: "승인·업로드 완료", log: "10-18 승인 → Drive/원본/오은재/ 업로드 → 리스트 갱신" },
  { id: "R-02", to: "오은재", channel: "이메일(대외)", kind: "미보유(발급)", item: "실적증명서 재발급 — 통신대기업B (발급일 6개월 이내)", sensitivity: "T1", sentAt: "2026-10-17", due: "2026-10-24", status: "발급 진행 중", log: "발급 최대 1주 → 입찰일 역산 10-24까지. Calendar 일정 등록됨" },
  { id: "R-03", to: "오은재", channel: "이메일(대외)", kind: "미보유(발급)", item: "신용평가등급 확인서", sensitivity: "T1", sentAt: "2026-10-17", due: "2026-10-27", status: "발급 진행 중", log: "평가기관 신청 완료(오은재)" },
  { id: "R-04", to: "오은재", channel: "이메일", kind: "미보유(발급)", item: "사업자등록증·법인등기부등본·국세/지방세 완납증명서", sensitivity: "T1", sentAt: "2026-10-19", due: "2026-10-28", status: "요청 예정", log: "제출 직전 발급분 사용(발급일 조건)" },
  { id: "R-05", to: "오은재", channel: "이메일", kind: "보유(재사용)", item: "4대보험 가입자 요약(2025-12)", fileHint: "4대보험_가입자_요약_2512.xlsx", sensitivity: "T1", sentAt: "2026-10-17", due: "2026-10-20", status: "회신 대기", log: "임직원 수 기준일 확인(C-08)과 함께 요청" },
  { id: "R-06", to: "문가람", channel: "슬랙", kind: "보유(재사용)", item: "커리큘럼 최신판 확인", fileHint: "커리큘럼_최종_수정.xlsx 외 2개", sensitivity: "일반", sentAt: "2026-10-17", due: "2026-10-20", status: "회신 대기", log: "3개 판 중 최종판과 회차별 시간 확인 요청(C-06). 10-19 리마인드" },
  { id: "R-07", to: "문가람", channel: "슬랙", kind: "보유(재사용)", item: "강사 이력서 — 석다원·하예린 + 투입 가능 여부", fileHint: "이력서_석다원.docx, 이력서_하예린_최종.hwpx", sensitivity: "T2", sentAt: "2026-10-17", due: "2026-10-21", status: "회신 대기", log: "하예린 이력서는 개인정보 가린 판으로 업로드 요청" },
  { id: "R-08", to: "문가람", channel: "슬랙", kind: "보유(재사용)", item: "정다솔 학력 확인", sensitivity: "T2", sentAt: "2026-10-17", due: "2026-10-21", status: "승인·업로드 완료", log: "10-18 '산업공학 석사'로 회신 → 리스트 반영" },
];

export const SLACK_SAMPLE = {
  to: "문가람",
  text: `[A-01 단국대 리빙랩] 자료 요청드립니다 (마감 10/20)
1. 커리큘럼 최신판 확인 — 공동 리스트에 판본 3개가 있습니다
   · 커리큘럼(교육기획팀 전달).hwpx · 커리큘럼_최종.xlsx · 커리큘럼_최종_수정.xlsx
   어느 판이 최종인지, 회차별 시간을 확인해 주세요.
2. 강사 이력서 — 석다원·하예린 (보유 파일: 이력서_석다원.docx, 이력서_하예린_최종.hwpx)
   투입 가능 여부도 함께 알려 주세요. 하예린 이력서는 연락처·주소를 가린 판으로 올려 주세요.
올리실 곳: Drive/원본/문가람/ (권한: 문가람·서하늘·대표)
확인되면 ✓ 반응만 남겨 주셔도 됩니다.`,
};

// ─────────────────────────────────────────────────────────────
// ⑤ 원본 권한 폴더
// ─────────────────────────────────────────────────────────────

export const DRIVE_FOLDERS: { path: string; owner: PersonaName | "공용"; members: string; files: string[] }[] = [
  { path: "제안/2026-A01_단국대_리빙랩/공용", owner: "공용", members: "전원", files: ["공동 자료 리스트", "요청 문서(A-01)", "참여 판단 기록", "회사소개서_2025.pdf", "수행실적_정리_v3.xlsx"] },
  { path: "제안/2026-A01_단국대_리빙랩/원본/오은재", owner: "오은재", members: "오은재 · 서하늘 · 대표", files: ["산업협회F_실적증명서.pdf"] },
  { path: "제안/2026-A01_단국대_리빙랩/원본/문가람", owner: "문가람", members: "문가람 · 서하늘 · 대표", files: ["연서진_이력서.pdf", "이력서_길태오(2025).docx", "이력서_정다솔.docx"] },
  { path: "제안/2026-A01_단국대_리빙랩/산출물", owner: "서하늘", members: "서하늘 · 대표", files: ["초안_v1.hwpx", "출처_대조_리포트_v1"] },
];

// ─────────────────────────────────────────────────────────────
// F5 초안 · F6 대조 · F7 회고
// ─────────────────────────────────────────────────────────────

export const DRAFT_PROMPT = "A-01 'Ⅱ. 사업 이해 및 수행 역량' 초안 써 줘. 공동 리스트 출처만 써.";

export const DRAFT_SECTION = [
  { kind: "h", text: "□ 수행 역량" },
  { kind: "p", text: "ㅇ 교육 운영 누적 수강생 21,000명(2025.12 기준)", cite: "회사소개서_2025.pdf" },
  { kind: "p", text: "ㅇ 재직자 대상 교육 위탁 수행: 산업협회F 회원사 재직자 데이터 활용 교육(계약 24,000,000원, VAT 별도)", cite: "산업협회F_실적증명서.pdf" },
  { kind: "p", text: "ㅇ 통신대기업B 임직원 AI 실무 역량 과정 운영(2022.11.~2023.08.)", cite: "통신대기업B_실적증명서.pdf (재발급 대기)" },
  { kind: "p", text: "ㅇ 2024 AI 교육 경진대회 최우수상 수상", cite: "상장_AI교육경진대회_2024.pdf" },
  { kind: "h", text: "□ 유사 사업 경험" },
  { kind: "missing", text: "[미확보] 리빙랩·시민참여형 프로젝트 직접 운영 실적 — 원본 없음" },
  { kind: "p", text: "ㅇ 인접 경험: H대학교 SW 해커톤 운영(팀 프로젝트 완주 운영)", cite: "수행실적_정리_v3.xlsx" },
  { kind: "h", text: "□ 차별화 전략" },
  { kind: "blank", text: "【사람 작성】 차별화 전략은 AI가 쓰지 않습니다 — 서하늘 작성 칸" },
] as const;

export const AI_COMPARE = [
  { before: "누적 수강생 5만 명 이상의 교육 노하우를 보유함", after: "교육 운영 누적 수강생 21,000명(2025.12 기준)", why: "'5만 명' 출처 없음 → 회사소개서 값으로 정정" },
  { before: "국내 최고 수준의 리빙랩 운영 역량 보유", after: "[미확보] 리빙랩 직접 운영 실적 + 인접 경험(해커톤) 별도 표기", why: "직접 실적 없음, 최상급 표현 금지" },
  { before: "ISO 9001 품질 인증 보유", after: "(삭제)", why: "유효기간 2026-05-14 만료" },
];

export const VERIFY_ROWS = [
  { claim: "누적 수강생 21,000명(2025.12 기준)", source: "회사소개서_2025.pdf", sourceOk: true, valueOk: true, dateOk: true, result: "통과" },
  { claim: "산업협회F 계약 24,000,000원(VAT 별도)", source: "산업협회F_실적증명서.pdf", sourceOk: true, valueOk: true, dateOk: true, result: "통과" },
  { claim: "통신대기업B 2022.11.~2023.08.", source: "통신대기업B_실적증명서.pdf", sourceOk: true, valueOk: true, dateOk: false, result: "예외 — 발급일 미표기, 재발급 대기" },
  { claim: "AI 교육 경진대회 최우수상", source: "상장_AI교육경진대회_2024.pdf", sourceOk: true, valueOk: true, dateOk: true, result: "통과" },
  { claim: "총 운영 32시간 · 모집 44명", source: "사업 계획(서하늘 작성 · 요구 30시간·40명 이상)", sourceOk: true, valueOk: true, dateOk: true, result: "통과" },
];

export const RECURRENCE = [
  { tag: "실적 구체성", check: "실적마다 대상·기간·금액이 함께 있는지", result: "통과" },
  { tag: "차별성", check: "차별화 주장에 근거가 붙어 있는지", result: "예외 — 사람 작성 칸 비어 있음" },
  { tag: "요구 누락", check: "공고 요구사항 30개가 대응표에 모두 있는지", result: "예외 — 2개 미대응(안전관리 계획, 결과 공유회)" },
];

export const EXCEPTIONS = [
  { id: "X-01", text: "통신대기업B 실적증명서 재발급 대기(입찰일 역산 10-24)", who: "오은재" },
  { id: "X-02", text: "차별화 전략 절 — 사람 작성 칸 비어 있음", who: "서하늘" },
  { id: "X-03", text: "요구사항 2개 미대응(안전관리 계획, 결과 공유회)", who: "서하늘" },
];

export const RETRO = [
  { id: "FB-01", project: "2025 재학생 AI 역량강화 교육 용역", result: "탈락(3개 업체 중 2위)", tag: "실적 구체성", original: "유사 실적은 있으나 대상·인원·성과가 구체적이지 않음", next: "초안 작성 시 실적 한 줄에 대상·기간·금액 함께 표기" },
  { id: "FB-02", project: "2025 재학생 AI 역량강화 교육 용역", result: "탈락(3개 업체 중 2위)", tag: "차별성", original: "타 업체와 구별되는 강점이 드러나지 않음", next: "차별화 절은 사람 작성 + 근거 연결 확인" },
  { id: "FB-03", project: "2025 재학생 AI 역량강화 교육 용역", result: "탈락(3개 업체 중 2위)", tag: "실적 구체성", original: "커리큘럼이 학과 특성을 반영하지 못함", next: "A-04(2차년도) 추천안에 '학과별 맞춤 설계 필요' 표시" },
  { id: "FB-04", project: "이러닝 플랫폼 고도화", result: "탈락(기술 71.5점 / 기준 85점)", tag: "요구 누락", original: "요구사항 대응표가 일부 요구사항을 누락함(보안 요구 3건)", next: "출처 대조 리포트에 요구사항 전수 대응 검사" },
  { id: "FB-05", project: "AI 바우처 공급기업", result: "선정 제외", tag: "차별성", original: "수요기업 맞춤 방안이 일반적임", next: "A-05 추천안에 이력 표시" },
];

// ─────────────────────────────────────────────────────────────
// 연결·Skill
// ─────────────────────────────────────────────────────────────

export const CONNECTIONS = [
  { name: "Google Drive", role: "단일 소스(리스트·요청 문서·회고) 읽기·쓰기", status: "연결됨 [검증]" },
  { name: "Gmail", role: "요청·승인 발송, 대외 발급 요청, 회신 감지", status: "연결 승인 필요" },
  { name: "Google Calendar", role: "마감 역산 일정·담당자 초대", status: "연결 승인 필요" },
  { name: "Slack", role: "내부 요청·✓ 승인", status: "미연결 — 이메일로 대체 가능" },
  { name: "로컬 에이전트", role: "지정 폴더 읽기 → 리스트 생성·주기 갱신", status: "실행 환경 [미확인]" },
  { name: "공고 수집 에이전트", role: "공고 수집·적재(기존 구축본 재사용)", status: "기존 운영 중 [인터뷰]" },
  { name: "Kordoc (HWP/HWPX)", role: "RFP·서식 파싱, HWPX 출력", status: "예시 공고로 검증 완료" },
];

export const SKILLS = [
  { file: "skill/공고-추천.md", does: "수집 결과 전체 정렬 + Fit 요소별 충족도 + 추천안(요약·준비 부담·링크)" },
  { file: "skill/자료-요청.md", does: "공동 리스트에서 필요자료 산정 → 보유/미보유 분류 → 슬랙·이메일 요청문" },
  { file: "skill/초안-작성.md", does: "리스트 출처 항목만 인용, 없는 실적 [미확보], 개조식 문체, 차별화 절 빈칸" },
  { file: "skill/출처-대조.md", does: "초안 수치 ↔ Drive 원본 대조, 탈락 사유 재발 검사, 예외만 대표에게" },
  { file: "skill/회고-태깅.md", does: "평가의견 → 탈락 사유 태그 → Drive 회고 문서 → 다음 추천·초안에 주입" },
];
