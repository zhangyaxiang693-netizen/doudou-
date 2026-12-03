import assert from "node:assert/strict";
import { test } from "node:test";
import { getSelectedExportEntries } from "./export-selection.js";
import * as exportSelection from "./export-selection.js";

const entries = [
  { id: "header-a", fileName: "默认.png", filePath: "头图/默认.png" },
  { id: "task-done", fileName: "默认.png", filePath: "任务/已完成/默认.png" },
  { id: "fallback", fileName: "默认.png", filePath: "兜底页/默认.png" },
];

test("selection spans modules and pages without mixing identical filenames", () => {
  const original = structuredClone(entries);
  assert.deepEqual(getSelectedExportEntries(entries, ["fallback", "header-a"]), [entries[0], entries[2]]);
  assert.deepEqual(entries, original);
});

test("repeated IDs export once in catalogue order", () => {
  assert.deepEqual(getSelectedExportEntries(entries, ["task-done", "header-a", "task-done"]), entries.slice(0, 2));
  assert.deepEqual(getSelectedExportEntries(entries, []), []);
});

test("missing cuts fail instead of silently downloading a partial selection", () => {
  assert.throws(() => getSelectedExportEntries(entries, ["header-a", "missing"]), /重新选择/);
});

test("selection requires an array of nonempty string IDs", () => {
  for (const ids of [null, "header-a", [null], [1], [""], [" "]]) {
    assert.throws(() => getSelectedExportEntries(entries, ids), /选择参数无效/);
  }
});

test("all animated resource popup styles offer GIF downloads", () => {
  assert.equal(typeof exportSelection.isAnimatedResourceExportEntry, "function");
  for (const schemaId of [
    "挂件", "下单页弹窗", "挽留页弹窗", "详情页弹窗",
    "下单页弹窗-券提醒", "下单页弹窗-活动奖励", "挽留页弹窗-即将过期",
  ]) {
    assert.equal(exportSelection.isAnimatedResourceExportEntry({ node: { schemaId } }, "resource"), true, schemaId);
  }
});

test("static resources do not offer GIF and legacy popup aliases still do", () => {
  assert.equal(typeof exportSelection.isAnimatedResourceExportEntry, "function");
  for (const schemaId of ["顶部banner", "个人中心banner", "消耗返卡片", "消耗返卡片-2档", "下单页弹窗-中奖提醒"]) {
    assert.equal(exportSelection.isAnimatedResourceExportEntry({ node: { schemaId } }, "resource"), false, schemaId);
  }
  for (const schemaId of ["资源弹窗1", "资源弹窗2"]) {
    assert.equal(exportSelection.isAnimatedResourceExportEntry({ sourceNode: { schemaId } }, "resource"), true);
  }
  assert.equal(exportSelection.isAnimatedResourceExportEntry({ node: { schemaId: "下单页弹窗" } }, "venue"), false);
  assert.equal(exportSelection.isAnimatedResourceExportEntry(null, "resource"), false);
});
