"use client";

import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; off?: "locked" | "idle"; hint?: string };
export type NavGroup = { title: string; items: NavItem[] };

function isActive(path: string, href: string) {
  return href === "/flow" ? path === "/flow" : path === href || path.startsWith(href + "/");
}

function Item({ item, path }: { item: NavItem; path: string }) {
  const active = isActive(path, item.href);
  const base = "flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 transition-colors";
  const tone = active
    ? "bg-[var(--accent)]/10 font-semibold text-[var(--accent)]"
    : item.off
      ? "text-stone-400 hover:bg-stone-50"
      : "text-stone-700 hover:bg-stone-100";
  return (
    <a href={item.href} title={item.hint} aria-current={active ? "page" : undefined} className={`${base} ${tone}`}>
      <span className="truncate">{item.label}</span>
      {item.off ? (
        <span className="shrink-0 text-[10px] text-stone-400">{item.off === "locked" ? "🔒 권한 없음" : "담당 아님"}</span>
      ) : null}
    </a>
  );
}

export function SideNav({ flows, groups }: { flows: NavItem[]; groups: NavGroup[] }) {
  const path = usePathname() ?? "/";
  return (
    <nav className="flex flex-col gap-4">
      <div>
        <div className="mb-1 px-2.5 text-[11px] font-semibold text-stone-500">전체 흐름</div>
        <div className="flex flex-col gap-0.5">{flows.map((f) => <Item key={f.href} item={f} path={path} />)}</div>
      </div>
      {groups.map((g) => (
        <div key={g.title}>
          <div className="mb-1 px-2.5 text-[11px] font-semibold text-stone-500">{g.title}</div>
          <div className="flex flex-col gap-0.5">{g.items.map((m) => <Item key={m.href} item={m} path={path} />)}</div>
        </div>
      ))}
    </nav>
  );
}
