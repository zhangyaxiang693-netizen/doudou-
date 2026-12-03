const ANIMATED_RESOURCE_EXPORT_SCHEMAS = new Set([
  "挂件",
  "下单页弹窗",
  "挽留页弹窗",
  "详情页弹窗",
  "资源弹窗1",
  "资源弹窗2",
  "下单页弹窗-券提醒",
  "下单页弹窗-活动奖励",
  "挽留页弹窗-即将过期",
]);

export function isAnimatedResourceExportEntry(entry, workflowType) {
  if (workflowType !== "resource") return false;
  const node = entry?.node || entry?.sourceNode;
  return ANIMATED_RESOURCE_EXPORT_SCHEMAS.has(node?.schemaId) ||
    ANIMATED_RESOURCE_EXPORT_SCHEMAS.has(node?.name);
}

export function getSelectedExportEntries(entries, entryIds) {
  if (!Array.isArray(entryIds) || entryIds.some((id) =>
    typeof id !== "string" || !id.trim())) {
    throw new Error("切图选择参数无效");
  }
  const ids = new Set(entryIds);
  const selected = entries.filter((entry) => ids.has(entry.id));
  if (selected.length !== ids.size) {
    throw new Error("所选切图已变化，请返回导出页重新选择");
  }
  return selected;
}
