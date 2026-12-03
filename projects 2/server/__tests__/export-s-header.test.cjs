const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const { PNG } = require("pngjs");
const { ExportRenderer } = require("../export-renderer.cjs");

const enabled = process.env.EXPORT_VISUAL_TESTS === "1";
const pinkBackground = "linear-gradient(180deg, #F9225D 96px, #FFD8E0 650px)";

test("double festival PNG keeps one title line and the full supplied art without losing glyphs", {
  skip: !enabled && "set EXPORT_VISUAL_TESTS=1 after build",
}, async (t) => {
  const renderer = new ExportRenderer();
  t.after(() => renderer.close());
  for (const [index, mainTitle] of ["宠粉派对 抢万份豪礼", "双旦大促完成活动任务赢888元流量大奖\n新年好礼等你来领取"].entries()) {
    const dateText = index ? "12月活动时间" : "12月22日-1月3日";
    const job = {
      id: `double-festival-${index}`, owner_id: "s-header-acceptance",
      input_json: {
        format: "zip", selection: { kind: "all" }, filename: "双旦头图.zip",
        snapshot: {
          schemaVersion: 3,
          editor: {
            guidedHeaderLevelId: "s", guidedSHeaderCampaignId: "double-festival",
            guidedPageThemeId: "sky", workflowType: "venue",
            pages: [{
              id: "venue", name: "双旦大促", colorThemeId: "s-double-festival",
              canvasBackground: pinkBackground,
              nodes: [{
                id: "festival-header", schemaId: "S级-双旦大促头图", type: "atom",
                props: { mainTitle, highlightText: index ? "888元流量" : "万份豪礼", subtitle: "双旦大促", dateText },
              }],
            }],
          },
        },
      },
    };
    const entries = await renderer.plan(job);
    const item = entries.find((entry) => entry.id.includes("__festival-header__"));
    assert.ok(item, "new S header must appear in the actual export plan");
    const bytes = await renderer.capture(job, item);
    const png = PNG.sync.read(bytes);
    const layout = await renderer.page.locator("[data-server-capture]").evaluate((root) => {
      const box = root.getBoundingClientRect();
      const image = root.querySelector('[data-s-header-campaign="double-festival"] img');
      const rect = image.getBoundingClientRect();
      const title = root.querySelector('[data-react-edit-prop="mainTitle"]');
      const caption = root.querySelector('[data-react-edit-prop="subtitle"]');
      const date = root.querySelector('[data-react-edit-prop="dateText"]');
      const titleBox = title.getBoundingClientRect();
      const captionBox = caption.getBoundingClientRect();
      const capsuleBox = date.parentElement.getBoundingClientRect();
      const outside = [];
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (node.parentElement.closest("style,script")) continue;
        for (let i = 0; i < node.length; i++) {
          if (!node.textContent[i].trim()) continue;
          const range = document.createRange();
          range.setStart(node, i); range.setEnd(node, i + 1);
          const r = range.getBoundingClientRect();
          if (r.left < box.left - 1 || r.right > box.right + 1 || r.bottom > box.bottom + 1) outside.push(node.textContent[i]);
        }
      }
      return {
        title: title.textContent,
        date: root.querySelector('[data-react-edit-prop="dateText"]')?.textContent || "",
        upright: getComputedStyle(title).fontStyle === "normal" && getComputedStyle(title).transform === "none",
        titleWhiteSpace: getComputedStyle(title).whiteSpace,
        titleHeight: titleBox.height,
        captionAboveTitle: captionBox.bottom <= titleBox.top,
        capsuleBelowTitle: titleBox.bottom <= capsuleBox.top,
        capsuleCenter: (capsuleBox.left + capsuleBox.right) / 2 - box.left,
        outside, imageWidth: image.naturalWidth, imageBottom: rect.bottom - box.top,
        componentHeight: root.querySelector('[data-s-header-campaign]').getBoundingClientRect().height,
        height: box.height, background: getComputedStyle(root.firstElementChild).backgroundImage,
      };
    });
    assert.equal(png.width, 750);
    assert.equal(png.height, 800, "single-line double festival header exports at the requested height");
    assert.equal(layout.titleWhiteSpace, "nowrap", "main title must never wrap onto a second line");
    assert.ok(layout.titleHeight <= 91, `title stays on one 90px line, got ${layout.titleHeight}`);
    assert.equal(layout.title, mainTitle.replace(/[\r\n\u2028\u2029]+/g, " "));
    assert.equal(layout.date, dateText);
    assert.equal(layout.upright, true, "main title stays upright without an italic transform");
    assert.equal(layout.captionAboveTitle, true, "campaign caption sits above the main title");
    assert.equal(layout.capsuleBelowTitle, true, "subtitle capsule sits below the main title");
    assert.ok(Math.abs(layout.capsuleCenter - 375) < 1, "subtitle capsule aligns with the page center");
    assert.deepEqual(layout.outside, []);
    assert.equal(layout.imageWidth, 817);
    const pixel = (x, y) => {
      const offset = (y * png.width + x) * 4;
      return [...png.data.subarray(offset, offset + 4)];
    };
    assert.deepEqual(pixel(10, 30), [249, 34, 93, 255], "top stays at the supplied red before the start handle");
    assert.deepEqual(pixel(739, 30), pixel(10, 30), "vertical gradient keeps the same color across the page");
    assert.deepEqual(pixel(10, Math.floor(layout.height) - 2), [255, 216, 224, 255], "below the end handle the page stays at the supplied light pink");
    assert.ok(layout.background.includes("96px") && layout.background.includes("650px"), "gradient distance follows the reference handles");
    assert.ok(layout.imageBottom <= png.height, `full visual must fit: image ends at ${layout.imageBottom}, PNG height ${png.height}`);
    assert.ok(png.height >= Math.floor(layout.componentHeight), "export height follows the complete component");
    assert.equal(await renderer.page.locator('[contenteditable="true"], .node-selected').count(), 0);
    if (process.env.EXPORT_EVIDENCE_DIR) {
      fs.mkdirSync(process.env.EXPORT_EVIDENCE_DIR, { recursive: true });
      fs.writeFileSync(path.join(process.env.EXPORT_EVIDENCE_DIR, `双旦头图-${index ? "长标题" : "预览"}.png`), bytes);
    }
  }
});

test("double festival PNG exports keep the red palette on tasks, coupons, lottery and footer", {
  skip: !enabled && "set EXPORT_VISUAL_TESTS=1 after build",
}, async (t) => {
  const renderer = new ExportRenderer();
  t.after(() => renderer.close());
  const cases = [
    { id: "task", schemaId: "任务条-样式1", props: { taskTitle: "双旦投一单" }, text: "双旦投一单",
      variables: { "--task-bar-button-gradient-start": "#FF190E", "--task-bar-button-gradient-end": "#FF166E" } },
    { id: "task-done", schemaId: "任务条-样式1-点击后", props: { taskTitle: "双旦任务已完成" }, text: "双旦任务已完成",
      variables: { "--task-bar-button-gradient-start": "#FFA3A4", "--task-bar-button-gradient-end": "#FFA3A4" } },
    { id: "coupon", schemaId: "发券-样式4", props: { firstButtonText: "双旦预约抢" }, text: "双旦预约抢",
      variables: { "--coupon-style4-title-background": "#FF6265", "--coupon-style4-button-gradient-start": "#FF180E", "--coupon-style4-button-gradient-end": "#FF166E" } },
    { id: "coupon-ended", schemaId: "发券-样式4-已结束", props: {}, text: "已结束",
      variables: { "--coupon-style4-title-background": "#FF6265", "--coupon-style4-button-gradient-start": "#FF8290", "--coupon-style4-button-gradient-end": "#FF8290" } },
    { id: "lottery", schemaId: "抽奖九宫格-报名后", props: {}, text: "1000元心动券包",
      variables: { "--lottery-registered-button-gradient-start": "#FF190F", "--lottery-registered-button-gradient-end": "#FF166F" } },
    { id: "footer", schemaId: "置底按钮", props: { buttonText: "领取双旦福利" }, text: "领取双旦福利",
      stops: ["#FF180D", "#FF166F", "#FFD8E0"] },
  ];
  const job = {
    id: "double-festival-red-components", owner_id: "s-header-acceptance",
    input_json: {
      format: "zip", selection: { kind: "all" }, filename: "双旦红色组件.zip",
      snapshot: {
        schemaVersion: 3,
        editor: {
          guidedHeaderLevelId: "s", guidedSHeaderCampaignId: "double-festival", workflowType: "venue",
          pages: [{
            id: "venue", name: "双旦大促", colorThemeId: "s-double-festival", canvasBackground: pinkBackground,
            nodes: cases.map(({ id, schemaId, props }) => ({ id, schemaId, props, type: "atom" })),
          }],
        },
      },
    },
  };
  const entries = await renderer.plan(job);
  for (const item of cases) {
    const entry = entries.find((candidate) => candidate.id.includes(`__${item.id}__`));
    assert.ok(entry, `${item.schemaId} appears in the real export plan`);
    const bytes = await renderer.capture(job, entry);
    const png = PNG.sync.read(bytes);
    assert.equal(png.width, 750, item.schemaId);
    assert.ok(png.height > 100, item.schemaId);
    const rendered = await renderer.page.locator("[data-server-capture]").evaluate((root, keys) => {
      const values = {};
      for (const key of keys) {
        const element = [...root.querySelectorAll("[style]")].find((candidate) => candidate.style.getPropertyValue(key));
        values[key] = element ? getComputedStyle(element).getPropertyValue(key).trim() : "";
      }
      return {
        text: root.textContent,
        values,
        stops: [...root.querySelectorAll("stop")].map((stop) => stop.getAttribute("stop-color")),
      };
    }, Object.keys(item.variables || {}));
    for (const [key, value] of Object.entries(item.variables || {})) {
      assert.equal(rendered.values[key], value, `${item.schemaId}.${key}`);
    }
    for (const color of item.stops || []) assert.ok(rendered.stops.includes(color), `${item.schemaId} SVG includes ${color}`);
    assert.ok(rendered.text.includes(item.text), `${item.schemaId} keeps its copy in the capture`);
    assert.equal(await renderer.page.locator('[contenteditable="true"], .node-selected').count(), 0);
    if (process.env.EXPORT_EVIDENCE_DIR) {
      fs.mkdirSync(process.env.EXPORT_EVIDENCE_DIR, { recursive: true });
      fs.writeFileSync(path.join(process.env.EXPORT_EVIDENCE_DIR, `双旦红色-${item.id}.png`), bytes);
    }
  }
});
