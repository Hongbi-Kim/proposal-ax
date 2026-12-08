import { menuAccess } from "../viewer";
import { Gate, Pill, WhereBar } from "../components/flow";
import { PageHeader } from "../components/ui";
import { DriveExplorer, type ExFolder } from "../components/drive-explorer";
import { DRIVE_FOLDERS, FILE_MATERIAL, MATERIALS, type PersonaName } from "@/lib/demo/flow";
import { REQUIREMENTS, SCHEDULE, NEEDS } from "@/lib/demo/skillc";
import type { ExFile } from "../components/drive-explorer";

export default async function Originals() {
  const { viewer, menu, access } = await menuAccess("originals");
  if (access.state !== "use") return <Gate title={menu.label} who={viewer.name} access={access} />;
  const me = viewer.name as PersonaName;
  const can = (owner: string) => owner === "공용" || owner === me || me === "서하늘" || me === "권도윤";

  // 파일 → 자료 목록 행: 위치 칸이 그 파일로 끝나면 연결, 아니면 FILE_MATERIAL 표
  const materialOf = (folder: string, file: string) =>
    FILE_MATERIAL[file] ?? MATERIALS.find((m) => m.location && (m.location === `${folder}/${file}` || m.location.endsWith(`/${file}`)))?.id;
  // 시트 탭 미리보기 — 요청기록_A-01 · 01_자료정리문서 · 05_성과문서
  const SHEETS: Record<string, ExFile["sheet"]> = {
    "요약": { rows: [["항목", "값"], ["공고", "A-01 시민체감형 리빙랩 프로젝트 운영"], ["제출 마감", "2026-11-02 (월) 11:00"], ["필요 자료", `${NEEDS.length}건`], ["요청 대상", `${NEEDS.filter((n) => n.how === "요청" || n.how === "재발급 요청").length}건`]], href: "/requestlog", hrefLabel: "④-2 요청 기록·취합에서 보기 →" },
    "RFP 요구사항": { rows: [["구분", "요건(원문 표현)", "근거"], ...REQUIREMENTS.map((r) => [r.group, r.text + (r.check ? ` — ⚠ ${r.check}` : ""), r.src])], href: "/requestlog", hrefLabel: "④-2 요청 기록·취합에서 보기 →" },
    "일정": { rows: [["구분", "일정", "날짜", "D-day"], ...SCHEDULE.map((s) => [s.group, s.name, s.at, s.dday])], href: "/requestlog", hrefLabel: "④-2 요청 기록·취합에서 보기 →" },
    "필요 자료": { rows: [["자료명(원문)", "받는 방법", "담당자", "민감도", "회신 기한"], ...NEEDS.slice(0, 10).map((n) => [n.item, n.how, String(n.owner), n.sens, n.due?.slice(5) ?? "-"])], href: "/requestlog", hrefLabel: "④-2 요청 기록·취합에서 보기 →" },
    "요청 기록": { rows: [["일시", "담당자", "종류", "방식", "결과"], ["10-19 14:05", "오은재", "첫 요청", "구글챗 자동", "보냄"], ["10-19 14:05", "문가람", "첫 요청", "구글챗 자동", "보냄"], ["10-24 09:10", "서하늘", "다시 알림", "구글챗 자동", "보냄"]], href: "/requestlog", hrefLabel: "④-2 요청 기록·취합에서 보기 →" },
    "건별 결과": { href: "/retro", hrefLabel: "⑧ 회고·환류에서 보기 →" },
    "평가 의견": { href: "/retro", hrefLabel: "⑧ 회고·환류에서 보기 →" },
    "수정 로그": { href: "/retro", hrefLabel: "⑧ 회고·환류에서 보기 →" },
    "자료 목록": { href: "/materials", hrefLabel: "③ 자료 목록에서 보기 →" },
  };
  const sheetOf = (folder: string, name: string) => (folder.endsWith("(시트)") ? SHEETS[name] : undefined);
  // 잠긴 폴더의 파일 목록·안내는 브라우저로 보내지 않는다(폴더 이름과 권한자만)
  const folders: ExFolder[] = DRIVE_FOLDERS.map((f) => {
    const open = can(f.owner);
    return {
      path: f.path,
      members: f.members,
      grade: f.grade,
      canOpen: open,
      note: open ? f.note : undefined,
      files: open ? f.files.map((name) => ({ name, materialId: materialOf(f.path, name) || undefined, virtual: f.virtual, sheet: sheetOf(f.path, name) })) : [],
    };
  });
  const materials = MATERIALS.map(({ id, name, owner, sensitivity, status, usedFor, note }) => ({ id, name, owner, sensitivity, status, usedFor, note }));
  const offDrive = MATERIALS.filter((m) => m.status === "로컬 PC에만 있음" || m.status === "미보유(발급 필요)").length;

  return (
    <div className="max-w-6xl">
      <PageHeader title="⑤ 원본 폴더" desc="PC끼리 파일을 직접 보낼 수 없어서 모든 원본은 구글 드라이브를 거칩니다." points={["회사 공통 자료 → 02_자료", "공고마다 받은 자료 → 03_공고별/[공고번호]의 등급별 취합 폴더", "초안 → 초안·최종본 폴더", "T1·T2 폴더는 담당자·서하늘·대표만 열 수 있습니다."]} />
      <WhereBar where={menu.where} who={viewer.name} note={access.note} />
      <DriveExplorer folders={folders} materials={materials} offDrive={offDrive} me={me} />
      <p className="muted mt-3 text-[12px]">원본 문서는 외부 클라우드에 따로 올리지 않고 Drive 권한 폴더에만 둡니다. <Pill>T1</Pill> 신용·매출·인증 서류(AI는 원본을 읽지 않고 담당자가 적은 값만), <Pill>T2</Pill> 이력서(투입 후보만, 연락처·주소 제외). 왼쪽 위 사용자를 바꾸면 그 사람 권한으로 보입니다.</p>
    </div>
  );
}
