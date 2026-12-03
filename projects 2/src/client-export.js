import "./client-export.css";
// 本地导出：不依赖服务端，直接把页面里已渲染的切图节点栅格化成 PNG / ZIP
const PIXEL_RATIO = 1;
const MIME_BY_EXT = {
  otf: "font/otf",
  ttf: "font/ttf",
  woff: "font/woff",
  woff2: "font/woff2",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
};

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

const dataUrlCache = new Map();
let inlinedCssPromise = null;

async function urlToDataUrl(url) {
  if (dataUrlCache.has(url)) return dataUrlCache.get(url);
  const pending = (async () => {
    const response = await fetch(url, { cache: "force-cache" });
    if (!response.ok) throw new Error(`资源加载失败：${url}`);
    return blobToDataUrl(await response.blob());
  })();
  dataUrlCache.set(url, pending);
  try {
    return await pending;
  } catch (error) {
    dataUrlCache.delete(url);
    throw error;
  }
}

function guessMime(url) {
  const ext = String(url).split("?")[0].split(".").pop()?.toLowerCase() || "";
  return MIME_BY_EXT[ext] || "";
}

// 把 CSS 里的 url(...)（字体、背景图）替换成 data URL，保证 SVG 内可用
async function inlineCssUrls(cssText) {
  const urls = new Set();
  cssText.replace(/url\((['"]?)([^'")]+)\1\)/g, (_, _quote, url) => {
    if (url && !url.startsWith("data:")) urls.add(url);
    return _;
  });
  const map = new Map();
  await Promise.all(
    [...urls].map(async (url) => {
      try {
        map.set(url, await urlToDataUrl(url.startsWith("/") ? url : new URL(url, location.href).href));
      } catch {
        map.set(url, "");
      }
    }),
  );
  return cssText.replace(/url\((['"]?)([^'")]+)\1\)/g, (match, quote, url) => {
    const data = map.get(url);
    return data ? `url("${data}")` : match;
  });
}

async function collectPageCss() {
  const chunks = [];
  const links = [...document.querySelectorAll('link[rel="stylesheet"]')];
  for (const link of links) {
    try {
      const response = await fetch(link.href, { cache: "force-cache" });
      if (response.ok) chunks.push(await response.text());
    } catch {
      /* 忽略单个样式表加载失败 */
    }
  }
  for (const sheet of document.styleSheets) {
    if (sheet.ownerNode?.tagName === "LINK") continue;
    try {
      chunks.push([...sheet.cssRules].map((rule) => rule.cssText).join("\n"));
    } catch {
      /* 跨域样式表跳过 */
    }
  }
  return chunks.join("\n");
}

async function inlineNodeImages(clone) {
  const images = [...clone.querySelectorAll("img")];
  await Promise.all(
    images.map(async (image) => {
      const src = image.getAttribute("src") || "";
      if (!src || src.startsWith("data:")) return;
      try {
        image.setAttribute("src", await urlToDataUrl(src));
      } catch {
        /* 单张图片失败时保持原样 */
      }
    }),
  );
}

export async function rasterizeNode(node, { width, height, pixelRatio = PIXEL_RATIO }) {
  const clone = node.cloneNode(true);
  clone.style.width = `${width}px`;
  clone.style.height = `${height}px`;
  clone.style.margin = "0";
  clone.style.transform = "none";
  await inlineNodeImages(clone);
  inlinedCssPromise ||= collectPageCss().then((css) => inlineCssUrls(css));
  const css = await inlinedCssPromise;
  const serialized = new XMLSerializer().serializeToString(clone);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
    `<foreignObject x="0" y="0" width="100%" height="100%">` +
    `<div xmlns="http://www.w3.org/1999/xhtml" style="width:${width}px;height:${height}px">` +
    `<style>${css}</style>${serialized}</div></foreignObject></svg>`;
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  const context = canvas.getContext("2d");
  context.scale(pixelRatio, pixelRatio);
  context.drawImage(image, 0, 0, width, height);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("生成图片失败"))),
      "image/png",
    );
  });
}

function crc32(bytes) {
  let crc = -1;
  for (let index = 0; index < bytes.length; index += 1) {
    crc ^= bytes[index];
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ -1) >>> 0;
}

function uint16(value) {
  return [value & 0xff, (value >> 8) & 0xff];
}

function uint32(value) {
  return [value & 0xff, (value >> 8) & 0xff, (value >> 16) & 0xff, (value >>> 24) & 0xff];
}

// 仅存储（不压缩）的 ZIP，够切图使用且无需额外依赖
export function buildZip(files) {
  const encoder = new TextEncoder();
  const locals = [];
  const centrals = [];
  let offset = 0;
  files.forEach((file) => {
    const name = encoder.encode(file.name);
    const data = new Uint8Array(file.bytes);
    const crc = crc32(data);
    const local = [
      ...uint32(0x04034b50),
      ...uint16(20),
      ...uint16(0x0800),
      ...uint16(0),
      ...uint16(0),
      ...uint16(0),
      ...uint32(crc),
      ...uint32(data.length),
      ...uint32(data.length),
      ...uint16(name.length),
      ...uint16(0),
    ];
    locals.push(new Uint8Array(local), name, data);
    const central = [
      ...uint32(0x02014b50),
      ...uint16(20),
      ...uint16(20),
      ...uint16(0x0800),
      ...uint16(0),
      ...uint16(0),
      ...uint16(0),
      ...uint32(crc),
      ...uint32(data.length),
      ...uint32(data.length),
      ...uint16(name.length),
      ...uint16(0),
      ...uint16(0),
      ...uint16(0),
      ...uint16(0),
      ...uint32(0),
      ...uint32(offset),
    ];
    centrals.push(new Uint8Array(central), name);
    offset += local.length + name.length + data.length;
  });
  const centralSize = centrals.reduce((sum, item) => sum + item.length, 0);
  const end = new Uint8Array([
    ...uint32(0x06054b50),
    ...uint16(0),
    ...uint16(0),
    ...uint16(files.length),
    ...uint16(files.length),
    ...uint32(centralSize),
    ...uint32(offset),
    ...uint16(0),
  ]);
  return new Blob([...locals, ...centrals, end], { type: "application/zip" });
}

export function showLocalExportNotice(text) {
  const notice = document.createElement("div");
  notice.textContent = text;
  notice.style.cssText =
    "position:fixed;left:50%;bottom:36px;transform:translateX(-50%);z-index:9999;" +
    "padding:10px 18px;border-radius:10px;background:rgba(17,17,17,.88);color:#fff;" +
    "font-size:13px;line-height:18px;box-shadow:0 8px 24px rgba(0,0,0,.18);pointer-events:none;";
  document.body.append(notice);
  setTimeout(() => notice.remove(), 3200);
}

function downloadBlob(blob, filename) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 4000);
}

export function findExportFrame(entryId) {
  return document.querySelector(`[data-export-cut-id="${CSS.escape(String(entryId))}"]`);
}

export async function exportEntriesLocally(
  entries,
  { archiveName = "切图", zip = false, onProgress } = {},
) {
  const report = (state) => onProgress?.(state);
  const total = entries.length;
  const usedNames = new Map();
  const uniqueFileName = (entry) => {
    const raw = entry.fileName || `${entry.id}.png`;
    const base = String(raw).replace(/[\\/:*?"<>|]/g, "-");
    const count = usedNames.get(base) || 0;
    usedNames.set(base, count + 1);
    if (!count) return base;
    const match = base.match(/^(.*?)(\.[^.]+)$/);
    return match ? `${match[1]}-${count + 1}${match[2]}` : `${base}-${count + 1}`;
  };
  report({ phase: "render", completed: 0, total, message: `准备渲染 ${total} 张切图` });
  const ready = [];
  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index];
    const node = findExportFrame(entry.id);
    if (!node) {
      report({
        phase: "render",
        completed: index + 1,
        total,
        message: `第 ${index + 1}/${total} 张未找到，已跳过`,
      });
      continue;
    }
    const width = Math.round(parseFloat(node.style.width) || node.clientWidth);
    const height = Math.round(parseFloat(node.style.height) || node.clientHeight);
    if (!width || !height) {
      report({
        phase: "render",
        completed: index + 1,
        total,
        message: `第 ${index + 1}/${total} 张尺寸无效，已跳过`,
      });
      continue;
    }
    report({
      phase: "render",
      completed: index,
      total,
      message: `正在渲染第 ${index + 1}/${total} 张（${width}×${height}）`,
    });
    const blob = await rasterizeNode(node, { width, height });
    ready.push({ name: uniqueFileName(entry), blob });
    report({ phase: "render", completed: index + 1, total, message: `已渲染 ${index + 1}/${total} 张` });
  }
  if (!ready.length) throw new Error("没有可导出的切图");
  if (!zip && ready.length === 1) {
    report({ phase: "done", completed: 1, total: 1, message: "下载已开始" });
    downloadBlob(ready[0].blob, ready[0].name);
    return ready.length;
  }
  report({ phase: "pack", completed: ready.length, total, message: `正在打包 ${ready.length} 张切图` });
  const files = [];
  for (const file of ready) {
    files.push({ name: file.name, bytes: new Uint8Array(await file.blob.arrayBuffer()) });
  }
  downloadBlob(buildZip(files), `${archiveName}.zip`);
  report({ phase: "done", completed: ready.length, total, message: `打包完成，下载已开始` });
  return ready.length;
}

export function createLocalExportPanel() {
  const panel = document.createElement("aside");
  panel.className = "local-export-panel";
  panel.setAttribute("aria-label", "本地导出");
  panel.innerHTML =
    '<header><strong>本地导出</strong><button type="button" data-local-export-close aria-label="关闭">×</button></header>' +
    '<div class="local-export-status" role="status" aria-live="polite"></div>' +
    '<div class="local-export-track"><div class="local-export-bar"></div></div>';
  document.body.append(panel);
  const status = panel.querySelector(".local-export-status");
  const bar = panel.querySelector(".local-export-bar");
  const closeButton = panel.querySelector("[data-local-export-close]");
  closeButton.onclick = () => panel.remove();
  let hideTimer = null;
  const update = ({ phase, completed = 0, total = 0, message = "" }) => {
    window.clearTimeout(hideTimer);
    panel.dataset.phase = phase || "";
    const ratio = total ? Math.min(1, completed / total) : phase === "done" ? 1 : 0.08;
    bar.style.width = `${Math.round(ratio * 100)}%`;
    status.textContent =
      message || (phase === "done" ? "导出完成" : phase === "pack" ? "正在打包" : "正在渲染");
    if (phase === "done") hideTimer = window.setTimeout(() => panel.remove(), 2600);
  };
  const fail = (message) => {
    window.clearTimeout(hideTimer);
    panel.dataset.phase = "error";
    bar.style.width = "100%";
    bar.style.background = "#e5484d";
    status.textContent = `导出失败：${message || "未知错误"}`;
  };
  update({ phase: "prepare", message: "准备导出" });
  return { update, fail, close: () => panel.remove() };
}
