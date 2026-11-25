import { menuAccess } from "../viewer";
import { Chat, Gate, Pill, WhereBar } from "../components/flow";
import { PageHeader } from "../components/ui";
import { REQUESTS, SLACK_SAMPLE, type PersonaName } from "@/lib/demo/flow";

export default async function Requests() {
  const { viewer, menu, access } = await menuAccess("requests");
  if (access.state !== "use") return <Gate title={menu.label} who={viewer.name} access={access} />;
  const me = viewer.name as PersonaName;
  const sender = me === "서하늘";
  const rows = sender ? REQUESTS : REQUESTS.filter((r) => r.to === me);
  return (
    <div className="max-w-6xl">
      <PageHeader title="④ 필요자료 요청·승인" desc="Claude가 공동 리스트를 읽고 A-01에 필요한 자료를 보유(재사용)와 미보유(발급)로 나눕니다. 보유 자료는 파일명과 함께 요청하고, 승인되면 리스트를 갱신합니다." />
      <WhereBar where={menu.where} who={viewer.name} note={access.note} />

      <section className="panel p-4 mb-4 space-y-2 bg-stone-50">
        {sender ? (
          <>
            <Chat from="서하늘" side="right">A-01에 필요한 자료 정리해서 담당자한테 요청 보내 줘</Chat>
            <Chat from="Claude · 자료 요청 Skill">
              필요자료 {REQUESTS.length}건: 보유 {REQUESTS.filter((r) => r.kind === "보유(재사용)").length}건, 발급 필요 {REQUESTS.filter((r) => r.kind === "미보유(발급)").length}건입니다.
              대외 발급(실적증명서 재발급)은 최대 1주가 걸려 입찰일에서 역산한 기한을 Calendar에 넣었습니다. 아래 요청문을 보낼까요?
            </Chat>
          </>
        ) : null}
        <div className="muted text-[11px]">{sender ? "발송된 요청 예시 (슬랙 → 문가람)" : `${me}님이 받은 메시지 예시`}</div>
        <Chat from={me === "오은재" ? "서하늘 (이메일)" : "서하늘 (슬랙)"}>
          <pre className="whitespace-pre-wrap font-sans">{me === "오은재"
            ? `[A-01 단국대 리빙랩] 자료 요청드립니다
1. 4대보험 가입자 요약(2025-12) — 보유 파일: 4대보험_가입자_요약_2512.xlsx
   임직원 수 기준일 확인도 부탁드립니다(소개서 42명 / 지난 제안서 39명).
2. 신용평가등급 확인서, 통신대기업B 실적증명서 재발급 — 발급 일정 공유 부탁드립니다.
올리실 곳: Drive/원본/오은재/ (권한: 오은재·서하늘·대표, T1)`
            : SLACK_SAMPLE.text}</pre>
        </Chat>
        {!sender ? <Chat from={me} side="right">✓ 확인했습니다. 오늘 올릴게요.</Chat> : null}
      </section>

      <section className="panel p-4">
        <h2 className="text-[15px] font-semibold mb-2">{sender ? "요청 문서 (Drive/공용/요청 문서(A-01))" : "받은 요청"}</h2>
        <table className="grid">
          <thead><tr><th>요청</th>{sender ? <th>받는 사람</th> : null}<th>채널</th><th>구분</th><th>민감도</th><th>기한</th><th>상태</th><th>기록</th>{!sender ? <th></th> : null}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><div className="font-medium">{r.item}</div>{r.fileHint ? <div className="muted font-mono text-[11px]">보유 파일: {r.fileHint}</div> : null}</td>
                {sender ? <td>{r.to}</td> : null}
                <td>{r.channel}</td>
                <td><Pill tone={r.kind === "보유(재사용)" ? "green" : "amber"}>{r.kind}</Pill></td>
                <td><Pill>{r.sensitivity}</Pill></td>
                <td className="whitespace-nowrap">{r.due}</td>
                <td><Pill>{r.status}</Pill></td>
                <td className="text-[12px]">{r.log}</td>
                {!sender ? <td>{r.status === "승인·업로드 완료" ? null : <button className="btn whitespace-nowrap">승인·업로드</button>}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
        {!sender ? <p className="muted mt-2 text-[12px]">버튼은 시연용입니다. 실제로는 슬랙 ✓ 반응이나 이메일 답장 후 Drive 권한 폴더에 올리면, 에이전트가 주기 실행 때 상태를 반영합니다. T1·T2 자료는 본인 권한 폴더에만 올립니다.</p> : null}
      </section>
    </div>
  );
}
