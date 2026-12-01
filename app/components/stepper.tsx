"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";

/** 단계별 화면을 화살표로 넘겨 본다. 위쪽 단계 표시줄도 클릭 가능. 키보드 ←/→ 지원. */
export function Stepper({ labels, gates = [], slides }: { labels: string[]; gates?: number[]; slides: ReactNode[] }) {
  const [i, setI] = useState(0);
  const last = slides.length - 1;
  const go = useCallback((n: number) => {
    setI(Math.max(0, Math.min(last, n)));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [last]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === "ArrowRight") go(i + 1);
      if (e.key === "ArrowLeft") go(i - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [i, go]);

  const nav = (
    <div className="flex items-center gap-2">
      <button className="btn" onClick={() => go(i - 1)} disabled={i === 0} aria-label="이전 단계">← 이전</button>
      <span className="muted min-w-[3.5rem] text-center text-[12px]">{i + 1} / {slides.length}</span>
      <button className="btn btn-primary" onClick={() => go(i + 1)} disabled={i === last} aria-label="다음 단계">다음 →</button>
    </div>
  );

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-1.5 text-[12px]" role="tablist">
        {labels.map((label, n) => (
          <button key={label} role="tab" aria-selected={n === i} onClick={() => go(n)}
            className={`rounded border px-2 py-1 ${n === i ? "border-[var(--accent)] bg-[var(--accent)] text-white" : n < i ? "border-[var(--line)] bg-stone-50 text-stone-500" : "border-[var(--line)] bg-white hover:bg-stone-50"}`}>
            {label}{gates.includes(n) ? " ⏸" : ""}
          </button>
        ))}
      </div>
      <div className="mb-3 flex items-center justify-between">
        <span className="muted text-[11px]">⏸ = 사람이 확인해야 다음 단계로 · 키보드 ←/→ 로도 넘길 수 있습니다</span>
        {nav}
      </div>
      <div role="tabpanel">{slides[i]}</div>
      <div className="mt-4 flex justify-end">{nav}</div>
    </div>
  );
}
