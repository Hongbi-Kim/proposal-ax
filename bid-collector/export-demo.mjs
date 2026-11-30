// 시연 사이트용 스냅샷: run.mjs 결과(out/state.json)에서 나라장터 공개 필드만 뽑아 lib/demo/bids.ts 로 쓴다.
//   node bid-collector/run.mjs --reset --days 28 && node bid-collector/export-demo.mjs
// 넣지 않는 것: 사람 칸(1차 검토·메모·Go/No-go·판단일), 시트 주소, 인증키, 담당자 연락처
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const core = require("./core.cjs");
const here = path.dirname(new URL(import.meta.url).pathname);
const state = JSON.parse(fs.readFileSync(path.join(here, "out", "state.json"), "utf8"));

const pick = (t, names) => {
  const h = t.header;
  return t.rows.map((r) => Object.fromEntries(names.map((n) => [n, r[h.indexOf(n)] ?? ""])));
};
const list = pick(state.list, ["공고번호", "공고상태", "공고종류", "공고명", "공고기관", "분류", "입찰마감", "개찰일시", "추정가격", "RFP파일명", "매칭"])
  .map((r) => ({ no: r.공고번호, status: r.공고상태, kind: r.공고종류, name: r.공고명, org: r.공고기관, cls: r.분류, close: String(r.입찰마감 || r.개찰일시).slice(0, 16), closeBy: r.입찰마감 ? "입찰마감" : "개찰일시", price: Number(r.추정가격) || 0, rfp: r.RFP파일명, match: r.매칭 }))
  .sort((a, b) => a.close.localeCompare(b.close));

const excl = pick(state.excl, ["공고명", "분류", "제외사유"]);
const kinds = [/^제외 분류/, /^제외어/, /^포함어\(기술\)/, /^포함어\(교육\)/, /^이미 마감/];
const exclSamples = kinds.flatMap((re) => excl.filter((e) => re.test(e.제외사유)).slice(0, 2)).map((e) => ({ name: e.공고명, cls: e.분류, reason: e.제외사유 }));
const exclCounts = Object.fromEntries(["제외 분류", "제외어", "포함어(기술) 없음", "포함어(교육) 없음", "이미 마감"].map((k) => [k, excl.filter((e) => e.제외사유.startsWith(k.replace(/ 없음$/, ""))).length]));

const lh = state.log.header;
const last = state.log.rows[state.log.rows.length - 1];
const log = Object.fromEntries(lh.map((h, i) => [h, last[i]]));
const atchRfp = state.atch.rows.filter((r) => r[6] === "Y").length;

const cfg = core.DEFAULT_CONFIG;
const snapshot = {
  asOf: String(log["실행시각"]).slice(0, 16),
  window: log["조회구간"],
  log: { calls: log["API호출"], fetched: log["조회건수"], merged: log["공고(중복제거)"], kept: log["통과"], excluded: log["제외"] },
  list,
  rfpCount: list.filter((r) => r.rfp).length,
  atchRfp,
  exclCounts,
  exclSamples,
  keywords: { queries: cfg.queries, includeA: cfg.includeA.length, includeB: cfg.includeB.length, excludeClasses: cfg.excludeClasses.length, excludeWords: cfg.excludeWords.length },
};

const out = `// 자동 생성 — bid-collector/export-demo.mjs. 나라장터 공개 데이터만(사람 칸·시트 주소·연락처 없음).
// 실제 운영 시트의 같은 날 수집 결과와 같은 규칙으로 로컬에서 다시 조회한 스냅샷입니다.
export const BID_SNAPSHOT = ${JSON.stringify(snapshot, null, 2)} as const;
`;
fs.writeFileSync(path.join(here, "..", "lib", "demo", "bids.ts"), out);
console.log("lib/demo/bids.ts:", list.length, "건, 제외 샘플", exclSamples.length, "건, 기준", snapshot.asOf);
