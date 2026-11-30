import { menuAccess } from "../viewer";
import { Chat, Gate, Pill, WhereBar } from "../components/flow";
import { PageHeader } from "../components/ui";
import { MATERIALS, type PersonaName } from "@/lib/demo/flow";
import { SKILL_C as N, NEEDS, CHAT_MESSAGES, COLLECT_CHECK, driveOf, type Need } from "@/lib/demo/skillc";

const STEPS = ["① 공고번호 → 링크로 RFP 읽기", "② 필요 자료 뽑기", "③ 자료 리스트와 맞추기 → 확인", "④ 구글챗 요청 · 요청 기록", "⑤ 취합 확인"];
const isAsk = (n: Need) => ["업로드 요청", "발급 요청", "재발급 요청"].includes(n.how) && n.kind !== "계약 시";
const HOW_TONE: Record<string, "red" | "amber" | "blue" | "green" | "gray"> = { "발급 요청": "red", "재발급 요청": "red", "업로드 요청": "amber", "드라이브에 있음": "green" };
/** 리스트 위치 칸: 드라이브에 올라간 것만. 담당자 PC에만 있으면 경로는 비공개 */
function Where({ n }: { n: Need }) {
  const drive = driveOf(n.list);
  const pcOnly = (n.list ?? []).some((id) => MATERIALS.find((m) => m.id === id)?.status === "로컬 PC에만 있음");
  return (
    <div className="text-[11px]">
      {drive.map((d) => <div key={d} className="text-[var(--accent)]">📁 {d}</div>)}
      {pcOnly ? <div className="text-stone-500">🔒 비공개 — 담당자 PC에만 있음</div> : null}
      {!drive.length && !pcOnly ? <span className="muted">{n.list ? "없음(발급 필요)" : "리스트에 없음"}</span> : null}
      {n.note ? <div className="text-amber-800">{n.note}</div> : null}
    </div>
  );
}

function NeedTable({ rows, showOwner = true }: { rows: Need[]; showOwner?: boolean }) {
  return (
    <table className="grid">
      <thead><tr><th>자료명(원문)</th><th>구분</th><th>받는 방법</th><th>조건(원문)</th><th>근거 위치</th>{showOwner ? <th>담당자</th> : null}<th>민감도</th><th>드라이브 위치</th></tr></thead>
      <tbody>
        {rows.map((n) => (
          <tr key={n.item}>
            <td className="font-medium">{n.item}</td>
            <td className="text-[12px]">{n.kind}</td>
            <td>{HOW_TONE[n.how] ? <Pill tone={HOW_TONE[n.how]}>{n.how}</Pill> : <span className="text-[12px]">{n.how}</span>}</td>
            <td className="text-[12px]">{n.cond}</td>
            <td className="muted font-mono text-[11px]">{n.src}</td>
            {showOwner ? <td className="whitespace-nowrap">{n.owner === "담당자 미정" ? <Pill tone="amber">? 담당자 미정</Pill> : n.owner}</td> : null}
            <td><Pill>{n.sens}</Pill></td>
            <td><Where n={n} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function Requests() {
  const { viewer, menu, access } = await menuAccess("requests");
  if (access.state !== "use") return <Gate title={menu.label} who={viewer.name} access={access} />;
  const me = viewer.name as PersonaName;

  // ── 자료를 받는 담당자 화면 ──
  if (me !== "서하늘") {
    const msg = CHAT_MESSAGES.find((m) => m.to === me);
    // 내 담당 + 서하늘이 확인 단계에서 나에게 배정한 '담당자 미정' 항목(메시지에 들어 있음)
    const mine = NEEDS.filter((n) => isAsk(n) && (n.owner === me || (n.owner === "담당자 미정" && !!msg?.text.includes(n.item))));
    const state = COLLECT_CHECK.filter((c) => c.owner === me);
    return (
      <div className="max-w-5xl">
        <PageHeader title="④ 받은 자료 요청" desc="서하늘이 Claude(Skill C)로 만든 요청이 구글챗으로 옵니다. 파일은 채팅이 아니라 안내된 Drive 폴더에 올립니다." />
        <WhereBar where="구글챗 (서하늘 → 나)" who={viewer.name} note={access.note} />
        <section className="panel p-4 mb-4 space-y-2 bg-stone-50">
          <div className="muted text-[11px]">구글챗 · 서하늘 → {me} <Pill>MCP 연결 예정</Pill> (연결 전에는 서하늘이 Skill이 만든 문안을 붙여 넣어 보냅니다)</div>
          {msg ? <Chat from="서하늘 (구글챗)"><pre className="whitespace-pre-wrap font-sans">{msg.text}</pre></Chat> : <p className="muted text-[13px]">받은 요청이 없습니다.</p>}
          {msg ? <Chat from={me} side="right">확인했습니다. 발급 신청했고, 받는 대로 폴더에 올릴게요.</Chat> : null}
        </section>
        {mine.length ? (
          <section className="panel p-4">
            <h2 className="text-[15px] font-semibold mb-2">내가 올릴 자료 ({mine.length}건)</h2>
            <table className="grid">
              <thead><tr><th>자료</th><th>조건</th><th>민감도</th><th>폴더 확인(10-27)</th></tr></thead>
              <tbody>
                {mine.map((n) => {
                  const c = state.find((s) => n.item.startsWith(s.item.split("(")[0].trim()) || s.item.startsWith(n.item.split("(")[0].trim()));
                  return <tr key={n.item}><td className="font-medium">{n.item}</td><td className="text-[12px]">{n.cond}</td><td><Pill>{n.sens}</Pill></td><td>{c ? <Pill>{c.state}</Pill> : <span className="muted">-</span>}{c?.file ? <div className="muted text-[11px]">{c.file}</div> : null}</td></tr>;
                })}
              </tbody>
            </table>
            <p className="muted mt-2 text-[12px]">T1·T2 자료는 본인 원본 폴더(담당자·서하늘·대표만 열람)에만 올립니다. 올라왔는지는 서하늘이 Claude에 물으면 폴더를 보고 확인합니다.</p>
          </section>
        ) : null}
      </div>
    );
  }

  // ── 서하늘: Skill C 전체 흐름 ──
  const ask = NEEDS.filter(isAsk);
  const write = NEEDS.filter((n) => n.how.startsWith("작성"));
  const reuse = NEEDS.filter((n) => n.how === "드라이브에 있음");
  const check = NEEDS.filter((n) => n.how === "확인 필요" || n.owner === "담당자 미정");
  const later = NEEDS.filter((n) => n.kind === "계약 시");
  // 서하늘 본인 자료는 요청하지 않는다(직접 준비)
  const owners = [...new Set(ask.map((n) => n.owner).filter((o) => o !== "담당자 미정" && o !== "서하늘"))];
  const sent = ask.length; // 보증보험증권은 서하늘 답으로 오은재에게 배정
  return (
    <div className="max-w-6xl">
      <PageHeader title="④ 필요 자료 요청·취합 (Skill C)" desc="Go가 난 공고의 번호만 말하면, Claude가 공고 수집 시트에서 RFP·공고문 링크를 찾아 내려받아 읽고, 필요한 자료를 원문 위치와 함께 뽑아 공동 자료 리스트에서 담당자를 찾아 요청 문안을 만듭니다. 보낼지는 서하늘이 정합니다." />
      <WhereBar where={menu.where} who={viewer.name} note={access.note} />

      <div className="mb-4 flex flex-wrap items-center gap-1.5 text-[12px]">
        {STEPS.map((s, i) => <span key={s} className={`rounded border px-2 py-1 ${i === 2 ? "border-amber-300 bg-amber-50 font-semibold" : "border-[var(--line)] bg-white"}`}>{s}{i === 2 ? " ⏸" : ""}</span>)}
        <span className="muted ml-2">⏸ = 여기서 멈추고 확인받음</span>
        <span className="ml-auto flex gap-1"><Pill>Skill 초안</Pill><Pill>MCP 연결 예정</Pill></span>
      </div>

      {/* ①② */}
      <section className="panel p-4 mb-4 space-y-2 bg-stone-50">
        <Chat from="서하늘" side="right">A-01 자료 요청안 만들어 줘</Chat>
        <Chat from="Claude · 자료 요청 Skill">대표 Go가 난 공고인가요? (참여 판단 기록 형식이 정해지면 기록에서 바로 확인합니다)</Chat>
        <Chat from="서하늘" side="right">응, 10-17에 Go 났어</Chat>
        <Chat from="Claude · 자료 요청 Skill">
          <div>공고 수집 시트 「첨부파일」 탭에서 이 공고의 링크 2개를 찾아 내려받았습니다:</div>
          <div className="my-1 flex flex-wrap gap-1">{N.files.map((f) => <span key={f} className="rounded border border-[var(--line)] bg-stone-50 px-1.5 py-0.5 text-[11px]">🔗 {f}</span>)}</div>
          {N.readStat}. 필요한 자료 {NEEDS.length}건을 뽑았습니다 — <b>요청 {ask.length}건</b> · 드라이브에 있음 {reuse.length}건 · 서하늘 작성 {write.length}건 · 확인 필요 {check.length}건 · 계약 시 {later.length}건.
          <div className="muted mt-1 text-[12px]">원문에 근거가 있는 것만 적었고, 부수·원본·발급 기한은 원문 표현 그대로 옮겼습니다. 근거 위치는 [구역:문단]입니다.</div>
          <div className="muted mt-1 text-[12px]">나라장터 접속이 막힌 환경이면 &quot;시트의 링크를 눌러 파일을 첨부해 주세요&quot;로 바뀝니다(예비 경로).</div>
        </Chat>
      </section>

      {/* ③ 요청안 확인 화면 */}
      <section className="panel p-4 mb-4">
        <h2 className="text-[15px] font-semibold">{N.notice.title} — 자료 요청안</h2>
        <div className="muted mt-0.5 text-[12px]">{N.notice.id} · {N.notice.org} · 입찰 마감 {N.notice.deadline} (D-{N.notice.dday}) · 내부 자료 회신 기한 {N.notice.replyBy} · 대외 발급 서류는 오늘 바로 요청</div>
        <ul className="mt-2 space-y-0.5 text-[12px]">
          {N.notes.map((x) => <li key={x.text}>· {x.text} <span className="muted font-mono text-[11px]">({x.src})</span></li>)}
        </ul>

        <h3 className="mt-4 mb-1 text-[13px] font-semibold">요청할 자료 ({ask.length}건)</h3>
        <NeedTable rows={ask} />

        <h3 className="mt-4 mb-1 text-[13px] font-semibold">드라이브에 이미 있음 — 요청하지 않음 ({reuse.length}건)</h3>
        <ul className="space-y-0.5 text-[13px]">
          {reuse.map((n) => <li key={n.item}>· <b>{n.item}</b> — <span className="text-[var(--accent)]">📁 {driveOf(n.list).join(", ")}</span> <span className="muted font-mono text-[11px]">({n.src})</span></li>)}
        </ul>
        <p className="muted mt-1 text-[11px]">공동 자료 리스트의 위치 칸에는 드라이브에 올라간 것만 적습니다. 위치가 있으면 다시 요청하지 않고, 담당자 PC에만 있으면(경로 비공개) 업로드를 요청합니다. 발급 기한 조건이 있는 서류는 파일이 조건에 맞는지 보고, 확인이 안 되면 재발급을 요청합니다(예: 통신대기업B 실적증명서).</p>

        <h3 className="mt-4 mb-1 text-[13px] font-semibold">담당자 미정 · 확인 필요 ({check.length}건)</h3>
        <ul className="space-y-0.5 text-[13px]">
          {check.map((n) => <li key={n.item}>· <b>{n.item}</b> — {n.note ?? n.cond} <span className="muted font-mono text-[11px]">({n.src})</span></li>)}
        </ul>
        <p className="muted mt-1 text-[11px]">자료 리스트에 맞는 행이 없거나 후보가 둘 이상이면 담당자를 짐작하지 않습니다. 잘못 간 요청이 더 오래 걸리기 때문입니다.</p>

        <details className="mt-3">
          <summary className="cursor-pointer text-[13px] font-semibold">서하늘 작성 {write.length}건 · 계약 시 {later.length}건 (요청하지 않음)</summary>
          <div className="mt-2"><NeedTable rows={[...write, ...later]} showOwner={false} /></div>
        </details>
        <details className="mt-2">
          <summary className="cursor-pointer text-[13px] font-semibold">맞춰 본 ③ 공동 자료 리스트 ({MATERIALS.length}행 · 시연용)</summary>
          <table className="grid mt-2">
            <thead><tr><th>자료명</th><th>담당자</th><th>연락처</th><th>민감도</th><th>위치 (드라이브에 올라간 것만)</th></tr></thead>
            <tbody>{MATERIALS.map((m) => <tr key={m.id}><td>{m.name}</td><td>{m.owner}</td><td className="muted">구글챗</td><td><Pill>{m.sensitivity}</Pill></td><td className="text-[11px]">{m.status === "Drive 업로드됨" ? <span className="text-[var(--accent)]">📁 {m.location}</span> : m.status === "로컬 PC에만 있음" ? <span className="text-stone-500">🔒 비공개 — 담당자 PC에만 있음</span> : <span className="muted">{m.status}</span>}</td></tr>)}</tbody>
          </table>
        </details>

        <h3 className="mt-4 mb-1 text-[13px] font-semibold">담당자별 구글챗 요청 문안 ({owners.length}명) <span className="muted text-[12px] font-normal">— 아래 서하늘 답(보증보험증권 → 오은재)까지 반영한 최종본</span></h3>
        <div className="grid gap-3 md:grid-cols-2">
          {CHAT_MESSAGES.map((m) => (
            <div key={m.to} className="rounded border border-[var(--line)] bg-stone-50 p-3">
              <div className="muted mb-1 text-[11px]">구글챗 → {m.to}</div>
              <pre className="whitespace-pre-wrap font-sans text-[12px]">{m.text}</pre>
            </div>
          ))}
        </div>
        <div className="mt-3 rounded border border-amber-200 bg-amber-50 p-3 text-[13px]">
          <b>Claude:</b> 이대로 보낼까요? 고칠 내용(담당자·기한·문구)이 있으면 말씀해 주세요. 이행(입찰)보증보험증권은 담당자를 정해 주세요. 업로드 폴더 링크도 알려 주세요.
        </div>
      </section>

      {/* ④ 보내기 */}
      <section className="panel p-4 mb-4 space-y-2 bg-stone-50">
        <Chat from="서하늘" side="right">보증보험증권은 오은재님한테 같이 넣어 줘. 폴더는 제안/2026-A01_단국대_리빙랩/원본/ 아래 각자 폴더야. 보내.</Chat>
        <Chat from="Claude · 자료 요청 Skill">
          오은재님 요청에 「이행(입찰)보증보험증권 — 1부(5%), 피보험자 단국대 천안캠퍼스 산학협력단」을 6번으로 추가했습니다. 공동 자료 리스트에는 이 항목이 없으니, 리스트에 한 줄 추가해 주세요(드라이브 도구로는 시트 칸을 고칠 수 없습니다).
          <div className="mt-1">구글챗 도구가 아직 연결되지 않아 <b>직접 보내지 못했습니다.</b> 위 문안 2개를 구글챗에 그대로 붙여 넣어 주세요. <Pill>MCP 연결 예정</Pill></div>
          <div className="mt-1">요청 기록을 Drive에 만들었습니다: <span className="font-mono text-[12px]">요청기록_A-01_2026-10-19</span> (자료명·담당자·조건·근거·요청일·회신 기한·상태 {sent}행)</div>
        </Chat>
      </section>

      {/* ⑤ 취합 확인 */}
      <section className="panel p-4">
        <h2 className="text-[15px] font-semibold mb-2">⑤ 취합 확인 — 10-27(회신 기한 전날)</h2>
        <div className="space-y-2 bg-stone-50 rounded p-3 mb-3">
          <Chat from="서하늘" side="right">A-01 요청한 자료 다 올라왔어?</Chat>
          <Chat from="Claude · 자료 요청 Skill">
            요청 기록과 업로드 폴더를 맞춰 봤습니다(드라이브에 원래 있던 {reuse.length}건은 제외). 받음 {COLLECT_CHECK.filter((c) => c.state === "받음").length}건 · 아직 {COLLECT_CHECK.filter((c) => c.state === "아직").length}건 · 확인 필요 {COLLECT_CHECK.filter((c) => c.state === "확인 필요").length}건입니다. 회신 기한이 내일이라 &apos;아직&apos; 2건은 다시 알림 문안을 만들었습니다.
          </Chat>
        </div>
        <table className="grid">
          <thead><tr><th>자료</th><th>담당자</th><th>상태</th><th>폴더에 있는 파일</th></tr></thead>
          <tbody>{COLLECT_CHECK.map((c) => <tr key={c.item}><td>{c.item}</td><td>{c.owner}</td><td><Pill>{c.state}</Pill></td><td className="muted text-[12px]">{c.file ?? "-"}</td></tr>)}</tbody>
        </table>
        <div className="mt-3 rounded border border-[var(--line)] bg-stone-50 p-3">
          <div className="muted mb-1 text-[11px]">다시 알림 문안 → 문가람</div>
          <pre className="whitespace-pre-wrap font-sans text-[12px]">{`[자료 요청 · 다시 알림] 시민체감형 지역문제 탐사·AI 활용기획 리빙랩 프로젝트 운영
문가람님, 10-19에 요청드린 자료 중 아래가 아직 폴더에 없어 다시 말씀드립니다.
1. 강사 프로필 — 회신 기한 2026-10-28
올릴 곳: [제안/2026-A01_단국대_리빙랩/원본/문가람] 폴더 링크
어려운 사정이 있으면 답장으로 알려 주세요.`}</pre>
        </div>
        <p className="muted mt-2 text-[12px]">이 단계는 파일이 올라왔는지만 봅니다. 발급일이 6개월 이내인지 같은 내용 확인은 사람이 합니다(예: 실적증명서 발급일 표기 없음 → 확인 필요).</p>
      </section>
    </div>
  );
}
