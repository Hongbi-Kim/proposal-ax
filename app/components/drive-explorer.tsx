"use client";

import { useEffect, useMemo, useState } from "react";

export type ExFile = { name: string; materialId?: string; virtual?: boolean;
  /** 시트 탭: 미리보기 행(첫 행 = 제목)과 시연 화면 링크 */
  sheet?: { rows?: string[][]; href?: string; hrefLabel?: string } };
export type ExFolder = { path: string; members: string; grade?: string; canOpen: boolean; files: ExFile[]; note?: string };
export type ExMaterial = { id: string; name: string; owner: string; sensitivity: string; status: string; usedFor: string; note?: string };

type Node = { name: string; path: string; children: Node[]; folder?: ExFolder };

const GRADE_STYLE: Record<string, string> = {
  T1: "bg-red-50 text-red-800 border-red-200",
  T2: "bg-violet-50 text-violet-800 border-violet-200",
  T3: "bg-sky-50 text-sky-800 border-sky-200",
  T4: "bg-stone-100 text-stone-600 border-stone-300",
};

function GradeTag({ g }: { g?: string }) {
  if (!g) return null;
  return <span className={`rounded border px-1 text-[10px] ${GRADE_STYLE[g] ?? GRADE_STYLE.T4}`}>{g}{g === "T1" || g === "T2" ? " 🔒" : ""}</span>;
}

function buildTree(folders: ExFolder[]): Node {
  const root: Node = { name: "root", path: "", children: [] };
  for (const f of folders) {
    const parts = f.path.split("/");
    let cur = root;
    parts.forEach((part, i) => {
      const path = parts.slice(0, i + 1).join("/");
      let next = cur.children.find((c) => c.path === path);
      if (!next) {
        next = { name: part, path, children: [] };
        cur.children.push(next);
      }
      if (i === parts.length - 1) next.folder = f;
      cur = next;
    });
  }
  return root;
}

function find(node: Node, path: string): Node | undefined {
  if (node.path === path) return node;
  for (const c of node.children) {
    const hit = find(c, path);
    if (hit) return hit;
  }
  return undefined;
}

export function DriveExplorer({ folders, materials, offDrive, me }: { folders: ExFolder[]; materials: ExMaterial[]; offDrive: number; me: string }) {
  const tree = useMemo(() => buildTree(folders), [folders]);
  const [path, setPath] = useState("");
  const [picked, setPicked] = useState<{ file: ExFile; folder: ExFolder } | null>(null);
  const [open, setOpen] = useState<Set<string>>(new Set(["02_자료", "03_공고별", "03_공고별/A-01"]));

  // 아래 표의 위치 칸에서 #drive:경로 로 들어오면 그 폴더를 연다
  useEffect(() => {
    const onHash = () => {
      const h = decodeURIComponent(window.location.hash);
      if (!h.startsWith("#drive:")) return;
      const p = h.slice("#drive:".length);
      if (find(tree, p)) {
        setPath(p);
        setPicked(null);
        setOpen((s) => new Set([...s, ...p.split("/").map((_, i, a) => a.slice(0, i + 1).join("/"))]));
        document.getElementById("drive-explorer")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };
    onHash();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [tree]);

  const node = find(tree, path) ?? tree;
  const folder = node.folder;
  const locked = folder ? !folder.canOpen : false;
  const crumbs = path ? path.split("/").map((name, i, a) => ({ name, path: a.slice(0, i + 1).join("/") })) : [];
  const mat = picked?.file.materialId ? materials.find((m) => m.id === picked.file.materialId) : undefined;

  const goto = (p: string) => { setPath(p); setPicked(null); };
  const toggle = (p: string) => setOpen((s) => { const n = new Set(s); if (n.has(p)) n.delete(p); else n.add(p); return n; });

  const TreeItem = ({ n, depth }: { n: Node; depth: number }) => {
    const isOpen = open.has(n.path);
    const active = n.path === path;
    const lockedHere = n.folder ? !n.folder.canOpen : false;
    return (
      <div>
        <div className={`flex items-center gap-1 rounded px-1 py-0.5 ${active ? "bg-[var(--accent)] text-white" : "hover:bg-stone-100"}`} style={{ paddingLeft: depth * 12 + 4 }}>
          {n.children.length ? (
            <button className="w-4 text-[10px]" onClick={() => toggle(n.path)} aria-label={isOpen ? "접기" : "펼치기"}>{isOpen ? "▾" : "▸"}</button>
          ) : <span className="w-4" />}
          <button className="flex flex-1 items-center gap-1 truncate text-left" onClick={() => { goto(n.path); if (n.children.length && !isOpen) toggle(n.path); }}>
            <span>{lockedHere ? "🔒" : n.name.includes("(시트)") ? "📊" : "📁"}</span>
            <span className="truncate">{n.name}</span>
          </button>
        </div>
        {isOpen ? n.children.map((c) => <TreeItem key={c.path} n={c} depth={depth + 1} />) : null}
      </div>
    );
  };

  return (
    <section id="drive-explorer" className="panel mb-4 overflow-hidden">
      <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-2">
        <h2 className="text-[15px] font-semibold">드라이브 폴더 (가상) <span className="muted text-[12px] font-normal">— 클릭해서 들어가 보세요 · {me}님 권한으로 보는 중</span></h2>
        <span className="muted text-[11px]">드라이브에 없는 자료 {offDrive}건(담당자 PC에만·발급 전)은 폴더에 없습니다</span>
      </div>
      <div className="grid min-h-[320px] md:grid-cols-[240px_1fr]">
        <nav className="border-r border-[var(--line)] bg-stone-50 p-2 text-[12px]" aria-label="폴더 트리">
          <button className={`mb-1 flex w-full items-center gap-1 rounded px-1 py-0.5 text-left ${path === "" ? "bg-[var(--accent)] text-white" : "hover:bg-stone-100"}`} onClick={() => goto("")}>🗂 root</button>
          {tree.children.map((c) => <TreeItem key={c.path} n={c} depth={0} />)}
        </nav>

        <div className="p-3">
          <div className="mb-2 flex flex-wrap items-center gap-1 text-[12px]">
            <button className="text-[var(--accent)] hover:underline" onClick={() => goto("")}>root</button>
            {crumbs.map((c) => (
              <span key={c.path} className="flex items-center gap-1"><span className="muted">/</span>
                <button className={c.path === path ? "font-semibold" : "text-[var(--accent)] hover:underline"} onClick={() => goto(c.path)}>{c.name}</button>
              </span>
            ))}
            {folder ? <span className="ml-2 flex items-center gap-1"><GradeTag g={folder.grade} /><span className="muted text-[11px]">권한: {folder.members}</span></span> : null}
          </div>

          {locked ? (
            <div className="rounded border border-dashed border-stone-300 bg-stone-50 p-6 text-center text-[13px] text-stone-600">
              🔒 {me}님은 이 폴더를 열 수 없습니다.<div className="muted mt-1 text-[12px]">폴더가 있다는 것과 권한자({folder?.members})만 보입니다.</div>
            </div>
          ) : (
            <div className="grid gap-3 lg:grid-cols-[1fr_260px]">
              <div>
              {folder?.note ? <div className="mb-2 rounded border border-sky-200 bg-sky-50 px-2 py-1 text-[12px] text-sky-900">ℹ {folder.note}</div> : null}
              <ul className="divide-y divide-[var(--line)] rounded border border-[var(--line)] text-[13px]">
                {node.children.map((c) => {
                  const lk = c.folder ? !c.folder.canOpen : false;
                  return (
                    <li key={c.path}>
                      <button className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-stone-50" onDoubleClick={() => goto(c.path)} onClick={() => goto(c.path)}>
                        <span>{lk ? "🔒" : c.name.includes("(시트)") ? "📊" : "📁"}</span><span className="flex-1">{c.name}</span><GradeTag g={c.folder?.grade} />
                      </button>
                    </li>
                  );
                })}
                {(folder?.files ?? []).map((f) => (
                  <li key={f.name}>
                    <button className={`flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-stone-50 ${picked?.file.name === f.name ? "bg-sky-50" : ""}`} onClick={() => setPicked({ file: f, folder: folder! })}>
                      <span>{f.name.endsWith(".hwpx") || f.name.endsWith(".hwp") ? "📝" : f.name.endsWith(".xlsx") ? "📗" : f.name.endsWith(".pdf") ? "📕" : "📄"}</span>
                      <span className="flex-1">{f.name}</span>
                      {f.virtual ? <span className="rounded border border-dashed border-stone-300 px-1 text-[10px] text-stone-500" title="자료/ 폴더에 없는 시연용 파일">가상</span> : null}
                      {f.materialId ? <span className="muted font-mono text-[10px]">{f.materialId}</span> : null}
                    </button>
                  </li>
                ))}
                {!node.children.length && !(folder?.files ?? []).length ? <li className="muted px-3 py-4 text-center text-[12px]">빈 폴더</li> : null}
              </ul>
              </div>

              <aside className="rounded border border-[var(--line)] bg-stone-50 p-3 text-[12px]">
                {picked ? (
                  <div className="space-y-1">
                    <div className="font-semibold">{picked.file.name}</div>
                    <div className="muted font-mono text-[11px] break-all">{picked.folder.path}</div>
                    {mat ? (
                      <>
                        <div className="mt-2 border-t border-[var(--line)] pt-2 font-semibold">자료 목록 행 {mat.id}</div>
                        <div>{mat.name}</div>
                        <div>담당 {mat.owner} · 민감도 {mat.sensitivity}</div>
                        <div>쓰는 곳: {mat.usedFor}</div>
                        {picked.folder.path.startsWith("03_공고별") && mat.status !== "Drive 업로드됨" ? <div className="text-sky-800">④ 요청으로 받아 이 공고 폴더에 올라온 파일</div> : null}
                        {mat.note ? <div className="text-amber-800">{mat.note}</div> : null}
                        <a className="mt-1 inline-block text-[var(--accent)] hover:underline" href={`/materials#${mat.id}`}>③ 자료 목록에서 보기 →</a>
                      </>
                    ) : picked.file.sheet ? (
                      <div className="mt-2 border-t border-[var(--line)] pt-2">
                        <div className="font-semibold">시트 탭</div>
                        {picked.file.sheet.rows?.length ? (
                          <table className="grid mt-1 text-[10px]">
                            <thead><tr>{picked.file.sheet.rows[0].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                            <tbody>{picked.file.sheet.rows.slice(1).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
                          </table>
                        ) : null}
                        {picked.file.sheet.href ? <a className="mt-1 inline-block text-[var(--accent)] hover:underline" href={picked.file.sheet.href}>{picked.file.sheet.hrefLabel ?? "화면에서 보기 →"}</a> : null}
                      </div>
                    ) : (
                      <div className="muted mt-2">자료 목록에 행이 없는 파일입니다(공고 원문·결과통보·산출물·시트 탭, 또는 리스트에 아직 등록하지 않은 이력서 등).</div>
                    )}
                    <div className="muted mt-2 border-t border-[var(--line)] pt-2 text-[11px]">{picked.file.virtual ? "시연용 가상 파일 — 자료/ 폴더에 없음" : "자료/ 폴더의 실제 파일을 이 위치에 배치"}</div>
                  </div>
                ) : (
                  <div className="muted">파일을 클릭하면 자료 목록의 어느 행인지 보여 줍니다.<div className="mt-2">AI가 읽는 범위: T1은 원본을 읽지 않고 값만, T2는 투입 후보만, T3·T4는 읽음.</div></div>
                )}
              </aside>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
