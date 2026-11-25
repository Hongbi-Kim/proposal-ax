import { menuAccess } from "../viewer";
import { Chat, Gate, WhereBar } from "../components/flow";
import { PageHeader } from "../components/ui";
import { AI_COMPARE, DRAFT_PROMPT, DRAFT_SECTION } from "@/lib/demo/flow";

export default async function Draft() {
  const { viewer, menu, access } = await menuAccess("draft");
  if (access.state !== "use") return <Gate title={menu.label} who={viewer.name} access={access} />;
  return (
    <div className="max-w-5xl">
      <PageHeader title="F5 초안 작성" desc="작성 Skill은 공동 리스트에 출처가 있는 항목만 인용합니다. 없는 실적은 [미확보]로 남기고, 차별화 전략은 사람이 씁니다." />
      <WhereBar where={menu.where} who={viewer.name} note="11/25 범위 이후 단계 — TO-BE v10 설계 기준" />

      <section className="panel p-4 mb-4 space-y-2 bg-stone-50">
        <Chat from="서하늘" side="right">{DRAFT_PROMPT}</Chat>
        <Chat from="Claude · 초안 작성 Skill">
          <div className="space-y-1">
            {DRAFT_SECTION.map((b, i) => {
              if (b.kind === "h") return <div key={i} className="mt-2 font-semibold">{b.text}</div>;
              if (b.kind === "missing") return <div key={i} className="rounded border border-amber-200 bg-amber-50 px-2 py-1 text-amber-900">{b.text}</div>;
              if (b.kind === "blank") return <div key={i} className="rounded border border-dashed border-stone-400 px-2 py-3 text-stone-500">{b.text}</div>;
              return <div key={i}>{b.text} <span className="ml-1 rounded bg-sky-50 px-1 text-[11px] text-sky-800">출처: {b.cite}</span></div>;
            })}
          </div>
          <div className="muted mt-2 text-[12px]">HWPX로 저장했습니다: Drive/…/산출물/초안_v1.hwpx (Kordoc) · 출처 표시는 제출본에서 빠집니다.</div>
        </Chat>
      </section>

      <section className="panel p-4">
        <h2 className="text-[15px] font-semibold mb-1">AI 초안과 비교</h2>
        <p className="muted text-[12px] mb-2">기존 방식(출처 없이 생성한 초안)과 같은 문장을 비교합니다. 자료: 05_작성참고/사업이해_AI초안.docx</p>
        <table className="grid">
          <thead><tr><th>기존 AI 초안</th><th>지금 초안</th><th>이유</th></tr></thead>
          <tbody>{AI_COMPARE.map((c) => <tr key={c.before}><td className="text-red-800 line-through decoration-red-300">{c.before}</td><td className="text-emerald-800">{c.after}</td><td className="text-[12px]">{c.why}</td></tr>)}</tbody>
        </table>
      </section>
    </div>
  );
}
