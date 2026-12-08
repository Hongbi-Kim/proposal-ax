// 프로젝트 플로우(S0~S8)와 김홍비 담당 태스크 플로우 4개 — 데모 사이트 「플로우」 메뉴의 내용.
// 구성은 팀 공고 추천 흐름 사이트(fde-bid-flow)를 참고했다: 묶음 → STEP 카드, 카드마다 「어디서」 배지와 「Claude가 쓰는 것」 칩.
// 내용은 proposal-plugin(v0.4.2) Skill·MCP와 bid-collector, 팀 「최종 정리」(S0~S8 역할)에서 옮겼다.

/** 어디서 일어나는지 */
export type Where = "ai" | "srv" | "drive" | "chat" | "pc" | "person";
export type Tone = { color: string; background: string; borderColor: string; borderStyle?: "dashed" };
export const WHERE: Record<Where, { label: string; style: Tone; icon: string }> = {
  ai: { label: "Claude(채팅)", style: { color: "#9a3412", background: "#fff7ed", borderColor: "#fed7aa" }, icon: "✳" },
  srv: { label: "자동 프로그램(스크립트)", style: { color: "#065f46", background: "#ecfdf5", borderColor: "#a7f3d0" }, icon: "⚙" },
  drive: { label: "구글 드라이브·시트", style: { color: "#5b21b6", background: "#f5f3ff", borderColor: "#ddd6fe" }, icon: "▤" },
  chat: { label: "Google Chat 공고 채팅방", style: { color: "#44403c", background: "#f5f5f4", borderColor: "#d6d3d1" }, icon: "💬" },
  pc: { label: "내 PC(한글 파일)", style: { color: "#075985", background: "#f0f9ff", borderColor: "#bae6fd" }, icon: "⌂" },
  person: { label: "사람이 정함", style: { color: "#44403c", background: "#ffffff", borderColor: "#a8a29e", borderStyle: "dashed" }, icon: "☺" },
};

/** Claude가 쓰는 것 */
export type PartKind = "skill" | "tool" | "mcp" | "rule" | "api";
export const PART: Record<PartKind, { label: string; color: string; what: string }> = {
  skill: { label: "Skill", color: "#c2410c", what: "Claude에게 주는 업무 매뉴얼(SKILL.md + 스크립트)" },
  tool: { label: "Tool", color: "#047857", what: "Claude가 직접 하는 기본 동작(프로그램 실행·파일 읽기/저장)" },
  mcp: { label: "MCP", color: "#6d28d9", what: "Claude가 바깥 서비스·프로그램을 쓰는 연결(드라이브·시트·구글챗·한글 문서 도구)" },
  rule: { label: "Rule", color: "#b91c1c", what: "꼭 지키는 규칙(멈춤·근거·보안)" },
  api: { label: "API", color: "#0369a1", what: "나라장터 OPEN API" },
};

export type Step = { id: string; title: string; desc: string; where: Where[]; parts?: { k: PartKind; t: string }[]; gate?: boolean; demo?: string };
export type Group = { title: string; note?: string; steps: Step[] };
export type TaskFlow = { key: string; tab: string; title: string; sub: string; owner: string; tool: string; repo?: { label: string; href: string }; groups: Group[] };

const P = (k: PartKind, t: string) => ({ k, t });

export const TASKS: TaskFlow[] = [
  {
    key: "collect", tab: "공고 수집", owner: "김홍비", tool: "Apps Script + 구글 시트",
    title: "공고 수집 (S1 · S8)",
    sub: "매일 아침 나라장터 입찰 공고를 넓게 모아 무관한 공고를 거르고, 참여한 공고의 개찰·낙찰 결과까지 시트에 적는 자동 프로그램",
    repo: { label: "proposal-ax · bid-collector", href: "https://github.com/Hongbi-Kim/proposal-ax/tree/master/bid-collector" },
    groups: [
      { title: "매일 수집", note: "매일 오전 8~9시, 사람 손 없이", steps: [
        { id: "c1", title: "시간 트리거", desc: "Apps Script가 정해진 시간에 스스로 실행", where: ["srv"], parts: [P("rule", "실패하면 메일로 알림")] },
        { id: "c2", title: "공고 조회", desc: "조회어 6개(AI·교육·리빙랩 …)로 나라장터 입찰공고를 넓게 조회", where: ["srv"], parts: [P("api", "입찰공고정보서비스")] },
        { id: "c3", title: "거르기", desc: "제외 분류 15 · 제외어 52 · 기술어 9 × 교육어 15로 무관한 공고를 뺌", where: ["srv"], parts: [P("rule", "뺀 공고도 이유와 함께 남김")] },
        { id: "c4", title: "시트에 기록", desc: "「공고목록」·날짜별 「신규」 탭·「제외공고」 탭. 1주 실측: 조회 324 → 제외 304 → 남은 20", where: ["drive"], demo: "/discover" },
      ] },
      { title: "첨부·금액", steps: [
        { id: "c5", title: "첨부 정리", desc: "공고마다 제안요청서(RFP)·공고문 링크를 「첨부파일」 탭에", where: ["srv", "drive"], parts: [P("api", "첨부 조회")] },
        { id: "c6", title: "사업금액", desc: "추정가격 + 부가세를 「사업금액」 열로(배정예산은 수수료가 더해져 안 씀)", where: ["srv"], parts: [P("rule", "근거 있는 금액만")] },
      ] },
      { title: "결과 조회 (S8)", note: "참여(Go)한 공고만", steps: [
        { id: "c7", title: "개찰·낙찰 조회", desc: "개찰일이 지나면 낙찰정보 API로 참가 업체 수·순위·낙찰자·금액", where: ["srv"], parts: [P("api", "낙찰정보서비스"), P("rule", "우리 행은 회사 사업자번호로 찾음")] },
        { id: "c8", title: "「낙찰결과」 탭", desc: "결과(초안): 선정·탈락(추정)·낙찰 대기 — 확정은 사람", where: ["drive"] },
      ] },
      { title: "다음 단계로", steps: [
        { id: "c9", title: "공고 추천(Skill A)", desc: "「공고목록」·「첨부파일」을 읽어 Hard·Soft Gate로 3건 추천 — 문찬희", where: ["ai"], parts: [P("skill", "공고 추천")] },
        { id: "c10", title: "자료 요청·성과 환류", desc: "자료 요청 Skill이 첨부 링크로 RFP를 읽고, 성과 환류 Skill이 「낙찰결과」를 읽음", where: ["ai"], parts: [P("skill", "자료 요청 · 성과 환류")] },
      ] },
    ],
  },
  {
    key: "request", tab: "자료 요청", owner: "김홍비", tool: "Claude Skill material-request",
    title: "자료 요청·취합 (S3 · S4)",
    sub: "공고번호 하나로 RFP를 읽어 요구사항·마감 역산 일정·필요 자료를 뽑고, 자료 목록과 맞춰 담당자별로 요청한 뒤 요청기록 시트로 취합까지 관리",
    repo: { label: "proposal-plugin · material-request", href: "https://github.com/Hongbi-Kim/proposal-plugin/tree/master/skills/material-request" },
    groups: [
      { title: "시작", steps: [
        { id: "r1", title: "부르기", desc: "「A-01 자료 요청안 만들어 줘」", where: ["ai"], parts: [P("skill", "자료 요청 매뉴얼"), P("rule", "요청 = Go, 따로 묻지 않음")] },
        { id: "r2", title: "드라이브 root 확인", desc: "팀 root 아래 폴더 구조를 한 줄로 보고", where: ["drive", "ai"], parts: [P("mcp", "구글 드라이브"), P("rule", "root 밖은 안 찾음")] },
        { id: "r3", title: "마감 확인", desc: "마감이 지났으면 멈추고 연습용 기준일을 물음", where: ["ai"], parts: [P("rule", "원문 날짜는 그대로")] },
      ] },
      { title: "공고 읽기 (S3)", steps: [
        { id: "r4", title: "원문 내려받아 읽기", desc: "수집 시트의 첨부 링크로 공고문·제안요청서를 내려받아 위치(문단)와 함께 글자로", where: ["srv"], parts: [P("tool", "프로그램 실행 · fetch_rfp · read_hwp")] },
        { id: "r5", title: "RFP 요구사항 표", desc: "자격·배점·과업·형식·작성 주의를 원문 표현 + 근거 위치로", where: ["ai"], parts: [P("rule", "기준이 없으면 「해석 필요」")] },
        { id: "r6", title: "마감 역산 일정", desc: "마감 − 검토 2일 − 발급 소요 − 1일, 주말은 금요일로, 초안 기간 경고", where: ["ai"] },
        { id: "r7", title: "외부 강사 판단", desc: "필요 / 확인 필요 / 불필요 + 이유", where: ["ai"], parts: [P("rule", "공동수급 불허 ≠ 외부 강사 금지")] },
      ] },
      { title: "자료 맞추기", steps: [
        { id: "r8", title: "필요 자료 뽑기", desc: "제출 서류·정량 증빙·제안서 작성 자료", where: ["ai"], parts: [P("rule", "원문에 근거 있는 것만")] },
        { id: "r9", title: "자료 목록 대조", desc: "01_자료정리문서에서 담당자·등급·위치·발급일", where: ["drive"], parts: [P("mcp", "구글 시트(읽기만)")] },
        { id: "r10", title: "받는 방법 정하기", desc: "드라이브 재사용 / 요청 / 재발급 / 담당자 미정", where: ["ai"], parts: [P("rule", "담당자를 짐작하지 않음")] },
      ] },
      { title: "확인·보내기 (S4)", steps: [
        { id: "r11", title: "요청안 확인", desc: "요구사항·일정·자료·메시지 초안을 보여 주고 멈춤", where: ["ai", "person"], gate: true, parts: [P("rule", "「보내」 전엔 아무것도 안 보냄")], demo: "/requests" },
        { id: "r12", title: "자료별 @멘션 요청", desc: "find_bid_space → prepare_upload_folder(취합_T#/{자료 ID}) → post_message(자료:{ID} 스레드). 응답은 답장 번호", where: ["chat"], parts: [P("mcp", "chat-space(문찬희)"), P("rule", "T1·T2 글에 금액·링크 없음")] },
        { id: "r13", title: "요청기록 시트", desc: "공고 폴더에 탭 5개(요약·RFP 요구사항·일정·필요 자료·요청 기록)", where: ["drive"], parts: [P("tool", "request_log.py"), P("mcp", "드라이브·시트")], demo: "/requestlog" },
      ] },
      { title: "취합", steps: [
        { id: "r14", title: "「자료 다 올라왔어?」", desc: "취합 폴더·스레드 답을 맞춰 받음 / 아직 / 확인 필요", where: ["drive", "chat"], parts: [P("rule", "T1·T2는 파일 이름만")] },
        { id: "r15", title: "상태 갱신·다시 알림", desc: "read_thread·find_attachments로 확인 → 시트 상태 칸만 고침 · update_request. 다시 알림은 run_daily", where: ["drive", "chat"], parts: [P("mcp", "시트 편집"), P("mcp", "chat-space")], demo: "/requestlog" },
      ] },
    ],
  },
  {
    key: "draft", tab: "초안 작성", owner: "김홍비", tool: "Claude Skill proposal-draft + 한글 문서 도구 MCP",
    title: "초안 작성·검토 (S5 · S6 · S7)",
    sub: "목차·옵션 → 방향 → 본문 → 확인 포인트 → 점검·업로드 → 대표 승인 요청까지 단계마다 확인받으며, 출처가 한글 메모로 남는 HWPX 초안을 씀",
    repo: { label: "proposal-plugin · proposal-draft · hwpx-mcp", href: "https://github.com/Hongbi-Kim/proposal-plugin" },
    groups: [
      { title: "자료 확인", steps: [
        { id: "d1", title: "부르기", desc: "「A-01 초안 시작하자」", where: ["ai"], parts: [P("skill", "초안 작성 매뉴얼")] },
        { id: "d2", title: "자료 읽기", desc: "RFP 요구사항 탭 · 자료 목록 · 확정값(회사 현황) · 요청 기록 · 수정 로그 · 같은 유형 과거 결과", where: ["drive"], parts: [P("mcp", "드라이브·시트"), P("rule", "T1 원본은 안 엶")] },
      ] },
      { title: "전략 (S5)", steps: [
        { id: "d3", title: "목차 한글 파일", desc: "RFP 목차 Ⅰ~Ⅵ에 맞춘 HWPX를 만듦", where: ["pc"], parts: [P("mcp", "한글 문서 도구 create_draft")] },
        { id: "d4", title: "목차 + 옵션", desc: "차별화·인력·커리큘럼 옵션마다 추천 + 자료 근거 + 과거 탈락 사유", where: ["ai", "person"], gate: true, parts: [P("skill", "성과 환류(과거 이력)")], demo: "/draft" },
        { id: "d5", title: "방향 요약", desc: "장마다 【방향】 한두 줄을 같은 파일에", where: ["pc", "person"], gate: true, parts: [P("mcp", "edit_document")] },
      ] },
      { title: "본문 (S6)", steps: [
        { id: "d6", title: "절마다 쓰기", desc: "읽고(revision) → 고치기. 근거 문장마다 한글 메모 출처", where: ["pc"], parts: [P("mcp", "read · edit · 표 넣기"), P("rule", "없으면 [미확보], 못 받은 자료 [건너뜀]")] },
        { id: "d7", title: "확인 포인트", desc: "값 충돌·제약·[미확보]를 모아 제안과 함께 묻기", where: ["ai", "person"], gate: true },
        { id: "d8", title: "값 충돌 → 담당자 확인", desc: "📂 스레드에 값 1건씩, 답이 오면 초안·메모 수정", where: ["chat"], parts: [P("mcp", "구글챗"), P("rule", "T1·T2 값은 안 씀")] },
      ] },
      { title: "검토·승인 (S7)", steps: [
        { id: "d9", title: "출처 점검", desc: "출처 없는 수치 0건이 될 때까지", where: ["ai"], parts: [P("rule", "0건 전엔 업로드 안 물음")], demo: "/verify" },
        { id: "d10", title: "재발 검사", desc: "같은 유형 과거 탈락 태그마다 통과 / 예외, R3는 항상", where: ["ai"], parts: [P("skill", "성과 환류")] },
        { id: "d11", title: "드라이브 업로드", desc: "03_공고별/{공고번호}/초안·최종본", where: ["drive", "person"], gate: true, parts: [P("mcp", "드라이브 · export_file")] },
        { id: "d12", title: "대표 승인 요청", desc: "✅ 승인 스레드에 링크·대조 결과·과거 탈락 대응, 답장 1 승인 / 2 반려 → read_thread", where: ["chat", "person"], gate: true, parts: [P("mcp", "chat-space(문찬희)")], demo: "/verify" },
      ] },
    ],
  },
  {
    key: "feedback", tab: "성과 환류", owner: "김홍비", tool: "Claude Skill performance-feedback + 구글 시트 05_성과문서",
    title: "성과 환류 (S8 → S1 · S5 · S6)",
    sub: "결과·평가 의견·수정 내용을 태그로 05_성과문서에 쌓고, 다음 공고의 추천·전략·초안에서 같은 유형의 과거 탈락 사유를 꺼내 줌",
    repo: { label: "proposal-plugin · performance-feedback", href: "https://github.com/Hongbi-Kim/proposal-plugin/tree/master/skills/performance-feedback" },
    groups: [
      { title: "결과 기록", steps: [
        { id: "f1", title: "「결과 나왔어」", desc: "Claude 채팅에서 시작(결과 알림 자동화는 보류)", where: ["ai"], parts: [P("skill", "성과 환류 매뉴얼")] },
        { id: "f2", title: "미리 채우기", desc: "「낙찰결과」의 업체 수·순위·낙찰자·금액", where: ["drive"], parts: [P("mcp", "시트 읽기"), P("rule", "금액은 채팅에 숫자로 안 씀")] },
        { id: "f3", title: "결과 확인", desc: "「탈락으로 보입니다. 맞나요?」 — 사람 답이 우선, 없는 값만 질문", where: ["ai", "person"], gate: true, demo: "/retro" },
        { id: "f4", title: "평가 의견 태그", desc: "의견 한 줄마다 R1~R9 초안 + 이유", where: ["ai", "person"], gate: true, parts: [P("rule", "의견서 없으면 태그 안 붙임")] },
        { id: "f5", title: "05_성과문서 기록", desc: "다음에 반영할 것 · 소회를 다른 칸에. No-go도 여기만(승인 스레드 답장을 read_thread로)", where: ["drive"], parts: [P("mcp", "시트 편집"), P("rule", "있는 값은 덮어쓰지 않음")] },
      ] },
      { title: "수정 로그", steps: [
        { id: "f6", title: "초안 ↔ 수정본 비교", desc: "바뀐 곳 후보를 뽑음", where: ["srv"], parts: [P("tool", "compare_drafts.py")] },
        { id: "f7", title: "수정 사유 M1~M8", desc: "의미 단위로 묶어 초안 → 맞나요?", where: ["ai", "person"], gate: true },
      ] },
      { title: "다음 제안에 쓰기", steps: [
        { id: "f8", title: "과거 이력 조회", desc: "유형 3개 → 2개 → 1개 → 없음. 다른 유형은 끌어오지 않음", where: ["ai"], parts: [P("rule", "어느 단계에서 걸렸는지 같이")] },
        { id: "f9", title: "쓰이는 곳", desc: "공고 추천 과거 이력(S1) · 초안 옵션 근거(S5) · 문체 규칙(S6) · 승인 문안(S7)", where: ["ai"], parts: [P("skill", "공고 추천 · 초안 작성")] },
      ] },
    ],
  },
];

/** 프로젝트 플로우 S0~S8 — 담당(★ = 김홍비) · 채널 · 도구 */
export type Stage = { id: string; name: string; what: string; who: { name: string; mine?: boolean; tool: string; href?: string }[]; where: Where[]; human?: string; demo?: string };
export const STAGES: { row: string; stages: Stage[] }[] = [
  { row: "공고 고르기", stages: [
    { id: "S0", name: "공동 자료 목록", what: "부서별 자료를 01_자료정리문서에 등록·검수", who: [{ name: "문찬희", tool: "Skill B", href: "https://fde-bid-flow.vercel.app/#material-list" }], where: ["drive"], human: "담당자: 등록 방식 선택", demo: "/materials" },
    { id: "S1", name: "공고 수집·추천", what: "매일 수집 → 제외 → Hard·Soft Gate → 3건 추천", who: [{ name: "김홍비", mine: true, tool: "공고 수집", href: "/flow/collect" }, { name: "문찬희", tool: "공고 추천(Skill A)", href: "https://fde-bid-flow.vercel.app" }], where: ["srv", "drive", "ai"], demo: "/discover" },
    { id: "S2", name: "참여 결정", what: "서하늘 선별 → 대표 확인 필요 공고만 대표 Go/No-go → 공고 스페이스", who: [{ name: "문찬희", tool: "chat-space MCP", href: "https://fde-bid-flow.vercel.app/#chat-space" }], where: ["chat", "person"], human: "서하늘·대표", demo: "/decide" },
  ] },
  { row: "자료·전략", stages: [
    { id: "S3", name: "요구사항 추출", what: "RFP 요구사항 표 · 마감 역산 일정 · 외부 강사 · 필요 자료", who: [{ name: "김홍비", mine: true, tool: "자료 요청 Skill", href: "/flow/request" }], where: ["ai", "srv"], demo: "/requests" },
    { id: "S4", name: "자료 요청·취합", what: "자료별 @멘션 요청 → 업로드 확인 → 리마인드 → 요청기록 시트", who: [{ name: "김홍비", mine: true, tool: "자료 요청 Skill", href: "/flow/request" }, { name: "문찬희", tool: "chat-space MCP", href: "https://fde-bid-flow.vercel.app/#chat-space" }], where: ["chat", "drive"], human: "담당자: 업로드·보유 없음·기한 조정", demo: "/requestlog" },
    { id: "S5", name: "전략 옵션", what: "목차·차별화·인력·커리큘럼 옵션 + 과거 탈락 사유 근거", who: [{ name: "김홍비", mine: true, tool: "초안 작성 Skill · 성과 환류", href: "/flow/draft" }], where: ["ai", "person"], human: "서하늘: 옵션 선택", demo: "/draft" },
  ] },
  { row: "작성·결과", stages: [
    { id: "S6", name: "초안 작성", what: "HWPX 초안, 출처 = 한글 메모, [미확보]·[건너뜀]", who: [{ name: "김홍비", mine: true, tool: "초안 작성 Skill + 한글 MCP", href: "/flow/draft" }], where: ["pc", "ai"], human: "서하늘: 확인 포인트 답", demo: "/draft" },
    { id: "S7", name: "검토·승인", what: "출처 점검 · 재발 검사 · 값 충돌 담당자 확인 → 대표 승인 요청", who: [{ name: "김홍비", mine: true, tool: "초안 작성 Skill", href: "/flow/draft" }, { name: "문찬희", tool: "chat-space MCP", href: "https://fde-bid-flow.vercel.app/#chat-space" }], where: ["ai", "chat"], human: "대표: 승인·반려", demo: "/verify" },
    { id: "S8", name: "결과 환류", what: "낙찰 결과로 미리 채움 → 결과·사유 태그 → 05_성과문서 → 다음 공고에 반영", who: [{ name: "김홍비", mine: true, tool: "성과 환류 Skill · 수집기", href: "/flow/feedback" }], where: ["ai", "drive"], human: "서하늘: 결과·한 줄", demo: "/retro" },
  ] },
];
