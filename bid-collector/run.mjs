// 로컬 실행: 실제 나라장터 API 를 조회해 시트와 같은 표를 out/ 에 CSV 로 만든다.
//   node bid-collector/run.mjs            최근 7일
//   node bid-collector/run.mjs --days 28  최근 28일(7일 단위로 나눠 조회)
//   --reset                               out/state.json 을 지우고 처음부터
// 같은 out/state.json 을 이어 쓰므로 두 번 실행하면 신규/변경/유지 판정을 확인할 수 있다.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const core = require("./core.cjs");
const here = path.dirname(new URL(import.meta.url).pathname);
const outDir = path.join(here, "out");
const statePath = path.join(outDir, "state.json");

const args = process.argv.slice(2);
const days = Number(args[args.indexOf("--days") + 1]) || 7;
if (args.includes("--reset")) fs.rmSync(statePath, { force: true });

function readKey() {
  if (process.env.G2B_SERVICE_KEY) return process.env.G2B_SERVICE_KEY;
  const env = fs.readFileSync(path.join(here, "..", ".env.local"), "utf8");
  const m = env.match(/^G2B_SERVICE_KEY=(.+)$/m);
  if (!m) throw new Error(".env.local 에 G2B_SERVICE_KEY 가 없습니다");
  return m[1].trim();
}
const http = (url) => execFileSync("curl", ["-s", "--max-time", "30", url], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

fs.mkdirSync(outDir, { recursive: true });
const saved = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, "utf8")) : {};
const names = { list: "공고목록", detail: "공고상세", atch: "첨부파일", excl: "제외공고", log: "수집로그", result: "낙찰결과" };
const tables = {};
for (const k of Object.keys(names)) tables[k] = core.memTable(saved[k]?.header, saved[k]?.rows);

const now = new Date();
const from = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
const key = readKey();
const summary = core.runCollect({ http, key, config: null, from, to: now, now, tables });
// 대표 Go 공고의 개찰·낙찰(낙찰결과). 로컬에서는 out/state.json 의 「대표 Go/No-go」 칸이나 --go 공고번호 로 시험
for (const no of args.filter((a, i) => args[i - 1] === "--go")) {
  const h = tables.list.header();
  const r = tables.list.rows().find((x) => x[0] === no);
  if (r) { while (r.length < h.length) r.push(""); r[h.indexOf("대표 Go/No-go")] = "Go"; }
}
const bizno = process.env.COMPANY_BIZNO || (fs.readFileSync(path.join(here, "..", ".env.local"), "utf8").match(/^COMPANY_BIZNO=(.+)$/m) || [])[1] || "";
const results = core.runResults({ http, key, bizno: bizno.trim(), now, tables });

const state = {};
for (const [k, label] of Object.entries(names)) {
  state[k] = { header: tables[k].header(), rows: tables[k].rows() };
  const csv = [state[k].header, ...state[k].rows].map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  fs.writeFileSync(path.join(outDir, `${label}.csv`), "﻿" + csv);
}
fs.writeFileSync(statePath, JSON.stringify(state));

const { windows, errors, ...rest } = summary;
console.log("조회 구간:", windows.map((w) => `${w.bgn}~${w.end}`).join(", "));
console.log(rest);
console.log("낙찰결과:", { targets: results.targets, checked: results.checked, appended: results.appended, updated: results.updated, calls: results.calls, errors: results.errors });
if (errors.length) console.log("오류:", errors);
console.log("출력:", outDir);
