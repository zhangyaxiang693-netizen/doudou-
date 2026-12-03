import assert from "node:assert/strict";
import test from "node:test";
import {
  S_HEADER_TITLE_MAX_WIDTH,
  getFittingSHeaderTitleInsertion,
  getSHeaderTitleFontScale,
  isSHeaderTitleOverflow,
  normalizeSHeaderTitle,
} from "../s-header-title-layout.js";

const measure = (value) => Array.from(value).reduce(
  (width, char) => width + (/[A-Za-z0-9 ]/.test(char) ? 30 : 65), 0,
);

test("single-line S title blocks a line break and measures width instead of character count", () => {
  assert.equal(S_HEADER_TITLE_MAX_WIDTH, 686);
  assert.equal(isSHeaderTitleOverflow("双旦大促", measure), false);
  assert.equal(isSHeaderTitleOverflow("双旦\n大促", measure), true);
  assert.equal(isSHeaderTitleOverflow("双旦\r\n大促", measure), true);
  assert.equal(isSHeaderTitleOverflow("好礼天天抽赢千元流量券", measure), true);
  assert.equal(isSHeaderTitleOverflow("abcdefghijklmnopqr", measure), false);
});

test("single-line paste preserves the existing suffix and accepts only what fits", () => {
  const value = "好礼抽赢千元流量券";
  const insertion = getFittingSHeaderTitleInsertion(value, 2, 2, "天天天天", measure);
  assert.equal(insertion, "天");
  const result = `${value.slice(0, 2)}${insertion}${value.slice(2)}`;
  assert.equal(result.endsWith("流量券"), true);
  assert.equal(isSHeaderTitleOverflow(result, measure), false);
  assert.equal(getFittingSHeaderTitleInsertion("双旦大促", 4, 4, "\n", measure), "");
});

test("legacy multiline copy becomes one line without deleting words", () => {
  const oldTitle = "双旦大促完成任务\n赢888元流量大奖";
  const title = normalizeSHeaderTitle(oldTitle);
  assert.equal(title, "双旦大促完成任务 赢888元流量大奖");
  const scale = getSHeaderTitleFontScale(title, measure);
  assert.ok(scale < 1);
  assert.ok(measure(title) * scale <= S_HEADER_TITLE_MAX_WIDTH);
  assert.equal(getSHeaderTitleFontScale("双旦大促", measure), 1);
});
