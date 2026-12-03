import test from "node:test";
import assert from "node:assert/strict";

import {
  buildConsumptionReturnRowsFromSheets,
  getConsumptionReturnFeishuValues,
  normalizeResourceFeishuLookupName,
  parseConsumptionReturnCell,
} from "./resource-feishu-import.js";

function buildAdapted(rows, versions) {
  return {
    rows: [["模块", "字段", ...versions], ...rows],
    versions,
  };
}

test("reads three tier amounts and module title from the consumption-return table", () => {
  const adapted = buildAdapted(
    [
      ["核心玩法｜抽奖消耗返", "模块标题", "消耗达标赢流量券"],
      ["核心玩法｜抽奖消耗返", "第1档奖励金额", "20"],
      ["核心玩法｜抽奖消耗返", "第2档奖励金额", "40"],
      ["核心玩法｜抽奖消耗返", "第3档奖励金额", "60"],
      ["核心玩法｜抽奖消耗返", "第1档 · 消耗门槛", "30"],
    ],
    ["默认版本"],
  );
  const values = getConsumptionReturnFeishuValues(adapted);
  assert.deepEqual(values.amounts, [["20"], ["40"], ["60"]]);
  assert.deepEqual(values.thresholds, [["30"], null, null]);
  assert.deepEqual(values.title, ["消耗达标赢流量券"]);
});

test("maps multiple audience versions to their own amount values", () => {
  const adapted = buildAdapted(
    [
      ["消耗返", "金额1", "20", "30"],
      ["消耗返", "金额2", "40", "80"],
      ["消耗返", "金额3", "60", "120"],
    ],
    ["人群1", "人群2"],
  );
  const values = getConsumptionReturnFeishuValues(adapted);
  assert.deepEqual(values.amounts, [
    ["20", "30"],
    ["40", "80"],
    ["60", "120"],
  ]);
  assert.equal(values.title, null);
});

test("ignores rows from unrelated modules and missing tiers", () => {
  const adapted = buildAdapted(
    [
      ["头图", "模块标题", "好礼天天抽"],
      ["抽奖模块", "金额1", "9"],
    ],
    ["人群1"],
  );
  const values = getConsumptionReturnFeishuValues(adapted);
  assert.deepEqual(values.amounts, [null, null, null]);
  assert.equal(values.title, null);
});

test("normalizes field labels so spec style names also match", () => {
  assert.equal(
    normalizeResourceFeishuLookupName("第1档 · 券金额"),
    normalizeResourceFeishuLookupName("第1档券金额"),
  );
  const adapted = buildAdapted([["消耗返", "第2档 · 券金额", "100"]], ["人群1"]);
  assert.deepEqual(getConsumptionReturnFeishuValues(adapted).amounts, [null, ["100"], null]);
});

test("parses 送满X赠Y cells", () => {
  assert.deepEqual(parseConsumptionReturnCell("送满68赠20"), { threshold: "68", reward: "20" });
  assert.deepEqual(parseConsumptionReturnCell("满599赠160"), { threshold: "599", reward: "160" });
  assert.deepEqual(parseConsumptionReturnCell(""), { threshold: "", reward: "" });
});

test("reads the audience-per-row sheet layout used by the 11月 PRD", () => {
  const adapted = buildConsumptionReturnRowsFromSheets([
    [
      ["人群版本", "第1档·消耗返（门槛1）", "第2档·消耗返（门槛2）", "第3档·消耗返（门槛3）"],
      ["【活动】个人素人-近30天消耗0", "送满68赠20", "送满160赠60", ""],
      ["【活动】个人素人-近30天消耗(0，100]", "送满100赠20", "送满200赠60", ""],
      ["【活动】个人素人-近30天消耗(100，500]", "送满120赠30", "送满300赠80", "送满599赠160"],
    ],
  ]);
  assert.ok(adapted);
  assert.deepEqual(adapted.versions, [
    "【活动】个人素人-近30天消耗0",
    "【活动】个人素人-近30天消耗(0，100]",
    "【活动】个人素人-近30天消耗(100，500]",
  ]);
  const values = getConsumptionReturnFeishuValues(adapted);
  assert.deepEqual(values.amounts, [
    ["20", "20", "30"],
    ["60", "60", "80"],
    ["", "", "160"],
  ]);
  assert.deepEqual(values.thresholds, [
    ["68", "100", "120"],
    ["160", "200", "300"],
    ["", "", "599"],
  ]);
});

test("reads the audience-per-column sheet layout", () => {
  const adapted = buildConsumptionReturnRowsFromSheets([
    [
      ["", "人群1", "人群2"],
      ["模块标题", "消耗达标赢流量券", "消耗达标赢流量券"],
      ["第1档消耗门槛", "满68赠20", "满100赠20"],
      ["第1档金额", "满68赠20", "满100赠20"],
    ],
  ]);
  assert.ok(adapted);
  assert.deepEqual(adapted.versions, ["人群1", "人群2"]);
  const values = getConsumptionReturnFeishuValues(adapted);
  assert.deepEqual(values.amounts, [["20", "20"], null, null]);
  assert.deepEqual(values.thresholds, [["68", "100"], null, null]);
  assert.deepEqual(values.title, ["消耗达标赢流量券", "消耗达标赢流量券"]);
});
