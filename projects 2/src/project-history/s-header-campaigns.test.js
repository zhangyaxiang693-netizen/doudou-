import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { applyProjectSnapshot, createProjectSnapshot } from "./snapshot.js";

const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const clone = (value) => JSON.parse(JSON.stringify(value));
const festival = {
  id: "s-double-festival",
  background: "linear-gradient(180deg, #F9225D 96px, #FFD8E0 650px)",
  variantThemeId: "sky",
};
const campaigns = [
  { id: "double-festival", name: "双旦大促", schemaId: "S级-双旦大促头图", themeId: festival.id, defaultDateText: "12月22日-1月3日", defaultSubtitle: "双旦大促" },
  { id: "mid-autumn", name: "中秋", schemaId: "S级-中秋头图", themeId: "s-mid-autumn" },
];
const isSHeaderNode = (node) => campaigns.some((item) => item.schemaId === node?.schemaId);

function source(name) {
  const start = app.indexOf(`function ${name}(`);
  assert.ok(start >= 0, name);
  return app.slice(start, app.indexOf("\n}\n", start) + 3);
}

function harness() {
  const themeCalls = [];
  const node = {
    id: "header", schemaId: "头图", props: { text: "抽666元流量大奖", dateText: "12月活动" },
    sourcePageTemplateId: "template", sourcePageTemplateNodeIndex: 0,
    activeLineageVariantId: "base",
    guidedLineageVariants: [
      { id: "base", node: { id: "base-header", schemaId: "头图", props: { text: "抽666元流量大奖", dateText: "12月活动" } } },
      { id: "audience-b", node: { id: "b-header", schemaId: "头图", props: { text: "专属888元福利", dateText: "人群B活动时间" } } },
    ],
  };
  const state = {
    guidedHeaderLevelId: "default", guidedSHeaderCampaignId: "double-festival",
    guidedHeaderLevelDrafts: {}, guidedHeaderDefaultPageSnapshots: [],
    pages: [
      { id: "venue", nodes: [node], canvasBackground: "original", colorThemeId: "sky" },
      { id: "fallback", isSystemFallback: true, nodes: [{ id: "fallback-header", schemaId: "头图", props: {} }], canvasBackground: "original", colorThemeId: "sky" },
    ],
  };
  const context = vm.createContext({
    state, clone, uid: () => "generated", cloneNodeForLineage: clone,
    GUIDED_S_LEVEL_BACKGROUND: "#E2DCFF",
    isSHeaderNode,
    getSHeaderCampaign: (id) => campaigns.find((item) => item.id === id) || campaigns[0],
    getGuidedSHeaderCampaign: () => campaigns.find((item) => item.id === state.guidedSHeaderCampaignId) || campaigns[0],
    getGuidedSHeaderTheme: () => state.guidedSHeaderCampaignId === "mid-autumn"
      ? { id: "s-mid-autumn", background: "#E2DCFF", variantThemeId: "pink" } : festival,
    createAtomNode: (schemaId, props) => ({ id: "generated", schemaId, props }),
    defaultProps: () => ({ dateText: "6月10日-6月21日" }),
    getModuleKind: (id) => id === "头图" || campaigns.some((item) => item.schemaId === id) ? "hero" : "other",
    getPageHeaderNode: (page) => page?.nodes?.find((item) => item.schemaId === "头图" || isSHeaderNode(item)),
    activePage: () => state.pages[0],
    applyThemeBoundVariantsToNodes: (nodes, themeId) => themeCalls.push(themeId),
  });
  vm.runInContext([
    "getGuidedHeaderLevelId", "getGuidedSHeaderDraft", "syncGuidedHeaderLevelDraftFromNode",
    "captureGuidedDefaultPageSnapshots", "syncGuidedDefaultHeaderSnapshotsFromSHeaders",
    "restoreGuidedDefaultPageSnapshots", "createGuidedHeaderNodeForLevel",
    "replaceGuidedHeaderNodeOnPage", "applyGuidedHeaderLevel",
  ].map(source).join("\n"), context);
  return { state, context, themeCalls };
}

test("new S selection keeps the double festival context on venue and fallback components", () => {
  const { state, context, themeCalls } = harness();
  assert.equal(context.applyGuidedHeaderLevel("s"), true);
  for (const page of state.pages) {
    assert.equal(page.nodes[0].schemaId, "S级-双旦大促头图");
    assert.equal(page.canvasBackground, festival.background);
    assert.equal(page.colorThemeId, festival.id);
  }
  assert.deepEqual(themeCalls, [festival.id, festival.id]);
  const node = state.pages[0].nodes[0];
  assert.equal(node.id, "header");
  assert.equal(node.props.mainTitle, "抽666元流量大奖");
  assert.equal(node.props.subtitle, "双旦大促");
  assert.equal(node.props.dateText, "12月活动");
  assert.equal(node.guidedLineageVariants[1].node.props.mainTitle, "专属888元福利");
  assert.equal(node.guidedLineageVariants[1].node.props.dateText, "人群B活动时间");
});

test("campaign changes preserve audience copy and ordinary header restoration", () => {
  const { state, context } = harness();
  context.applyGuidedHeaderLevel("s");
  state.pages[0].nodes[0].props.mainTitle = "双旦福利";
  state.guidedSHeaderCampaignId = "mid-autumn";
  context.applyGuidedHeaderLevel("s");
  assert.equal(state.pages[0].nodes[0].schemaId, "S级-中秋头图");
  assert.equal(state.pages[0].nodes[0].props.mainTitle, "双旦福利");
  state.guidedSHeaderCampaignId = "double-festival";
  context.applyGuidedHeaderLevel("s");
  assert.equal(state.pages[0].nodes[0].schemaId, "S级-双旦大促头图");
  context.applyGuidedHeaderLevel("default");
  assert.equal(state.pages[0].nodes[0].schemaId, "头图");
  assert.equal(state.pages[0].nodes[0].props.text, "双旦福利");
  assert.equal(state.pages[0].canvasBackground, "original");
  assert.equal(state.pages[0].colorThemeId, "sky");
  assert.equal(state.pages[0].nodes[0].guidedLineageVariants[1].node.props.text, "专属888元福利");
});

test("saved campaign choice survives reopening", () => {
  const { state, context } = harness();
  context.applyGuidedHeaderLevel("s");
  const snapshot = createProjectSnapshot(state);
  assert.equal(snapshot.editor.guidedSHeaderCampaignId, "double-festival");
  const restored = {};
  applyProjectSnapshot(restored, snapshot);
  assert.equal(restored.guidedSHeaderCampaignId, "double-festival");
  assert.equal(restored.pages[0].nodes[0].schemaId, "S级-双旦大促头图");
});

test("older saved S projects retain their mid autumn campaign", () => {
  const snapshot = createProjectSnapshot({
    guidedHeaderLevelId: "s",
    pages: [{ id: "old", nodes: [{ id: "old-header", schemaId: "S级-中秋头图", props: { mainTitle: "旧活动文案" } }] }],
  });
  delete snapshot.editor.guidedSHeaderCampaignId;
  const restored = {};
  applyProjectSnapshot(restored, snapshot);
  assert.equal(restored.guidedSHeaderCampaignId, "mid-autumn");
  assert.equal(restored.pages[0].nodes[0].props.mainTitle, "旧活动文案");
});

test("cleared S copy stays empty through campaign changes and regeneration", () => {
  const { state, context } = harness();
  context.applyGuidedHeaderLevel("s");
  Object.assign(state.pages[0].nodes[0].props, { mainTitle: "", subtitle: "", dateText: "", highlightText: "" });
  state.guidedSHeaderCampaignId = "mid-autumn";
  context.applyGuidedHeaderLevel("s");
  state.guidedSHeaderCampaignId = "double-festival";
  context.applyGuidedHeaderLevel("s");
  const props = state.pages[0].nodes[0].props;
  assert.equal(props.mainTitle, "");
  assert.equal(props.subtitle, "");
  assert.equal(props.dateText, "");
  assert.equal(props.highlightText, "");
});

test("new double festival replaces the ordinary template date with its campaign default", () => {
  const { state, context } = harness();
  state.pages[0].nodes[0].props.dateText = "6月10日-6月21日";
  state.pages[0].nodes[0].guidedLineageVariants[0].node.props.dateText = "6月10日-6月21日";
  context.applyGuidedHeaderLevel("s");
  assert.equal(state.pages[0].nodes[0].props.dateText, "12月22日-1月3日");
  assert.equal(state.pages[0].nodes[0].guidedLineageVariants[0].node.props.dateText, "12月22日-1月3日");
  assert.equal(state.pages[0].nodes[0].guidedLineageVariants[1].node.props.dateText, "人群B活动时间");
  assert.equal(state.pages[1].nodes[0].props.dateText, "12月22日-1月3日");
  assert.equal(state.pages[1].nodes[0].props.subtitle, "双旦大促");
});

function paletteHarness() {
  const root = new URL("../../", import.meta.url);
  const schemas = readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => {
      try {
        return [JSON.parse(readFileSync(new URL(`${entry.name}/schema.json`, root), "utf8"))];
      } catch (error) {
        if (error.code === "ENOENT") return [];
        throw error;
      }
    });
  const context = vm.createContext({
    GUIDED_S_LEVEL_BACKGROUND: "#E2DCFF",
    findAtomSchema: (id) => schemas.find((schema) => schema.id === id),
  });
  const presets = app.slice(app.indexOf("const makeGuidedPageBackground ="), app.indexOf("const canvasColorChoices ="));
  vm.runInContext([presets, ...[
    "getGuidedThemePreset", "getGuidedVariantThemeId", "getPropEntries", "defaultProps",
    "normalizeVariants", "getVariantThemeId", "isPrizePropField", "isCopyPropField",
    "getSchemaThemeVariant", "getThemeLinkedVariantProps", "lightenThemeHexColor",
    "getThemeAdjustedGradientEnd", "applyDirectThemePropsToAtomNode", "applyThemeBoundVariantsToNodes",
  ].map(source)].join("\n"), context);
  return { schemas, context };
}

test("every double festival component uses the existing red palette through states and audience variants", () => {
  const { schemas, context } = paletteHarness();
  assert.equal(context.getGuidedVariantThemeId(festival.id), "sky");
  const themedSchemas = schemas.filter((schema) =>
    schema.id !== "头图" && schema.variants?.some((variant) => variant.themeBinding?.parentThemeId === "sky"));
  assert.ok(themedSchemas.length > 30, "cover the registered coupon, task, lottery, rule and button families");
  const makeNode = (schemaId) => ({
    id: schemaId, schemaId, type: "atom",
    props: { ...clone(context.defaultProps(schemaId)), audienceCopy: `专属文案-${schemaId}` },
  });
  const children = themedSchemas.map((schema) => makeNode(schema.id));
  const coupon = children.find((node) => node.schemaId === "发券-样式4");
  coupon.guidedStates = ["发券-样式4-已预约", "发券-样式4-立即抢", "发券-样式4-已结束"]
    .map((id) => ({ id, node: makeNode(id) }));
  coupon.guidedLineageVariants = [{ id: "audience-b", node: makeNode("发券-样式4") }];
  const popup = children.find((node) => node.schemaId === "弹窗-中奖");
  popup.isLotteryResultPopup = true;
  popup.lotteryWinProps = { prizeName: "保留中奖奖品", amount: "888" };
  const root = { id: "module", type: "molecule", children };
  context.applyThemeBoundVariantsToNodes([root], festival.id);
  const nodes = [...children, ...coupon.guidedStates.map((entry) => entry.node), coupon.guidedLineageVariants[0].node];
  for (const node of nodes) {
    const schema = schemas.find((item) => item.id === node.schemaId);
    const red = schema.variants.find((variant) => variant.themeBinding?.parentThemeId === "sky");
    assert.equal(node.activeVariantId, red.id, node.schemaId);
    for (const [key, value] of context.getThemeLinkedVariantProps(schema, red)) {
      const expected = node.schemaId === "置底按钮" && key === "backgroundGradientColor"
        ? "#FFD8E0" : value;
      assert.equal(node.props[key], expected, `${node.schemaId}.${key}`);
    }
    assert.equal(node.props.audienceCopy, `专属文案-${node.schemaId}`);
  }
  const winSchema = schemas.find((item) => item.id === "弹窗-中奖");
  const redWin = winSchema.variants.find((variant) => variant.themeBinding?.parentThemeId === "sky");
  for (const [key, value] of context.getThemeLinkedVariantProps(winSchema, redWin)) {
    assert.equal(popup.lotteryWinProps[key], value, `lotteryWinProps.${key}`);
  }
  assert.equal(popup.lotteryWinProps.prizeName, "保留中奖奖品");
  assert.equal(popup.lotteryWinProps.amount, "888");
});

test("double festival footer customization leaves the original sky and mid autumn palettes intact", () => {
  const { context } = paletteHarness();
  for (const [themeId, expectedBackground, expectedStart] of [
    ["sky", "#8FC4FF", "#FF180D"],
    ["s-mid-autumn", "#FFBBD8", "#FF1473"],
    [festival.id, "#FFD8E0", "#FF180D"],
  ]) {
    const node = { id: "footer", schemaId: "置底按钮", type: "atom", props: { buttonText: "马上领取" } };
    context.applyThemeBoundVariantsToNodes([node], themeId);
    assert.equal(node.props.backgroundGradientColor, expectedBackground, themeId);
    assert.equal(node.props.buttonGradientStart, expectedStart, themeId);
    assert.equal(node.props.buttonText, "马上领取");
  }
});
