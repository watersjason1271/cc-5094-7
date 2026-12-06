#!/usr/bin/env node
/*
 * 核心逻辑 Node 校验：与 tools/reference_check.py 交叉核对同一批几何结论。
 * 运行：node tests/run_core_checks.js
 * 产出：reports/node-core-report.json
 */
const fs = require("fs");
const path = require("path");
const DAB = require("../js/core.js");

const ROOT = path.resolve(__dirname, "..");
const load = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));

const docA = load("data/samples/book-backpack-robe.json");
const docB = load("data/samples/book-case-narrow-cuff.json");

const checks = DAB.runChecks(docA);
const matrix = DAB.comboMatrix(docA);
const anaWide = DAB.analyzeFrame(docA, docA.costumes.find((c) => c.id === "robe-pack-wide"),
  docA.actions.find((a) => a.id === "walk"), 2);
const anaB = DAB.analyzeFrame(docB, docB.costumes.find((c) => c.id === "robe-pack-wide"),
  docB.actions.find((a) => a.id === "walk"), 2);
const cmp = DAB.compareSummaries(DAB.summarize(anaWide), DAB.summarize(anaB));
const rows = DAB.inspectorRows(docA, "robe-pack-wide", "handoff", 3);

const assertions = [
  ["步态首尾对位位移=0", checks.results.find((r) => r.id === "gait-loop-align").pass],
  ["肩旋转中心零偏差", checks.results.find((r) => r.id === "shoulder-pivot-recheck").pass],
  ["宽袖遮盖率>=60%", checks.cover.wide >= 0.6, checks.cover.wide],
  ["窄袖遮盖率<50%", checks.cover.narrow < 0.5, checks.cover.narrow],
  ["新镜头接点<=12", checks.contacts.handoffF3 <= 12, checks.contacts.handoffF3],
  ["旧镜头接点<=12", checks.contacts.oldF2 <= 12, checks.contacts.oldF2],
  ["绑定例外Δ≈9.58且超容差", checks.exceptions[0] && checks.exceptions[0].exceeded &&
    Math.abs(checks.exceptions[0].delta - 9.58) < 0.1, checks.exceptions[0]],
  ["A/B 遮盖翻转", cmp.coverFlips === true, { a: cmp.coverRatioA, b: cmp.coverRatioB }],
  ["B 出现 sleeve.R 冲突交点", cmp.markerChanges.some((c) => c.added && c.piece === "sleeve.R")],
  ["逐格审计表含道具行", rows.some((r) => r.category === "道具" && r.resource === "parcel")],
  ["逐格审计表含翻面衣片", rows.some((r) => r.flip === true)],
  ["正交矩阵 4x3=12 组合", matrix.length === 12],
];

let failed = 0;
for (const [name, ok, extra] of assertions) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra !== undefined ? "  " + JSON.stringify(extra) : ""}`);
  if (!ok) failed++;
}

const report = {
  generatedAt: new Date().toISOString(),
  cover: checks.cover, contacts: checks.contacts,
  checkResults: checks.results.map((r) => ({ id: r.id, pass: r.pass, severity: r.severity })),
  matrix, compare: cmp,
  inspectorRowCount: rows.length,
  failedAssertions: failed,
};
fs.writeFileSync(path.join(ROOT, "reports", "node-core-report.json"), JSON.stringify(report, null, 2), "utf8");
console.log(`\n[node] report -> reports/node-core-report.json ; failed=${failed}`);
process.exit(failed ? 1 : 0);
