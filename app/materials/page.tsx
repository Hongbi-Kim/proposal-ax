import { menuAccess } from "../viewer";
import { Gate, Pill, WhereBar } from "../components/flow";
import { PageHeader } from "../components/ui";
import { MATERIALS, CONFLICTS, DEDUP_LOG, canSeeDetail, type PersonaName } from "@/lib/demo/flow";

/** 위치 칸 → 폴더 경로(⑤ 원본 폴더 탐색기로 연결) */
const folderOf = (loc: string) => (loc.endsWith("/") ? loc.slice(0, -1) : loc.split("/").slice(0, -1).join("/"));

export default async function Materials() {
  const { viewer, menu, access } = await menuAccess("materials");
  if (access.state !== "use") return <Gate title={menu.label} who={viewer.name} access={access} />;
  const me = viewer.name as PersonaName;
  const supplier = me === "문가람" || me === "오은재";
  const rows = supplier ? [...MATERIALS].sort((a, b) => Number(b.owner === me) - Number(a.owner === me)) : MATERIALS;
  const conflicts = supplier ? CONFLICTS.filter((c) => c.owner === me) : CONFLICTS;
  const count = (s: string) => MATERIALS.filter((m) => m.status === s).length;
  return (
    <div className="max-w-6xl">
      <PageHeader title="③ 자료 목록 (01_자료정리문서)" desc="팀 자료 원장입니다. Claude는 읽기만 합니다." points={["목록에는 항목명·담당자·쓰는 곳·위치만 적습니다. 상세 내용과 원본은 드라이브 권한 폴더에만 둡니다.", "위치 칸에는 드라이브에 올라간 것만 적습니다. 담당자 PC에만 있는 자료는 경로를 적지 않습니다(비공개).", "출처 없는 항목은 등록하지 않습니다."]} />
      <WhereBar where={menu.where} who={viewer.name} note={access.note} />

      <p className="muted mb-2 text-[12px]">등급(팀 기준): <b>T1</b> 제한(신용·재무·인감·완납) · <b>T2</b> 개인정보(이력서·재직·4대보험) · <b>T3</b> 사내(실적증명·인증 사본·커리큘럼·지난 제안서) · <b>T4</b> 공개(회사소개서·공고문). ID는 구글챗 요청 메시지에 쓰는 자료 목록 ID입니다.</p>
      <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-4">
        {["Drive 업로드됨", "로컬 PC에만 있음", "미보유(발급 필요)", "제안 사용 금지"].map((s) => (
          <div key={s} className="panel p-3"><Pill>{s}</Pill><div className="mt-1 text-2xl font-semibold">{count(s)}</div></div>
        ))}
      </div>

      <section className="panel p-4 mb-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-[15px] font-semibold">자료 {MATERIALS.length}건</h2>
          <span className="muted text-[12px]">{supplier ? `${me}님 담당 항목을 위에 표시합니다` : "각자 PC의 로컬 Claude가 자기 구역을 갱신하고, 서하늘 Claude가 루틴 마지막에 중복을 정리합니다"}</span>
        </div>
        <table className="grid">
          <thead><tr><th>ID</th><th>자료 이름</th><th>담당</th><th>쓰는 곳</th><th>등급</th><th>상태</th><th>위치 (드라이브만 · 클릭하면 ⑤ 폴더)</th><th>비고</th></tr></thead>
          <tbody>
            {rows.map((m) => {
              const see = canSeeDetail(me, m);
              const mine = m.owner === me;
              return (
                <tr key={m.id} id={m.id} className={`scroll-mt-4 target:bg-amber-100 ${mine && supplier ? "bg-sky-50/60" : ""}`}>
                  <td className="font-mono text-[11px]">{m.assetId}</td>
                  <td className="font-medium">{m.name}{mine && supplier ? <span className="ml-1 text-[11px] text-sky-700">내 담당</span> : null}</td>
                  <td className="whitespace-nowrap">{m.owner}</td>
                  <td className="text-[12px]">{m.usedFor}</td>
                  <td><Pill>{m.sensitivity}</Pill></td>
                  <td><Pill>{m.status}</Pill></td>
                  <td className="text-[12px] break-all">{m.status === "로컬 PC에만 있음" ? <span className="text-stone-500">🔒 비공개 — 담당자 PC에만 있음{mine && supplier ? " (요청이 오면 드라이브에 업로드)" : ""}</span> : see ? (m.status === "Drive 업로드됨" ? <a className="text-[var(--accent)] hover:underline" href={`/originals#drive:${folderOf(m.location)}`} title="⑤ 원본 폴더에서 열기">📁 {m.location}</a> : m.location) : <span className="text-stone-400">🔒 담당자·서하늘·대표만</span>}</td>
                  <td className="text-[12px]">{see ? m.note ?? "" : ""}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="panel p-4 mb-4">
        <h2 className="text-[15px] font-semibold">값 충돌 {conflicts.length}건{supplier ? ` (${me}님 담당)` : ""}</h2>
        <p className="muted text-[12px] mb-2">우선순위 규칙(실적증명서·발급 증빙 &gt; 최신본)으로 자동 판정하고, 규칙으로 정할 수 없으면 담당자에게 확인을 요청합니다. 시연 자료 기준 {CONFLICTS.length}건(인터뷰 기준 실제 약 30건).</p>
        <table className="grid">
          <thead><tr><th>항목</th><th>자료별 값</th><th>판정</th><th>채택 값</th><th>담당</th></tr></thead>
          <tbody>
            {conflicts.map((c) => (
              <tr key={c.id}><td className="font-medium">{c.item}</td><td className="text-[12px]">{c.values}</td><td><Pill>{c.result}</Pill></td><td className="text-[12px]">{c.adopted}</td><td>{c.owner}</td></tr>
            ))}
          </tbody>
        </table>
        {supplier && conflicts.some((c) => c.result === "담당자 확인") ? <p className="mt-2 text-[12px] text-amber-800">확인 요청은 구글챗·이메일로도 받습니다. 답장으로 값을 알려 주시면 리스트에 반영됩니다.</p> : null}
      </section>

      {me === "서하늘" ? (
        <section className="panel p-4">
          <h2 className="text-[15px] font-semibold mb-2">서하늘 Claude 기록 — 갱신 루틴 마지막 단계(중복 제거·항목 통합)</h2>
          <table className="grid">
            <thead><tr><th>시각</th><th>작업</th><th>내용</th></tr></thead>
            <tbody>{DEDUP_LOG.map((l) => <tr key={l.at + l.action}><td className="whitespace-nowrap">{l.at}</td><td><Pill tone="blue">{l.action}</Pill></td><td className="text-[12px]">{l.detail}</td></tr>)}</tbody>
          </table>
        </section>
      ) : null}
    </div>
  );
}
