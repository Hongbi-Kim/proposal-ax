// ⑧ 회고·환류(Skill D) 시연 데이터 — doc/성과환류_템플릿.md(C-1~C-8) 기준.
// 결과·평가 의견 원문은 자료/04_결과자료(결과통보 4건·평가의견 3건), 수정 로그는 자료/05_작성참고(사업이해 AI초안 → 수정본)의 실제 변경.
// 낙찰정보 API 값(낙찰자·투찰 금액)은 시연용 가짜. 금액은 T1이라 화면·채팅에 값을 보이지 않는다.

export const FB_STEPS = [
  "1. 결과 입력 (Claude 채팅)",
  "2. 평가 의견 태깅",
  "3. 성과 시트",
  "4. 수정 로그",
  "5. 다음 제안에 반영",
];
export const FB_GATES = [0, 1, 3];

/** C-3 탈락 사유 태그 */
export const TAGS: Record<string, { name: string; action: string }> = {
  R1: { name: "실적 구체성 부족", action: "실적 서술에 대상·인원·성과 3요소 필수. 비면 자료 요청" },
  R2: { name: "차별성 부족", action: "차별화 옵션마다 근거 자료 ID 제시" },
  R3: { name: "요구사항 누락", action: "요구사항 대응표 전수 대조, 미대응 0건 확인 후 승인 요청" },
  R4: { name: "발주처 특성 미반영", action: "발주처 특성 반영 항목을 서하늘에게 질의" },
  R5: { name: "사례·레퍼런스 부족", action: "실적 Master에서 같은 유형 사례 조회, 없으면 '사례 없음' 명시" },
  R6: { name: "사업관리 방안 일반적", action: "일정표에 공고 일정·산출물 수치 반영 여부 점검" },
  R7: { name: "가격", action: "과거 금액 비율 제시" },
  R8: { name: "형식·서류 미비", action: "제출 서류 체크리스트 전건 확인" },
  R9: { name: "기타", action: "직접 입력" },
};

/** 시트 1 건별 결과 — 초기 4건(템플릿 초기 데이터) */
export type ResultRow = {
  id: string; notified: string; title: string; agency: string;
  clientType: string; projectType: string; scope: string;
  outcome: string; rank?: string; bidders?: number; tech?: string; pass?: string;
  tags: string[]; next?: string;
};
export const RESULTS: ResultRow[] = [
  { id: "R-2025-01", notified: "2025-07-11", title: "공공기관 신규 직원 AI 활용 교육 용역", agency: "○○공단", clientType: "중앙부처·공공기관", projectType: "교육 용역", scope: "집합 교육", outcome: "선정", tags: [] },
  { id: "R-2025-02", notified: "2025-09-02", title: "이러닝 플랫폼 고도화", agency: "○○진흥원", clientType: "지자체·진흥원·전담기관", projectType: "이러닝 플랫폼·콘텐츠 구축", scope: "플랫폼 구축", outcome: "탈락", tech: "71.5", pass: "85", tags: ["R1", "R3", "R6"], next: "요구사항 대응표 전수 대조" },
  { id: "R-2025-03", notified: "2025-10-20", title: "2025 재학생 AI 역량강화 교육 용역(1차년도)", agency: "○○대학교 산학협력단", clientType: "대학", projectType: "교육 용역", scope: "집합 교육", outcome: "탈락", rank: "2", bidders: 3, tags: ["R1", "R2", "R4"], next: "학과별 맞춤 설계를 목차 단계에서 확정" },
  { id: "R-2025-04", notified: "2025-12-05", title: "AI 바우처 공급기업", agency: "○○전담기관", clientType: "지자체·진흥원·전담기관", projectType: "AI 바우처 공급기업", scope: "컨설팅·자문", outcome: "탈락(선정 제외)", tags: ["R2", "R4", "R5"] },
];

/** 시트 2 평가 의견 — 평가의견 PDF 3건의 9줄 전부, Skill D 태그 초안 */
export const EVAL_ROWS: { id: string; item: string; comment: string; tag: string; why: string }[] = [
  { id: "R-2025-02", item: "수행 실적", comment: "유사 SW 사업 실적의 규모와 역할이 구체적으로 제시되지 않음", tag: "R1", why: "규모·역할 = 실적 구체성" },
  { id: "R-2025-02", item: "기술 방안", comment: "요구사항 대응표가 일부 요구사항을 누락함(보안 요구 3건)", tag: "R3", why: "요구사항 누락 명시" },
  { id: "R-2025-02", item: "사업 관리", comment: "일정·품질 관리 방안이 일반적임", tag: "R6", why: "관리 방안 일반론" },
  { id: "R-2025-03", item: "수행 실적", comment: "유사 실적은 있으나 대상·인원·성과가 구체적이지 않음", tag: "R1", why: "대상·인원·성과 = 실적 구체성" },
  { id: "R-2025-03", item: "교육 내용", comment: "커리큘럼이 학과 특성을 반영하지 못함", tag: "R4", why: "학과(발주처·대상) 특성" },
  { id: "R-2025-03", item: "차별성", comment: "타 업체와 구별되는 강점이 드러나지 않음", tag: "R2", why: "차별성" },
  { id: "R-2025-04", item: "솔루션 성숙도", comment: "도입 사례가 부족함", tag: "R5", why: "사례 부족" },
  { id: "R-2025-04", item: "차별성", comment: "유사 솔루션과 비교한 강점이 불분명함", tag: "R2", why: "차별성" },
  { id: "R-2025-04", item: "수요기업 적합성", comment: "수요기업 맞춤 방안이 일반적임", tag: "R4", why: "수요기업(발주처 대상) 맞춤 부족" },
];

/** 1. 결과 입력(Claude 채팅) — R-2025-03을 이 흐름으로 입력했다면 */
export const CARD = {
  resultId: "R-2025-03",
  noticeId: "R25BK0(가상)",
  title: "2025 재학생 AI 역량강화 교육 용역(1차년도)",
  api: { bidders: 3, rank: 2, winner: "○○에듀(가상)", progress: "개찰완료 · 낙찰 등록" },
};

/** 시트 3 수정 로그 — 자료/05_작성참고: 사업이해_AI초안.docx → 사업이해_수정본.hwpx (R-2025-03 제안서) */
export const EDITS: { section: string; before: string; after: string; code: string; codeName: string }[] = [
  { section: "Ⅱ. 사업 이해", before: "누적 수강생 5만 명 이상의 압도적인 경험을 보유", after: "누적 수강생은 21,000명(2025년 12월 기준)임", code: "M1", codeName: "수치 정정" },
  { section: "Ⅱ. 사업 이해", before: "대학 교육의 혁신적인 미래를 여는 AI 역량강화의 새로운 패러다임", after: "사업 목적 (제목만)", code: "M2", codeName: "과장 표현 삭제" },
  { section: "Ⅱ. 사업 이해", before: "이는 본 사업의 성공을 보장하는 초석이 될 것입니다", after: "(삭제)", code: "M3", codeName: "근거 없는 전망 삭제" },
  { section: "Ⅱ. 사업 이해", before: "3차년도 후속 사업으로 자연스럽게 확장되어 … 기여할 것으로 기대됩니다", after: "(삭제)", code: "M3", codeName: "근거 없는 전망 삭제" },
  { section: "Ⅱ. 사업 이해", before: "서술형 문단(…목적이 있다고 할 수 있습니다)", after: "□재학생의 AI 활용 역량 강화 / ㅇC대학교는 … 목적으로 둠", code: "M4", codeName: "형식 전환" },
  { section: "Ⅱ. 사업 이해", before: "(없음)", after: "□과업지시서가 정한 운영 규모는 60회차, 1회 50분, 반별 25명 내외임", code: "M5", codeName: "원문 인용 보강" },
  { section: "Ⅱ. 사업 이해", before: "향상시킬 것입니다 · 목적이 있다고 할 수 있습니다", after: "운영함 · 목적으로 둠", code: "M6", codeName: "문체 교정" },
  { section: "Ⅱ. 사업 이해", before: "표 2. 학생 중심의 맞춤형 교육을 통해 … 도약시키는 것을 목표로 함", after: "표 2. 교육 영역별 내용(프로젝트: 학과별 결과물 제작과 발표)", code: "M7", codeName: "차별화·발주처 맞춤 내용 추가" },
];

/** 5. A-01 공고에서 과거 이력 조회(C-8) */
export const LOOKUP = {
  notice: "A-01 시민체감형 지역문제 탐사·AI 활용기획 리빙랩 프로젝트 운영",
  keys: { clientType: "대학", projectType: "교육 용역", scope: "역량진단 + 프로젝트·해커톤·리빙랩" },
  steps: [
    { label: "1단계 · 고객 유형 + 프로젝트 유형 + 스코프 모두 일치", hit: "0건" },
    { label: "2단계 · 고객 유형 + 프로젝트 유형 일치 (대학 + 교육 용역)", hit: "R-2025-03 1건" },
  ],
  summary: "같은 유형 1건 제출, 0건 선정. 3개 업체 중 2위(2025-10)",
};
