import { menuAccess } from "../viewer";
import { Chat, Gate, Pill, WhereBar } from "../components/flow";
import { PageHeader } from "../components/ui";
import { LOCAL_AGENTS, MATERIALS, type PersonaName } from "@/lib/demo/flow";

export default async function Agent() {
  const { viewer, menu, access } = await menuAccess("agent");
  if (access.state !== "use") return <Gate title={menu.label} who={viewer.name} access={access} />;
  const me = viewer.name as "서하늘" | "문가람" | "오은재";
  const a = LOCAL_AGENTS[me];
  const mine = MATERIALS.filter((m) => m.owner === (me as PersonaName) && m.status !== "미보유(발급 필요)");
  return (
    <div className="max-w-5xl">
      <PageHeader title="③ 로컬 에이전트" desc="자료가 각자 PC에 흩어져 있는 현실을 그대로 둡니다. 처음 한 번 읽을 폴더를 허용하면, 이후는 예약 주기마다 '자료 이름-담당자' 리스트를 갱신합니다." />
      <WhereBar where={menu.where} who={viewer.name} note={access.note} />

      <section className="panel p-4 mb-4 space-y-2 bg-stone-50">
        <div className="muted text-[11px]">처음 실행할 때 (1회)</div>
        <Chat from="로컬 에이전트">
          공동 자료 리스트를 만들기 위해 읽을 폴더를 골라 주세요. 고른 폴더만 읽고, 파일 내용은 리스트에 적지 않습니다(항목명·위치만).
          <div className="mt-2 flex flex-wrap gap-1">{a.folders.map((f) => <span key={f} className="rounded border border-[var(--line)] bg-stone-50 px-1.5 py-0.5 font-mono text-[11px]">✓ {f}</span>)}</div>
          <div className="mt-2 text-[12px]">갱신 주기: <b>{a.schedule}</b> · 싫으시면 에이전트 없이 리스트에 직접 올리셔도 됩니다.</div>
        </Chat>
        <Chat from={viewer.name} side="right">허용</Chat>
      </section>

      <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-4">
        <div className="panel p-3"><div className="muted text-[12px]">마지막 실행</div><div className="mt-1 font-semibold">{a.lastRun}</div></div>
        <div className="panel p-3"><div className="muted text-[12px]">찾은 파일</div><div className="mt-1 text-2xl font-semibold">{a.found}</div></div>
        <div className="panel p-3"><div className="muted text-[12px]">지난 실행 이후 새 파일</div><div className="mt-1 text-2xl font-semibold">{a.newSince}</div></div>
        <div className="panel p-3"><div className="muted text-[12px]">Drive 미업로드</div><div className="mt-1 text-2xl font-semibold">{a.pendingUpload}</div><div className="muted text-[11px]">요청이 오면 업로드</div></div>
      </div>

      <section className="panel p-4 mb-4">
        <h2 className="text-[15px] font-semibold mb-2">리스트에 올라간 내 항목</h2>
        <table className="grid">
          <thead><tr><th>자료 이름</th><th>민감도</th><th>상태</th><th>찾은 위치</th></tr></thead>
          <tbody>{mine.map((m) => <tr key={m.id}><td>{m.name}</td><td><Pill>{m.sensitivity}</Pill></td><td><Pill>{m.status}</Pill></td><td className="font-mono text-[11px]">{m.location}</td></tr>)}</tbody>
        </table>
      </section>

      <section className="panel p-4">
        <h2 className="text-[15px] font-semibold mb-2">에이전트가 하지 않는 것</h2>
        <ul className="list-disc pl-5 text-[13px] space-y-1">
          <li>허용하지 않은 폴더·디스크 전체를 읽지 않습니다.</li>
          <li>파일을 다른 PC로 보내지 않습니다. 원본은 담당자가 Drive 권한 폴더에 직접 올립니다(PC 간 전송 불가).</li>
          <li>파일 내용·금액·개인정보를 리스트에 적지 않습니다.</li>
        </ul>
        <p className="muted mt-2 text-[12px]">실행 환경(설치 방식·OS 권한)은 팀 확인 전입니다 [미확인].</p>
      </section>
    </div>
  );
}
