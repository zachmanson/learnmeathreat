#!/usr/bin/env node
// Draws the double-spend race figure for the forks post.
// One fork from the last block both branches share:
//   top row:    everyone else's branch, z = 6 blocks, the first holding the
//               payment to you;
//   bottom row: the attacker's secret branch, j = 2 blocks, the first holding
//               the transaction that sends the same bitcoin back to the
//               attacker. Secret blocks have lighter grey outlines (dashed is kept
//               for stale blocks in the other forks figures).
// Each row is labelled just after its last block.
// Same box-and-arrow style as fork-reorg.mjs. Transparent background, single
// ink colour, so dark mode can invert it.
//
// Usage:
//   node scripts/fork-race.mjs [out.svg]

import { writeFileSync } from "node:fs";

const INK = "#1a1a2e";

const Z = 6; // confirmations you wait for
const J = 2; // blocks the attacker has found in that time

const PAD = 20;
const LEAD = 40; // room on the left for the arrow to the earlier blocks
const BASE_W = 74; // width of the shared block
const BW = 74; // width of every other block
const BH = 44; // block height
const GAP = 24; // between blocks, where the arrows go
const ROW_GAP = 22; // between the two rows

const LABEL_GAP = 16; // between a row's last block and its label
const RIGHT = 190; // room on the right for the row labels
const width = PAD + LEAD + BASE_W + Z * (GAP + BW) + RIGHT + PAD;
const height = PAD + 2 * BH + ROW_GAP + PAD;

const baseX = PAD + LEAD;
const colX = (c) => baseX + BASE_W + GAP + c * (BW + GAP); // c = 0 .. Z-1
const topY = PAD;
const botY = topY + BH + ROW_GAP;
const baseY = (topY + botY) / 2;
const mid = (y) => y + BH / 2;

const text = (x, y, s, attrs = "", size = 14) =>
  `<text x="${x}" y="${y}" font-family="Georgia, serif" font-size="${size}" fill="${INK}" ${attrs}>${s}</text>`;
const arrow = (x1, y1, x2, y2) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="1.2" marker-end="url(#arrow)" />`;
const ITALIC = 'font-style="italic" text-anchor="middle" style="font-variant-numeric: lining-nums"';

// A block box with up to two centred italic lines. Secret blocks get a lighter outline.
function block(x, y, w, lines, { secret = false } = {}) {
  const faint = secret ? 'stroke-opacity="0.4"' : "";
  const out = [
    `<rect x="${x}" y="${y}" width="${w}" height="${BH}" rx="6" fill="none" stroke="${INK}" stroke-width="1.6" ${faint} />`,
  ];
  const first = lines.length === 1 ? y + BH / 2 + 5 : y + BH / 2 - 3;
  lines.forEach((s, i) => out.push(text(x + w / 2, first + i * 15, s, ITALIC, 13)));
  return out;
}

const parts = [
  `<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${INK}" /></marker></defs>`,
];

// The block both branches build on (unlabelled), and the arrow back to the blocks before it.
parts.push(...block(baseX, baseY, BASE_W, [""]));
parts.push(arrow(baseX, mid(baseY), PAD + 18, mid(baseY)));
parts.push(text(PAD - 2, mid(baseY) + 5, "…", "", 18));

const into = baseX + BASE_W + 4;

// Everyone else's branch.
for (let c = 0; c < Z; c++) {
  parts.push(...block(colX(c), topY, BW, c === 0 ? ["pays you"] : [""]));
  const toX = c === 0 ? into : colX(c - 1) + BW + 4;
  const toY = c === 0 ? mid(baseY) - 8 : mid(topY);
  parts.push(arrow(colX(c), mid(topY), toX, toY));
}

parts.push(text(colX(Z - 1) + BW + LABEL_GAP, mid(topY) + 5, "everyone else's branch"));

// The attacker's secret branch.
for (let c = 0; c < J; c++) {
  parts.push(...block(colX(c), botY, BW, c === 0 ? ["pays", "attacker"] : [""], { secret: true }));
  const toX = c === 0 ? into : colX(c - 1) + BW + 4;
  const toY = c === 0 ? mid(baseY) + 8 : mid(botY);
  parts.push(arrow(colX(c), mid(botY), toX, toY));
}

parts.push(text(colX(J - 1) + BW + LABEL_GAP, mid(botY) + 5, "attacker's secret branch"));

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    ${parts.join("\n    ")}
</svg>
`;

const out = process.argv[2] ?? "fork-race.svg";
writeFileSync(out, svg);
console.log(`Wrote ${out}`);
