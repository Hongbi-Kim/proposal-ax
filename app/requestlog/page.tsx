import { menuAccess } from "../viewer";
import { Chat, Gate, Pill, WhereBar } from "../components/flow";
import { PageHeader } from "../components/ui";
import { SheetTabs } from "../components/sheet-tabs";
import { Tabs } from "../components/tabs";
import { type PersonaName } from "@/lib/demo/flow";
import { COLLECT_CHECK } from "@/lib/demo/skillc";
import { requestSheet } from "@/lib/demo/requestsheet";

export default async function RequestLog() {
  const { viewer, menu, access } = await menuAccess("requestlog");
  if (access.state !== "use") return <Gate title={menu.label} who={viewer.name} access={access} />;
  const me = viewer.name as PersonaName;
  const supplier = me === "문가람" || me === "오은재";
  const mine = COLLECT_CHECK.filter((c) => c.owner === me);

  const overdue = COLLECT_CHECK.filter((c) => c.state === "아직" && c.due <= "10-23");
  const s5 = (
    <section className="panel p-4">
      <h2 className="text-[15px] font-semibold mb-2">취합 확인 — 10-24 (외부 발급 기한 다음 날)</h2>
      <div className="space-y-2 bg-stone-50 rounded p-3 mb-3">
        <Chat from="서하늘" side="right">A-01 요청한 자료 다 올라왔어?</Chat>
        <Chat from="Claude · 자료 요청 Skill">
          요청 기록의 「필요 자료」 탭, 스레드 답장 번호(read_thread, 멘션한 사람 답만), 취합_T#/자료 ID 폴더를 맞춰 봤습니다(T1·T2는 파일 이름만 봄). 받음 {COLLECT_CHECK.filter((c) => c.state === "받음").length}건 · 아직 {COLLECT_CHECK.filter((c) => c.state === "아직").length}건 · 확인 필요 {COLLECT_CHECK.filter((c) => c.state === "확인 필요").length}건. 시트의 상태·받은 파일·확인일 칸만 고쳤고, 받은 자료는 update_request(received)로 알림 대상에서 뺐습니다.
        </Chat>
      </div>
      <table className="grid">
        <thead><tr><th>자료</th><th>담당자</th><th>기한</th><th>스레드 답</th><th>상태</th><th>폴더에 있는 파일</th></tr></thead>
        <tbody>{COLLECT_CHECK.map((c) => <tr key={c.item}><td>{c.item}</td><td>{c.owner}</td><td>{c.due}</td><td className="text-[12px]">{c.reply}</td><td><Pill>{c.state}</Pill></td><td className="muted text-[12px]">{c.file ?? "-"}</td></tr>)}</tbody>
      </table>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="rounded border border-[var(--line)] bg-stone-50 p-3">
          <div className="muted mb-1 text-[11px]">다시 알림 · 기한 지남 → @서하늘 (매일 아침 run_daily가 보냄)</div>
          <pre className="whitespace-pre-wrap font-sans text-[12px]">{`@서하늘 ${overdue.map((c) => c.item).join(", ")} 기한(10/23)이 지났고 미회신입니다. 이 공고 미회신 ${overdue.length}건 — 요청 기록: (시트 링크)`}</pre>
        </div>
        <div className="rounded border border-[var(--line)] bg-stone-50 p-3">
          <div className="muted mb-1 text-[11px]">확인 필요 → 다시 올려 달라고 요청</div>
          <pre className="whitespace-pre-wrap font-sans text-[12px]">{`@문가람 팀장님, 하예린 이력서가 스페이스에 첨부됐습니다. 채팅방 첨부는 지우고 공유 메일로 받은 취합_T2/HR-003 폴더에 올려 주세요. (find_attachments로 찾음)
@오은재 팀장님, 올려 주신 파일이 보증보험 '견적서'입니다. 증권 발급 후 같은 폴더에 올려 주세요.`}</pre>
        </div>
      </div>
      <p className="muted mt-2 text-[12px]">답장 번호만 보내고 폴더에 파일이 없으면 &apos;받음&apos;으로 하지 않습니다. 발급일이 6개월 이내인지 같은 내용 확인은 사람이 합니다. 다시 알림은 Skill이 직접 보내지 않고 chat-space의 run_daily가 매일 보냅니다: 기한 하루 전 담당자, 지나면 서하늘(미회신 건수만), 마감 D-7·3·1 공지.</p>
    </section>
  );

  return (
    <div className="max-w-6xl">
      <PageHeader title="④-2 요청 기록·취합 (Skill C)" desc="④에서 요청을 보내면 자료 요청 Skill이 공고 폴더에 요청기록 시트를 만들고, 취합 상황을 이 시트에 적습니다." points={["시트 탭 5개: 요약 · RFP 요구사항 · 일정 · 필요 자료 · 요청 기록", "서하늘이 「자료 다 올라왔어?」라고 하면 취합 폴더와 스레드 답을 맞춰 보고 상태 칸만 고칩니다.", "기한이 다가오거나 지난 자료는 다시 알림을 보냅니다."]} />
      <WhereBar where={menu.where} who={viewer.name} note={access.note} />
      <div className="mb-2 flex justify-end gap-1"><Pill>Skill v0.4</Pill></div>

      <Tabs
        labels={["📊 요청기록 시트", supplier ? "✅ 내 요청 상태" : "✅ 취합 확인 · 다시 알림"]}
        panels={[
          (
      <section>
        <h2 className="mb-1 text-[15px] font-semibold">📊 03_공고별/A-01/요청기록_A-01 <span className="muted text-[12px] font-normal">— 최신(10-24 취합 확인 뒤) · 아래 탭을 눌러 넘겨 보세요</span></h2>
        <SheetTabs title="요청기록_A-01" tabs={requestSheet("checked")} initial={3} highlightCol="상태" />
        <details className="mt-2">
          <summary className="cursor-pointer text-[12px] text-stone-600">10-19 보낸 직후의 시트 보기(상태가 모두 &apos;요청함&apos;)</summary>
          <div className="mt-2"><SheetTabs title="요청기록_A-01 (10-19)" tabs={requestSheet("sent")} initial={3} highlightCol="상태" /></div>
        </details>
      </section>
          ),
          supplier ? (
        <section className="panel p-4">
          <h2 className="mb-2 text-[15px] font-semibold">내 요청 상태 ({mine.length}건)</h2>
          <table className="grid">
            <thead><tr><th>자료</th><th>기한</th><th>내 답</th><th>상태</th><th>폴더 확인</th></tr></thead>
            <tbody>{mine.map((c) => <tr key={c.item}><td className="font-medium">{c.item}</td><td>{c.due}</td><td className="text-[12px]">{c.reply}</td><td><Pill>{c.state}</Pill></td><td className="muted text-[12px]">{c.file ?? "-"}</td></tr>)}</tbody>
          </table>
          <p className="muted mt-2 text-[12px]">요청 메시지는 ④ 자료 요청(공고 스페이스 스레드)에서 봅니다. 버튼만 누르고 폴더에 파일이 없으면 &apos;받음&apos;이 되지 않습니다.</p>
        </section>
          ) : s5,
        ]}
      />
    </div>
  );
}
