import { cookies } from "next/headers";
import { ACCESS, MENU, PERSONAS, type MenuKey, type PersonaName } from "@/lib/demo/flow";

export { PERSONAS };

/** 자료 열람 범위(이전 화면 호환용). 시연 화면은 lib/demo/flow.ts의 ACCESS를 쓴다 */
type ViewerScope = { role: "운영" | "자료제공" | "사실검토" | "결정" | "관리"; canSeePersonal: boolean; canSeeRestricted: boolean };
const SCOPE: Record<PersonaName, ViewerScope> = {
  서하늘: { role: "운영", canSeePersonal: false, canSeeRestricted: false },
  권도윤: { role: "결정", canSeePersonal: true, canSeeRestricted: true },
  문가람: { role: "자료제공", canSeePersonal: true, canSeeRestricted: false },
  오은재: { role: "자료제공", canSeePersonal: true, canSeeRestricted: false },
};

export async function currentViewer() {
  const name = (await cookies()).get("viewer")?.value ?? "서하늘";
  const persona = PERSONAS.find((p) => p.name === name) ?? PERSONAS[0];
  return { ...persona, access: SCOPE[persona.name] };
}

/** 현재 사용자의 메뉴 접근 상태 */
export async function menuAccess(key: MenuKey) {
  const v = await currentViewer();
  return { viewer: v, menu: MENU.find((m) => m.key === key)!, access: ACCESS[v.name][key] };
}
