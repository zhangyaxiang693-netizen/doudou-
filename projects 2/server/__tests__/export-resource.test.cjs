const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const { PNG } = require("pngjs");
const { ExportRenderer } = require("../export-renderer.cjs");

const enabled = process.env.EXPORT_VISUAL_TESTS === "1";
const cases = [
  ["挂件", "挂件", { buttonText: "抽888好礼", mainVisualImage: "subject-5" }],
  ["下单页弹窗", "下单", { headlineText: "投DOU+赢奖\n抽888流量", campaignText: "DOU+双节狂欢投", subtitleText: "千元流量券等你抽", mainVisualImage: "subject-5", buttonText: "立即参与" }],
  ["详情页弹窗", "详情", { headlineText: "完成任务\n抽流量好礼", campaignText: "DOU+双节狂欢投", mainVisualImage: "custom-2", buttonText: "立即参与" }],
  ["挽留页弹窗", "挽留", { headlineText: "投一单DOU+\n抽千元流量", campaignText: "DOU+双节狂欢投", mainVisualImage: "subject-5", buttonText: "立即参与" }],
  ["下单页弹窗-券提醒", "券提醒", { headlineText: "你有流量券\n待使用", mainVisualImage: "custom-3", buttonText: "立即使用" }],
  ["下单页弹窗-活动奖励", "活动奖励", { headlineText: "活动奖励\n还没抽", subtitleText: "快去用", mainVisualImage: "custom-4", buttonText: "立即抽奖" }],
  ["挽留页弹窗-即将过期", "即将过期", { headlineText: "抽奖机会\n即将过期", mainVisualImage: "custom-1", buttonText: "立即抽奖" }],
  ["顶部banner", "顶部", { headlineText: "好礼天天抽 赢888流量", campaignText: "DOU+双节狂欢投", mainVisualImage: "subject-5", buttonText: "立即参与" }],
  ["个人中心banner", "个人中心", { headlineText: "完成任务 抽888好礼", campaignText: "DOU+双节狂欢投", mainVisualImage: "custom-2", buttonText: "立即参与" }],
  ["消耗返卡片", "消耗返三档", { firstAmountText: "68", secondAmountText: "128", thirdAmountText: "188", buttonText: "立即报名" }],
  ["消耗返卡片-2档", "消耗返两档", { firstAmountText: "68", secondAmountText: "188", buttonText: "查看详情" }],
];
function jobFor(schemaId, index, props) {
  return {
    id: `resource-font-${index}`, owner_id: "resource-export-acceptance",
    input_json: {
      format: "zip", selection: { kind: "all" }, filename: "资源位.zip",
      snapshot: { schemaVersion: 3, editor: {
        workflowType: "resource", guidedPageThemeId: index % 2 ? "daily-cyan" : "pink",
        pages: [{ id: "resource-page", name: "资源位验收", colorThemeId: index % 2 ? "daily-cyan" : "pink",
          nodes: [{ id: `resource-${index}`, schemaId, type: "atom", props }] }],
      } },
    },
  };
}
async function textLayout(page) {
  return page.locator("[data-server-capture]").evaluate((root) => {
    const clipped = [];
    const textRegions = [];
    const rootBox = root.getBoundingClientRect();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.textContent.trim()) continue;
      if (node.parentElement.closest("svg, style, script")) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const rect = range.getBoundingClientRect();
      textRegions.push({
        x: Math.max(0, Math.floor(rect.left - rootBox.left)),
        y: Math.max(0, Math.floor(rect.top - rootBox.top)),
        right: Math.min(rootBox.width, Math.ceil(rect.right - rootBox.left)),
        bottom: Math.min(rootBox.height, Math.ceil(rect.bottom - rootBox.top)),
        color: getComputedStyle(node.parentElement).color.match(/[\d.]+/g).slice(0, 3).map(Number),
      });
      for (let parent = node.parentElement; parent && root.contains(parent); parent = parent.parentElement) {
        const style = getComputedStyle(parent);
        if (!["hidden", "clip"].includes(style.overflowX)) continue;
        const box = parent.getBoundingClientRect();
        for (let index = 0; index < node.length; index++) {
          if (!node.textContent[index].trim()) continue;
          const range = document.createRange();
          range.setStart(node, index); range.setEnd(node, index + 1);
          const rect = range.getBoundingClientRect();
          if (rect.left < box.left - 1 || rect.right > box.right + 1) clipped.push(node.textContent[index]);
        }
      }
    }
    return { text: root.textContent.replace(/\s/g, ""), clipped, textRegions };
  });
}
function textPixelsMatch(coldBytes, warmBytes, regions) {
  const cold = PNG.sync.read(coldBytes);
  const warm = PNG.sync.read(warmBytes);
  if (cold.width !== warm.width || cold.height !== warm.height) return false;
  for (const { x, y, right, bottom, color } of regions) {
    let stable = true;
    for (let row = y; row < bottom; row++) {
      for (let channel = (row * cold.width + x) * 4; channel < (row * cold.width + right) * 4; channel++) {
        if (Math.abs(cold.data[channel] - warm.data[channel]) > 1) stable = false;
      }
    }
    if (stable) continue;
    let ink = 0;
    for (let row = y; row < bottom; row++) {
      const start = (row * cold.width + x) * 4;
      const end = (row * cold.width + right) * 4;
      for (let pixel = start; pixel < end; pixel += 4) {
        const isInk = (data) => data[pixel + 3] > 250 &&
          color.reduce((distance, value, channel) => distance + Math.abs(data[pixel + channel] - value), 0) <= 15;
        const a = isInk(cold.data), b = isInk(warm.data);
        if (a !== b) return false;
        if (a) ink++;
      }
    }
    if (right > x && bottom > y && !ink) return false;
  }
  return true;
}
test("resource PNG preserves custom text with cold and cached fonts in every resource style", {
  skip: !enabled && "set EXPORT_VISUAL_TESTS=1 after npm run build",
}, async (t) => {
  const renderer = new ExportRenderer();
  t.after(() => renderer.close());
  for (const [index, [schemaId, label, props]] of cases.entries()) {
    const job = jobFor(schemaId, index, props);
    const entries = await renderer.plan(job);
    const item = entries.find(entry => entry.id.includes(`__resource-${index}__`));
    assert.ok(item, schemaId);
    const cold = await renderer.capture(job, item);
    const layout = await textLayout(renderer.page);
    for (const [key, value] of Object.entries(props)) {
      if (!/^(buttonText|headlineText|campaignText|subtitleText|.*AmountText)$/.test(key)) continue;
      assert.ok(layout.text.includes(value.replace(/\s/g, "")), `${schemaId} keeps ${key}: ${value}`);
    }
    assert.deepEqual(layout.clipped, [], `${schemaId} must not clip text horizontally`);
    const warm = await renderer.capture(job, item);
    assert.deepEqual(await textLayout(renderer.page), layout, `${schemaId} text layout must match with cold and cached fonts`);
    if (process.env.EXPORT_EVIDENCE_DIR) {
      fs.writeFileSync(path.join(process.env.EXPORT_EVIDENCE_DIR, `${label}.png`), cold);
      if (!cold.equals(warm)) fs.writeFileSync(path.join(process.env.EXPORT_EVIDENCE_DIR, `${label}-warm.png`), warm);
    }
    // Chrome refines downsampled artwork on its first paint. Compare actual
    // glyph ink, so artwork or gradient rounding cannot hide lost text.
    assert.equal(textPixelsMatch(cold, warm, layout.textRegions), true, `${schemaId} PNG text must match with cold and cached fonts`);
    assert.ok(PNG.sync.read(cold).width > 0);
  }
});

test("every animated resource style exports changing frames and retains its button text", {
  skip: !enabled && "set EXPORT_VISUAL_TESTS=1 after npm run build",
}, async (t) => {
  const renderer = new ExportRenderer();
  t.after(() => renderer.close());
  for (const [index, [schemaId, label, props]] of cases.slice(0, 7).entries()) {
    const job = jobFor(schemaId, index, props);
    const entries = await renderer.plan(job);
    const item = entries.find(entry => entry.id.includes(`__resource-${index}__`));
    job.input_json.format = "gif";
    job.input_json.selection = { kind: "single", entryId: item.id };
    const batch = await renderer.captureFrames(job, item, 0, 20);
    assert.ok(batch.regions.length > 0, `${schemaId} must have live animation`);
    assert.notDeepEqual(batch.frames[0], batch.frames[10], `${schemaId} must move`);
    const layout = await textLayout(renderer.page);
    assert.ok(layout.text.includes(props.buttonText.replace(/\s/g, "")), schemaId);
    assert.deepEqual(layout.clipped, [], `${schemaId} GIF must not clip text`);
    const gif = await renderer.encodeGif(batch.frames, batch.regions);
    assert.equal(gif.subarray(0, 6).toString(), "GIF89a");
    assert.ok(gif.length <= 2 * 1024 * 1024);
    if (process.env.EXPORT_EVIDENCE_DIR) {
      fs.writeFileSync(path.join(process.env.EXPORT_EVIDENCE_DIR, `${label}.gif`), gif);
      fs.writeFileSync(path.join(process.env.EXPORT_EVIDENCE_DIR, `${label}-gif-frame.png`), batch.frames[10]);
    }
  }
});
