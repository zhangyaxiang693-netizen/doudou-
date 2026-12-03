export const S_HEADER_CAMPAIGNS = [
  {
    id: "double-festival",
    name: "双旦大促",
    schemaId: "S级-双旦大促头图",
    themeId: "s-double-festival",
    defaultDateText: "12月22日-1月3日",
    defaultSubtitle: "双旦大促",
  },
  {
    id: "mid-autumn",
    name: "中秋",
    schemaId: "S级-中秋头图",
    themeId: "s-mid-autumn",
  },
];

export const DEFAULT_S_HEADER_CAMPAIGN_ID = "double-festival";

export function getSHeaderCampaign(id) {
  return S_HEADER_CAMPAIGNS.find((item) => item.id === id) || S_HEADER_CAMPAIGNS[0];
}

export function isSHeaderNode(node) {
  return S_HEADER_CAMPAIGNS.some((item) => item.schemaId === node?.schemaId);
}

export function inferSHeaderCampaignId(pages = []) {
  const header = pages.flatMap((page) => page.nodes || []).find(isSHeaderNode);
  return S_HEADER_CAMPAIGNS.find((item) => item.schemaId === header?.schemaId)?.id ||
    DEFAULT_S_HEADER_CAMPAIGN_ID;
}
