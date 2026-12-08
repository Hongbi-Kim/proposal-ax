import { menuAccess } from "../viewer";
import { Chat, Gate, Pill, WhereBar } from "../components/flow";
import { PageHeader } from "../components/ui";
import { Stepper } from "../components/stepper";
import { MATERIALS, type PersonaName } from "@/lib/demo/flow";
import { SKILL_C as N, NEEDS, THREADS, COLLECT_CHECK, DUE_RULE, REQUIREMENTS, SCHEDULE, DRAFT_WARN, INSTRUCTOR, SCHEDULE_POST, driveOf, assetIds, type Need, type Thread } from "@/lib/demo/skillc";

const STEPS = ["① 공고번호 → RFP 읽기", "② 요구사항 · 일정 · 외부 강사", "③ 자료 목록과 맞추기", "④ 요청 메시지 초안 → 확인", "⑤ 스페이스로 보내기 · 요청 기록"];
const isAsk = (n: Need) => n.how === "요청" || n.how === "재발급 요청";
const HOW_TONE: Record<string, "red" | "amber" | "blue" | "green" | "gray"> = { "요청": "amber", "재발급 요청": "red", "드라이브 재사용": "green", "담당자 미정": "amber", "확인 필요": "amber" };

/** 위치 칸: 드라이브(링크·root 아래 폴더)만. 로컬(담당자 PC)이면 경로 비공개 */
function Where({ n }: { n: Need }) {
  const drive = driveOf(n.list);
  const pcOnly = (n.list ?? []).some((id) => MATERIALS.find((m) => m.id === id)?.status === "로컬 PC에만 있음");
  return (
    <div className="text-[11px]">
      {drive.map((d) => <div key={d} className="text-[var(--accent)]">📁 {d}</div>)}
      {pcOnly ? <div className="text-stone-500">🔒 로컬(담당자 PC)</div> : null}
      {!drive.length && !pcOnly ? <span className="muted">{n.list ? "없음(발급 필요)" : "목록에 없음"}</span> : null}
    </div>
  );
}

/** 요청 기록 「필요 자료」 탭 앞 8열 + 회신 기한 — 채팅 확인 화면과 같은 순서 */
function NeedTable({ rows, showDue = true }: { rows: Need[]; showDue?: boolean }) {
  return (
    <table className="grid">
      <thead><tr><th>자료명(원문)</th><th>구분</th><th>받는 방법</th><th>조건(원문)</th><th>근거 위치</th><th>담당자</th><th>민감도</th><th>드라이브 위치</th>{showDue ? <th>회신 기한</th> : null}</tr></thead>
      <tbody>
        {rows.map((n) => (
          <tr key={n.item}>
            <td className="font-medium">{n.item}{n.list ? <div className="muted font-mono text-[10px]">{assetIds(n.list)}</div> : null}</td>
            <td className="text-[12px]">{n.kind}</td>
            <td>{HOW_TONE[n.how] ? <Pill tone={HOW_TONE[n.how]}>{n.how}</Pill> : <span className="text-[12px]">{n.how}</span>}{n.route === "외부 발급" ? <div className="text-[10px] text-red-700">외부 발급 · 먼저</div> : null}</td>
            <td className="text-[12px]">{n.cond}{n.note ? <div className="text-amber-800 text-[11px]">{n.note}</div> : null}</td>
            <td className="muted font-mono text-[11px]">{n.src}</td>
            <td className="whitespace-nowrap">{n.owner === "담당자 미정" ? <Pill tone="amber">? 담당자 미정</Pill> : n.owner}</td>
            <td><Pill>{n.sens}</Pill></td>
            <td><Where n={n} /></td>
            {showDue ? <td className="whitespace-nowrap text-[12px]">{n.due ? n.due.slice(5) : "-"}{n.lead !== undefined ? <div className="muted text-[10px]">소요 {n.lead}일</div> : null}</td> : null}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SpaceMsg({ t, reply }: { t: Thread; reply?: string }) {
  return (
    <div className="rounded border border-[var(--line)] bg-white p-3">
      <div className="muted mb-1 text-[11px]">💬 {N.space} › 📂 자료 요청 스레드</div>
      <pre className="whitespace-pre-wrap font-sans text-[12px]">{t.text}</pre>
      <div className="mt-2 text-[11px] text-stone-600">이 글에 답장으로 번호를 적어 주세요: {t.buttons.map((b, i) => <span key={b}>{i ? " / " : ""}<span className={reply === b ? "rounded bg-[var(--accent)] px-1 text-white" : ""}>{i + 1} {b}</span></span>)}</div>
    </div>
  );
}

export default async function Requests() {
  const { viewer, menu, access } = await menuAccess("requests");
  if (access.state !== "use") return <Gate title={menu.label} who={viewer.name} access={access} />;
  const me = viewer.name as PersonaName;

  // ── 자료를 받는 담당자 화면: 공고 스페이스의 내 스레드 ──
  if (me !== "서하늘") {
    const mine = THREADS.filter((t) => t.to === me);
    const state = COLLECT_CHECK.filter((c) => c.owner === me);
    return (
      <div className="max-w-5xl">
        <PageHeader title="④ 받은 자료 요청" desc="서하늘이 Claude(자료 요청 Skill)로 확인한 요청이 공고 채팅방의 📂 자료 요청 스레드에 @멘션으로 옵니다." points={["자료 1건 = 스레드 1개입니다.", "답은 그 글에 답장으로 번호를 적습니다.", "파일은 스페이스가 아니라 안내된 드라이브 폴더에 올립니다."]} />
        <WhereBar where={`구글챗 · ${N.space}`} who={viewer.name} note={access.note} />
        <div className="mb-2 flex justify-end gap-1"><Pill>chat-space MCP 연결</Pill></div>
        {mine.length ? (
          <section className="grid gap-3 md:grid-cols-2 mb-4">
            {mine.map((t) => <SpaceMsg key={t.item} t={t} reply={state.find((c) => c.item === t.item)?.reply?.split(" (")[0]} />)}
          </section>
        ) : <p className="muted text-[13px]">받은 요청이 없습니다.</p>}
        {state.length ? (
          <section className="panel p-4">
            <h2 className="text-[15px] font-semibold mb-2">내 요청 상태 (10-24 기준 · 요청 기록 시트)</h2>
            <table className="grid">
              <thead><tr><th>자료</th><th>기한</th><th>내 답</th><th>상태</th><th>폴더 확인</th></tr></thead>
              <tbody>{state.map((c) => <tr key={c.item}><td className="font-medium">{c.item}</td><td>{c.due}</td><td className="text-[12px]">{c.reply}</td><td><Pill>{c.state}</Pill></td><td className="muted text-[12px]">{c.file ?? "-"}</td></tr>)}</tbody>
            </table>
            <p className="muted mt-2 text-[12px]">답장 번호만 보내고 폴더에 파일이 없으면 &apos;받음&apos;이 되지 않습니다. T1·T2 자료는 등급별 취합 폴더(담당자·서하늘·대표만 열람)에만 올립니다.</p>
          </section>
        ) : null}
      </div>
    );
  }

  // ── 서하늘: Skill C 전체 흐름 ──
  const ask = NEEDS.filter(isAsk);
  const write = NEEDS.filter((n) => n.how === "서하늘 작성");
  const reuse = NEEDS.filter((n) => n.how === "드라이브 재사용");
  const check = NEEDS.filter((n) => n.how === "확인 필요" || n.how === "담당자 미정");
  const later = NEEDS.filter((n) => n.how === "계약 시");
  const s12 = (
    <section className="panel p-4 space-y-2 bg-stone-50">
      <Chat from="서하늘" side="right">A-01 자료 요청안 만들어 줘</Chat>
      <Chat from="Claude · 자료 요청 Skill">
        <div className="muted mb-1 text-[12px]">자료 요청은 대표 Go가 난 공고에서만 하므로 Go 여부는 따로 묻지 않습니다. 드라이브 root(프로젝트 지침의 링크) 아래에서만 찾습니다.</div>
        <div>공고 수집 시트 「첨부파일」 탭에서 이 공고의 링크 2개를 찾아 내려받았습니다:</div>
        <div className="my-1 flex flex-wrap gap-1">{N.files.map((f) => <span key={f} className="rounded border border-[var(--line)] bg-stone-50 px-1.5 py-0.5 text-[11px]">🔗 {f}</span>)}</div>
        {N.readStat}. RFP 요구사항 {REQUIREMENTS.length}개(해석 필요 {REQUIREMENTS.filter((r) => r.check).length}개) · 마감 역산 일정 · 외부 강사 판단(<b>{INSTRUCTOR.verdict}</b>)을 정리하고, 필요한 자료 {NEEDS.length}건을 뽑았습니다 — <b>요청 {ask.length}건</b> · 드라이브 재사용 {reuse.length}건 · 서하늘 작성 {write.length}건 · 담당자 미정·확인 필요 {check.length}건 · 계약 시 {later.length}건.
        <div className="muted mt-1 text-[12px]">원문에 근거가 있는 것만 적었고, 부수·원본·발급 기한은 원문 표현 그대로 옮겼습니다. 제출서류 목록은 제안요청서가 아니라 입찰공고문에 있어 둘 다 읽었습니다. 근거 위치는 [구역:문단]입니다.</div>
        <div className="muted mt-1 text-[12px]">나라장터 접속이 막힌 환경이면 &quot;시트의 링크를 눌러 파일을 첨부해 주세요&quot;로 바뀝니다(예비 경로).</div>
      </Chat>
    </section>
  );
  const s3 = (
    <section className="panel p-4">
      <h2 className="text-[15px] font-semibold">{N.notice.title} — RFP 요구사항 · 일정 · 외부 강사</h2>
      <div className="muted mt-0.5 text-[12px]">{N.notice.id} · {N.notice.org} · 입찰 마감 {N.notice.deadline} (D-{N.notice.dday}) · 회신 기한은 자료마다 계산: {DUE_RULE} · 외부 발급 서류는 오늘 바로 요청</div>
      <ul className="mt-2 space-y-0.5 text-[12px]">
        {N.notes.map((x) => <li key={x.text}>· {x.text} <span className="muted font-mono text-[11px]">({x.src})</span></li>)}
      </ul>

      <h3 className="mt-4 mb-1 text-[13px] font-semibold">RFP 요구사항 ({REQUIREMENTS.length}개) <span className="muted text-[12px] font-normal">— 요청 기록 「RFP 요구사항」 탭 · 초안 작성 Skill이 목차·배점에 씀</span></h3>
      <table className="grid">
        <thead><tr><th>구분</th><th>요건(원문 표현)</th><th>근거 위치</th><th>확인</th></tr></thead>
        <tbody>{REQUIREMENTS.map((r) => <tr key={r.text}><td className="whitespace-nowrap text-[12px]">{r.group}</td><td className="text-[12px]">{r.text}</td><td className="muted font-mono text-[11px]">{r.src}</td><td className="text-[12px]">{r.check ? <Pill tone="amber">해석 필요</Pill> : null} {r.check}</td></tr>)}</tbody>
      </table>

      <h3 className="mt-4 mb-1 text-[13px] font-semibold">마감 역산 일정 <span className="muted text-[12px] font-normal">— 요청 기록 「일정」 탭 · 확인 후 🗓 일정 스레드에 게시</span></h3>
      <div className="mb-2 rounded border border-amber-200 bg-amber-50 p-2 text-[12px] text-amber-900">{DRAFT_WARN}</div>
      <table className="grid">
        <thead><tr><th>구분</th><th>일정</th><th>날짜·시각</th><th>D-day</th><th>근거·계산</th></tr></thead>
        <tbody>{SCHEDULE.map((s) => <tr key={s.name}><td><Pill tone={s.group === "공고" ? "blue" : "gray"}>{s.group}</Pill></td><td className="text-[12px]">{s.name}</td><td className="whitespace-nowrap text-[12px]">{s.at}{s.warn ? <span className="ml-1 text-amber-700">(토→금)</span> : null}</td><td className="text-[12px]">{s.dday}</td><td className="muted text-[11px]">{s.basis}</td></tr>)}</tbody>
      </table>

      <h3 className="mt-4 mb-1 text-[13px] font-semibold">외부 강사 — <Pill tone="amber">{INSTRUCTOR.verdict}</Pill></h3>
      <ul className="space-y-0.5 text-[12px]">{INSTRUCTOR.reasons.map((r) => <li key={r}>· {r}</li>)}</ul>
      <ul className="mt-1 space-y-0.5 text-[12px] text-sky-900">{INSTRUCTOR.rules.map((r) => <li key={r}>· 공고 규정: {r}</li>)}</ul>
      <p className="muted mt-1 text-[11px]">확인 필요라 문가람님께 외부 강사 후보 이력서(T2)·강사료 단가(T1 취급) 요청을 아래 표에 넣었습니다. 필요 없으면 빼 주세요 — 결정은 서하늘님이 합니다.</p>

    </section>
  );
  const s3b = (
    <section className="panel p-4">
      <h2 className="text-[15px] font-semibold">자료 목록과 맞춘 결과 — 요청 {ask.length}건 · 재사용 {reuse.length}건 · 미정·확인 {check.length}건</h2>
      <h3 className="mt-3 mb-1 text-[13px] font-semibold">요청할 자료 ({ask.length}건) — 요청 기록 「필요 자료」 탭과 같은 열</h3>
      <NeedTable rows={ask} />

      <h3 className="mt-4 mb-1 text-[13px] font-semibold">드라이브 재사용 — 요청하지 않음 ({reuse.length}건)</h3>
      <ul className="space-y-0.5 text-[13px]">
        {reuse.map((n) => <li key={n.item}>· <b>{n.item}</b> <span className="muted font-mono text-[10px]">{assetIds(n.list)}</span> — <span className="text-[var(--accent)]">📁 {driveOf(n.list).join(", ")}</span> <span className="muted text-[11px]">({n.cond})</span></li>)}
      </ul>
      <p className="muted mt-1 text-[11px]">자료 목록(01_자료정리문서)의 위치가 드라이브면 재사용합니다. 발급 기한 조건은 파일을 열지 않고 목록의 발급일(ref_date)·유효기간(valid_until)으로 봅니다. 날짜가 비었거나 조건을 못 맞추면 재발급 요청입니다(통신대기업B).</p>

      <h3 className="mt-4 mb-1 text-[13px] font-semibold">담당자 미정 · 확인 필요 ({check.length}건)</h3>
      <ul className="space-y-0.5 text-[13px]">
        {check.map((n) => <li key={n.item}>· <b>{n.item}</b> — {n.note ?? n.cond} <span className="muted font-mono text-[11px]">({n.src})</span></li>)}
      </ul>

      <details className="mt-3">
        <summary className="cursor-pointer text-[13px] font-semibold">서하늘 작성 {write.length}건 · 계약 시 {later.length}건 (요청하지 않음)</summary>
        <div className="mt-2"><NeedTable rows={[...write, ...later]} showDue={false} /></div>
      </details>
      <details className="mt-2">
        <summary className="cursor-pointer text-[13px] font-semibold">맞춰 본 ③ 자료 목록 01_자료정리문서 ({MATERIALS.length}행 · 시연용)</summary>
        <table className="grid mt-2">
          <thead><tr><th>ID</th><th>자료명</th><th>담당자</th><th>등급</th><th>위치</th></tr></thead>
          <tbody>{MATERIALS.map((m) => <tr key={m.id}><td className="font-mono text-[11px]">{m.assetId}</td><td>{m.name}</td><td>{m.owner}</td><td><Pill>{m.sensitivity}</Pill></td><td className="text-[11px]">{m.status === "Drive 업로드됨" ? <span className="text-[var(--accent)]">📁 {m.location}</span> : m.status === "로컬 PC에만 있음" ? <span className="text-stone-500">🔒 로컬(담당자 PC)</span> : <span className="muted">{m.status}</span>}</td></tr>)}</tbody>
        </table>
      </details>

    </section>
  );
  const s3c = (
    <section className="panel p-4">
      <h3 className="mb-1 text-[13px] font-semibold">요청 메시지 초안 ({THREADS.length}건) <span className="muted text-[12px] font-normal">— 공고 스페이스 📂 자료 요청 스레드, 자료 1건 = 메시지 1개, 외부 발급 먼저 (서하늘 답 반영 최종본)</span></h3>
      <div className="grid gap-3 md:grid-cols-2">{THREADS.map((t) => <SpaceMsg key={t.item} t={t} />)}</div>
      <div className="mt-3 rounded border border-amber-200 bg-amber-50 p-3 text-[13px]">
        <b>Claude:</b> 이대로 보낼까요? 고칠 내용(담당자·기한·문구)이 있으면 말씀해 주세요. 이행(입찰)보증보험증권은 담당자를 정해 주세요. 업로드 폴더는 03_공고별/A-01 아래 취합_T1·T2·T3에서 찾았습니다. 오은재·문가람님이 아직 스페이스 멤버가 아닙니다 — 보낼 때 초대할까요?
      </div>
    </section>
  );
  const s4 = (
    <section className="panel p-4 space-y-3">
      <div className="space-y-2 rounded bg-stone-50 p-3">
        <Chat from="서하늘" side="right">보증보험증권은 오은재님한테 넣어 줘. 두 분 초대하고 보내.</Chat>
        <Chat from="Claude · 자료 요청 Skill">
          두 분을 스페이스 <b>{N.space}</b>에 초대하고, 🗓 일정 스레드에 역산 일정 1건, 📂 자료 요청 스레드에 {THREADS.length}건을 보냈습니다(외부 발급 {THREADS.filter((t) => t.external).length}건 먼저). 보증보험증권은 자료 목록에 없으니 목록에 한 줄 추가해 주세요 — 자료 목록은 Claude가 고치지 않습니다.
          <table className="grid mt-2">
            <thead><tr><th>자료</th><th>@담당자</th><th>결과</th></tr></thead>
            <tbody>{THREADS.map((t) => <tr key={t.item}><td className="text-[12px]">{t.item}</td><td>{t.to}</td><td><Pill tone="green">보냄</Pill></td></tr>)}</tbody>
          </table>
          <div className="muted mt-1 text-[11px]">chat-space 도구(find_bid_space → prepare_upload_folder → post_message)로 보냈고, 도구가 sent를 돌려준 건만 &quot;보냄&quot;입니다. 도구가 없거나 failed면 복사용 문안을 주고 &quot;📂 자료 요청 스레드에 붙여 넣어 주세요&quot;라고 안내합니다.</div>
        </Chat>
        <Chat from="Claude · 자료 요청 Skill">
          요청 기록을 <span className="font-mono text-[12px]">03_공고별/A-01/요청기록_A-01</span> 구글 시트로 만들었습니다(공고 하나에 시트 하나 — 다시 요청해도 이 시트에 행을 붙입니다).
        </Chat>
        <div className="rounded border border-[var(--line)] bg-white p-3">
          <div className="muted mb-1 text-[11px]">💬 {N.space} › 🗓 일정 스레드</div>
          <pre className="whitespace-pre-wrap font-sans text-[12px]">{SCHEDULE_POST}</pre>
        </div>
      </div>
      <a href="/requestlog" className="block rounded border border-emerald-200 bg-emerald-50 p-3 text-[13px] text-emerald-900 hover:bg-emerald-100">📊 만든 요청기록_A-01 시트(탭 5개)와 취합 확인·다시 알림은 <b>④-2 요청 기록·취합</b> 메뉴에서 봅니다 →</a>
    </section>
  );
  return (
    <div className="max-w-6xl">
      <PageHeader title="④ 자료 요청 (Skill C)" desc="공고번호만 말하면 Claude가 필요한 자료를 뽑아 담당자에게 보낼 요청안을 만듭니다." points={["공고 수집 시트에서 RFP·공고문 링크를 찾아 읽고, RFP 요구사항·마감 역산 일정·외부 강사 판단을 정리합니다.", "필요한 자료를 원문 위치와 함께 뽑고, 자료 목록(01_자료정리문서)에서 담당자·등급·위치를 찾습니다.", "서하늘이 확인하면 공고 구글챗 스페이스에 자료별로 @멘션해 보내고 요청기록 시트를 만듭니다(→ ④-2)."]} />
      <WhereBar where={menu.where} who={viewer.name} note={access.note} />

      <div className="mb-2 flex justify-end gap-1"><Pill>Skill v0.5</Pill><Pill>chat-space MCP 연결</Pill></div>
      <Stepper labels={STEPS} gates={[3]} slides={[s12, s3, s3b, s3c, s4]} />
    </div>
  );
}
