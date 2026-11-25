import { menuAccess } from "../viewer";
import { Chat, Gate, Pill, WhereBar } from "../components/flow";
import { PageHeader } from "../components/ui";
import { EXCEPTIONS, RECURRENCE, VERIFY_ROWS } from "@/lib/demo/flow";

const ok = (b: boolean) => (b ? <span className="text-emerald-700">✓</span> : <span className="text-amber-700">!</span>);

export default async function Verify() {
  const { viewer, menu, access } = await menuAccess("verify");
  if (access.state !== "use") return <Gate title={menu.label} who={viewer.name} access={access} />;
  const isCeo = viewer.name === "권도윤";
  const unsourced = VERIFY_ROWS.filter((r) => !r.sourceOk).length;
  return (
    <div className="max-w-5xl">
      <PageHeader title="F6 출처 대조·승인" desc="초안의 수치를 Drive 원본과 대조합니다. 통과 기준은 '출처 없는 수치 0건'입니다. 대표는 전수 검토 대신 예외만 봅니다." />
      <WhereBar where={menu.where} who={viewer.name} note={access.note} />

      <div className="mb-4 grid grid-cols-3 gap-2">
        <div className="panel p-3"><div className="muted text-[12px]">출처 없는 수치</div><div className="mt-1 text-2xl font-semibold text-emerald-700">{unsourced}건</div><div className="muted text-[11px]">통과 기준 충족</div></div>
        <div className="panel p-3"><div className="muted text-[12px]">대조한 수치</div><div className="mt-1 text-2xl font-semibold">{VERIFY_ROWS.length}건</div></div>
        <div className="panel p-3"><div className="muted text-[12px]">대표 검토 예외</div><div className="mt-1 text-2xl font-semibold text-amber-700">{EXCEPTIONS.length}건</div></div>
      </div>

      {isCeo ? (
        <section className="panel p-4 mb-4 space-y-2 bg-stone-50">
          <Chat from="Claude → 권도윤">
            A-01 초안 v1 대조 결과, 출처 없는 수치는 0건입니다. 확인이 필요한 예외 {EXCEPTIONS.length}건만 보내 드립니다.
            <ol className="mt-1 list-decimal pl-5">{EXCEPTIONS.map((e) => <li key={e.id}>{e.text} (담당 {e.who})</li>)}</ol>
          </Chat>
          <div className="flex gap-1 pl-1"><button className="btn btn-primary">예외 처리 후 승인</button><button className="btn">보완 요청</button><span className="muted self-center text-[11px]">시연용 버튼</span></div>
        </section>
      ) : null}

      <section className="panel p-4 mb-4">
        <h2 className="text-[15px] font-semibold mb-2">출처 대조 리포트</h2>
        <table className="grid">
          <thead><tr><th>초안의 수치·주장</th><th>출처</th><th>출처 있음</th><th>값 일치</th><th>기준일 유효</th><th>판정</th></tr></thead>
          <tbody>{VERIFY_ROWS.map((r) => <tr key={r.claim}><td>{r.claim}</td><td className="text-[12px]">{r.source}</td><td>{ok(r.sourceOk)}</td><td>{ok(r.valueOk)}</td><td>{ok(r.dateOk)}</td><td><Pill>{r.result}</Pill></td></tr>)}</tbody>
        </table>
      </section>

      <section className="panel p-4">
        <h2 className="text-[15px] font-semibold mb-2">탈락 사유 재발 검사 (F7 회고에서 주입)</h2>
        <table className="grid">
          <thead><tr><th>탈락 사유</th><th>검사</th><th>결과</th></tr></thead>
          <tbody>{RECURRENCE.map((r) => <tr key={r.tag}><td>{r.tag}</td><td className="text-[12px]">{r.check}</td><td><Pill>{r.result}</Pill></td></tr>)}</tbody>
        </table>
      </section>
    </div>
  );
}
