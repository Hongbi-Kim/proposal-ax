import { menuAccess } from "../viewer";
import { Chat, Gate, Pill, WhereBar } from "../components/flow";
import { PageHeader } from "../components/ui";
import { ANNOUNCEMENTS, DECISIONS } from "@/lib/demo/flow";

export default async function Decide() {
  const { viewer, menu, access } = await menuAccess("decide");
  if (access.state !== "use") return <Gate title={menu.label} who={viewer.name} access={access} />;
  const isCeo = viewer.name === "권도윤";
  const rows = DECISIONS.map((d) => ({ d, a: ANNOUNCEMENTS.find((x) => x.id === d.id)! }));
  const waiting = rows.filter((r) => r.d.first.pick && !r.d.final);
  return (
    <div className="max-w-5xl">
      <PageHeader title="② 참여 판단" desc="참여 여부는 두 단계로 정합니다. AI는 요약·준비 부담·Fit 근거만 내고, 결정은 사람이 합니다." points={["1차: 서하늘이 추립니다.", "최종: 대표가 Go/No-go를 정합니다."]} />
      <WhereBar where={menu.where} who={viewer.name} note={access.note} />

      <section className="panel p-4 mb-4 space-y-2 bg-stone-50">
        {isCeo ? (
          <>
            <Chat from="Claude → 권도윤 (이메일)">
              서하늘님이 1차로 추린 공고 중 결정 대기 {waiting.length}건입니다.
              <ul className="mt-1 list-disc pl-5">{waiting.map((r) => <li key={r.a.id}>{r.a.id} {r.a.title} — {r.d.first.note}</li>)}</ul>
              답장으로 "Go" 또는 "No-go"와 메모를 보내 주시면 Drive 판단 기록에 남깁니다.
            </Chat>
            <Chat from="권도윤" side="right">A-06 Go. A-04는 학과별 맞춤 근거 확인 후 다시 보자.</Chat>
          </>
        ) : (
          <>
            <Chat from="서하늘" side="right">A-01, A-09, A-04, A-06 추리고 A-03은 제외. 대표님께 보내 줘.</Chat>
            <Chat from="Claude">1차 검토 결과를 Drive 판단 기록에 저장하고, 대표님께 이메일로 보냈습니다. 결정이 오면 이 기록에 반영합니다.</Chat>
          </>
        )}
      </section>

      <section className="panel p-4">
        <h2 className="text-[15px] font-semibold mb-2">판단 기록 (Drive/공용/참여 판단 기록)</h2>
        <table className="grid">
          <thead><tr><th>공고</th><th>1차 · 서하늘</th><th>최종 · 대표</th></tr></thead>
          <tbody>
            {rows.map(({ d, a }) => (
              <tr key={d.id}>
                <td className="w-72"><div className="font-medium">{a.title}</div><div className="muted text-[11px]">{a.id} · 마감 {a.deadline}</div></td>
                <td><Pill>{d.first.pick ? "추림" : "제외"}</Pill><div className="mt-1 text-[12px]">{d.first.note}</div><div className="muted text-[11px]">{d.first.at}</div></td>
                <td>
                  {d.final ? (<><Pill>{d.final.result}</Pill><div className="mt-1 text-[12px]">{d.final.note}</div><div className="muted text-[11px]">{d.final.at}</div></>)
                    : d.first.pick ? (isCeo ? <div className="flex gap-1"><button className="btn">Go</button><button className="btn">No-go</button></div> : <Pill>대기</Pill>)
                    : <span className="muted text-[12px]">-</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {isCeo ? <p className="muted mt-2 text-[12px]">버튼은 시연용입니다. 실제로는 이메일 답장이나 구글챗 답장으로 결정합니다.</p> : null}
      </section>
    </div>
  );
}
