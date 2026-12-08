import { menuAccess } from "../viewer";
import { Chat, Gate, Pill, WhereBar } from "../components/flow";
import { PageHeader } from "../components/ui";
import { LOCAL_AGENTS, MATERIALS, DEDUP_LOG, type PersonaName } from "@/lib/demo/flow";

export default async function LocalClaude() {
  const { viewer, menu, access } = await menuAccess("agent");
  if (access.state !== "use") return <Gate title={menu.label} who={viewer.name} access={access} />;
  const me = viewer.name as "서하늘" | "문가람" | "오은재";
  const a = LOCAL_AGENTS[me];
  const mine = MATERIALS.filter((m) => m.owner === (me as PersonaName) && m.status !== "미보유(발급 필요)");
  const pcOnly = mine.filter((m) => m.status === "로컬 PC에만 있음").length;
  return (
    <div className="max-w-5xl">
      <PageHeader title="③-2 PC별 자료 갱신" desc="별도 프로그램이 아니라 각자 PC에서 쓰는 Claude가 자료 목록을 갱신합니다." points={["담당자가 미리 연동해 둔 폴더만 읽습니다.", "자료 목록에서 자기 담당 구역만 고칩니다.", "중복 제거는 루틴 마지막에 서하늘의 Claude가 합니다."]} />
      <WhereBar where={menu.where} who={viewer.name} note={access.note} />

      <section className="panel p-4 mb-4">
        <h2 className="text-[15px] font-semibold mb-2">사전 연동한 폴더 (담당자가 Claude에 미리 연결)</h2>
        <div className="flex flex-wrap gap-1">{a.folders.map((f) => <span key={f} className="rounded border border-[var(--line)] bg-stone-50 px-1.5 py-0.5 font-mono text-[11px]">📂 {f}</span>)}</div>
        <p className="muted mt-2 text-[12px]">연동하지 않은 폴더는 읽지 않습니다. 필요한 자료가 다른 폴더에 있으면 그때 연결합니다. 연동이 싫으면 자료 목록에 직접 적어도 됩니다.</p>
      </section>

      <section className="panel p-4 mb-4 space-y-2 bg-stone-50">
        <div className="muted text-[11px]">{me}님 PC의 Claude · 갱신 루틴 ({a.schedule}) — 주기 실행 방식(Cron 등)은 팀 계정 기능 확인 전 [미확인]</div>
        <Chat from={me} side="right">자료 목록 내 구역 갱신해 줘</Chat>
        <Chat from={`Claude (${me} PC)`}>
          연동된 폴더 {a.folders.length}곳에서 파일 {a.found}개를 확인했고, 지난 갱신 이후 새 파일은 {a.newSince}개입니다. 자료 목록의 <b>{me} 구역</b>만 고쳤습니다.
          <ul className="mt-1 list-disc pl-5 text-[12px]">
            <li>리스트에는 <b>자료 이름·담당자·민감도</b>만 적었습니다. 파일 내용·금액·개인정보는 적지 않습니다.</li>
            <li>위치 칸에는 <b>드라이브에 올라간 것만</b> 적었습니다. PC에만 있는 {pcOnly}건은 경로를 적지 않고 &apos;담당자 PC에만 있음&apos;으로 두었습니다.</li>
          </ul>
        </Chat>
        {me === "서하늘" ? (
          <>
            <div className="muted pt-2 text-[11px]">루틴 마지막 단계 — 서하늘 Claude만 실행</div>
            <Chat from="서하늘" side="right">전체 리스트 중복 정리해 줘</Chat>
            <Chat from="Claude (서하늘 PC)">
              구역별 갱신이 끝난 리스트를 검수했습니다. 같은 파일 통합 1건, 판본 묶음 1건, 출처 없는 항목 등록 보류 1건입니다. 자세한 기록은 ③ 자료 목록 아래에 있습니다.
              <div className="muted mt-1 text-[12px]">여러 사람이 동시에 고치지 않도록 각자는 자기 구역만, 전체 정리는 서하늘 Claude 한 곳에서만 합니다.</div>
            </Chat>
          </>
        ) : null}
      </section>

      <section className="panel p-4 mb-4">
        <h2 className="text-[15px] font-semibold mb-2">내 구역 ({mine.length}건)</h2>
        <table className="grid">
          <thead><tr><th>자료 이름</th><th>민감도</th><th>상태</th><th>리스트 위치 칸</th><th>내 PC 경로 <span className="muted font-normal">(나만 봄 · 리스트에 안 적음)</span></th></tr></thead>
          <tbody>
            {mine.map((m) => (
              <tr key={m.id}>
                <td>{m.name}</td><td><Pill>{m.sensitivity}</Pill></td><td><Pill>{m.status}</Pill></td>
                <td className="text-[11px]">{m.status === "Drive 업로드됨" ? <span className="text-[var(--accent)]">📁 {m.location}</span> : <span className="text-stone-500">🔒 비공개 — PC에만 있음</span>}</td>
                <td className="font-mono text-[11px] text-stone-500">{m.pcPath ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted mt-2 text-[12px]">PC에만 있는 자료는 자료 요청이 오면 담당자가 드라이브 원본 폴더에 직접 올립니다(PC 간 직접 전송 불가). 올리면 다음 갱신 때 위치 칸에 드라이브 경로가 들어갑니다.</p>
      </section>

      <section className="panel p-4">
        <h2 className="text-[15px] font-semibold mb-2">로컬 Claude가 하지 않는 것</h2>
        <ul className="list-disc pl-5 text-[13px] space-y-1">
          <li>연동하지 않은 폴더나 디스크 전체를 읽지 않습니다.</li>
          <li>다른 사람 구역을 고치지 않습니다(전체 중복 정리는 서하늘 Claude만).</li>
          <li>PC 경로·파일 내용·금액·개인정보를 공동 리스트에 적지 않습니다.</li>
          <li>파일을 다른 PC로 보내지 않습니다. 원본은 담당자가 Drive 권한 폴더에 직접 올립니다.</li>
        </ul>
        {me === "서하늘" ? <p className="muted mt-2 text-[12px]">최근 중복 정리: {DEDUP_LOG[0].at} — {DEDUP_LOG[0].detail}</p> : null}
      </section>
    </div>
  );
}
