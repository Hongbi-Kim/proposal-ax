import type { ReactNode } from "react";
import { menuAccess } from "../viewer";
import { Chat, Gate, Pill, WhereBar } from "../components/flow";
import { PageHeader } from "../components/ui";
import { Stepper } from "../components/stepper";
import { AI_COMPARE } from "@/lib/demo/flow";
import {
  DRAFT_STEPS, DRAFT_GATES, DRAFT_FILE, UPLOAD_FOLDER, CEO_FILE,
  PREP, OUTLINE, QUESTIONS, CONFIRM, LV1, LV1_DIFF, LV1_REPLY, DRAFT_BODY, CHECKPOINTS, type Block, type Owner,
} from "@/lib/demo/draftflow";

const OWNER_TONE: Record<Owner, "blue" | "violet" | "amber"> = { AI: "blue", 함께: "violet", 사람: "amber" };

function BlockView({ b }: { b: Block }) {
  if (b.kind === "h") return <div className={b.text.startsWith("□") ? "mt-2 font-semibold" : "mt-3 text-[14px] font-bold"}>{b.text}</div>;
  if (b.kind === "missing") return <div className="rounded border border-amber-200 bg-amber-50 px-2 py-1 text-amber-900">{b.text}<div className="text-[11px] text-amber-800">{b.why}</div></div>;
  if (b.kind === "skip") return <div className="rounded border border-sky-200 bg-sky-50 px-2 py-1 text-sky-900">{b.text}<div className="text-[11px] text-sky-800">↳ {b.why}</div></div>;
  if (b.kind === "blank") return <div className="rounded border border-dashed border-stone-400 px-2 py-3 text-stone-500">{b.text}</div>;
  return <div>{b.text} <span className="ml-1 rounded bg-yellow-50 px-1 text-[11px] text-yellow-900 ring-1 ring-yellow-200">💬 메모: 출처 {b.cite}</span></div>;
}

/** 한글 문서처럼 보이는 미리보기 틀 */
function HwpPreview({ file, children }: { file: string; children: ReactNode }) {
  return (
    <div className="rounded border border-stone-300 bg-stone-100 p-2">
      <div className="mb-1.5 flex items-center gap-2 text-[11px] text-stone-600"><span className="rounded bg-sky-700 px-1 text-white">한</span><span className="font-mono">{file}</span><span className="muted">— 한글에서 열림</span></div>
      <div className="mx-auto max-w-[620px] bg-white px-8 py-6 text-[13px] leading-relaxed shadow-sm">{children}</div>
    </div>
  );
}

export default async function Draft() {
  const { viewer, menu, access } = await menuAccess("draft");
  if (access.state !== "use") return <Gate title={menu.label} who={viewer.name} access={access} />;
  const skips = DRAFT_BODY.filter((b) => b.kind === "skip").length;
  const missing = DRAFT_BODY.filter((b) => b.kind === "missing").length;
  const cited = DRAFT_BODY.filter((b) => b.kind === "p").length;

  const s0 = (
    <section className="panel p-4 space-y-3">
      <Chat from="서하늘" side="right">A-01 초안 시작하자</Chat>
      <div className="rounded border border-dashed border-[var(--line)] bg-stone-50 p-3">
        <div className="muted mb-2 text-[11px]">Claude가 조용히 읽은 것 — 서하늘에게 길게 보고하지 않음</div>
        <div className="grid gap-3 text-[12px] md:grid-cols-3">
          <div><div className="font-semibold">받은 자료 {PREP.received.length}건 <span className="muted font-normal">(취합_T1·T2·T3)</span></div><ul className="mt-1 space-y-0.5">{PREP.received.map((x) => <li key={x}>✓ {x}</li>)}</ul></div>
          <div><div className="font-semibold">드라이브에 원래 있던 자료 {PREP.reused.length}건 <span className="muted font-normal">(02_자료)</span></div><ul className="mt-1 space-y-0.5">{PREP.reused.map((x) => <li key={x}>📁 {x}</li>)}</ul></div>
          <div><div className="font-semibold">아직 못 받은 자료 {PREP.notYet.length}건 → 초안에서 건너뜀</div><ul className="mt-1 space-y-0.5">{PREP.notYet.map((x) => <li key={x.item}>… {x.item} <span className="muted">({x.owner} · {x.why})</span></li>)}</ul></div>
        </div>
        <p className="muted mt-2 text-[11px]">RFP 요구: {PREP.rfpReq} · T1 원본은 읽지 않고 담당자가 적은 값만 · T2 이력서는 투입 후보만 · 지난 제안서(02_자료/T3_제안서)는 문체만 참고</p>
      </div>
      <Chat from="Claude · 초안 작성 Skill">자료 확인했습니다. 받은 자료 {PREP.received.length + PREP.reused.length}건, 아직 못 받은 자료 {PREP.notYet.length}건(신용평가등급 확인서 등)은 초안에서 건너뛰고 짧게 이유를 남기겠습니다.</Chat>
    </section>
  );

  const s1 = (
    <section className="panel p-4 space-y-3 bg-stone-50">
      <Chat from="Claude · 초안 작성 Skill">
        <div className="mb-2">목차와 방향 옵션입니다. 목차는 한글 파일로도 만들어 두었습니다. <b>목차에서 고칠 곳</b>과 <b>옵션 선택</b>을 같이 알려 주세요. 확정 전에는 본문을 쓰지 않습니다.</div>
        <div className="grid gap-3 lg:grid-cols-2">
          <HwpPreview file={DRAFT_FILE}>
            <div className="mb-3 text-center text-[15px] font-bold">리빙랩 프로젝트 운영 제안서(초안)</div>
            {OUTLINE.map((c) => (
              <div key={c.h1} className="mb-2">
                <div className="font-bold">{c.h1}</div>
                {c.items.map((it) => (
                  <div key={it.h2} className="pl-3">
                    <div>{it.h2}</div>
                    <div className="pl-4 text-[11px] italic text-stone-500">※ 작성: {it.owner} · 근거: {it.basis}{c.score ? ` · 배점: ${c.score}` : ""}</div>
                  </div>
                ))}
              </div>
            ))}
          </HwpPreview>
          <div>
            <div className="mb-1 text-[12px] font-semibold">③ 목차 (채팅 표)</div>
            <table className="grid text-[12px]">
              <thead><tr><th>장·절</th><th>작성</th><th>근거·배점</th></tr></thead>
              <tbody>{OUTLINE.flatMap((c) => c.items.map((it, j) => (
                <tr key={it.h2}><td>{j === 0 ? <span className="font-semibold">{c.h1} </span> : null}{it.h2}</td><td><Pill tone={OWNER_TONE[it.owner]}>{it.owner}</Pill></td><td className="muted">{it.basis}{j === 0 && c.score ? ` · ${c.score}` : ""}</td></tr>
              )))}</tbody>
            </table>
            <div className="muted mt-1 text-[11px]">AI = 자료를 옮겨 정리 · 함께 = AI 초안 후 사람 다듬기 · 사람 = 회사 판단·책임이 걸린 곳(AI는 방향만 메모)</div>
          </div>
        </div>
        <div className="mt-3 space-y-3">
          {QUESTIONS.map((q) => (
            <div key={q.key}>
              <div className="text-[13px] font-semibold">{q.label} <span className="muted text-[11px] font-normal">— {q.when}</span></div>
              <div className="mt-1 grid gap-1.5 md:grid-cols-3">
                {q.options.map((o) => {
                  const on = q.picked.includes(o.id);
                  return (
                    <div key={o.id} className={`rounded border p-2 text-[12px] ${on ? "border-[var(--accent)] bg-sky-50" : "border-[var(--line)] bg-white"}`}>
                      <div className="font-semibold">{o.id.split("-")[1]}. {o.title} {on ? <span className="text-[11px] text-[var(--accent)]">← 선택</span> : null}</div>
                      <div className="mt-0.5">{o.body}</div>
                      <div className="muted mt-1 text-[11px]">근거: {o.basis.join(" · ")}</div>
                      {o.note ? <div className="mt-0.5 text-[11px] text-amber-800">{o.note}</div> : null}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Chat>
      <Chat from="서하늘" side="right">{CONFIRM}</Chat>
    </section>
  );

  const s2 = (
    <section className="panel p-4 space-y-3 bg-stone-50">
      <Chat from="Claude · 초안 작성 Skill">
        <div className="mb-2">본문을 쓰기 전에 방향만 짧게 정리했습니다. 같은 한글 파일에 장마다 【방향】으로 넣어 두었습니다. <b>이런 방향으로 쓰면 될까요?</b></div>
        <div className="grid gap-3 lg:grid-cols-[1.2fr_1fr]">
          <HwpPreview file={DRAFT_FILE}>
            {LV1.map((l) => (
              <div key={l.h1} className="mb-2"><div className="font-bold">{l.h1}</div><div className="pl-4 text-[12px] italic text-stone-600">【방향】 {l.dir}</div></div>
            ))}
          </HwpPreview>
          <div className="space-y-2 text-[12px]">
            <div className="rounded border border-[var(--line)] bg-white p-2"><div className="font-semibold">차별화 3줄 (고른 B 중심 + A)</div><ol className="mt-1 list-decimal pl-4">{LV1_DIFF.map((d) => <li key={d}>{d}</li>)}</ol></div>
            <div className="rounded border border-[var(--line)] bg-white p-2"><span className="font-semibold">인력</span> PM 서하늘 + 연서진(1~4회)·길태오(4회)</div>
            <div className="rounded border border-[var(--line)] bg-white p-2"><span className="font-semibold">커리큘럼</span> 32시간(8회×4h) · 44명 · 4단계</div>
          </div>
        </div>
      </Chat>
      <Chat from="서하늘" side="right">{LV1_REPLY}</Chat>
      <Chat from="Claude · 초안 작성 Skill">Ⅳ 성과 지표에 만족도 조사를 넣었습니다. 이 방향으로 본문을 쓰겠습니다.</Chat>
    </section>
  );

  const s3 = (
    <section className="panel p-4 space-y-3 bg-stone-50">
      <Chat from="Claude · 초안 작성 Skill">
        <div className="mb-1 text-[12px]">작성 주체가 AI·함께인 절만 썼습니다. 출처 있는 문장 {cited}개(출처는 한글 메모) · [미확보] {missing}곳 · 못 받은 자료 때문에 건너뛴 곳 {skips}곳 · 사람 작성 절은 비워 두었습니다. (아래는 Ⅱ·Ⅲ·Ⅵ 일부)</div>
        <HwpPreview file={DRAFT_FILE}>
          <div className="space-y-1">{DRAFT_BODY.map((b, i) => <BlockView key={i} b={b} />)}</div>
        </HwpPreview>
        <div className="muted mt-2 flex flex-wrap gap-3 text-[11px]">
          <span><span className="rounded bg-yellow-50 px-1 text-yellow-900 ring-1 ring-yellow-200">💬 메모</span> 자료 목록 원본(한글 메모로 달림)</span>
          <span><span className="rounded bg-amber-50 px-1 text-amber-800">[미확보]</span> 근거가 없어 쓰지 않음</span>
          <span><span className="rounded bg-sky-50 px-1 text-sky-800">[건너뜀]</span> 요청했지만 아직 못 받음 — 오면 채움</span>
          <span>【사람 작성】 사람 몫</span>
        </div>
        <div className="muted mt-1 text-[11px]">문체: 개조식(□·ㅇ), 모호 표현(가능하다·예정이다) 제거, 지난 제안서 워딩 참고 · 같은 파일에 계속 채움(파일이 늘지 않음)</div>
      </Chat>
    </section>
  );

  const s4 = (
    <section className="panel p-4 space-y-3 bg-stone-50">
      <Chat from="Claude · 초안 작성 Skill">
        초안 작성이 끝났습니다. 작업하다 보니 확인해 주실 포인트가 더 있습니다. 아래 사항들 확인해서 알려 주세요. 제 제안은 이렇습니다.
        <table className="grid mt-2">
          <thead><tr><th>확인할 점</th><th>이유</th><th>제 제안</th></tr></thead>
          <tbody>{CHECKPOINTS.map((c) => <tr key={c.q}><td className="font-medium">{c.q}</td><td className="text-[12px]">{c.why}</td><td className="text-[12px]">{c.proposal}</td></tr>)}</tbody>
        </table>
      </Chat>
      <Chat from="서하늘" side="right">그래, 그대로 진행해</Chat>
      <Chat from="Claude · 초안 작성 Skill">수정이 완료되었습니다.</Chat>
    </section>
  );

  const s5 = (
    <section className="panel p-4 space-y-2 bg-stone-50">
      <Chat from="Claude · 초안 작성 Skill">출처 점검: 출처 없는 수치 <b>0건</b> · [미확보] {missing}곳 · [건너뜀] {skips}곳 · 사람 작성 2곳이 남아 있습니다. <a className="text-[var(--accent)]" href="/verify">⑦ 출처 대조 보기 →</a>
        <div className="mt-1">재발 검사(같은 유형 R-2025-03 탈락 R1·R2·R4 + 항상 R3): R1 통과 · R2 예외(차별화 절은 사람 작성) · R4 예외(지역 연계 미반영) · R3 예외(안전관리·결과 공유회 미대응). 예외 3건은 대표 보고에 넣겠습니다.</div></Chat>
      <Chat from="Claude · 초안 작성 Skill">구글 드라이브에 업로드할까요?</Chat>
      <Chat from="서하늘" side="right">그래</Chat>
      <Chat from="Claude · 초안 작성 Skill">업로드했습니다: <span className="font-mono text-[12px]">📁 {UPLOAD_FOLDER}/{DRAFT_FILE}</span></Chat>
      <Chat from="Claude · 초안 작성 Skill">대표님께 보낼까요?</Chat>
      <Chat from="서하늘" side="right">그래</Chat>
      <Chat from="Claude · 초안 작성 Skill">
        보고용 사본을 같은 폴더에 올리고, 공고 스페이스의 ✅ 승인 스레드에 대표님을 @멘션해 보냈습니다 <Pill>구글챗 스페이스 MCP — 개발 중</Pill>
        <div className="mt-1 rounded border border-[var(--line)] bg-white p-2 text-[12px] whitespace-pre-wrap">{`✅ 초안 승인 요청
@권도윤 대표님, [A-01] 제안서 초안 승인 요청드립니다. 서하늘 검토 완료.
- 파일: ${UPLOAD_FOLDER}/${CEO_FILE}
- 숫자·실적 대조 결과: 출처 없는 수치 0건 · 확인 필요 ${missing + skips + 2}건 ([미확보] ${missing} · [건너뜀] ${skips} · 사람 작성 2)
- 과거 같은 유형 탈락 사유와 이번 대응: 2025-10 대학 교육 용역 탈락(R1·R2·R4) → R1 통과 · R2 예외 · R4 예외, 요구사항(R3) 2건 미대응
- 전부 보실 필요 없이 아래만 봐 주세요: 발주처 특성(천안시 연계) 미반영 · 요구사항 미대응 2건(안전관리·결과 공유회) · 신용평가등급·추가 강사 미수령 · 리빙랩 직접 실적 없음`}
          <div className="mt-2 flex gap-1"><span className="rounded border border-[var(--line)] bg-stone-50 px-2 py-0.5 text-[11px]">승인 (피드백 입력)</span><span className="rounded border border-[var(--line)] bg-stone-50 px-2 py-0.5 text-[11px]">반려</span></div>
          <div className="muted mt-1 text-[11px]">T1 값(신용등급 등)은 메시지에 쓰지 않습니다 · 도구가 없거나 실패하면 &quot;보냈습니다&quot; 대신 복사용 문안을 줍니다</div>
        </div>
        <div className="mt-1">대표님 답(승인·반려·피드백)이 오면 &quot;대표님 피드백 왔어&quot;라고 말씀해 주세요. 확인 포인트로 정리해 고치겠습니다.</div>
      </Chat>
      <div className="muted pt-1 text-[11px]">드라이브 위치: root / 03_공고별 / [공고번호] / 초안·최종본 — 폴더가 없으면 Claude가 만들지 않고 사람에게 요청합니다(권한은 사람이 정함)</div>
    </section>
  );

  const s6 = (
    <section className="panel p-4">
      <h2 className="text-[15px] font-semibold mb-1">참고 — 출처 없이 생성한 AI 초안과 비교</h2>
      <p className="muted text-[12px] mb-2">같은 문장을 예전 방식(출처 없이 생성)과 비교합니다. 자료: 05_작성참고/사업이해_AI초안.docx</p>
      <table className="grid">
        <thead><tr><th>기존 AI 초안</th><th>지금 초안</th><th>이유</th></tr></thead>
        <tbody>{AI_COMPARE.map((c) => <tr key={c.before}><td className="text-red-800 line-through decoration-red-300">{c.before}</td><td className="text-emerald-800">{c.after}</td><td className="text-[12px]">{c.why}</td></tr>)}</tbody>
      </table>
    </section>
  );

  return (
    <div className="max-w-5xl">
      <PageHeader title="⑥ 초안 작성 (컨펌 게이트)" desc="AI가 처음부터 끝까지 혼자 쓰지 않습니다. 목차·방향 옵션 → Lv1 방향을 서하늘과 맞춘 뒤에만 본문을 쓰고, 다 쓴 다음 판단이 필요한 점을 모아 묻습니다. 결과는 한글 파일(HWPX) 하나에 계속 채워집니다." />
      <WhereBar where={menu.where} who={viewer.name} note="Claude 채팅 + 초안 작성 Skill + 한글 문서 도구(PC) · 자료 내용은 시연용 가짜 값" />
      <Stepper labels={[...DRAFT_STEPS.map((s) => s.label), "참고: AI 초안 비교"]} gates={DRAFT_GATES} slides={[s0, s1, s2, s3, s4, s5, s6]} />
    </div>
  );
}
