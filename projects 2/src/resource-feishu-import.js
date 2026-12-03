export function normalizeResourceFeishuLookupName(value) {
  return String(value || "")
    .replace(/\s+/g, "")
    .replace(/[【】\[\]（）()「」『』《》]/g, "")
    .replace(/[·・]/g, "")
    .replace(/＋/g, "+")
    .replace(/消耗返回/g, "消耗返")
    .toLowerCase();
}

function pickRowValues(rows, versions, aliases) {
  const wanted = aliases
    .map(normalizeResourceFeishuLookupName)
    .filter(Boolean);
  const row = rows.find(
    (cells) =>
      /消耗返|消返/.test(String(cells[0] || "")) &&
      wanted.includes(normalizeResourceFeishuLookupName(cells[1])),
  );
  if (!row) return null;
  return row
    .slice(2, 2 + Math.max(versions.length, 1))
    .map((value) => String(value || "").trim());
}

export function parseConsumptionReturnCell(value) {
  const text = String(value || "").replace(/\s+/g, "");
  const match = text.match(/满([\d.]+)[^\d]*赠(?:价值)?([\d.]+)/);
  if (match) return { threshold: match[1], reward: match[2] };
  const rewardOnly = text.match(/赠(?:价值)?([\d.]+)/);
  return { threshold: "", reward: rewardOnly?.[1] || "" };
}

function getTierFromHeader(value) {
  const match = String(value || "").match(/第([1-4一二三四])档/);
  if (!match) return 0;
  const map = { 一: 1, 二: 2, 三: 3, 四: 4 };
  return Number(map[match[1]] || match[1]);
}

export function buildConsumptionReturnRowsFromSheets(tables = []) {
  for (const table of tables) {
    const rows = (Array.isArray(table) ? table : []).map((row) =>
      (Array.isArray(row) ? row : []).map((cell) =>
        String(cell == null ? "" : cell).trim(),
      ),
    );
    if (rows.length < 2) continue;
    const header = rows[0];
    const tierColumns = header
      .map((cell, index) => ({ index, tier: getTierFromHeader(cell) }))
      .filter((item) => item.tier);
    if (tierColumns.length && /人群/.test(header[0] || "")) {
      const versions = rows
        .slice(1)
        .map((row) => row[0])
        .filter(Boolean);
      if (!versions.length) continue;
      const tiers = tierColumns.map((item) => item.tier);
      const maxTier = Math.max(...tiers);
      const fields = [];
      for (let tier = 1; tier <= maxTier; tier += 1) {
        const column = tierColumns.find((item) => item.tier === tier);
        const parsed = rows.slice(1).map((row) =>
          column ? parseConsumptionReturnCell(row[column.index]) : { threshold: "", reward: "" },
        );
        fields.push({
          field: `第${tier}档 · 消耗门槛`,
          values: parsed.map((item) => item.threshold),
        });
        fields.push({
          field: `第${tier}档 · 券金额`,
          values: parsed.map((item) => item.reward),
        });
      }
      return {
        module: "核心玩法｜消耗返",
        versions,
        fields,
        rows: [
          ["模块", "字段", ...versions],
          ...fields.map((item) => ["核心玩法｜消耗返", item.field, ...item.values]),
        ],
      };
    }
    const audienceColumns = header
      .map((cell, index) => ({ index, match: String(cell).match(/^人群(\d+)$/) }))
      .filter((item) => item.match);
    if (audienceColumns.length) {
      const versions = audienceColumns.map((item) => header[item.index]);
      const fieldRows = rows.slice(1).filter((row) => row[0]);
      const fields = [];
      let title = null;
      const tierAmounts = new Map();
      const tierThresholds = new Map();
      fieldRows.forEach((row) => {
        const label = row[0];
        if (/模块标题|标题内容/.test(label)) {
          title = {
            field: "模块标题",
            values: audienceColumns.map((item) => row[item.index] || ""),
          };
          return;
        }
        const tier = getTierFromHeader(label);
        if (!tier) return;
        const values = audienceColumns.map((item) => parseConsumptionReturnCell(row[item.index]));
        if (/金额|赠/.test(label)) {
          tierAmounts.set(tier, values.map((v) => v.reward));
        } else if (/门槛|满/.test(label)) {
          tierThresholds.set(tier, values.map((v) => v.threshold));
        }
      });
      if (title) fields.push(title);
      [...new Set([...tierAmounts.keys(), ...tierThresholds.keys()])]
        .sort((a, b) => a - b)
        .forEach((tier) => {
          if (tierThresholds.has(tier)) {
            fields.push({ field: `第${tier}档 · 消耗门槛`, values: tierThresholds.get(tier) });
          }
          if (tierAmounts.has(tier)) {
            fields.push({ field: `第${tier}档 · 券金额`, values: tierAmounts.get(tier) });
          }
        });
      if (!fields.length) continue;
      return {
        module: "核心玩法｜消耗返",
        versions,
        fields,
        rows: [
          ["模块", "字段", ...versions],
          ...fields.map((item) => ["核心玩法｜消耗返", item.field, ...item.values]),
        ],
      };
    }
  }
  return null;
}

export function getConsumptionReturnFeishuValues(adapted) {
  const versions = adapted?.versions || [];
  const rows = (adapted?.rows || []).slice(1);
  return {
    versions,
    title: pickRowValues(rows, versions, ["模块标题", "标题内容"]),
    amounts: [1, 2, 3].map((index) =>
      pickRowValues(rows, versions, [
        `金额${index}`,
        `第${index}档奖励金额`,
        `第${index}档 · 券金额`,
        `第${index}档券金额`,
      ]),
    ),
    thresholds: [1, 2, 3].map((index) =>
      pickRowValues(rows, versions, [
        `消耗金额${index}`,
        `第${index}档消耗门槛`,
        `第${index}档 · 消耗门槛`,
        `第${index}档消耗门槛金额`,
      ]),
    ),
  };
}
