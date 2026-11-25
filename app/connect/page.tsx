import { menuAccess } from "../viewer";
import { Gate, Pill, WhereBar } from "../components/flow";
import { PageHeader } from "../components/ui";
import { CONNECTIONS, SKILLS } from "@/lib/demo/flow";

export default async function Connect() {
  const { viewer, menu, access } = await menuAccess("connect");
  if (access.state !== "use") return <Gate title={menu.label} who={viewer.name} access={access} />;
  return (
    <div className="max-w-5xl">
      <PageHeader title="연결·Skill 관리" desc="팀원은 이미 Claude를 구독하고 있습니다. 새 웹 서비스 대신 Claude에 Skill(마크다운)과 커넥터(MCP)를 붙여 씁니다. 담당자가 개발 도움 없이 Skill 파일을 고칠 수 있어야 합니다." />
      <WhereBar where={menu.where} who={viewer.name} note={access.note} />
      <section className="panel p-4 mb-4">
        <h2 className="text-[15px] font-semibold mb-2">커넥터·에이전트</h2>
        <table className="grid">
          <thead><tr><th>연결</th><th>하는 일</th><th>상태</th></tr></thead>
          <tbody>{CONNECTIONS.map((c) => <tr key={c.name}><td className="font-medium">{c.name}</td><td className="text-[12px]">{c.role}</td><td><Pill tone={c.status.startsWith("연결됨") || c.status.startsWith("예시") || c.status.startsWith("기존") ? "green" : c.status.startsWith("미연결") ? "gray" : "amber"}>{c.status}</Pill></td></tr>)}</tbody>
        </table>
      </section>
      <section className="panel p-4">
        <h2 className="text-[15px] font-semibold mb-2">작성·검수 Skill</h2>
        <table className="grid">
          <thead><tr><th>파일</th><th>하는 일</th></tr></thead>
          <tbody>{SKILLS.map((s) => <tr key={s.file}><td className="font-mono text-[12px]">{s.file}</td><td className="text-[12px]">{s.does}</td></tr>)}</tbody>
        </table>
        <p className="muted mt-2 text-[12px]">Skill 파일은 예정 구조입니다(README 8장 skill/). 아직 작성 전입니다.</p>
      </section>
    </div>
  );
}
