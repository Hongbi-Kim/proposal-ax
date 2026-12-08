/**
 * 흐름 시연용 mock 데이터 (TO-BE v10 · 11/25 팀 미팅 E2E 기준)
 *
 * 실제 업무는 Claude(Skill·MCP) + 구글챗/이메일 + 구글 드라이브에서 진행한다.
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
  | "discover" | "decide" | "materials" | "agent" | "requests" | "requestlog"
  | "originals" | "draft" | "verify" | "retro";

/** use = 사용, locked = 권한상 접근 불가, idle = 담당 업무 아님 */
export type MenuState = { state: "use"; note?: string } | { state: "locked" | "idle"; reason: string };

/** mine: 김홍비가 만든 Skill·MCP·수집기가 들어가는 메뉴(사이드바에는 표시하지 않음, 기록용) */
export const MENU: { key: MenuKey; href: string; label: string; group: string; where: string; mine?: string }[] = [
  { key: "discover", href: "/discover", label: "① 공고 탐색·추천", group: "공고 고르기", where: "구글 시트(공고 수집, 매일 8~9시 자동) → Claude 채팅 · 공고 추천 Skill", mine: "공고 수집 Apps Script (추천 Skill A는 문찬희)" },
  { key: "decide", href: "/decide", label: "② 참여 판단", group: "공고 고르기", where: "Claude 채팅 → 구글챗/이메일로 대표에게 전달" },
  { key: "materials", href: "/materials", label: "③ 자료 목록", group: "자료 모으기", where: "구글 드라이브 문서(시트) — 위치 칸은 드라이브에 올라간 것만" },
  { key: "agent", href: "/agent", label: "③-2 PC별 자료 갱신", group: "자료 모으기", where: "각자 PC의 Claude(사전 연동 폴더) → 자료 목록(드라이브)" },
  { key: "requests", href: "/requests", label: "④ 자료 요청", group: "자료 모으기", where: "Claude 채팅 · 자료 요청 Skill(C) → 구글챗 공고 채팅방 📂 자료 요청 스레드(chat-space MCP)", mine: "자료 요청 Skill (material-request)" },
  { key: "requestlog", href: "/requestlog", label: "④-2 요청 기록·취합", group: "자료 모으기", where: "구글 시트 03_공고별/[공고번호]/요청기록 (자료 요청 Skill이 만들고 고침) · Claude 채팅 \"자료 다 올라왔어?\"", mine: "자료 요청 Skill — 요청기록 시트 · 취합 확인 · 다시 알림" },
  { key: "originals", href: "/originals", label: "⑤ 원본 폴더", group: "자료 모으기", where: "구글 드라이브 권한 폴더" },
  { key: "draft", href: "/draft", label: "⑥ 초안 작성", group: "쓰고 내기", where: "Claude 채팅 · 초안 작성 Skill + 한글 문서 도구(MCP) → 드라이브 초안·최종본 폴더", mine: "초안 작성 Skill (proposal-draft) + 한글 문서 도구 MCP (hwpx-mcp)" },
  { key: "verify", href: "/verify", label: "⑦ 검수·승인", group: "쓰고 내기", where: "Claude 채팅 · 초안 작성 Skill 출처 점검 → 구글챗 ✅ 승인 스레드(대표 승인 요청 + 드라이브 링크) → 승인본 드라이브 업로드", mine: "초안 작성 Skill의 출처 점검·대표 보고 + 성과 환류 Skill의 재발 검사" },
  { key: "retro", href: "/retro", label: "⑧ 회고·환류", group: "돌아보기", where: "Claude 채팅 · 성과 환류 Skill → 05_성과문서 시트(구글 드라이브)", mine: "성과 환류 Skill (performance-feedback)" },
];

const NOT_MINE = "담당 업무가 아닙니다";
const NO_AUTH = "접근 권한이 없습니다";

export const ACCESS: Record<PersonaName, Record<MenuKey, MenuState>> = {
  서하늘: {
    discover: { state: "use", note: "추천 목록 확인 · 전체 열람" },
    decide: { state: "use", note: "1차 검토·추림" },
    materials: { state: "use", note: "리스트 관리·검수" },
    agent: { state: "use", note: "내 구역 갱신 + 루틴 마지막 중복 제거" },
    requests: { state: "use", note: "공고번호 → 요청안 확인 → 발송" },
    requestlog: { state: "use", note: "요청기록 시트 · 취합 확인 · 다시 알림" },
    originals: { state: "use", note: "모든 권한 폴더 열람" },
    draft: { state: "use" },
    verify: { state: "use", note: "대조 리포트 확인" },
    retro: { state: "use" },
  },
  권도윤: {
    discover: { state: "use", note: "추천안 열람" },
    decide: { state: "use", note: "최종 Go/No-go" },
    materials: { state: "use", note: "열람" },
    agent: { state: "idle", reason: `${NOT_MINE} — 대표 PC 자료는 공급 대상이 아닙니다` },
    requests: { state: "idle", reason: `${NOT_MINE} — 요청은 서하늘이 담당자에게 보냅니다` },
    requestlog: { state: "use", note: "열람 — 자료 취합 현황" },
    originals: { state: "use", note: "모든 권한 폴더 열람" },
    draft: { state: "idle", reason: `${NOT_MINE} — 작성은 서하늘, 대표는 예외만 검토합니다` },
    verify: { state: "use", note: "예외만 검토·최종 승인" },
    retro: { state: "use", note: "열람" },
  },
  문가람: {
    discover: { state: "idle", reason: `${NOT_MINE} — 공고 검토는 서하늘·대표가 합니다` },
    decide: { state: "locked", reason: `${NO_AUTH} — 참여 결정은 서하늘(1차)·대표(최종)만 합니다` },
    materials: { state: "use", note: "내 담당 항목 확인·수정" },
    agent: { state: "use", note: "내 PC의 Claude · 내 구역만 갱신" },
    requests: { state: "use", note: "받은 요청 승인" },
    requestlog: { state: "use", note: "내 요청 상태 확인" },
    originals: { state: "use", note: "내 담당 폴더만" },
    draft: { state: "idle", reason: `${NOT_MINE} — 작성은 서하늘이 합니다` },
    verify: { state: "locked", reason: `${NO_AUTH} — 승인은 대표만 합니다` },
    retro: { state: "idle", reason: `${NOT_MINE} — 커리큘럼 관련 의견은 요청으로 전달됩니다` },
  },
  오은재: {
    discover: { state: "idle", reason: `${NOT_MINE} — 공고 검토는 서하늘·대표가 합니다` },
    decide: { state: "locked", reason: `${NO_AUTH} — 참여 결정은 서하늘(1차)·대표(최종)만 합니다` },
    materials: { state: "use", note: "내 담당 항목 확인·수정" },
    agent: { state: "use", note: "내 PC의 Claude · 내 구역만 갱신" },
    requests: { state: "use", note: "받은 요청 승인 · 대외 발급" },
    requestlog: { state: "use", note: "내 요청 상태 확인" },
    originals: { state: "use", note: "내 담당 폴더만" },
    draft: { state: "idle", reason: `${NOT_MINE} — 작성은 서하늘이 합니다` },
    verify: { state: "locked", reason: `${NO_AUTH} — 승인은 대표만 합니다` },
    retro: { state: "idle", reason: `${NOT_MINE}` },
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
// ③ 자료 목록 (F4) — 항목명만, 상세 내용 없음
// ─────────────────────────────────────────────────────────────

/** 팀 보안 등급(01_자료정리문서 B-2): T1 제한 · T2 개인정보 · T3 사내 · T4 공개 */
export type Sensitivity = "T1" | "T2" | "T3" | "T4";
export type MaterialStatus = "Drive 업로드됨" | "로컬 PC에만 있음" | "미보유(발급 필요)" | "제안 사용 금지";
export type Material = {
  id: string;
  /** 자료 목록 ID(01_자료정리문서 asset_id) — 구글챗 요청 메시지에 씀 */
  assetId: string;
  name: string; owner: PersonaName; usedFor: string; sensitivity: Sensitivity;
  status: MaterialStatus;
  /** 리스트의 위치 칸 — 드라이브에 올라간 것만. PC에만 있으면 빈칸(비공개) */
  location: string;
  /** 담당자 PC 안의 경로 — 리스트에는 적지 않고, 그 담당자의 로컬 Claude만 안다 */
  pcPath?: string;
  updated: string; note?: string;
};

export const MATERIALS: Material[] = [
  { id: "M-01", assetId: "CO-001", name: "회사소개서 2025", owner: "서하늘", usedFor: "회사 개요·연혁·인원", sensitivity: "T4", status: "Drive 업로드됨", location: "02_자료/T3_제안서/회사소개서_2025.pdf", updated: "2026-10-15", note: "서하늘·오은재 PC 동일 파일 → 1건 통합" },
  { id: "M-02", assetId: "CO-002", name: "수행실적 정리표", owner: "서하늘", usedFor: "유사 실적 목록", sensitivity: "T3", status: "Drive 업로드됨", location: "02_자료/T3_실적·인증/수행실적_정리_v3.xlsx", updated: "2026-10-15", note: "통신대기업B 기간이 실적증명서와 다름(충돌 C-01)" },
  { id: "M-03", assetId: "PERF-001", name: "실적증명서 — 통신대기업B", owner: "오은재", usedFor: "유사 실적 증빙", sensitivity: "T3", status: "로컬 PC에만 있음", location: "", pcPath: "오은재 PC/경영지원/증빙/통신대기업B_실적증명서.pdf", updated: "2026-10-18", note: "발급일 표기 없음 — 공고는 6개월 이내 발급 요구" },
  { id: "M-04", assetId: "PERF-002", name: "실적증명서 — 산업협회F", owner: "오은재", usedFor: "유사 실적 증빙", sensitivity: "T3", status: "Drive 업로드됨", location: "02_자료/T3_실적·인증/산업협회F_실적증명서.pdf", updated: "2026-10-18" },
  { id: "M-05", assetId: "CERT-001", name: "ISO 9001 인증서", owner: "오은재", usedFor: "회사 인증", sensitivity: "T3", status: "로컬 PC에만 있음", location: "", pcPath: "오은재 PC/경영지원/인증/ISO9001_인증서.pdf", updated: "2026-10-18", note: "유효기간 2026-05-14 만료 — '유효 인증 보유' 주장 금지" },
  { id: "M-06", assetId: "CERT-002", name: "벤처기업확인서", owner: "오은재", usedFor: "회사 인증", sensitivity: "T3", status: "로컬 PC에만 있음", location: "", pcPath: "오은재 PC/경영지원/인증/벤처기업확인서.pdf", updated: "2026-10-18" },
  { id: "M-07", assetId: "CERT-003", name: "기업부설연구소 인정서", owner: "오은재", usedFor: "회사 인증·연혁", sensitivity: "T3", status: "로컬 PC에만 있음", location: "", pcPath: "오은재 PC/경영지원/인증/기업부설연구소_인정서.pdf", updated: "2026-10-18", note: "연혁(2021.08)과 인정일(2022-08-17) 다름(충돌 C-03)" },
  { id: "M-08", assetId: "CERT-004", name: "상장 — AI교육경진대회 2024", owner: "오은재", usedFor: "수상 실적", sensitivity: "T3", status: "로컬 PC에만 있음", location: "", pcPath: "오은재 PC/경영지원/인증/상장_AI교육경진대회_2024.pdf", updated: "2026-10-18", note: "연혁은 '대상', 상장은 '최우수상(2위)'(충돌 C-04)" },
  { id: "M-09", assetId: "HR-009", name: "4대보험 가입자 요약(2025-12)", owner: "오은재", usedFor: "임직원 수", sensitivity: "T2", status: "로컬 PC에만 있음", location: "", pcPath: "오은재 PC/경영지원/인사/4대보험_가입자_요약_2512.xlsx", updated: "2026-10-18" },
  { id: "M-10", assetId: "CUR-003", name: "재직자 AI 실무 과정 커리큘럼", owner: "문가람", usedFor: "교육 내용·시간", sensitivity: "T3", status: "로컬 PC에만 있음", location: "", pcPath: "문가람 PC/교육기획/커리큘럼/ (판본 3개)", updated: "2026-10-17", note: "판본 3개 → 1개 항목으로 통합, 최신판 확인 필요(충돌 C-06)" },
  { id: "M-11", assetId: "HR-007", name: "강사 이력서 — 연서진", owner: "문가람", usedFor: "투입 인력", sensitivity: "T2", status: "Drive 업로드됨", location: "02_자료/T2_인사자료/연서진_이력서.pdf", updated: "2026-10-17" },
  { id: "M-12", assetId: "HR-001", name: "강사 이력서 — 길태오", owner: "문가람", usedFor: "투입 인력", sensitivity: "T2", status: "Drive 업로드됨", location: "02_자료/T2_인사자료/이력서_길태오(2025).docx", updated: "2026-10-17", note: "외부 강의 연 10회 이내 제약" },
  { id: "M-13", assetId: "HR-003", name: "강사 이력서 — 석다원", owner: "문가람", usedFor: "투입 인력", sensitivity: "T2", status: "로컬 PC에만 있음", location: "", pcPath: "문가람 PC/교육기획/인력/이력서_석다원.docx", updated: "2026-10-17", note: "투입 가능 여부 미확인" },
  { id: "M-14", assetId: "HR-004", name: "강사 이력서 — 하예린", owner: "문가람", usedFor: "투입 인력", sensitivity: "T2", status: "로컬 PC에만 있음", location: "", pcPath: "문가람 PC/교육기획/인력/이력서_하예린_최종.hwpx", updated: "2026-10-17", note: "휴대전화·자택주소 포함 → 제안서 노출 금지" },
  { id: "M-15", assetId: "HR-002", name: "강사 이력서 — 정다솔", owner: "문가람", usedFor: "투입 인력", sensitivity: "T2", status: "로컬 PC에만 있음", location: "", pcPath: "문가람 PC/교육기획/인력/이력서_정다솔.docx", updated: "2026-10-17", note: "학력 표기 2가지(충돌 C-07)" },
  { id: "M-16", assetId: "PROP-001", name: "지난 제안서 — 대학C 역량강화", owner: "서하늘", usedFor: "문체·구성 참고", sensitivity: "T3", status: "Drive 업로드됨", location: "02_자료/T3_제안서/", updated: "2026-10-15" },
  { id: "M-17", assetId: "RES-005", name: "평가의견 3건", owner: "서하늘", usedFor: "회고·탈락 사유", sensitivity: "T3", status: "Drive 업로드됨", location: "04_회고/", updated: "2026-10-15" },
  { id: "M-18", assetId: "CERT-005", name: "신용평가등급 확인서", owner: "오은재", usedFor: "필수 제출 ⑨ · 정량 10점", sensitivity: "T1", status: "미보유(발급 필요)", location: "-", updated: "-" },
  { id: "M-19", assetId: "CO-003", name: "사업자등록증·법인등기부등본", owner: "오은재", usedFor: "필수 제출 ⑤", sensitivity: "T3", status: "미보유(발급 필요)", location: "-", updated: "-" },
  { id: "M-20", assetId: "CO-004", name: "국세·지방세 완납증명서", owner: "오은재", usedFor: "필수 제출 ⑥", sensitivity: "T1", status: "미보유(발급 필요)", location: "-", updated: "-" },
  { id: "M-22", assetId: "CO-005", name: "인감증명서·사용인감계", owner: "오은재", usedFor: "입찰 등록", sensitivity: "T1", status: "미보유(발급 필요)", location: "-", updated: "-" },
  { id: "M-23", assetId: "CUR-004", name: "역량진단 문항·채점기준", owner: "문가람", usedFor: "교육 성과 측정", sensitivity: "T3", status: "로컬 PC에만 있음", location: "", pcPath: "문가람 PC/교육기획/진단/역량진단_문항_v2.docx", updated: "2026-10-17" },
  { id: "M-21", assetId: "—", name: "투자계약 주요조건 요약", owner: "권도윤", usedFor: "-", sensitivity: "T1", status: "제안 사용 금지", location: "대외비 — 리스트에 항목명만", updated: "2026-10-15", note: "대외비·공개 금지" },
];

/** T1·T2는 담당자·서하늘·대표만(B-3). T3 사내·T4 공개는 전원 */
export function canSeeDetail(viewer: PersonaName, m: Material) {
  if (m.sensitivity === "T3" || m.sensitivity === "T4") return true;
  return viewer === m.owner || viewer === "서하늘" || viewer === "권도윤";
}

export const DEDUP_LOG = [
  { at: "2026-10-18 09:05", action: "중복 통합", detail: "회사소개서_2025.pdf — 서하늘·오은재 구역에 같은 파일(내용 해시 동일)이 올라옴 → 1건으로 통합" },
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
// 로컬 Claude 갱신 루틴 — 별도 프로그램이 아니라 각자 PC의 Claude. 폴더는 담당자가 사전 연동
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
  id: string; to: PersonaName; channel: "구글챗" | "이메일" | "이메일(대외)"; kind: "보유(재사용)" | "미보유(발급)";
  item: string; fileHint?: string; sensitivity: Sensitivity; sentAt: string; due: string; status: RequestStatus; log: string;
};

export const REQUESTS: MaterialRequest[] = [
  { id: "R-01", to: "오은재", channel: "이메일", kind: "보유(재사용)", item: "실적증명서 — 산업협회F", fileHint: "산업협회F_실적증명서.pdf", sensitivity: "T3", sentAt: "2026-10-17", due: "2026-10-20", status: "승인·업로드 완료", log: "10-18 승인 → Drive/원본/오은재/ 업로드 → 리스트 갱신" },
  { id: "R-02", to: "오은재", channel: "이메일(대외)", kind: "미보유(발급)", item: "실적증명서 재발급 — 통신대기업B (발급일 6개월 이내)", sensitivity: "T3", sentAt: "2026-10-17", due: "2026-10-24", status: "발급 진행 중", log: "발급 최대 1주 → 입찰일 역산 10-24까지. Calendar 일정 등록됨" },
  { id: "R-03", to: "오은재", channel: "이메일(대외)", kind: "미보유(발급)", item: "신용평가등급 확인서", sensitivity: "T1", sentAt: "2026-10-17", due: "2026-10-27", status: "발급 진행 중", log: "평가기관 신청 완료(오은재)" },
  { id: "R-04", to: "오은재", channel: "이메일", kind: "미보유(발급)", item: "사업자등록증·법인등기부등본·국세/지방세 완납증명서", sensitivity: "T1", sentAt: "2026-10-19", due: "2026-10-28", status: "요청 예정", log: "제출 직전 발급분 사용(발급일 조건)" },
  { id: "R-05", to: "오은재", channel: "이메일", kind: "보유(재사용)", item: "4대보험 가입자 요약(2025-12)", fileHint: "4대보험_가입자_요약_2512.xlsx", sensitivity: "T2", sentAt: "2026-10-17", due: "2026-10-20", status: "회신 대기", log: "임직원 수 기준일 확인(C-08)과 함께 요청" },
  { id: "R-06", to: "문가람", channel: "구글챗", kind: "보유(재사용)", item: "커리큘럼 최신판 확인", fileHint: "커리큘럼_최종_수정.xlsx 외 2개", sensitivity: "T3", sentAt: "2026-10-17", due: "2026-10-20", status: "회신 대기", log: "3개 판 중 최종판과 회차별 시간 확인 요청(C-06). 10-19 리마인드" },
  { id: "R-07", to: "문가람", channel: "구글챗", kind: "보유(재사용)", item: "강사 이력서 — 석다원·하예린 + 투입 가능 여부", fileHint: "이력서_석다원.docx, 이력서_하예린_최종.hwpx", sensitivity: "T2", sentAt: "2026-10-17", due: "2026-10-21", status: "회신 대기", log: "하예린 이력서는 개인정보 가린 판으로 업로드 요청" },
  { id: "R-08", to: "문가람", channel: "구글챗", kind: "보유(재사용)", item: "정다솔 학력 확인", sensitivity: "T2", sentAt: "2026-10-17", due: "2026-10-21", status: "승인·업로드 완료", log: "10-18 '산업공학 석사'로 회신 → 리스트 반영" },
];

export const SLACK_SAMPLE = {
  to: "문가람",
  text: `[A-01 단국대 리빙랩] 자료 요청드립니다 (마감 10/20)
1. 커리큘럼 최신판 확인 — 공동 리스트에 판본 3개가 있습니다
   · 커리큘럼(교육기획팀 전달).hwpx · 커리큘럼_최종.xlsx · 커리큘럼_최종_수정.xlsx
   어느 판이 최종인지, 회차별 시간을 확인해 주세요.
2. 강사 이력서 — 석다원·하예린 (보유 파일: 이력서_석다원.docx, 이력서_하예린_최종.hwpx)
   투입 가능 여부도 함께 알려 주세요. 하예린 이력서는 연락처·주소를 가린 판으로 올려 주세요.
올리실 곳: 커리큘럼 → 03_공고별/A-01/취합_T3 · 이력서 → 03_공고별/A-01/취합_T2 (권한: 문가람·서하늘·대표)
확인되면 ✓ 반응만 남겨 주셔도 됩니다.`,
};

// ─────────────────────────────────────────────────────────────
// ⑤ 원본 권한 폴더
// ─────────────────────────────────────────────────────────────

/** ⑤ 드라이브 폴더 — doc/자료리스트.md B-3 구조에 자료/ 폴더의 실제 파일을 배치. virtual = 자료/에 없는 시연용 파일 */
export const DRIVE_FOLDERS: { path: string; owner: PersonaName | "공용"; members: string; files: string[]; grade?: string; virtual?: boolean; note?: string }[] = [
  { path: "01_자료정리문서 (시트)", owner: "공용", members: "전원 열람 · 서하늘 편집 · 담당자는 본인 행", files: ["자료 목록", "담당자", "회사 현황", "실적 Master"], virtual: true, note: "시트 탭 — ③ 자료 목록 화면이 이 시트입니다" },
  { path: "02_자료/T1_증빙", owner: "오은재", grade: "T1", members: "경영지원팀(오은재) · 서하늘 · 대표", files: [], note: "신용평가등급 확인서·매출 서류 자리. 확인서는 발급 중이라 이 공고의 취합_T1로 먼저 들어옵니다. AI는 T1 원본을 읽지 않습니다" },
  { path: "02_자료/T2_인사자료", owner: "문가람", grade: "T2", members: "담당자 · 서하늘 · 대표", files: ["연서진_이력서.pdf", "이력서_길태오(2025).docx", "이력서_석다원.docx", "이력서_정다솔.docx", "이력서_하예린_최종.hwpx", "탁지안_강사프로필.hwpx", "표하람 이력서.hwpx", "변승호_이력서_투입후보.pdf", "4대보험_가입자_요약_2512.xlsx"], note: "AI는 이 공고 투입 후보만 읽고 연락처·주소는 쓰지 않습니다" },
  { path: "02_자료/T3_커리큘럼", owner: "공용", grade: "T3", members: "교육기획팀 · 서하늘 · 대표", files: ["커리큘럼(교육기획팀 전달).hwpx", "커리큘럼_최종.xlsx", "커리큘럼_최종_수정.xlsx"], note: "판본 3개 — 파일명의 '최종'으로 최신을 정하지 않습니다(문서 안 기준일 → 전달일 → 수정일)" },
  { path: "02_자료/T3_실적·인증", owner: "공용", grade: "T3", members: "경영지원팀 · 서하늘 · 대표", files: ["수행실적_정리_v3.xlsx", "산업협회F_실적증명서.pdf", "통신대기업B_실적증명서.pdf", "ISO9001_인증서.pdf", "벤처기업확인서.pdf", "기업부설연구소_인정서.pdf", "상장_AI교육경진대회_2024.pdf"] },
  { path: "02_자료/T3_제안서", owner: "서하늘", grade: "T3", members: "서하늘 · 대표", files: ["대학C_역량강화_제안서_최종.hwpx", "연구기관D_전문인력양성_제안서_최종_수정2.hwpx", "회사소개서_2025.pdf", "사업이해_AI초안.docx", "사업이해_수정본.hwpx"], note: "지난 제안서는 초안 작성 때 문체만 참고합니다(수치는 가져오지 않음)" },
  { path: "03_공고별/A-01/공고원문", owner: "공용", grade: "T4", members: "A-01 스페이스 멤버", files: ["입찰공고문(유의서 포함).hwp", "제안요청서.hwpx", "제출서식.hwp"] },
  { path: "03_공고별/A-01/요청기록_A-01 (시트)", owner: "공용", members: "A-01 스페이스 멤버 · Claude(자료 요청 Skill)가 만들고 고침", files: ["요약", "RFP 요구사항", "일정", "필요 자료", "요청 기록"], virtual: true, note: "시트 탭 — ④ 자료 요청 Skill이 공고마다 하나 만듭니다. 「RFP 요구사항」은 초안 작성 Skill이, 「일정」의 결과 발표 예정은 성과 환류 Skill이 읽습니다" },
  { path: "03_공고별/A-01/취합_T1", owner: "오은재", grade: "T1", members: "오은재 · 서하늘 · 대표", files: ["국세·지방세_완납증명서.pdf", "인감증명서·사용인감계.pdf"], virtual: true, note: "④ 요청으로 받은 T1 자료(10-24 취합 확인 기준). 신용평가등급 확인서는 기한 지남 — 서하늘에게 알림" },
  { path: "03_공고별/A-01/취합_T2", owner: "문가람", grade: "T2", members: "문가람 · 서하늘 · 대표", files: [], virtual: true, note: "강사 이력서 3명 — 하예린 이력서가 스페이스에 첨부돼 이 폴더에 다시 올려 달라고 요청함 · 외부 강사 후보 회신 대기(기한 10-29)" },
  { path: "03_공고별/A-01/취합_T3", owner: "공용", grade: "T3", members: "A-01 스페이스 멤버", files: ["실적증명_통신대기업B_재발급.pdf", "사업자등록증·법인등기부등본.pdf", "커리큘럼_리빙랩_30h.xlsx", "역량진단_문항_v2.docx", "보증보험_견적.pdf"], virtual: true, note: "④ 요청으로 받은 T3 자료(10-24 기준). 보증보험은 증권이 아니라 견적서라 '확인 필요'" },
  { path: "03_공고별/A-01/초안·최종본", owner: "공용", members: "A-01 스페이스 멤버", files: ["A-01_제안서_초안.hwpx", "A-01_제안서_초안_대표보고_1027.hwpx"], virtual: true, note: "⑥ 초안 작성 Skill이 올리는 곳" },
  { path: "05_성과문서 (시트)", owner: "서하늘", members: "서하늘 · 대표 (금액 열이 있어 T1)", files: ["건별 결과", "평가 의견", "수정 로그", "열 설명"], virtual: true, note: "시트 탭 — ⑧ 성과 환류 Skill만 씁니다(결과·No-go·평가 의견 태그·수정 로그)" },
  { path: "04_회고", owner: "서하늘", members: "서하늘 · 대표", files: ["평가의견_대학교육용역.pdf", "평가의견_바우처공급기업.pdf", "평가의견_이러닝플랫폼구축.pdf", "결과통보_01_선정_공공기관교육용역.txt", "결과통보_02_탈락_이러닝플랫폼구축.txt", "결과통보_03_탈락_대학교육용역.txt", "결과통보_04_탈락_바우처공급기업.txt"] },
];

/** 드라이브 파일 → 자료 목록 행(M-xx). 위치 칸으로 바로 맞지 않는 파일만 적는다 */
export const FILE_MATERIAL: Record<string, string> = {
  "대학C_역량강화_제안서_최종.hwpx": "M-16",
  "연구기관D_전문인력양성_제안서_최종_수정2.hwpx": "M-16",
  "평가의견_대학교육용역.pdf": "M-17",
  "평가의견_바우처공급기업.pdf": "M-17",
  "평가의견_이러닝플랫폼구축.pdf": "M-17",
  "커리큘럼(교육기획팀 전달).hwpx": "M-10",
  "커리큘럼_최종.xlsx": "M-10",
  "커리큘럼_최종_수정.xlsx": "M-10",
  "커리큘럼_리빙랩_30h.xlsx": "M-10",
  "역량진단_문항_v2.docx": "M-23",
  "통신대기업B_실적증명서.pdf": "M-03",
  "실적증명_통신대기업B_재발급.pdf": "M-03",
  "ISO9001_인증서.pdf": "M-05",
  "벤처기업확인서.pdf": "M-06",
  "기업부설연구소_인정서.pdf": "M-07",
  "상장_AI교육경진대회_2024.pdf": "M-08",
  "4대보험_가입자_요약_2512.xlsx": "M-09",
  "이력서_석다원.docx": "M-13",
  "이력서_하예린_최종.hwpx": "M-14",
  "이력서_정다솔.docx": "M-15",
  "국세·지방세_완납증명서.pdf": "M-20",
  "사업자등록증·법인등기부등본.pdf": "M-19",
  "인감증명서·사용인감계.pdf": "M-22",
  "보증보험_견적.pdf": "",
};

// ─────────────────────────────────────────────────────────────
// F5 초안 · F6 대조 · F7 회고
// ─────────────────────────────────────────────────────────────

export const AI_COMPARE = [
  { before: "누적 수강생 5만 명 이상의 교육 노하우를 보유함", after: "교육 운영 누적 수강생 21,000명(2025.12 기준)", why: "'5만 명' 출처 없음 → 회사소개서 값으로 정정" },
  { before: "국내 최고 수준의 리빙랩 운영 역량 보유", after: "[미확보] 리빙랩 직접 운영 실적 + 인접 경험(해커톤) 별도 표기", why: "직접 실적 없음, 최상급 표현 금지" },
  { before: "ISO 9001 품질 인증 보유", after: "(삭제)", why: "유효기간 2026-05-14 만료" },
];

/** ⑦ 출처 대조 — ⑥ 초안(lib/demo/draftflow.ts)의 문장과 같은 것. skip = 자료를 못 받아 건너뛴 칸(쓴 수치 아님) */
export const VERIFY_ROWS: { claim: string; source: string; sourceOk: boolean; valueOk: boolean; dateOk: boolean; result: string; skip?: boolean }[] = [
  { claim: "누적 수강생 21,000명(2025.12 기준)", source: "회사소개서_2025.pdf", sourceOk: true, valueOk: true, dateOk: true, result: "통과" },
  { claim: "임직원 42명(2025.11 기준)", source: "회사소개서_2025.pdf", sourceOk: true, valueOk: true, dateOk: true, result: "통과" },
  { claim: "산업협회F 계약 24,000,000원(VAT 별도)", source: "산업협회F_실적증명서.pdf", sourceOk: true, valueOk: true, dateOk: true, result: "통과" },
  { claim: "통신대기업B 2022.11.~2023.08.", source: "실적증명_통신대기업B_재발급.pdf (발급 2026-10-24 — 6개월 이내)", sourceOk: true, valueOk: true, dateOk: true, result: "통과" },
  { claim: "역량진단 4개 영역 · 사전·사후 같은 척도(5점)", source: "역량진단_문항_v2.docx", sourceOk: true, valueOk: true, dateOk: true, result: "통과" },
  { claim: "총 32시간(8회×4시간) · 모집 44명", source: "커리큘럼_리빙랩_30h.xlsx (요구 30시간·40명 이상)", sourceOk: true, valueOk: true, dateOk: true, result: "통과" },
  { claim: "길태오 4회 배정", source: "이력서_길태오(2025).docx (외부 강의 연 10회 이내)", sourceOk: true, valueOk: true, dateOk: true, result: "통과" },
  { claim: "[건너뜀] 신용평가등급 (정량 10점)", source: "— 자료 대기 (오은재, 회신 기한 10-28)", sourceOk: false, valueOk: false, dateOk: false, result: "예외 — 자료 대기", skip: true },
  { claim: "[건너뜀] 추가 강사 프로필(석다원·하예린·정다솔)", source: "— 자료 대기 (문가람, 회신 기한 10-28)", sourceOk: false, valueOk: false, dateOk: false, result: "예외 — 자료 대기", skip: true },
];

/** ⑦ 탈락 사유 재발 검사 — ⑧ 성과 시트에서 같은 유형(대학 + 교육 용역) 과거 탈락 R-2025-03의 태그를 가져와 검사. R3는 모든 공고 공통 */
export const RECURRENCE = [
  { tag: "R1", name: "실적 구체성 부족", from: "R-2025-03", check: "실적마다 대상·인원·성과(·기간·금액)가 함께 있는지", result: "통과 — 실적 2건 대상·기간·금액 기재, 인원·성과는 원본에 없어 쓰지 않음" },
  { tag: "R2", name: "차별성 부족", from: "R-2025-03", check: "차별화 옵션마다 근거 자료가 붙어 있는지 · 차별화 절 작성 여부", result: "예외 — 옵션 근거는 있음, 차별화 절은 사람 작성 칸(X-03)" },
  { tag: "R4", name: "발주처 특성 미반영", from: "R-2025-03", check: "발주처·대상 특성(충남 C-앵커사업, 천안시 스마트도시 연계)을 반영한 문장이 있는지", result: "예외 — 반영 문장 없음 → Ⅰ 제안개요에 추가 필요(X-05)" },
  { tag: "R3", name: "요구사항 누락", from: "전 공고 공통 (R-2025-02에서 발생)", check: "RFP 요구사항 대응표 전수 대조 — 미대응 0건", result: "예외 — 2개 미대응(안전관리 계획, 결과 공유회)(X-04)" },
];

/** 대표에게 가는 것은 이 예외뿐 — 나머지는 통과 */
export const EXCEPTIONS = [
  { id: "X-01", text: "신용평가등급 칸 [건너뜀] — 자료 대기, 정량 10점 항목(회신 기한 10-28)", who: "오은재" },
  { id: "X-02", text: "추가 강사 프로필 칸 [건너뜀] — 자료 대기(회신 기한 10-28)", who: "문가람" },
  { id: "X-03", text: "차별화 전략 절 — 사람 작성 칸", who: "서하늘" },
  { id: "X-04", text: "요구사항 2개 미대응(안전관리 계획, 결과 공유회)", who: "서하늘" },
  { id: "X-05", text: "발주처 특성(충남 C-앵커사업·천안시 스마트도시 연계) 반영 문장 없음 — 같은 유형 과거 탈락 사유 R4", who: "서하늘" },
];

