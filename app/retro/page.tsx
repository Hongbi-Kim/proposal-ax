import { menuAccess } from "../viewer";
import { Gate, Pill, WhereBar } from "../components/flow";
import { PageHeader } from "../components/ui";
import { RETRO } from "@/lib/demo/flow";

export default async function Retro() {
  const { viewer, menu, access } = await menuAccess("retro");
  if (access.state !== "use") return <Gate title={menu.label} who={viewer.name} access={access} />;
  const tags = [...new Set(RETRO.map((r) => r.tag))];
  return (
    <div className="max-w-5xl">
      <PageHeader title="F7 회고·환류" desc="평가의견을 탈락 사유 태그로 정리해 Drive 회고 문서에 남기고, 다음 공고 추천(F2)과 초안(F5)·대조(F6)에 다시 넣습니다." />
      <WhereBar where={menu.where} who={viewer.name} note={access.note ?? "11/25 범위 이후 단계"} />
      <div className="mb-4 flex flex-wrap gap-2">{tags.map((t) => <div key={t} className="panel px-3 py-2 text-[13px]"><b>{t}</b> <span className="muted">{RETRO.filter((r) => r.tag === t).length}건</span></div>)}</div>
      <section className="panel p-4">
        <table className="grid">
          <thead><tr><th>사업</th><th>결과</th><th>태그</th><th>평가의견 원문</th><th>다음 제안에 들어가는 곳</th></tr></thead>
          <tbody>{RETRO.map((r) => <tr key={r.id}><td>{r.project}</td><td className="text-[12px]">{r.result}</td><td><Pill tone="violet">{r.tag}</Pill></td><td className="text-[12px]">“{r.original}”</td><td className="text-[12px]">{r.next}</td></tr>)}</tbody>
        </table>
        <p className="muted mt-2 text-[12px]">원문: 자료/04_결과자료 (결과통보 4건, 평가의견 3건)</p>
      </section>
    </div>
  );
}
