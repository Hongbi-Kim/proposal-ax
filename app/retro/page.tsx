import { menuAccess } from "../viewer";
import { Chat, Gate, Pill, WhereBar } from "../components/flow";
import { PageHeader } from "../components/ui";
import { Stepper } from "../components/stepper";
import { FB_STEPS, FB_GATES, TAGS, RESULTS, EVAL_ROWS, CARD, EDITS, LOOKUP } from "@/lib/demo/feedback";

const SRC_TONE = { 카드: "amber", API: "blue", "Skill D": "violet", 자동: "gray" } as const;
function Src({ s }: { s: keyof typeof SRC_TONE }) {
  return <Pill tone={SRC_TONE[s]}>{s}</Pill>;
}
function Tag({ t }: { t: string }) {
  return <span className="inline-flex items-center gap-1 rounded border border-violet-200 bg-violet-50 px-1.5 py-0.5 text-[11px] text-violet-800" title={TAGS[t]?.name}>{t} {TAGS[t]?.name}</span>;
}

export default async function Retro() {
  const { viewer, menu, access } = await menuAccess("retro");
  if (access.state !== "use") return <Gate title={menu.label} who={viewer.name} access={access} />;
  const isHaneul = viewer.name === "서하늘";
  const card03 = EVAL_ROWS.filter((e) => e.id === CARD.resultId);
  const mCount = EDITS.reduce<Record<string, number>>((a, e) => ({ ...a, [e.code]: (a[e.code] ?? 0) + 1 }), {});
  const hit = RESULTS.find((r) => r.id === "R-2025-03")!;

  // 1. 결과 입력 카드 — 낙찰정보 API로 미리 채운 값을 확인만
  const s1 = (
    <section className="panel p-4 space-y-2 bg-stone-50">
      <div className="muted text-[11px]">구글챗 · 결과 발표일 아침 → @서하늘 <Pill>MCP 연결 예정</Pill> (결과 입력 카드는 다른 담당자 제작 중)</div>
      <div className="rounded border border-dashed border-sky-300 bg-sky-50 p-2 text-[12px] text-sky-900">
        <b>카드를 보내기 전에</b> Skill D가 나라장터 <b>낙찰정보 API</b>로 먼저 조회: 참가 {CARD.api.bidders}개사 · 우리 개찰 {CARD.api.rank}위 · 낙찰자 {CARD.api.winner} · 우리 투찰 금액·낙찰 금액 → 성과 시트에 기록(금액은 T1이라 채팅에 표시하지 않음)
      </div>
      <Chat from="Claude (구글챗 카드)">
        <div className="font-semibold">[{CARD.title}] 결과 발표일입니다</div>
        <div className="mt-1">나라장터 조회 결과: 참가 {CARD.api.bidders}개사 · 우리 개찰 {CARD.api.rank}위 · 낙찰자 {CARD.api.winner}. <b>탈락으로 보입니다. 맞나요?</b></div>
        <div className="mt-2 flex flex-wrap gap-1">{["선정", "탈락 ✓", "실격", "아직 미발표"].map((b) => <span key={b} className={`rounded border px-2 py-0.5 text-[12px] ${b.includes("✓") ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--line)] bg-white"}`}>{b}</span>)}</div>
        <div className="muted mt-1 text-[11px]">개찰 순위는 가격 순이라, 협상계약에서는 최종 결과와 다를 수 있어 사람이 확인합니다</div>
      </Chat>
      <Chat from="Claude (구글챗 카드)">평가 의견서를 받으셨으면 <span className="font-mono text-[12px]">04_회고</span> 폴더에 올려 주세요.</Chat>
      <Chat from="서하늘" side="right">올렸어 (평가의견_대학교육용역.pdf)</Chat>
      <div className="muted pt-1 text-[11px]">예전 카드는 순위·점수·참가 업체 수를 서하늘이 직접 입력했지만, 이제 API 값이라 확인만 합니다. 기술 점수는 API에 없어 결과통보·평가 의견서에서 읽습니다.</div>
    </section>
  );

  // 2. 평가 의견 태깅
  const s2 = (
    <section className="panel p-4 space-y-3 bg-stone-50">
      <Chat from="Claude · 성과 환류 Skill">
        평가 의견서를 읽고 의견 한 줄마다 탈락 사유 태그를 붙였습니다. 맞나요?
        <table className="grid mt-2">
          <thead><tr><th>평가 항목</th><th>의견(원문)</th><th>태그 초안</th><th>이유</th></tr></thead>
          <tbody>{card03.map((e) => <tr key={e.item}><td>{e.item}</td><td className="text-[12px]">“{e.comment}”</td><td><Tag t={e.tag} /></td><td className="muted text-[12px]">{e.why}</td></tr>)}</tbody>
        </table>
        <div className="mt-2 flex gap-1"><span className="rounded border border-[var(--accent)] bg-[var(--accent)] px-2 py-0.5 text-[12px] text-white">맞음 ✓</span><span className="rounded border border-[var(--line)] bg-white px-2 py-0.5 text-[12px]">수정</span></div>
      </Chat>
      <Chat from="Claude (구글챗 카드)">이번 건에서 다음 제안에 꼭 반영할 것을 한 줄로 적어 주세요.<div className="mt-1"><span className="rounded border border-[var(--line)] bg-white px-2 py-0.5 text-[12px]">소회 남기기 (선택)</span></div><div className="muted mt-1 text-[11px]">한 줄 답은 next_action(다음 제안에 자동으로 들어감), 소회는 author_note(회고 때 사람이 읽음)</div></Chat>
      <Chat from="서하늘" side="right">학과별 맞춤 설계를 목차 단계에서 확정</Chat>
      <details className="rounded border border-[var(--line)] bg-white p-2 text-[12px]">
        <summary className="cursor-pointer font-semibold">평가 의견 9줄 전체 태그 (초기 데이터 3건)</summary>
        <table className="grid mt-2">
          <thead><tr><th>result_id</th><th>평가 항목</th><th>의견</th><th>태그</th></tr></thead>
          <tbody>{EVAL_ROWS.map((e) => <tr key={e.id + e.item}><td className="font-mono text-[11px]">{e.id}</td><td>{e.item}</td><td>“{e.comment}”</td><td><Tag t={e.tag} /></td></tr>)}</tbody>
        </table>
      </details>
      <p className="muted text-[11px]">평가 의견서가 없으면 이 단계는 건너뜁니다. 태그를 추정해서 붙이지 않습니다. 원문: 자료/04_결과자료</p>
    </section>
  );

  // 3. 성과 시트
  const s3 = (
    <section className="panel p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold">📊 05_성과문서 · 시트 1 「건별 결과」 <span className="muted text-[12px] font-normal">1행 = 1공고, No-go도 기록</span></h2>
        <div className="flex flex-wrap items-center gap-1 text-[11px]"><span className="muted">채우는 곳:</span><Src s="카드" /><Src s="API" /><Src s="Skill D" /><Src s="자동" /></div>
      </div>
      <div className="overflow-x-auto">
        <table className="grid text-[12px]">
          <thead>
            <tr><th>result_id <Src s="자동" /></th><th>사업·발주처 <Src s="자동" /></th><th>고객·프로젝트 유형 <Src s="자동" /></th><th>outcome <Src s="카드" /></th><th>순위·업체 수 <Src s="API" /></th><th>기술·적격 점수 <Src s="Skill D" /></th><th>투찰·낙찰 금액·비율 <Src s="API" /></th><th>reason_tags <Src s="Skill D" /></th><th>next_action <Src s="카드" /></th></tr>
          </thead>
          <tbody>
            {RESULTS.map((r) => (
              <tr key={r.id} className={r.id === CARD.resultId ? "bg-sky-50/60" : ""}>
                <td className="font-mono text-[11px]">{r.id}<div className="muted">{r.notified}</div></td>
                <td>{r.title}<div className="muted">{r.agency}</div></td>
                <td>{r.clientType}<div className="muted">{r.projectType}</div></td>
                <td><Pill tone={r.outcome.startsWith("선정") ? "green" : "red"}>{r.outcome}</Pill></td>
                <td>{r.rank ? `${r.rank}위 / ${r.bidders}개사` : "—"}</td>
                <td>{r.tech ? `${r.tech} / ${r.pass}` : "—"}</td>
                <td className="text-stone-400">🔒 T1</td>
                <td><div className="flex flex-wrap gap-0.5">{r.tags.length ? r.tags.map((t) => <span key={t} className="rounded bg-violet-50 px-1 text-[11px] text-violet-800">{t}</span>) : <span className="muted">—</span>}</div></td>
                <td>{r.next ?? <span className="muted">—</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="muted space-y-0.5 text-[11px]">
        <li>· <b>자동</b>: 공고 수집 시트(공고번호·공고명·기관·추정가격+부가세), 추천 테이블(분류 5종), 대표 Go/No-go 카드, ⑥ 초안 작성(고른 차별화·커리큘럼·강사·최종본 링크)</li>
        <li>· <b>API</b>: 낙찰정보 서비스 — 참가 업체 수·개찰 순위·우리 투찰 금액·낙찰 금액·낙찰자(우리 사업자번호로 행을 찾음)</li>
        <li>· 금액은 T1이라 화면·구글챗에는 값 대신 🔒 표시, 시트(서하늘·대표만)에만 기록 · <b>budget_krw</b> = 추정가격 + 부가세(면세 공고는 부가세 0)</li>
        <li>· 초기 4건은 결과통보·평가 의견에 금액·분류가 없어 빈칸이 있습니다(사람이 확인해 채움)</li>
      </ul>
      <div className="grid gap-2 md:grid-cols-2 text-[12px]">
        <div className="rounded border border-[var(--line)] p-2"><b>시트 2 「평가 의견」</b> — 의견 1줄 = 1행 · {EVAL_ROWS.length}행 <span className="muted">(2단계에서 채움)</span></div>
        <div className="rounded border border-[var(--line)] p-2"><b>시트 3 「수정 로그」</b> — 초안 → 수정본 변경 1건 = 1행 · {EDITS.length}행 <span className="muted">(4단계에서 채움)</span></div>
      </div>
    </section>
  );

  // 4. 수정 로그
  const s4 = (
    <section className="panel p-4 space-y-3 bg-stone-50">
      <Chat from="서하늘" side="right">수정본 올렸어 (사업이해_수정본.hwpx)</Chat>
      <Chat from="Claude · 성과 환류 Skill">
        AI 초안과 수정본을 비교했습니다. 바뀐 곳마다 수정 사유를 붙였습니다. 맞나요? <span className="muted text-[11px]">(직접 사유를 쓰실 필요 없이 맞음/수정만)</span>
        <table className="grid mt-2 text-[12px]">
          <thead><tr><th>AI 초안</th><th>수정본</th><th>사유</th></tr></thead>
          <tbody>{EDITS.map((e, i) => <tr key={i}><td className="text-red-800 line-through decoration-red-300">{e.before}</td><td className="text-emerald-800">{e.after}</td><td><span className="whitespace-nowrap rounded border border-[var(--line)] bg-white px-1 text-[11px]">{e.code} {e.codeName}</span></td></tr>)}</tbody>
        </table>
        <div className="mt-2 flex gap-1"><span className="rounded border border-[var(--accent)] bg-[var(--accent)] px-2 py-0.5 text-[12px] text-white">맞음 ✓</span><span className="rounded border border-[var(--line)] bg-white px-2 py-0.5 text-[12px]">수정</span></div>
      </Chat>
      <p className="muted text-[11px]">원문: 자료/05_작성참고 사업이해_AI초안.docx → 사업이해_수정본.hwpx (R-2025-03 제안서의 실제 변경). M1(수치 정정)은 건수와 관계없이 모두 기록, 나머지는 절당 최대 5건.</p>
    </section>
  );

  // 5. 다음 제안에 반영
  const s5 = (
    <section className="panel p-4 space-y-3">
      <h2 className="text-[15px] font-semibold">새 공고가 오면 — {LOOKUP.notice}</h2>
      <div className="grid gap-3 md:grid-cols-[1fr_1.4fr]">
        <div className="rounded border border-[var(--line)] p-3 text-[12px]">
          <div className="font-semibold">과거 이력 조회 (일치하는 건이 나올 때까지)</div>
          <div className="muted mt-1">이 공고: {LOOKUP.keys.clientType} · {LOOKUP.keys.projectType} · {LOOKUP.keys.scope}</div>
          <ol className="mt-2 space-y-1">{LOOKUP.steps.map((s) => <li key={s.label} className="flex justify-between gap-2"><span>{s.label}</span><b className={s.hit === "0건" ? "text-stone-400" : "text-[var(--accent)]"}>{s.hit}</b></li>)}</ol>
          <div className="muted mt-2 text-[11px]">없으면 "유사 이력 없음"으로 표시하고 다른 유형 이력을 끌어오지 않습니다. 가중치는 자동으로 바꾸지 않습니다(결과 4건 — 분기 회고에서 사람이 조정).</div>
        </div>
        <div className="space-y-2 text-[12px]">
          <div className="rounded border border-[var(--line)] p-2"><Pill tone="gray">② Go/No-go</Pill> 📌 <b>{LOOKUP.summary}</b></div>
          <div className="rounded border border-[var(--line)] p-2"><Pill tone="blue">⑥ 초안 옵션 근거</Pill>
            <ul className="mt-1 space-y-0.5">{hit.tags.map((t) => <li key={t}><Tag t={t} /> → {TAGS[t].action}</li>)}</ul>
            <div className="muted mt-1">R4 → "충남 C-앵커사업·천안시 스마트도시 연계를 반영할까요?"를 목차·옵션 단계에서 질문 · <a className="text-[var(--accent)]" href="/draft">⑥ 초안 작성 보기 →</a></div>
          </div>
          <div className="rounded border border-[var(--line)] p-2"><Pill tone="violet">⑥ 문체 규칙</Pill> 수정 로그 누적: {Object.entries(mCount).map(([k, v]) => `${k} ${v}건`).join(" · ")} → 수치는 출처 메모 필수, 과장·전망 표현 금지, 개조식, 과업지시서 수치 인용</div>
          <div className="rounded border border-[var(--line)] p-2"><Pill tone="amber">⑦ 승인 요청</Pill> "과거 같은 유형 탈락 사유(R1·R2·R4)와 이번 대응" 요약을 대표 승인 메시지에 · <a className="text-[var(--accent)]" href="/verify">⑦ 검수·승인 보기 →</a></div>
        </div>
      </div>
    </section>
  );

  return (
    <div className="max-w-6xl">
      <PageHeader title="⑧ 회고·환류 (성과 환류 Skill)" desc="결과 발표 후 낙찰정보 API로 결과를 먼저 채우고, 서하늘은 카드에서 확인만 합니다. 평가 의견과 수정 내용을 태그로 05_성과문서 시트에 쌓고, 다음 공고의 Go/No-go·초안·승인에 다시 넣습니다." />
      <WhereBar where="구글챗 결과 입력 카드 + Claude(성과 환류 Skill) + 05_성과문서 시트" who={viewer.name} note={isHaneul ? "결과 카드 · 태그 확인" : access.note ?? "열람"} />
      <div className="mb-2 flex justify-end gap-1"><Pill>Skill 초안</Pill><Pill>MCP 연결 예정</Pill></div>
      <Stepper labels={FB_STEPS} gates={FB_GATES} slides={[s1, s2, s3, s4, s5]} />
    </div>
  );
}
