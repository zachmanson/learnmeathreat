#!/usr/bin/env node
// Draws the fork/reorg figure for the forks post, as two panels stacked.
// (a) A fork: MARA's block and Foundry's block both point back to block
//     970,800 through their hashPrevBlock.
// (b) The same fork one block later: a new block points back to Foundry's
//     block, so Foundry's branch is longer, and MARA's block is shaded and
//     dashed to show it went stale.
// Blocks are plain labelled boxes; arrows run from a block back to the block
// its hashPrevBlock points to, the same direction as the blockchain figure.
// Transparent background, single ink colour, so dark mode can invert it.
//
// Usage:
//   node scripts/fork-reorg.mjs [out.svg]

import { writeFileSync } from "node:fs";

const INK = "#1a1a2e";

const PAD = 20;
const LEAD = 50; // room on the left for the arrow to the earlier blocks
const BW = 130; // block width
const BH = 44; // block height
const COL_GAP = 70; // between columns, where the arrows go
const ROW_GAP = 22; // between MARA's row and Foundry's row
const PANEL_LABEL_H = 26; // room above each panel for its label
const PANEL_GAP = 28; // between the two panels

const panelH = PANEL_LABEL_H + 2 * BH + ROW_GAP;
const width = PAD + LEAD + 3 * BW + 2 * COL_GAP + PAD;
const height = PAD + 2 * panelH + PANEL_GAP + PAD;

const colX = (c) => PAD + LEAD + c * (BW + COL_GAP);

const text = (x, y, s, attrs = "", size = 14) =>
  `<text x="${x}" y="${y}" font-family="Georgia, serif" font-size="${size}" fill="${INK}" ${attrs}>${s}</text>`;
const arrow = (x1, y1, x2, y2) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="1.2" marker-end="url(#arrow)" />`;

// A block box with a centred italic label. Stale blocks are shaded and dashed.
function block(x, y, label, { stale = false } = {}) {
  const fill = stale ? `fill="${INK}" fill-opacity="0.12"` : 'fill="none"';
  const dash = stale ? 'stroke-dasharray="5 3"' : "";
  return [
    `<rect x="${x}" y="${y}" width="${BW}" height="${BH}" rx="6" ${fill} stroke="${INK}" stroke-width="1.6" ${dash} />`,
    text(x + BW / 2, y + BH / 2 + 5, label, 'font-style="italic" text-anchor="middle" style="font-variant-numeric: lining-nums"'),
  ];
}

const parts = [
  `<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${INK}" /></marker></defs>`,
];

function panel(top, label, { extended }) {
  const rowTop = top + PANEL_LABEL_H;
  const maraY = rowTop;
  const foundryY = rowTop + BH + ROW_GAP;
  const baseY = rowTop + (BH + ROW_GAP) / 2; // block 970,800, centred between the rows
  const mid = (y) => y + BH / 2;

  parts.push(text(PAD, top + 16, label, "", 15));

  // Block 970,800 and the arrow back to the earlier blocks.
  parts.push(...block(colX(0), baseY, "block 970,800"));
  parts.push(arrow(colX(0), mid(baseY), PAD + 22, mid(baseY)));
  parts.push(text(PAD, mid(baseY) + 5, "…", "", 18));

  // The two blocks with the same hashPrevBlock.
  parts.push(...block(colX(1), maraY, "MARA's block", { stale: extended }));
  parts.push(...block(colX(1), foundryY, "Foundry's block"));
  const into = colX(0) + BW + 4;
  parts.push(arrow(colX(1), mid(maraY), into, mid(baseY) - 8));
  parts.push(arrow(colX(1), mid(foundryY), into, mid(baseY) + 8));

  if (extended) {
    parts.push(...block(colX(2), foundryY, "next block"));
    parts.push(arrow(colX(2), mid(foundryY), colX(1) + BW + 4, mid(foundryY)));
  }
}

panel(PAD, "(a)", { extended: false });
panel(PAD + panelH + PANEL_GAP, "(b)", { extended: true });

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    ${parts.join("\n    ")}
</svg>
`;

const out = process.argv[2] ?? "fork-reorg.svg";
writeFileSync(out, svg);
console.log(`Wrote ${out}`);
