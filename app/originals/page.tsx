import { menuAccess } from "../viewer";
import { Gate, Pill, WhereBar } from "../components/flow";
import { PageHeader } from "../components/ui";
import { DRIVE_FOLDERS, type PersonaName } from "@/lib/demo/flow";

export default async function Originals() {
  const { viewer, menu, access } = await menuAccess("originals");
  if (access.state !== "use") return <Gate title={menu.label} who={viewer.name} access={access} />;
  const me = viewer.name as PersonaName;
  const can = (owner: string) => owner === "공용" || owner === me || me === "서하늘" || me === "권도윤";
  return (
    <div className="max-w-5xl">
      <PageHeader title="⑤ 원본 폴더" desc="PC끼리 파일을 직접 보낼 수 없어서 모든 원본은 Drive를 거칩니다. 담당자별 원본 폴더는 담당자·서하늘·대표만 열 수 있습니다." />
      <WhereBar where={menu.where} who={viewer.name} note={access.note} />
      <section className="space-y-3">
        {DRIVE_FOLDERS.map((f) => {
          const open = can(f.owner);
          return (
            <div key={f.path} className={`panel p-4 ${open ? "" : "opacity-60"}`}>
              <div className="flex items-center justify-between">
                <div className="font-mono text-[13px]">📁 {f.path}</div>
                <span className="muted text-[12px]">권한: {f.members}</span>
              </div>
              {open ? (
                <ul className="mt-2 grid gap-1 md:grid-cols-2">{f.files.map((x) => <li key={x} className="rounded border border-[var(--line)] px-2 py-1 text-[12px]">📄 {x}</li>)}</ul>
              ) : (
                <div className="mt-2 text-[12px] text-stone-500">🔒 {me}님은 이 폴더를 열 수 없습니다. 폴더가 있다는 것과 권한자만 보입니다.</div>
              )}
            </div>
          );
        })}
      </section>
      <p className="muted mt-3 text-[12px]">원본 문서는 외부 클라우드에 따로 올리지 않고 Drive 권한 폴더에만 둡니다. <Pill>T1</Pill> 매출·신용·인증 서류, <Pill>T2</Pill> 이력서.</p>
    </div>
  );
}
