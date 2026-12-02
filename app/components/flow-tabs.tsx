import { TASKS } from "@/lib/demo/flows";

/** 플로우 화면 위쪽 탭 — 프로젝트 플로우 + 김홍비 태스크 플로우 4개(형광펜) */
export function FlowTabs({ active }: { active: string }) {
  const tabs = [{ key: "project", tab: "프로젝트 플로우", href: "/flow", mine: false }, ...TASKS.map((t) => ({ key: t.key, tab: t.tab, href: `/flow/${t.key}`, mine: true }))];
  return (
    <nav className="mb-4 flex flex-wrap items-center gap-1.5">
      {tabs.map((t, i) => (
        <span key={t.key} className="flex items-center gap-1.5">
          {i === 1 ? <span className="muted ml-2 text-[11px]">내 태스크</span> : null}
          <a href={t.href} className={`rounded-md border px-3 py-1.5 text-[13px] ${t.key === active ? "border-stone-800 bg-stone-800 text-white" : t.mine ? "border-yellow-300 bg-yellow-100 hover:bg-yellow-200" : "border-[var(--line)] bg-white hover:bg-stone-50"}`}>{t.tab}</a>
        </span>
      ))}
    </nav>
  );
}
