import "./globals.css";
import type { ReactNode } from "react";
import { currentViewer } from "./viewer";
import { switchViewer } from "./viewer-actions";
import { ACCESS, MENU, PERSONAS, type PersonaName } from "@/lib/demo/flow";
import { SideNav } from "./components/side-nav";

export const metadata = { title: "제안 업무 흐름 시연", description: "Claude × 구글챗/이메일 × 구글 드라이브 제안 업무 흐름(역할별 mock 시연)" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const viewer = await currentViewer();
  const access = ACCESS[viewer.name as PersonaName];
  const groups = [...new Set(MENU.map((m) => m.group))];
  return (
    <html lang="ko">
      <body>
        <div className="flex min-h-screen">
          <aside className="sticky top-0 h-screen w-60 shrink-0 overflow-y-auto border-r border-[var(--line)] bg-white px-3 py-4 text-[13px]">
            <div className="px-1 text-[15px] font-bold">제안 업무 흐름</div>
            <div className="mb-4 px-1 text-[11px] text-stone-500">러닝메이트랩 · 역할별 시연</div>

            <form action={switchViewer} className="mb-5 rounded-lg bg-stone-50 p-2">
              <div className="mb-1.5 text-[11px] font-semibold text-stone-500">보는 사람</div>
              <div className="grid grid-cols-2 gap-1">
                {PERSONAS.map((p) => (
                  <button key={p.name} name="viewer" value={p.name}
                    className={`rounded border px-1.5 py-1 text-left leading-tight ${p.name === viewer.name ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--line)] bg-white hover:bg-stone-100"}`}>
                    <div className="text-[12px] font-semibold">{p.name}</div>
                    <div className={`text-[10px] ${p.name === viewer.name ? "text-blue-100" : "muted"}`}>{p.role}</div>
                  </button>
                ))}
              </div>
              <div className="mt-1.5 text-[11px] text-stone-500">{viewer.duty}</div>
            </form>

            <SideNav
              flows={[
                { href: "/flow", label: "프로젝트 플로우" },
                { href: "/flow/collect", label: "내 태스크 플로우" },
              ]}
              groups={groups.map((g) => ({
                title: g,
                items: MENU.filter((m) => m.group === g).map((m) => {
                  const a = access[m.key];
                  return a.state === "use"
                    ? { href: m.href, label: m.label, hint: a.note }
                    : { href: m.href, label: m.label, off: a.state, hint: a.reason };
                }),
              }))}
            />

            <p className="mt-6 border-t border-[var(--line)] pt-3 text-[11px] leading-relaxed text-stone-500">
              흐름을 보여 주는 시연 화면입니다. 실제 업무는 Claude 채팅(Skill)·구글챗·구글 드라이브에서 합니다.
              ① 공고 수집만 실제 수집 결과이고, 나머지는 대표 공고 A-01을 예로 든 가상 데이터입니다.
            </p>
          </aside>
          <main className="min-w-0 flex-1 px-8 py-7">{children}</main>
        </div>
      </body>
    </html>
  );
}
