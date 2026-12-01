"use client";

import { useState, type ReactNode } from "react";

/** 화면 위쪽 탭 — 같은 메뉴 안에서 내용 나누기 */
export function Tabs({ labels, panels, initial = 0 }: { labels: string[]; panels: ReactNode[]; initial?: number }) {
  const [i, setI] = useState(initial);
  return (
    <div>
      <div className="mb-3 flex gap-1 border-b border-[var(--line)]" role="tablist">
        {labels.map((l, n) => (
          <button key={l} role="tab" aria-selected={n === i} onClick={() => setI(n)}
            className={`-mb-px rounded-t border px-3 py-1.5 text-[13px] ${n === i ? "border-[var(--line)] border-b-white bg-white font-semibold" : "border-transparent text-stone-500 hover:text-stone-800"}`}>
            {l}
          </button>
        ))}
      </div>
      <div role="tabpanel">{panels[i]}</div>
    </div>
  );
}
