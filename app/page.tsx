import { redirect } from "next/navigation";
import { currentViewer } from "./viewer";
import { ACCESS, MENU, type PersonaName } from "@/lib/demo/flow";

/** 첫 주소: 별도 요약 화면 없이, 지금 역할이 쓰는 첫 단계로 보낸다 (서하늘·대표 → ①, 문가람·오은재 → ③) */
export default async function Home() {
  const viewer = await currentViewer();
  const acc = ACCESS[viewer.name as PersonaName];
  const first = MENU.find((m) => acc[m.key].state === "use") ?? MENU[0];
  redirect(first.href);
}
