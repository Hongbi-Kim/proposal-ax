import { menuAccess } from "../viewer";
import { Gate, Pill, WhereBar } from "../components/flow";
import { PageHeader } from "../components/ui";
import { DriveExplorer, type ExFolder } from "../components/drive-explorer";
import { DRIVE_FOLDERS, FILE_MATERIAL, MATERIALS, type PersonaName } from "@/lib/demo/flow";

export default async function Originals() {
  const { viewer, menu, access } = await menuAccess("originals");
  if (access.state !== "use") return <Gate title={menu.label} who={viewer.name} access={access} />;
  const me = viewer.name as PersonaName;
  const can = (owner: string) => owner === "공용" || owner === me || me === "서하늘" || me === "권도윤";

  // 파일 → 자료 리스트 행: 위치 칸이 그 파일로 끝나면 연결, 아니면 FILE_MATERIAL 표
  const materialOf = (folder: string, file: string) =>
    FILE_MATERIAL[file] ?? MATERIALS.find((m) => m.location && (m.location === `${folder}/${file}` || m.location.endsWith(`/${file}`)))?.id;
  // 잠긴 폴더의 파일 목록·안내는 브라우저로 보내지 않는다(폴더 이름과 권한자만)
  const folders: ExFolder[] = DRIVE_FOLDERS.map((f) => {
    const open = can(f.owner);
    return {
      path: f.path,
      members: f.members,
      grade: f.grade,
      canOpen: open,
      note: open ? f.note : undefined,
      files: open ? f.files.map((name) => ({ name, materialId: materialOf(f.path, name), virtual: f.virtual })) : [],
    };
  });
  const materials = MATERIALS.map(({ id, name, owner, sensitivity, status, usedFor, note }) => ({ id, name, owner, sensitivity, status, usedFor, note }));
  const offDrive = MATERIALS.filter((m) => m.status === "로컬 PC에만 있음" || m.status === "미보유(발급 필요)").length;

  return (
    <div className="max-w-6xl">
      <PageHeader title="⑤ 원본 폴더" desc="PC끼리 파일을 직접 보낼 수 없어서 모든 원본은 Drive를 거칩니다. 회사 공통 자료는 02_자료, 공고마다 받은 자료는 03_공고별/[공고번호]의 등급별 취합 폴더, 초안은 초안·최종본 폴더에 둡니다. T1·T2 폴더는 담당자·서하늘·대표만 열 수 있습니다." />
      <WhereBar where={menu.where} who={viewer.name} note={access.note} />
      <DriveExplorer folders={folders} materials={materials} offDrive={offDrive} me={me} />
      <p className="muted mt-3 text-[12px]">원본 문서는 외부 클라우드에 따로 올리지 않고 Drive 권한 폴더에만 둡니다. <Pill>T1</Pill> 신용·매출·인증 서류(AI는 원본을 읽지 않고 담당자가 적은 값만), <Pill>T2</Pill> 이력서(투입 후보만, 연락처·주소 제외). 왼쪽 위 사용자를 바꾸면 그 사람 권한으로 보입니다.</p>
    </div>
  );
}
