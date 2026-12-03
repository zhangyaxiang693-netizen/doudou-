import { splitTextGraphemes } from "./daily-header-title-layout.js";

export const S_HEADER_TITLE_MAX_WIDTH = 686;
export const S_HEADER_TITLE_FONT_SIZE = 65;
export const S_HEADER_TITLE_NUMBER_FONT_SIZE = 76;
const lineBreak = /[\r\n\u2028\u2029]/;
let measureContext = null;

export function normalizeSHeaderTitle(value) {
  return String(value ?? "").replace(/[\r\n\u2028\u2029]+/g, " ");
}

export function measureSHeaderTitleLine(value) {
  if (!measureContext && typeof document !== "undefined") {
    measureContext = document.createElement("canvas").getContext("2d");
  }
  if (!measureContext) return 0;
  return String(value ?? "").split(/([0-9０-９]+)/g).filter(Boolean).reduce((width, segment) => {
    measureContext.font = /^[0-9０-９]+$/.test(segment)
      ? `800 ${S_HEADER_TITLE_NUMBER_FONT_SIZE}px "Douyin Number ABC", "MFBenHeiNoncommercial"`
      : `400 ${S_HEADER_TITLE_FONT_SIZE}px "MFBenHeiNoncommercial"`;
    return width + measureContext.measureText(segment).width;
  }, 0);
}

export function isSHeaderTitleOverflow(value, measure = measureSHeaderTitleLine) {
  return lineBreak.test(String(value ?? "")) || measure(value) > S_HEADER_TITLE_MAX_WIDTH;
}

export function getFittingSHeaderTitleInsertion(value, start, end, insertion, measure = measureSHeaderTitleLine) {
  const source = String(value ?? "");
  const prefix = source.slice(0, start);
  const suffix = source.slice(end);
  let accepted = "";
  for (const character of splitTextGraphemes(insertion)) {
    if (isSHeaderTitleOverflow(`${prefix}${accepted}${character}${suffix}`, measure)) break;
    accepted += character;
  }
  return accepted;
}

export function getSHeaderTitleFontScale(value, measure = measureSHeaderTitleLine) {
  const width = measure(normalizeSHeaderTitle(value));
  return width > S_HEADER_TITLE_MAX_WIDTH ? (S_HEADER_TITLE_MAX_WIDTH - 1) / width : 1;
}
