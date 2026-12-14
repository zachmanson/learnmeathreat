#!/usr/bin/env node
// Draws the block figure: one block as two stacked parts. The top part is the
// header, split into its six fields. The bottom part is the list of
// transactions tx_1..tx_8 (upright "tx", subscript index, like $\text{tx}_i$), with a rough Merkle tree over them (inner nodes as
// dots) whose root h_root connects up to the hashMerkleRoot field.
// Transparent background, single ink colour, so dark mode can invert it.
//
// Usage:
//   node scripts/block-structure.mjs [out.svg]

import { writeFileSync } from "node:fs";

const INK = "#1a1a2e";

const PAD = 20; // outside the outer block outline
const INSET = 20; // between the outline and its contents

const LEAF_W = 64;
const LEAF_H = 30;
const LEAF_GAP = 22;
const LEAVES = 8;

const INNER_W = LEAVES * LEAF_W + (LEAVES - 1) * LEAF_GAP; // 666
const X0 = PAD + INSET;

const FIELDS = ["nVersion", "hashPrevBlock", "hashMerkleRoot", "nTime", "nBits", "nNonce"];
const CELL_W = INNER_W / FIELDS.length;
const CELL_H = 36;

// Vertical layout, top to bottom.
const Y = {
  outerTop: PAD,
  headerLabel: PAD + 22,
  cells: PAD + 32,
  divider: PAD + 32 + CELL_H + 20,
  txLabel: PAD + 32 + CELL_H + 42,
  root: PAD + 32 + CELL_H + 54,
  level2: PAD + 32 + CELL_H + 108,
  level1: PAD + 32 + CELL_H + 150,
  leaves: PAD + 32 + CELL_H + 188,
};
Y.outerBottom = Y.leaves + LEAF_H + INSET;

const width = 2 * PAD + 2 * INSET + INNER_W;
const height = Y.outerBottom + PAD;

const leafX = (i) => X0 + LEAF_W / 2 + i * (LEAF_W + LEAF_GAP);
const avg = (a, b) => (a + b) / 2;

const level1 = [0, 1, 2, 3].map((i) => avg(leafX(2 * i), leafX(2 * i + 1)));
const level2 = [0, 1].map((i) => avg(level1[2 * i], level1[2 * i + 1]));
const rootX = avg(level2[0], level2[1]);
const ROOT_W = 64;
const ROOT_H = 30;

const merkleCellX = X0 + CELL_W * (FIELDS.indexOf("hashMerkleRoot") + 0.5);

const line = (x1, y1, x2, y2) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="1.2" />`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${INK}" />`;
const label = (x, y, text) =>
  `<text x="${x}" y="${y}" font-family="Georgia, serif" font-size="14" font-style="italic" fill="${INK}">${text}</text>`;
const mathLabel = (x, y, base, s) =>
  `<text x="${x}" y="${y}" font-family="Georgia, serif" font-size="16" style="font-variant-numeric: lining-nums" text-anchor="middle" fill="${INK}"><tspan font-style="italic">${base}</tspan><tspan baseline-shift="-25%" font-size="11">${s}</tspan></text>`;

const parts = [];

// Outer outline of the whole block, and the line between header and transactions.
parts.push(
  `<rect x="${PAD}" y="${Y.outerTop}" width="${width - 2 * PAD}" height="${Y.outerBottom - Y.outerTop}" rx="6" fill="none" stroke="${INK}" stroke-width="1.6" />`,
  `<line x1="${PAD}" y1="${Y.divider}" x2="${width - PAD}" y2="${Y.divider}" stroke="${INK}" stroke-width="1.2" stroke-dasharray="5 3" />`,
  label(X0, Y.headerLabel, "header"),
  label(X0, Y.txLabel, "transactions"),
);

// Header fields.
FIELDS.forEach((f, i) => {
  const x = X0 + i * CELL_W;
  parts.push(
    `<rect x="${x}" y="${Y.cells}" width="${CELL_W}" height="${CELL_H}" fill="none" stroke="${INK}" stroke-width="1.2" />`,
    `<text x="${x + CELL_W / 2}" y="${Y.cells + CELL_H / 2 + 4}" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="12" text-anchor="middle" fill="${INK}">${f}</text>`,
  );
});

// Tree edges: leaves -> level1 -> level2 -> root -> hashMerkleRoot field.
for (let i = 0; i < LEAVES; i++) parts.push(line(leafX(i), Y.leaves, level1[i >> 1], Y.level1));
for (let i = 0; i < 4; i++) parts.push(line(level1[i], Y.level1, level2[i >> 1], Y.level2));
for (let i = 0; i < 2; i++) parts.push(line(level2[i], Y.level2, rootX, Y.root + ROOT_H));
parts.push(line(rootX, Y.root, merkleCellX, Y.cells + CELL_H));

// Inner nodes as dots, root and leaves as boxes.
[...level1].forEach((x) => parts.push(dot(x, Y.level1)));
[...level2].forEach((x) => parts.push(dot(x, Y.level2)));
parts.push(
  `<rect x="${rootX - ROOT_W / 2}" y="${Y.root}" width="${ROOT_W}" height="${ROOT_H}" rx="4" fill="none" stroke="${INK}" stroke-width="1.2" />`,
  mathLabel(rootX, Y.root + ROOT_H / 2 + 5, "h", "root"),
);
for (let i = 0; i < LEAVES; i++) {
  parts.push(
    `<rect x="${leafX(i) - LEAF_W / 2}" y="${Y.leaves}" width="${LEAF_W}" height="${LEAF_H}" rx="4" fill="none" stroke="${INK}" stroke-width="1.2" />`,
    `<text x="${leafX(i)}" y="${Y.leaves + LEAF_H / 2 + 5}" font-family="Georgia, serif" font-size="15" style="font-variant-numeric: lining-nums" text-anchor="middle" fill="${INK}">tx<tspan baseline-shift="-25%" font-size="11">${i + 1}</tspan></text>`,
  );
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    ${parts.join("\n    ")}
</svg>
`;

const out = process.argv[2] ?? "block-structure.svg";
writeFileSync(out, svg);
console.log(`Wrote ${out}`);
