import "./globals.css";
import type { ReactNode } from "react";
import { currentViewer } from "./viewer";
import { switchViewer } from "./viewer-actions";
import { ACCESS, MENU, PERSONAS, type PersonaName } from "@/lib/demo/flow";

export const metadata = { title: "제안 업무 흐름 시연", description: "Claude × 구글챗/이메일 × 구글 드라이브 제안 업무 흐름(역할별 mock 시연)" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const viewer = await currentViewer();
  const access = ACCESS[viewer.name as PersonaName];
  const groups = [...new Set(MENU.map((m) => m.group))];
  return (
    <html lang="ko">
      <body>
        <div className="flex min-h-screen">
          <aside className="w-56 shrink-0 border-r border-[var(--line)] bg-white p-3 text-[13px]">
            <div className="font-bold text-[15px] mb-0.5">제안 업무 흐름</div>
            <div className="muted text-[11px] mb-3">러닝메이트랩 · 역할별 시연(mock)</div>

            <form action={switchViewer} className="mb-4">
              <div className="muted text-[11px] mb-1">사용자</div>
              <div className="grid grid-cols-2 gap-1">
                {PERSONAS.map((p) => (
                  <button key={p.name} name="viewer" value={p.name}
                    className={`rounded border px-1.5 py-1 text-left leading-tight ${p.name === viewer.name ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--line)] hover:bg-stone-50"}`}>
                    <div className="text-[12px] font-semibold">{p.name}</div>
                    <div className={`text-[10px] ${p.name === viewer.name ? "text-blue-100" : "muted"}`}>{p.role}</div>
                  </button>
                ))}
              </div>
              <div className="muted mt-1.5 text-[11px]">{viewer.duty}</div>
            </form>

            <div className="mb-3 flex flex-col gap-0.5 border-b border-[var(--line)] pb-3">
              <div className="muted px-2 text-[10px] font-semibold uppercase tracking-wide">플로우</div>
              <a href="/flow" className="rounded px-2 py-1.5 font-semibold hover:bg-stone-100">프로젝트 플로우</a>
              <a href="/flow/collect" className="rounded px-2 py-1.5 hover:bg-stone-100"><span className="rounded-sm bg-yellow-200 px-1 -mx-1 ring-1 ring-yellow-300">내 태스크 플로우</span></a>
              <div className="muted mt-2 px-2 text-[10px] font-semibold uppercase tracking-wide">시연 화면 (역할별)</div>
            </div>

            <nav className="flex flex-col gap-0.5">
              {groups.map((g) => (
                <div key={g || "top"} className="mb-1">
                  {g ? <div className="muted mt-2 mb-0.5 px-2 text-[10px] font-semibold uppercase tracking-wide">{g}</div> : null}
                  {MENU.filter((m) => m.group === g).map((m) => {
                    const a = access[m.key];
                    const off = a.state !== "use";
                    return (
                      <a key={m.key} href={m.href} title={off ? a.reason : a.note ?? ""}
                        className={`flex items-center justify-between rounded px-2 py-1.5 ${off ? "text-stone-300 hover:bg-stone-50" : "hover:bg-stone-100"}`}>
                        <span className={m.mine ? "rounded-sm bg-yellow-200 px-1 -mx-1 text-stone-900 ring-1 ring-yellow-300" : ""} title={m.mine ? `🖍 김홍비 담당: ${m.mine}` : undefined}>{m.label}</span>
                        {off ? <span aria-label={a.state === "locked" ? "접근 불가" : "담당 아님"} className="text-[10px]">{a.state === "locked" ? "🔒" : "–"}</span> : null}
                      </a>
                    );
                  })}
                </div>
              ))}
            </nav>

            <div className="mt-4 space-y-1 border-t border-[var(--line)] pt-3 text-[11px] muted">
              <div><span aria-hidden className="inline-block h-3 w-4 rounded-sm bg-yellow-200 align-middle ring-1 ring-yellow-300" /> 김홍비 담당 Skill·MCP가 들어가는 화면</div>
              <div>회색 – 담당 업무 아님</div>
              <div>회색 🔒 접근 권한 없음</div>
            </div>
            <div className="mt-3 rounded border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-900">
              흐름을 보여 주는 시연 화면입니다. 실제 업무는 이 사이트가 아니라 Claude 채팅(Skill)·구글챗·구글 드라이브에서 합니다. ① 공고 수집은 실제 나라장터 수집 결과이고, 나머지 화면은 대표 공고 A-01을 예로 든 가상 데이터입니다.
            </div>
          </aside>
          <main className="flex-1 min-w-0 p-6">{children}</main>
        </div>
      </body>
    </html>
  );
}
