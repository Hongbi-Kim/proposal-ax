import { menuAccess } from "./viewer";
import { Chat, Pill, WhereBar } from "./components/flow";
import { ACCESS, DEMO_TODAY, MENU, REQUESTS, MATERIALS, CONFLICTS, EXCEPTIONS, type PersonaName } from "@/lib/demo/flow";

const STEPS = [
  { k: "①", label: "탐색·추천", state: "완료" },
  { k: "②", label: "참여 판단", state: "완료 · Go" },
  { k: "③", label: "공동 자료 리스트", state: "진행" },
  { k: "④", label: "요청·승인", state: "진행" },
  { k: "⑤", label: "원본 취합", state: "진행" },
  { k: "F5", label: "초안", state: "v1" },
  { k: "F6", label: "대조·승인", state: "예외 3건" },
  { k: "F7", label: "회고", state: "제출 후" },
];

type Todo = { text: string; href: string; where: string };

function todos(name: PersonaName): { greet: string; ask: string; items: Todo[] } {
  if (name === "서하늘") {
    const waiting = REQUESTS.filter((r) => r.status === "회신 대기").length;
    return {
      greet: "오늘 할 일 3가지입니다.", ask: "오늘 할 일 알려 줘",
      items: [
        { text: `회신 대기 요청 ${waiting}건 — 문가람(커리큘럼·이력서), 오은재(4대보험)`, href: "/requests", where: "슬랙·이메일" },
        { text: "차별화 전략 절 작성(사람 작성 칸)", href: "/draft", where: "Claude 채팅" },
        { text: "요구사항 2개 미대응 보완 — 안전관리 계획, 결과 공유회", href: "/verify", where: "Claude 채팅" },
      ],
    };
  }
  if (name === "권도윤") {
    return {
      greet: "결정이 필요한 것만 모았습니다.", ask: "내가 결정할 것만 보여 줘",
      items: [
        { text: "참여 판단 대기 2건 — A-04 대학 역량강화(2차년도), A-06 연구기관 T 자문", href: "/decide", where: "슬랙·이메일" },
        { text: `A-01 출처 대조 예외 ${EXCEPTIONS.length}건 검토 → 최종 승인`, href: "/verify", where: "Claude 채팅" },
      ],
    };
  }
  const mine = REQUESTS.filter((r) => r.to === name && r.status !== "승인·업로드 완료");
  const conf = CONFLICTS.filter((c) => c.owner === name && c.result === "담당자 확인");
  const local = MATERIALS.filter((m) => m.owner === name && m.status === "로컬 PC에만 있음").length;
  return {
    greet: "받은 요청과 확인할 항목입니다.", ask: "나한테 온 요청 보여 줘",
    items: [
      ...mine.map((r) => ({ text: `[${r.channel}] ${r.item} — 기한 ${r.due.slice(5)}`, href: "/requests", where: r.channel })),
      ...conf.map((c) => ({ text: `값 확인: ${c.item}`, href: "/materials", where: "슬랙·이메일" })),
      { text: `내 PC에만 있는 자료 ${local}건 — 요청이 오면 Drive 원본 폴더에 업로드`, href: "/originals", where: "구글 드라이브" },
    ],
  };
}

export default async function Home() {
  const { viewer, menu } = await menuAccess("home");
  const name = viewer.name as PersonaName;
  const t = todos(name);
  const acc = ACCESS[name];
  const usable = MENU.filter((m) => m.key !== "home" && acc[m.key].state === "use");
  return (
    <div className="max-w-5xl">
      <h1 className="text-xl font-bold">{viewer.name}님의 할 일</h1>
      <p className="muted text-[13px] mt-1">{viewer.role} · {viewer.duty} · 시연 기준일 {DEMO_TODAY}</p>
      <div className="mt-4"><WhereBar where={menu.where} who={viewer.name} note="채팅 한 줄로 오늘 할 일을 묻습니다" /></div>

      <section className="panel p-4 mb-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold">A-01 단국대 C-앵커 리빙랩 · 진행 단계</h2>
          <span className="muted text-[12px]">입찰일 2026-11-02 (D-14)</span>
        </div>
        <ol className="mt-3 grid grid-cols-4 gap-2 md:grid-cols-8">
          {STEPS.map((s) => (
            <li key={s.k} className={`rounded border px-2 py-1.5 text-[12px] ${s.state.startsWith("완료") ? "border-emerald-200 bg-emerald-50" : s.state === "진행" ? "border-sky-200 bg-sky-50" : "border-[var(--line)] bg-white"}`}>
              <div className="font-semibold">{s.k} {s.label}</div>
              <div className="muted text-[11px]">{s.state}</div>
            </li>
          ))}
        </ol>
      </section>

      <section className="panel p-4 mb-4 space-y-2 bg-stone-50">
        <div className="muted text-[11px] mb-1">Claude 채팅에서는 이렇게 보입니다</div>
        <Chat from={viewer.name} side="right">{t.ask}</Chat>
        <Chat from="Claude">
          <div>{t.greet}</div>
          <ol className="mt-1 list-decimal pl-5 space-y-0.5">
            {t.items.map((i) => <li key={i.text}>{i.text}</li>)}
          </ol>
        </Chat>
      </section>

      <section className="panel p-4 mb-4">
        <h2 className="text-[15px] font-semibold mb-2">할 일 바로가기</h2>
        <table className="grid">
          <thead><tr><th>할 일</th><th>실제로 하는 곳</th><th></th></tr></thead>
          <tbody>
            {t.items.map((i) => (
              <tr key={i.text}><td>{i.text}</td><td><Pill tone="blue">{i.where}</Pill></td><td><a className="text-[var(--accent)]" href={i.href}>열기 →</a></td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel p-4">
        <h2 className="text-[15px] font-semibold mb-2">{viewer.name}님이 쓰는 단계</h2>
        <div className="flex flex-wrap gap-1.5">
          {usable.map((m) => {
            const a = acc[m.key];
            return <a key={m.key} href={m.href} className="btn">{m.label}{a.state === "use" && a.note ? <span className="muted text-[11px]">· {a.note}</span> : null}</a>;
          })}
        </div>
        <p className="muted mt-2 text-[12px]">나머지 단계는 왼쪽 메뉴에 회색으로 표시됩니다.</p>
      </section>
    </div>
  );
}
