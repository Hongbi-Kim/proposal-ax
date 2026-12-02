import { notFound } from "next/navigation";
import { TASKS } from "@/lib/demo/flows";
import { FlowTabs } from "../../components/flow-tabs";
import { FlowBoard, Legend } from "../../components/flow-board";

export function generateStaticParams() {
  return TASKS.map((t) => ({ key: t.key }));
}

export default async function TaskFlowPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const flow = TASKS.find((t) => t.key === key);
  if (!flow) notFound();
  return (
    <div className="max-w-[1400px]">
      <FlowTabs active={flow.key} />
      <header className="mb-3">
        <div className="text-[12px] font-semibold text-[var(--accent)]">내 태스크 플로우 · 담당 {flow.owner}</div>
        <h1 className="text-[22px] font-bold">{flow.title}</h1>
        <p className="muted mt-0.5 max-w-4xl text-[13px]">{flow.sub}</p>
        <div className="mt-1.5 flex flex-wrap gap-2 text-[12px]">
          <span className="rounded border border-yellow-300 bg-yellow-100 px-1.5 py-0.5">{flow.tool}</span>
          {flow.repo ? <a href={flow.repo.href} target="_blank" rel="noopener" className="text-[var(--accent)] hover:underline">GitHub · {flow.repo.label} ↗</a> : null}
        </div>
      </header>
      <Legend />
      <FlowBoard flow={flow} />
    </div>
  );
}
