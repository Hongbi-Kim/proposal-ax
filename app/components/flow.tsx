import type { ReactNode } from "react";
import type { MenuState } from "@/lib/demo/flow";

const TONE: Record<string, string> = {
  green: "bg-emerald-50 text-emerald-800 border-emerald-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  red: "bg-red-50 text-red-800 border-red-200",
  blue: "bg-sky-50 text-sky-800 border-sky-200",
  gray: "bg-stone-100 text-stone-600 border-stone-300",
  violet: "bg-violet-50 text-violet-800 border-violet-200",
};
const AUTO: Record<string, [string, string?]> = {
  충족: ["green", "✓"], 부분: ["amber", "◐"], 미충족: ["red", "✕"], "확인 필요": ["amber", "?"],
  Go: ["green", "✓"], "No-go": ["red", "✕"], 대기: ["gray", "…"], 추림: ["blue", "▸"], 제외: ["gray", "–"],
  T1: ["red", "🔒"], T2: ["violet", "🔒"], T3: ["blue"], T4: ["gray"], 일반: ["gray"],
  "Drive 업로드됨": ["green", "✓"], "로컬 PC에만 있음": ["amber", "⌂"], "미보유(발급 필요)": ["red", "!"], "제안 사용 금지": ["gray", "⛔"],
  "승인·업로드 완료": ["green", "✓"], "회신 대기": ["amber", "…"], "발급 진행 중": ["blue", "↻"], "요청 예정": ["gray", "○"],
  "자동 판정": ["green", "✓"], "충돌 아님": ["blue", "="], "담당자 확인": ["amber", "→"],
  통과: ["green", "✓"], 예외: ["amber", "!"], 추천: ["blue", "★"],
  신규: ["blue", "●"], 변경: ["amber", "↻"], 마감: ["gray", "■"], 받음: ["green", "✓"], 아직: ["amber", "…"],
  "실제 운영 중": ["green", "●"], "Skill 초안": ["amber", "◐"], "MCP 연결 예정": ["gray", "○"], "시연 mock": ["gray", "◇"],
};

/** 상태는 색만으로 표현하지 않는다: 아이콘 + 글자 */
export function Pill({ children, tone }: { children: string; tone?: keyof typeof TONE }) {
  const key = Object.keys(AUTO).find((k) => children === k || children.startsWith(k + " "));
  const [t, icon] = tone ? [tone] : key ? AUTO[key] : ["gray"];
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded border px-1.5 py-0.5 text-[11px] ${TONE[t]}`}>
      {icon ? <span aria-hidden>{icon}</span> : null}{children}
    </span>
  );
}

/** 이 화면이 실제로는 어디에서 일어나는지 — "→"로 이어진 경로를 단계로 나눠 보여 준다 */
export function WhereBar({ where, note, who }: { where: string; note?: string; who: string }) {
  const steps = where.split(/\s*→\s*/).filter(Boolean);
  return (
    <dl className="mb-5 grid max-w-5xl grid-cols-[auto_1fr] items-start gap-x-4 gap-y-2 rounded-lg border border-[var(--line)] bg-white px-4 py-3 text-[12.5px]">
      <dt className="pt-0.5 font-semibold text-stone-500">실제로 하는 곳</dt>
      <dd className="flex flex-wrap items-center gap-1.5">
        {steps.map((s, i) => (
          <span key={i} className="inline-flex items-center gap-1.5">
            {i > 0 ? <span aria-hidden className="text-stone-400">→</span> : null}
            <span className="rounded-md bg-stone-100 px-2 py-0.5 text-stone-800">{s}</span>
          </span>
        ))}
      </dd>
      <dt className="font-semibold text-stone-500">{who}의 역할</dt>
      <dd className="text-stone-700">{note ?? "—"}</dd>
    </dl>
  );
}

/** 접근 불가·담당 아님 화면 */
export function Gate({ title, who, access }: { title: string; who: string; access: Exclude<MenuState, { state: "use" }> }) {
  return (
    <div className="max-w-xl">
      <h1 className="text-xl font-bold text-stone-400">{title}</h1>
      <div className="panel mt-4 p-5">
        <div className="text-[15px] font-semibold">{access.state === "locked" ? "🔒 접근할 수 없는 메뉴입니다" : "– 담당 업무가 아닌 메뉴입니다"}</div>
        <p className="muted mt-2 text-[13px]">{who}: {access.reason}</p>
        <p className="muted mt-3 text-[12px]">왼쪽 메뉴에서 「담당 아님」·「권한 없음」이 붙은 항목은 이 역할에서 쓰지 않는 단계입니다. 위에서 사용자를 바꾸면 다른 역할의 화면을 볼 수 있습니다.</p>
      </div>
    </div>
  );
}

export function Chat({ from, children, side = "left" }: { from: string; children: ReactNode; side?: "left" | "right" }) {
  return (
    <div className={`flex ${side === "right" ? "justify-end" : ""}`}>
      <div className={`max-w-[80%] rounded-xl px-3 py-2 text-[13px] ${side === "right" ? "bg-stone-800 text-white" : "bg-white border border-[var(--line)]"}`}>
        <div className={`mb-1 text-[11px] ${side === "right" ? "text-stone-300" : "muted"}`}>{from}</div>
        {children}
      </div>
    </div>
  );
}
