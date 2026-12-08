import { menuAccess } from "../viewer";
import { Chat, Gate, Pill, WhereBar } from "../components/flow";
import { PageHeader } from "../components/ui";
import { sortedAnnouncements, fitRank, DECISIONS } from "@/lib/demo/flow";
import { BID_SNAPSHOT as B } from "@/lib/demo/bids";

const TABS = [
  { name: "사용법", who: "안내" },
  { name: "공고목록", who: "누적 · 노란 칸은 사람" },
  { name: `신규_${B.asOf.slice(0, 10)}`, who: "그날 볼 것 · 7일 보관" },
  { name: "공고상세", who: "응답 필드 전체" },
  { name: "첨부파일", who: "RFP Y·링크" },
  { name: "제외공고", who: "제외 사유 · 7일 보관" },
  { name: "수집로그", who: "실행마다 한 줄" },
  { name: "키워드", who: "담당자가 수정" },
];
const won = (n: number) => (n >= 1e8 ? `${(n / 1e8).toFixed(1)}억` : `${Math.round(n / 1e4).toLocaleString()}만`) + "원";

export default async function Discover() {
  const { viewer, menu, access } = await menuAccess("discover");
  if (access.state !== "use") return <Gate title={menu.label} who={viewer.name} access={access} />;
  const list = sortedAnnouncements();
  const top = list.slice(0, 4);
  const shown = B.list.slice(0, 12);
  return (
    <div className="max-w-6xl">
      <PageHeader title="① 공고 탐색·추천" desc="나라장터 공고를 매일 아침 자동으로 모으고, Claude가 그중 맞는 공고를 추천합니다." points={["공고 수집: 매일 오전 8~9시 구글 시트에 자동으로 쌓입니다(Apps Script).", "공고 추천(Skill A): Claude가 그 시트를 읽어 추천안을 만듭니다. 결과는 잘라내지 않고 전부 보여 줍니다."]} />
      <WhereBar where={menu.where} who={viewer.name} note={access.note} />

      {/* ── 공고 수집 (실제 운영) ── */}
      <section className="panel p-4 mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[15px] font-semibold">공고 수집 시트</h2>
          <Pill>실제 운영 중</Pill>
          <span className="muted text-[12px]">구글 시트 + Apps Script · 매일 오전 8~9시 자동 · 서버·PC 필요 없음 · 담당 김홍비</span>
        </div>
        <p className="muted mt-1 text-[12px]">
          나라장터 OpenAPI(입찰공고정보서비스)로 용역 공고를 조회어별로 모은 뒤, 공고번호로 합치고 포함어·제외어로 거릅니다. 마감 전 공고는 첨부를 확인해 RFP를 찾습니다.
          아래 표는 {B.asOf} 기준 실제 수집 결과입니다. 나라장터 공개 데이터만 담았고, 사람 칸·시트 주소는 넣지 않았습니다.
        </p>

        <div className="mt-3 flex flex-wrap gap-1 border-b border-[var(--line)] text-[12px]">
          {TABS.map((t, i) => (
            <span key={t.name} title={t.who} className={`rounded-t border border-b-0 px-2 py-1 ${i === 2 ? "border-[var(--accent)] bg-sky-50 font-semibold" : "border-[var(--line)] bg-stone-50"}`}>{t.name}</span>
          ))}
        </div>
        <div className="rounded-b border border-t-0 border-[var(--line)] p-3">
          <div className="muted mb-2 text-[12px]">「신규_{B.asOf.slice(0, 10)}」 — 그날 새로 들어왔거나 바뀐, 마감 전 공고 {B.list.length}건 (마감 가까운 순, {shown.length}건 표시)</div>
          <table className="grid">
            <thead><tr><th>공고상태</th><th>공고명</th><th>분류</th><th>마감</th><th>추정가격</th><th>RFP</th><th>매칭</th></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.no}>
                  <td><Pill>{r.status}</Pill></td>
                  <td><div className="font-medium">{r.name}</div><div className="muted text-[11px]">{r.no} · {r.org}{r.kind !== "등록공고" ? ` · ${r.kind}` : ""}</div></td>
                  <td className="text-[12px]">{r.cls}</td>
                  <td className="whitespace-nowrap text-[12px]">{r.close}{r.closeBy === "개찰일시" ? <div className="muted text-[10px]">개찰 기준</div> : null}</td>
                  <td className="whitespace-nowrap text-[12px]">{r.price ? won(r.price) : "-"}</td>
                  <td className="max-w-[200px] text-[11px]">{r.rfp ? <span className="text-[var(--accent)]">📎 {r.rfp}</span> : <span className="muted">-</span>}</td>
                  <td className="muted text-[11px]">{r.match}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted mt-2 text-[11px]">시트에서는 공고명을 누르면 나라장터 상세, RFP를 누르면 파일이 내려받아집니다. 「공고목록」 오른쪽 노란 칸(1차 검토·메모·대표 Go/No-go)은 사람만 쓰고, 스크립트는 덮어쓰지 않습니다.</p>
        </div>

        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <div className="rounded border border-[var(--line)] p-3">
            <div className="text-[13px] font-semibold">「키워드」 탭 — 담당자가 직접 고침</div>
            <div className="mt-1 flex flex-wrap gap-1">{B.keywords.queries.map((q) => <span key={q} className="rounded bg-stone-100 px-1.5 py-0.5 text-[11px]">{q}</span>)}</div>
            <p className="muted mt-1 text-[11px]">조회어 {B.keywords.queries.length}개 · 포함(기술) {B.keywords.includeA}개 · 포함(교육) {B.keywords.includeB}개 · 제외분류 {B.keywords.excludeClasses}개 · 제외어 {B.keywords.excludeWords}개</p>
            <p className="muted mt-1 text-[11px]">나라장터는 공고명에 글자가 그대로 있어야 찾습니다. &apos;AI 교육&apos;으로 7일 조회하면 1건(무관한 공고)이라, 조회어를 나눠 모은 뒤 우리 쪽에서 거릅니다.</p>
          </div>
          <div className="rounded border border-[var(--line)] p-3">
            <div className="text-[13px] font-semibold">「제외공고」 탭 — 빠진 공고 점검용</div>
            <table className="grid mt-1"><tbody>
              {Object.entries(B.exclCounts).map(([k, v]) => <tr key={k}><td className="text-[12px]">{k}</td><td className="text-right text-[12px]">{v}건</td></tr>)}
            </tbody></table>
            <p className="muted mt-1 text-[11px]">예: {B.exclSamples.filter((_, i) => i % 2 === 0).slice(0, 3).map((e) => `「${e.name.slice(0, 18)}…」→ ${e.reason.split(" — ")[0]}`).join(" / ")}</p>
          </div>
          <div className="rounded border border-[var(--line)] p-3">
            <div className="text-[13px] font-semibold">「수집로그」 탭 — 첫 실행(최근 4주)</div>
            <table className="grid mt-1"><tbody>
              <tr><td className="text-[12px]">API 호출</td><td className="text-right text-[12px]">{B.log.calls}회</td></tr>
              <tr><td className="text-[12px]">조회 → 공고번호로 합침</td><td className="text-right text-[12px]">{B.log.fetched.toLocaleString()} → {B.log.merged.toLocaleString()}건</td></tr>
              <tr><td className="text-[12px]">통과(마감 전)</td><td className="text-right text-[12px]">{B.log.kept}건 · RFP {B.rfpCount}건</td></tr>
              <tr><td className="text-[12px]">제외</td><td className="text-right text-[12px]">{B.log.excluded.toLocaleString()}건</td></tr>
            </tbody></table>
            <p className="muted mt-1 text-[11px]">오류가 나면 오류 코드와 할 일(예: 키 만료 → 연장 신청)을 적고 담당자에게 실패 메일이 갑니다.</p>
          </div>
        </div>
      </section>

      {/* ── 추천 (Skill A) ── */}
      <section className="panel p-4 mb-4 space-y-2 bg-stone-50">
        <div className="flex flex-wrap items-center gap-2"><h2 className="text-[15px] font-semibold">추천 · Fit — Skill A</h2><Pill>시연 mock</Pill><span className="muted text-[12px]">담당 문찬희·신유진 · 아래 공고 10건은 가상 데이터</span></div>
        <Chat from={viewer.name} side="right">공고 수집 시트에서 이번 주 신규 공고 추천해 줘</Chat>
        <Chat from="Claude · 공고 추천 Skill">
          구글 드라이브의 「나라장터 공고 수집」 시트를 읽었습니다(Drive 커넥터로 시트 탭을 표로 읽는 것 확인됨). 공고 {list.length}건을 모두 정렬했고, 상위 {top.length}건을 추천합니다: {top.map((a) => a.id).join(", ")}.
          <div className="muted mt-1 text-[12px]">채택확률은 Fit 요소별 충족도(정성)로만 표시합니다. 가중치·확률 산정 규칙은 팀 논의 예정입니다.</div>
        </Chat>
      </section>

      <section className="grid gap-3 md:grid-cols-2 mb-4">
        {top.map((a) => (
          <div key={a.id} className="panel p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5"><Pill>추천</Pill><span className="muted text-[12px]">{a.id} · {a.type} · {a.source}</span></div>
                <div className="mt-1 font-semibold">{a.title}</div>
                <div className="muted text-[12px]">{a.org} · 마감 {a.deadline} · {a.budget}</div>
              </div>
            </div>
            <p className="mt-2 text-[13px]">{a.summary}</p>
            <table className="grid mt-2">
              <tbody>
                {a.fit.map((f) => <tr key={f.factor}><td className="w-20">{f.factor}</td><td className="w-20"><Pill>{f.level}</Pill></td><td className="muted text-[12px]">{f.basis}</td></tr>)}
              </tbody>
            </table>
            <div className="mt-2 flex items-center justify-between text-[12px]">
              <span className="muted">준비 부담 {a.prepLoad} · 필수 서류 {a.requiredDocs}종</span>
              <a className="text-[var(--accent)]" href={a.link}>공고 원문</a>
            </div>
          </div>
        ))}
      </section>

      <section className="panel p-4">
        <h2 className="text-[15px] font-semibold mb-2">전체 공고 {list.length}건 (Fit 순) <span className="muted text-[12px] font-normal">— 시연 mock</span></h2>
        <table className="grid">
          <thead><tr><th>순위</th><th>공고</th><th>유형</th><th>마감</th><th>예산</th><th>Fit</th><th>1차 검토</th></tr></thead>
          <tbody>
            {list.map((a, i) => {
              const d = DECISIONS.find((x) => x.id === a.id);
              return (
                <tr key={a.id}>
                  <td>{i + 1}</td>
                  <td><div className="font-medium">{a.title}</div><div className="muted text-[11px]">{a.id} · {a.org} · {a.source}</div></td>
                  <td>{a.type}</td><td>{a.deadline}</td><td className="whitespace-nowrap">{a.budget}</td>
                  <td><div className="flex flex-wrap gap-0.5">{a.fit.map((f) => <span key={f.factor} title={`${f.factor}: ${f.level}`} className={`h-2.5 w-2.5 rounded-sm ${f.level === "충족" ? "bg-emerald-500" : f.level === "미충족" ? "bg-red-400" : "bg-amber-400"}`} />)}</div><div className="muted text-[11px]">{fitRank(a)}/10</div></td>
                  <td>{d ? <Pill>{d.first.pick ? "추림" : "제외"}</Pill> : <span className="muted text-[12px]">-</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
