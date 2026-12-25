#!/usr/bin/env node
// Draws the soft-fork figure for the forks post, as two panels stacked.
// Both start from the last block both branches share. The top row starts with
// a block that breaks one of the soft fork's new rules; the bottom row is the
// branch without it.
// (a) Only 30% of the hashrate checks the new rules: old nodes and the other
//     70% build on the rule-breaking block, so the top branch grows faster,
//     and upgraded nodes are stuck on the bottom branch.
// (b) Most of the hashrate checks the new rules: the bottom branch grows
//     faster, every node follows it, and the rule-breaking block is shaded
//     and dashed to show it went stale.
// The rows aren't labelled: the rule-breaking block, drawn in its own style in
// both panels, tells the branch with it apart from the branch without it.
// Same box-and-arrow style as fork-reorg.mjs. Transparent background, single
// ink colour, so dark mode can invert it.
//
// Usage:
//   node scripts/soft-fork-hashrate.mjs [out.svg] [hatch|thick]

import { writeFileSync } from "node:fs";

const INK = "#1a1a2e";

const PAD = 20;
const LEAD = 40; // room on the left for the arrow to the earlier blocks
const BASE_W = 96; // width of the shared block
const BW = 96; // width of every other block
const BH = 44; // block height
const GAP = 30; // between blocks, where the arrows go
const ROW_GAP = 22; // between the two rows
const COLS = 3; // blocks after the shared one, at most
const PANEL_LABEL_H = 26; // room above each panel for its label
const PANEL_GAP = 28; // between the two panels

const panelH = PANEL_LABEL_H + 2 * BH + ROW_GAP;
const width = PAD + LEAD + BASE_W + COLS * (GAP + BW) + PAD;
const height = PAD + 2 * panelH + PANEL_GAP + PAD;

const baseX = PAD + LEAD;
const colX = (c) => baseX + BASE_W + GAP + c * (BW + GAP);
const mid = (y) => y + BH / 2;

const text = (x, y, s, attrs = "", size = 14) =>
  `<text x="${x}" y="${y}" font-family="Georgia, serif" font-size="${size}" fill="${INK}" ${attrs}>${s}</text>`;
const arrow = (x1, y1, x2, y2) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="1.2" marker-end="url(#arrow)" />`;
const ITALIC = 'font-style="italic" text-anchor="middle" style="font-variant-numeric: lining-nums"';

// How the rule-breaking block is marked: "hatch" (diagonal lines) or "thick" (heavy outline).
const STYLE = process.argv[3] ?? "thick";

// A block box with up to two centred italic lines. Stale blocks are dashed
// (and shaded, unless they're already hatched); rule-breaking blocks get STYLE.
function block(x, y, w, lines, { stale = false, breaks = false } = {}) {
  const hatched = breaks && STYLE === "hatch";
  let fill = 'fill="none"';
  if (hatched) fill = 'fill="url(#hatch)"';
  else if (stale) fill = `fill="${INK}" fill-opacity="0.12"`;
  const dash = stale ? 'stroke-dasharray="5 3"' : "";
  const sw = breaks && STYLE === "thick" ? 2.4 : 1.6;
  const out = [
    `<rect x="${x}" y="${y}" width="${w}" height="${BH}" rx="6" ${fill} stroke="${INK}" stroke-width="${sw}" ${dash} />`,
  ];
  const first = lines.length === 1 ? y + BH / 2 + 5 : y + BH / 2 - 3;
  lines.forEach((s, i) => out.push(text(x + w / 2, first + i * 15, s, ITALIC, 13)));
  return out;
}

const parts = [
  `<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${INK}" /></marker>` +
    `<pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="${INK}" stroke-width="1" stroke-opacity="0.3" /></pattern></defs>`,
];

// One row of n blocks after the shared block. `first` labels the first block.
function row(y, baseY, n, { first = [""], stale = false, breaks = false } = {}) {
  for (let c = 0; c < n; c++) {
    const opts = { stale: stale && c === 0, breaks: breaks && c === 0 };
    parts.push(...block(colX(c), y, BW, c === 0 ? first : [""], opts));
    const toX = c === 0 ? baseX + BASE_W + 4 : colX(c - 1) + BW + 4;
    const toY = c === 0 ? mid(baseY) + (y < baseY ? -8 : 8) : mid(y);
    parts.push(arrow(colX(c), mid(y), toX, toY));
  }
}

function panel(top, label, { majority }) {
  const rowTop = top + PANEL_LABEL_H;
  const breakY = rowTop;
  const otherY = rowTop + BH + ROW_GAP;
  const baseY = rowTop + (BH + ROW_GAP) / 2;

  parts.push(text(PAD, top + 16, label, "", 15));

  parts.push(...block(baseX, baseY, BASE_W, [""]));
  parts.push(arrow(baseX, mid(baseY), PAD + 18, mid(baseY)));
  parts.push(text(PAD - 2, mid(baseY) + 5, "…", "", 18));

  const breaks = ["breaks a", "new rule"];
  if (majority) {
    row(breakY, baseY, 1, { first: breaks, breaks: true, stale: true });
    row(otherY, baseY, 3);
  } else {
    row(breakY, baseY, 3, { first: breaks, breaks: true });
    row(otherY, baseY, 1);
  }
}

panel(PAD, "(a)", { majority: false });
panel(PAD + panelH + PANEL_GAP, "(b)", { majority: true });

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    ${parts.join("\n    ")}
</svg>
`;

const out = process.argv[2] ?? "soft-fork-hashrate.svg";
writeFileSync(out, svg);
console.log(`Wrote ${out}`);
