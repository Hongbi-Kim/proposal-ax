import { menuAccess } from "../viewer";
import { Chat, Gate, Pill, WhereBar } from "../components/flow";
import { PageHeader } from "../components/ui";
import { EXCEPTIONS, RECURRENCE, VERIFY_ROWS } from "@/lib/demo/flow";

const ok = (b: boolean, skip?: boolean) => (skip ? <span className="muted">–</span> : b ? <span className="text-emerald-700">✓</span> : <span className="text-amber-700">!</span>);
const DRIVE_LINK = "03_공고별/A-01/초안·최종본/A-01_제안서_초안_대표보고_1027.hwpx";

export default async function Verify() {
  const { viewer, menu, access } = await menuAccess("verify");
  if (access.state !== "use") return <Gate title={menu.label} who={viewer.name} access={access} />;
  const isCeo = viewer.name === "권도윤";
  const written = VERIFY_ROWS.filter((r) => !r.skip);
  const unsourced = written.filter((r) => !r.sourceOk).length;
  const skipped = VERIFY_ROWS.filter((r) => r.skip).length;

  const approval = (
    <section className="panel p-4 mb-4 space-y-2 bg-stone-50">
      <div className="muted text-[11px]">구글챗 · 공고 채팅방 [A-01] › ✅ 승인 스레드 · 서하늘 계정으로 post_message → @권도윤 <Pill>chat-space MCP 연결</Pill></div>
      <Chat from="서하늘 (구글챗 · Claude가 보냄)">
        <div className="font-semibold">✅ 초안 승인 요청 — @권도윤 대표님</div>
        <div className="mt-1">A-01 리빙랩 프로젝트 초안 v1 · <span className="font-mono text-[12px] text-[var(--accent)]">🔗 {DRIVE_LINK}</span></div>
        <div className="mt-1">출처 대조: 출처 없는 수치 <b>{unsourced}건</b>(통과). 전부 보실 필요 없이 아래 예외 {EXCEPTIONS.length}건만 봐 주세요.</div>
        <ol className="mt-1 list-decimal pl-5 text-[13px]">{EXCEPTIONS.map((e) => <li key={e.id}>{e.text} <span className="muted">(담당 {e.who})</span></li>)}</ol>
        <div className="mt-1 text-[12px]">📌 같은 유형 과거 이력: 1건 제출·0건 선정(2025-10, 3개사 중 2위). 그때 탈락 사유 R1 실적 구체성 → 이번엔 대상·기간·금액 기재 / R2 차별성 → 옵션마다 근거 자료 / R4 발주처 특성 → 아직 미반영(위 예외)</div>
        <div className="mt-1 text-[12px] text-stone-600">이 글에 답장으로 번호를 적어 주세요: 1 승인 / 2 반려</div>
      </Chat>
      {isCeo ? (
        <div className="flex flex-wrap items-center gap-1 pl-1">
          <button className="btn btn-primary">예외 확인 · 승인</button>
          <button className="btn">거절 (의견만 보내기)</button>
          <span className="muted text-[11px]">시연용 버튼 — 실제로는 답장에 번호(1 승인 · 2 반려)와 의견을 적고, Claude가 read_thread로 읽습니다. 반려하면 이유만 서하늘에게 전달되고, 수정은 서하늘이 합니다</span>
        </div>
      ) : null}
      <Chat from="권도윤 (답장)" side="right">1 — 예외 확인했어요. 신용평가랑 강사 프로필은 들어오는 대로 채우고, 공유회 계획은 Ⅴ에, 천안시 스마트도시 연계는 Ⅰ에 넣어 주세요. 승인합니다.</Chat>
      <Chat from="Claude">승인 스레드에서 대표님 답장(1 승인)을 읽었습니다(read_thread). 승인을 기록했습니다. 승인본을 드라이브에 올렸습니다: <span className="font-mono text-[12px]">03_공고별/A-01/초안·최종본/A-01_제안서_초안_승인.hwpx</span>. 서하늘님께 대표님 의견 3건을 전달했습니다.</Chat>
    </section>
  );

  return (
    <div className="max-w-5xl">
      <PageHeader title="⑦ 검수·승인" desc="초안의 수치를 드라이브 원본과 대조한 뒤, 대표는 예외만 보고 승인합니다(1~2일 → 수십 분)." points={["통과 기준: 출처 없는 수치 0건", "대표에게는 구글챗으로 승인 요청과 드라이브 링크를 보냅니다."]} />
      <WhereBar where={menu.where} who={viewer.name} note={access.note} />

      <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-4">
        <div className="panel p-3"><div className="muted text-[12px]">출처 없는 수치</div><div className="mt-1 text-2xl font-semibold text-emerald-700">{unsourced}건</div><div className="muted text-[11px]">통과 기준 충족</div></div>
        <div className="panel p-3"><div className="muted text-[12px]">대조한 수치·주장</div><div className="mt-1 text-2xl font-semibold">{written.length}건</div></div>
        <div className="panel p-3"><div className="muted text-[12px]">건너뛴 칸(자료 대기)</div><div className="mt-1 text-2xl font-semibold text-sky-700">{skipped}곳</div></div>
        <div className="panel p-3"><div className="muted text-[12px]">대표 검토 예외</div><div className="mt-1 text-2xl font-semibold text-amber-700">{EXCEPTIONS.length}건</div></div>
      </div>

      {isCeo ? approval : null}

      <section className="panel p-4 mb-4">
        <h2 className="text-[15px] font-semibold mb-2">출처 대조 리포트 — 초안 v1</h2>
        <table className="grid">
          <thead><tr><th>초안의 수치·주장</th><th>출처(드라이브 원본)</th><th>출처 있음</th><th>값 일치</th><th>기준일 유효</th><th>판정</th></tr></thead>
          <tbody>{VERIFY_ROWS.map((r) => <tr key={r.claim} className={r.skip ? "bg-sky-50/50" : ""}><td>{r.claim}</td><td className="text-[12px]">{r.source}</td><td>{ok(r.sourceOk, r.skip)}</td><td>{ok(r.valueOk, r.skip)}</td><td>{ok(r.dateOk, r.skip)}</td><td><Pill>{r.result}</Pill></td></tr>)}</tbody>
        </table>
        <p className="muted mt-2 text-[12px]">[건너뜀] 칸은 쓴 수치가 아니라 자료를 기다리는 자리라 &apos;출처 없는 수치&apos;로 세지 않고 예외로 올립니다. [미확보](리빙랩 직접 실적)는 문장을 쓰지 않았으므로 대조 대상이 아닙니다.</p>
      </section>

      <section className="panel p-4 mb-4">
        <h2 className="text-[15px] font-semibold mb-1">탈락 사유 재발 검사 (⑧ 회고에서 주입)</h2>
        <p className="muted mb-2 text-[12px]">같은 유형(대학 + 교육 용역)의 과거 탈락 R-2025-03 태그 R1·R2·R4를 성과 시트에서 가져와 이번 초안을 검사합니다. R3(요구사항 누락)는 모든 공고 공통입니다. <a className="text-[var(--accent)]" href="/retro">⑧ 회고·환류 보기 →</a></p>
        <table className="grid">
          <thead><tr><th>탈락 사유</th><th>가져온 곳(⑧ 성과 시트)</th><th>검사</th><th>결과</th></tr></thead>
          <tbody>{RECURRENCE.map((r) => <tr key={r.tag}><td className="whitespace-nowrap"><span className="rounded border border-violet-200 bg-violet-50 px-1.5 py-0.5 text-[11px] text-violet-800">{r.tag} {r.name}</span></td><td className="font-mono text-[11px]">{r.from}</td><td className="text-[12px]">{r.check}</td><td className="text-[12px]"><Pill>{r.result.startsWith("통과") ? "통과" : "예외"}</Pill> {r.result.replace(/^(통과|예외) — /, "")}</td></tr>)}</tbody>
        </table>
      </section>

      {!isCeo ? (
        <>
          <h2 className="mb-2 text-[15px] font-semibold">대표 승인 (구글챗 공고 스페이스 ✅ 승인 스레드)</h2>
          {approval}
        </>
      ) : null}
    </div>
  );
}
