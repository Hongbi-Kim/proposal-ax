"use client";

import { useState } from "react";

export type SheetTab = { name: string; note?: string; rows: string[][] };

/** 구글 시트처럼 아래쪽 탭을 눌러 넘겨 보는 미리보기. rows[0] = 제목 행 */
export function SheetTabs({ title, tabs, initial = 0, highlightCol }: { title: string; tabs: SheetTab[]; initial?: number; highlightCol?: string }) {
  const [i, setI] = useState(initial);
  const tab = tabs[i];
  const hi = highlightCol ? tab.rows[0]?.indexOf(highlightCol) ?? -1 : -1;
  return (
    <div className="rounded border border-[var(--line)] bg-white">
      <div className="flex items-center gap-2 border-b border-[var(--line)] bg-emerald-50 px-3 py-1.5 text-[12px]">
        <span className="font-semibold text-emerald-900">📊 {title}</span>
        <span className="muted text-[11px]">구글 시트 · 03_공고별/A-01</span>
      </div>
      {tab.note ? <div className="muted px-3 pt-2 text-[11px]">{tab.note}</div> : null}
      <div className="overflow-x-auto p-2">
        <table className="grid text-[11px]">
          <thead><tr><th className="w-8 text-center">#</th>{tab.rows[0].map((h, j) => <th key={h + j} className={j === hi ? "bg-amber-100" : ""}>{h}</th>)}</tr></thead>
          <tbody>
            {tab.rows.slice(1).map((r, k) => (
              <tr key={k}><td className="muted text-center">{k + 2}</td>{r.map((c, j) => <td key={j} className={j === hi ? "bg-amber-50 font-medium" : ""}>{c}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-0.5 border-t border-[var(--line)] bg-stone-50 px-2 py-1" role="tablist">
        {tabs.map((t, n) => (
          <button key={t.name} role="tab" aria-selected={n === i} onClick={() => setI(n)}
            className={`rounded-b px-2.5 py-1 text-[11px] ${n === i ? "bg-white font-semibold text-emerald-800 shadow-sm ring-1 ring-[var(--line)]" : "text-stone-600 hover:bg-white"}`}>
            {t.name}
          </button>
        ))}
      </div>
    </div>
  );
}
