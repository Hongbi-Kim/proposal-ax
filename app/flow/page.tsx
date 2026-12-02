import { STAGES, WHERE } from "@/lib/demo/flows";
import { FlowTabs } from "../components/flow-tabs";
import { Legend } from "../components/flow-board";

const HANDOFF = ["공고 수집 시트", "추천 테이블", "공고 스페이스", "요청기록 시트", "HWPX 초안", "05_성과문서"];

export default function ProjectFlow() {
  return (
    <div className="max-w-[1400px]">
      <FlowTabs active="project" />
      <header className="mb-3">
        <div className="text-[12px] font-semibold text-[var(--accent)]">프로젝트 플로우 · 팀 커밋먼트</div>
        <h1 className="text-[22px] font-bold">공고 1건이 수집부터 결과 환류까지 가는 길 (S0~S8)</h1>
        <p className="muted mt-0.5 max-w-4xl text-[13px]">사내 Claude + Google Chat 스페이스(공고 1건 = 스페이스 1개) + Google Drive로 운영합니다. 사람은 고르고 승인하고, 찾고 옮기고 맞추는 일은 Skill·MCP가 합니다. <span className="rounded bg-yellow-100 px-1 ring-1 ring-yellow-300">노란 칸</span>이 김홍비 담당입니다.</p>
      </header>
      <Legend />

      <div className="mb-4 flex flex-wrap items-center gap-1.5 rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-[12px]">
        <span className="muted mr-1 font-semibold">넘겨주는 것</span>
        {HANDOFF.map((h, i) => <span key={h} className="flex items-center gap-1.5"><span className="rounded border border-violet-200 bg-violet-50 px-1.5 py-0.5 text-violet-800">▤ {h}</span>{i < HANDOFF.length - 1 ? <span className="text-stone-400">→</span> : null}</span>)}
        <span className="muted ml-1">→ 다음 공고의 추천·전략·초안에 다시 (S8 → S1·S5·S6)</span>
      </div>

      <div className="space-y-4">
        {STAGES.map((r, ri) => (
          <section key={r.row} className="rounded-xl border border-[var(--line)] bg-stone-50/60 p-3">
            <div className="mb-2 flex items-center gap-2 text-[13px]"><span className="inline-flex h-5 w-5 items-center justify-center rounded bg-stone-800 text-[11px] font-bold text-white">{ri + 1}</span><b>{r.row}</b></div>
            <div className="grid gap-3 md:grid-cols-3">
              {r.stages.map((s) => {
                const mine = s.who.some((w) => w.mine);
                return (
                  <article key={s.id} className={`flex flex-col rounded-lg border bg-white p-3 shadow-sm ${mine ? "border-yellow-300 ring-2 ring-yellow-200" : "border-[var(--line)]"}`}>
                    <div className="flex items-center gap-2"><span className="rounded bg-stone-800 px-1.5 text-[11px] font-bold text-white">{s.id}</span><b className="text-[15px]">{s.name}</b></div>
                    <p className="muted mt-1 text-[12px] leading-snug">{s.what}</p>
                    <div className="mt-2 space-y-1">
                      {s.who.map((w) => {
                        const inner = <><b>{w.name}</b><span className="muted"> · {w.tool}</span>{w.href ? <span className="text-[var(--accent)]"> {w.href.startsWith("http") ? "↗" : "→"}</span> : null}</>;
                        const cls = `block rounded border px-2 py-1 text-[12px] ${w.mine ? "border-yellow-300 bg-yellow-100" : "border-[var(--line)] bg-stone-50"}`;
                        return w.href ? <a key={w.name + w.tool} href={w.href} target={w.href.startsWith("http") ? "_blank" : undefined} rel="noopener" className={`${cls} hover:brightness-95`}>{inner}</a> : <div key={w.name + w.tool} className={cls}>{inner}</div>;
                      })}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">{s.where.map((w) => <span key={w} style={WHERE[w].style} className="inline-flex items-center gap-0.5 rounded border px-1 py-0.5 text-[10px]"><span aria-hidden>{WHERE[w].icon}</span>{WHERE[w].label}</span>)}</div>
                    {s.human ? <div className="mt-1.5 text-[11px]"><span className="text-amber-700">⏸</span> {s.human}</div> : null}
                    {s.demo ? <a href={s.demo} className="mt-auto pt-2 text-[11px] text-[var(--accent)] hover:underline">시연 화면 →</a> : null}
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      <p className="muted mt-3 text-[12px]">공고 추천(Skill A)의 자세한 흐름은 팀 흐름 사이트(fde-bid-flow.vercel.app)와 레포(HwangSlater/fde-bid-recommend)에 있습니다. 노란 카드를 누르면 김홍비 태스크 플로우로 갑니다.</p>
    </div>
  );
}
