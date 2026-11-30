// core.cjs + gas.js → dist/Code.gs (Apps Script 에 그대로 붙여 넣는 파일)
//   node bid-collector/build.mjs
import fs from "node:fs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const core = fs.readFileSync(path.join(here, "core.cjs"), "utf8");
const gas = fs.readFileSync(path.join(here, "gas.js"), "utf8");
const banner = "// 자동 생성 파일 — 직접 고치지 말고 bid-collector/core.cjs·gas.js 를 고친 뒤 build.mjs 를 다시 실행하세요.\n";
fs.mkdirSync(path.join(here, "dist"), { recursive: true });
fs.writeFileSync(path.join(here, "dist", "Code.gs"), banner + core + "\n\n" + gas);
fs.writeFileSync(
  path.join(here, "dist", "appsscript.json"),
  JSON.stringify({ timeZone: "Asia/Seoul", runtimeVersion: "V8", exceptionLogging: "STACKDRIVER" }, null, 2) + "\n",
);
console.log("dist/Code.gs, dist/appsscript.json 생성");
