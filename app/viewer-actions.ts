"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

/** 시연 사용자 전환 */
export async function switchViewer(fd: FormData) {
  (await cookies()).set("viewer", String(fd.get("viewer")));
  revalidatePath("/", "layout");
}
