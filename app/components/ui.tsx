import type { ReactNode } from "react";

const TONE: Record<string, string> = {
  확인됨: "bg-emerald-50 text-emerald-800 border-emerald-200",
  승인: "bg-emerald-50 text-emerald-800 border-emerald-200",
  일치: "bg-emerald-50 text-emerald-800 border-emerald-200",
  "단일 원본": "bg-emerald-50 text-emerald-800 border-emerald-200",
  "대응 확인": "bg-emerald-50 text-emerald-800 border-emerald-200",
  성공: "bg-emerald-50 text-emerald-800 border-emerald-200",
  준비됨: "bg-emerald-50 text-emerald-800 border-emerald-200",
  "자동 생성 완료": "bg-emerald-50 text-emerald-800 border-emerald-200",
  "표현 기준 차이": "bg-sky-50 text-sky-800 border-sky-200",
  안내: "bg-sky-50 text-sky-800 border-sky-200",
  "원본 간 충돌": "bg-red-50 text-red-800 border-red-200",
  차단: "bg-red-50 text-red-800 border-red-200",
  실패: "bg-red-50 text-red-800 border-red-200",
  미확보: "bg-red-50 text-red-800 border-red-200",
  "자료 미확보": "bg-amber-50 text-amber-800 border-amber-200",
  "근거 없음": "bg-amber-50 text-amber-800 border-amber-200",
  "해석 필요": "bg-amber-50 text-amber-800 border-amber-200",
  "비교 조건 확인": "bg-amber-50 text-amber-800 border-amber-200",
  경고: "bg-amber-50 text-amber-800 border-amber-200",
  "수동 확인 필요": "bg-amber-50 text-amber-800 border-amber-200",
  "사용자 편집 필요": "bg-amber-50 text-amber-800 border-amber-200",
  "외부 프로그램 수동 처리": "bg-stone-100 text-stone-700 border-stone-300",
};
const ICON: Record<string, string> = { 차단: "⛔", 경고: "⚠", 안내: "ℹ", "원본 간 충돌": "⇄", 확인됨: "✓", 승인: "✓" };

/** 상태는 색만으로 표현하지 않는다: 아이콘 + 글자 */
export function Badge({ children }: { children: string }) {
  const tone = TONE[children] ?? "bg-stone-50 text-stone-700 border-stone-200";
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded border px-1.5 py-0.5 text-[11px] ${tone}`}>{ICON[children] ? <span aria-hidden>{ICON[children]}</span> : null}{children}</span>;
}

export function Section({ title, desc, children, right }: { title: string; desc?: ReactNode; children: ReactNode; right?: ReactNode }) {
  return (
    <section className="panel p-4 mb-4">
      <div className="flex items-start justify-between gap-4 mb-3">
        <div>
          <h2 className="text-[15px] font-semibold">{title}</h2>
          {desc ? <p className="muted mt-1 text-[12px] leading-relaxed">{desc}</p> : null}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

/** 화면 제목 — desc는 한두 문장, 단계·규칙은 points로 나눠 적는다 */
export function PageHeader({ title, desc, points }: { title: string; desc?: ReactNode; points?: ReactNode[] }) {
  return (
    <header className="mb-5 max-w-3xl">
      <h1 className="text-[22px] font-bold tracking-tight">{title}</h1>
      {desc ? <p className="mt-1.5 text-[14px] leading-relaxed text-stone-600">{desc}</p> : null}
      {points?.length ? (
        <ul className="mt-2 space-y-1 text-[13px] leading-relaxed text-stone-600">
          {points.map((p, i) => (
            <li key={i} className="flex gap-2"><span aria-hidden className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-stone-400" /><span>{p}</span></li>
          ))}
        </ul>
      ) : null}
    </header>
  );
}

export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: string }) {
  return (
    <div className="panel p-3">
      <div className="muted text-[12px]">{label}</div>
      <div className="text-2xl font-semibold mt-1">{value}</div>
      {note ? <div className="muted text-[11px] mt-1">{note}</div> : null}
    </div>
  );
}

export function DocLink({ docId, blockId, children }: { docId: string; blockId?: string | null; children: ReactNode }) {
  return <a className="text-[var(--accent)] underline-offset-2 hover:underline" href={`/sources/${docId}${blockId ? `#${encodeURIComponent(blockId)}` : ""}`}>{children}</a>;
}
