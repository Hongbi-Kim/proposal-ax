"use client";

import { useState } from "react";
import { WHERE, PART, type TaskFlow } from "@/lib/demo/flows";

export function Legend() {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-[11px]">
      <span className="muted font-semibold">어디서</span>
      {Object.values(WHERE).map((w) => <span key={w.label} style={w.style} className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5"><span aria-hidden>{w.icon}</span>{w.label}</span>)}
      <span className="mx-1 h-4 w-px bg-[var(--line)]" />
      <span className="muted font-semibold">Claude가 쓰는 것</span>
      {Object.values(PART).map((p) => <span key={p.label} title={p.what} style={{ color: p.color, borderColor: p.color }} className="cursor-help rounded border bg-white px-1.5 py-0.5 font-semibold">{p.label}</span>)}
      <span className="mx-1 h-4 w-px bg-[var(--line)]" />
      <span className="muted"><b className="text-amber-700">⏸</b> 사람 확인에서 멈춤</span>
    </div>
  );
}

/** 태스크 플로우 — 왼쪽 단계 목록 + 묶음별 STEP 카드(참고: 팀 공고 추천 흐름 사이트) */
export function FlowBoard({ flow }: { flow: TaskFlow }) {
  const [sel, setSel] = useState<string | null>(null);
  let n = 0;
  const numbered = flow.groups.map((g) => ({ ...g, steps: g.steps.map((s) => ({ ...s, n: ++n })) }));
  const pick = (id: string) => {
    setSel(id);
    document.getElementById(`step-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  return (
    <div className="flex gap-4">
      <aside className="sticky top-4 hidden h-fit max-h-[calc(100vh-2rem)] w-52 shrink-0 overflow-auto rounded-lg border border-[var(--line)] bg-white p-2 text-[12px] lg:block">
        {numbered.map((g, gi) => (
          <div key={g.title} className="mb-2">
            <div className="flex items-center justify-between px-1 py-1 font-semibold"><span>{gi + 1}. {g.title}</span><span className="muted text-[10px]">{g.steps.length}</span></div>
            {g.steps.map((s) => (
              <button key={s.id} onClick={() => pick(s.id)} className={`flex w-full items-center gap-2 rounded px-1.5 py-1 text-left ${sel === s.id ? "bg-[var(--accent)] text-white" : "hover:bg-stone-50"}`}>
                <span className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] ${sel === s.id ? "bg-white text-[var(--accent)]" : "bg-stone-100"}`}>{s.n}</span>
                <span className="truncate">{s.title}</span>{s.gate ? <span className="ml-auto text-amber-600">⏸</span> : null}
              </button>
            ))}
          </div>
        ))}
      </aside>

      <div className="min-w-0 flex-1 space-y-4">
        {numbered.map((g, gi) => (
          <section key={g.title} className="rounded-xl border border-[var(--line)] bg-stone-50/60 p-3">
            <div className="mb-2 flex items-center gap-2 text-[13px]">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-stone-800 text-[11px] font-bold text-white">{gi + 1}</span>
              <b>{g.title}</b>{g.note ? <span className="muted text-[12px]">— {g.note}</span> : null}
            </div>
            <div className="flex flex-wrap items-stretch gap-y-3">
              {g.steps.map((s, si) => (
                <div key={s.id} className="flex items-stretch">
                  <article id={`step-${s.id}`} onClick={() => setSel(s.id)}
                    className={`w-60 scroll-mt-24 rounded-lg border bg-white p-2.5 shadow-sm transition ${sel === s.id ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/30" : "border-[var(--line)]"}`}>
                    <div className="flex items-center gap-1.5 text-[10px]">
                      <span className="muted font-semibold tracking-wide">STEP {s.n}</span>
                      {s.gate ? <span className="rounded border border-amber-300 bg-amber-50 px-1 text-amber-700">⏸ 확인</span> : null}
                      <span className="ml-auto flex gap-0.5">{[...new Set((s.parts ?? []).map((p) => p.k))].map((k) => <span key={k} style={{ color: PART[k].color, borderColor: PART[k].color }} className="rounded border px-1 font-semibold">{PART[k].label}</span>)}</span>
                    </div>
                    <div className="mt-1 text-[14px] font-semibold leading-snug">{s.title}</div>
                    <p className="muted mt-0.5 text-[12px] leading-snug">{s.desc}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1">{s.where.map((w) => <span key={w} style={WHERE[w].style} className="inline-flex items-center gap-0.5 rounded border px-1 py-0.5 text-[10px]"><span aria-hidden>{WHERE[w].icon}</span>{WHERE[w].label}</span>)}</div>
                    {s.parts?.length ? (
                      <ul className="mt-1.5 space-y-0.5 border-t border-[var(--line)] pt-1.5 text-[11px]">
                        {s.parts.map((p) => <li key={p.k + p.t}><span style={{ color: PART[p.k].color }} className="mr-1 font-semibold">{PART[p.k].label}</span>{p.t}</li>)}
                      </ul>
                    ) : null}
                    {s.demo ? <a href={s.demo} className="mt-1.5 inline-block text-[11px] text-[var(--accent)] hover:underline">시연 화면 →</a> : null}
                  </article>
                  {si < g.steps.length - 1 ? <span aria-hidden className="flex items-center px-1.5 text-stone-400">→</span> : null}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
