// ④-2 요청기록_A-01 시트 미리보기 데이터 — 자료 요청 Skill이 만드는 공고별 구글 시트(탭 5개)
import { SKILL_C as N, NEEDS, THREADS, COLLECT_CHECK, REQUIREMENTS, SCHEDULE, driveOf, assetIds, folderOf, type Need } from "./skillc";

import type { SheetTab } from "@/app/components/sheet-tabs";
export const isAsk = (n: Need) => n.how === "요청" || n.how === "재발급 요청";

/** 요청기록_A-01 시트 — sent: 10-19 보낸 직후 / checked: 10-24 취합 확인 뒤 */
export function requestSheet(stage: "sent" | "checked"): SheetTab[] {
  const key = (s: string) => s.replace(/\s/g, "").slice(0, 6);
  const checkOf = (n: Need) => (stage === "checked" && (isAsk(n) || n.how === "담당자 미정") ? COLLECT_CHECK.find((c) => c.item.replace(/\s/g, "").includes(key(n.item))) : undefined);
  const asked = (n: Need) => isAsk(n) || n.how === "담당자 미정";
  const statusOf = (n: Need) => (!asked(n) ? "해당 없음" : stage === "sent" ? "요청함" : checkOf(n)?.state ?? "아직");
  const items = NEEDS.map((n, i) => {
    const c = checkOf(n);
    return [String(i + 1), n.item, n.kind, n.how === "담당자 미정" ? "요청" : n.how, n.cond, n.src, n.owner === "담당자 미정" ? "오은재" : String(n.owner), n.sens,
      driveOf(n.list).join(", ") || "-", asked(n) ? folderOf(n.sens) : "-", asked(n) ? "10-19" : "-", n.due?.slice(5) ?? "-", statusOf(n),
      c?.state === "받음" ? c.file ?? "" : "", c ? "10-24" : "", [assetIds(n.list), c?.state === "확인 필요" ? c.file : ""].filter(Boolean).join(" · ")];
  });
  const count = (s: string) => items.filter((r) => r[12] === s).length;
  const log = [
    ...THREADS.map((t) => ["10-19 14:05", t.to, "첫 요청", t.item, "구글챗 자동", "보냄", "📂 자료 요청 스레드"]),
    ["10-19 14:06", "(전원)", "일정 게시", "마감 역산 일정", "구글챗 자동", "보냄", "🗓 일정 스레드"],
    ...(stage === "checked" ? [
      ["10-24 09:10", "서하늘", "다시 알림", "신용평가등급 확인서 — 기한 지남, 미회신 1건", "구글챗 자동", "보냄", "같은 스레드"],
      ["10-24 09:11", "문가람", "다시 알림", "하예린 이력서 — 취합_T2에 다시 올려 주세요", "구글챗 자동", "보냄", "같은 스레드"],
      ["10-24 09:11", "오은재", "다시 알림", "보증보험 — 견적서가 아니라 증권으로", "구글챗 자동", "보냄", "같은 스레드"],
    ] : []),
  ];
  return [
    { name: "요약", rows: [["항목", "값"], ["공고", `${N.notice.id} ${N.notice.title}`], ["입찰 마감", N.notice.deadline], ["읽은 문서", N.files.join(", ")], ["필요 자료(전체)", String(items.length)],
      ["요청 대상", String(items.filter((r) => r[9] !== "-").length)], ["드라이브 재사용", String(items.filter((r) => r[3] === "드라이브 재사용").length)],
      ["받음", String(count("받음"))], ["아직", String(count("요청함") + count("아직"))], ["확인 필요", String(count("확인 필요"))]], note: "건수는 수식 — 「필요 자료」를 고치면 저절로 바뀝니다" },
    { name: "RFP 요구사항", rows: [["구분", "요건(원문 표현)", "근거 위치", "확인"], ...REQUIREMENTS.map((r) => [r.group, r.text, r.src, r.check ?? ""])], note: "초안 작성 Skill이 목차·배점·분량을 맞출 때 읽습니다" },
    { name: "일정", rows: [["구분", "일정", "날짜·시각", "D-day", "근거·계산"], ...SCHEDULE.map((s) => [s.group, s.name, s.at, s.dday, s.basis])], note: "'결과 발표 예정'은 성과 환류 Skill이 참고합니다" },
    { name: "필요 자료", rows: [["No", "자료명(원문)", "구분", "받는 방법", "조건(원문)", "근거 위치", "담당자", "민감도", "드라이브 위치", "올릴 곳", "요청일", "회신 기한", "상태", "받은 파일", "확인일", "메모"], ...items],
      note: stage === "checked" ? "10-24 취합 확인 — Claude는 상태 · 받은 파일 · 확인일 칸만 고쳤습니다(노란 열)" : "앞 8열은 채팅 확인 화면 표와 같습니다. 구글챗 이메일은 이 탭에 넣지 않습니다" },
    { name: "요청 기록", rows: [["일시", "담당자", "종류", "요청 자료", "방식", "결과", "비고(스레드)"], ...log], note: "보낸 메시지 1건 = 1행, 지우지 않고 아래로만 붙입니다(메시지 전문·스레드 ID 열은 생략)" },
  ];
}

