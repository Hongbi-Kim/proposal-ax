import { menuAccess } from "../viewer";
import { Chat, Gate, Pill, WhereBar } from "../components/flow";
import { PageHeader } from "../components/ui";
import { sortedAnnouncements, fitRank, DECISIONS } from "@/lib/demo/flow";

export default async function Discover() {
  const { viewer, menu, access } = await menuAccess("discover");
  if (access.state !== "use") return <Gate title={menu.label} who={viewer.name} access={access} />;
  const list = sortedAnnouncements();
  const top = list.slice(0, 4);
  return (
    <div className="max-w-6xl">
      <PageHeader title="① 공고 탐색·추천" desc="수집 에이전트(기존 구축본)가 모은 공고를 전부 보여 주고, Fit이 높은 공고를 위로 올립니다. 잘라내지 않습니다." />
      <WhereBar where={menu.where} who={viewer.name} note={access.note} />

      <section className="panel p-4 mb-4 space-y-2 bg-stone-50">
        <Chat from={viewer.name} side="right">이번 주 공고 추천해 줘</Chat>
        <Chat from="Claude · 공고 추천 Skill">
          수집된 공고 {list.length}건을 모두 정렬했습니다. 상위 {top.length}건을 추천합니다: {top.map((a) => a.id).join(", ")}.
          <div className="muted mt-1 text-[12px]">채택확률은 Fit 요소별 충족도(정성)로만 표시합니다. 가중치·확률 산정 규칙은 팀 논의 예정입니다.</div>
        </Chat>
      </section>

      <section className="grid gap-3 md:grid-cols-2 mb-4">
        {top.map((a) => (
          <div key={a.id} className="panel p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5"><Pill>추천</Pill><span className="muted text-[12px]">{a.id} · {a.type} · {a.source}</span></div>
                <div className="mt-1 font-semibold">{a.title}</div>
                <div className="muted text-[12px]">{a.org} · 마감 {a.deadline} · {a.budget}</div>
              </div>
            </div>
            <p className="mt-2 text-[13px]">{a.summary}</p>
            <table className="grid mt-2">
              <tbody>
                {a.fit.map((f) => <tr key={f.factor}><td className="w-20">{f.factor}</td><td className="w-20"><Pill>{f.level}</Pill></td><td className="muted text-[12px]">{f.basis}</td></tr>)}
              </tbody>
            </table>
            <div className="mt-2 flex items-center justify-between text-[12px]">
              <span className="muted">준비 부담 {a.prepLoad} · 필수 서류 {a.requiredDocs}종</span>
              <a className="text-[var(--accent)]" href={a.link}>공고 원문</a>
            </div>
          </div>
        ))}
      </section>

      <section className="panel p-4">
        <h2 className="text-[15px] font-semibold mb-2">전체 공고 {list.length}건 (Fit 순)</h2>
        <table className="grid">
          <thead><tr><th>순위</th><th>공고</th><th>유형</th><th>마감</th><th>예산</th><th>Fit</th><th>1차 검토</th></tr></thead>
          <tbody>
            {list.map((a, i) => {
              const d = DECISIONS.find((x) => x.id === a.id);
              return (
                <tr key={a.id}>
                  <td>{i + 1}</td>
                  <td><div className="font-medium">{a.title}</div><div className="muted text-[11px]">{a.id} · {a.org} · {a.source}</div></td>
                  <td>{a.type}</td><td>{a.deadline}</td><td className="whitespace-nowrap">{a.budget}</td>
                  <td><div className="flex flex-wrap gap-0.5">{a.fit.map((f) => <span key={f.factor} title={`${f.factor}: ${f.level}`} className={`h-2.5 w-2.5 rounded-sm ${f.level === "충족" ? "bg-emerald-500" : f.level === "미충족" ? "bg-red-400" : "bg-amber-400"}`} />)}</div><div className="muted text-[11px]">{fitRank(a)}/10</div></td>
                  <td>{d ? <Pill>{d.first.pick ? "추림" : "제외"}</Pill> : <span className="muted text-[12px]">-</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
