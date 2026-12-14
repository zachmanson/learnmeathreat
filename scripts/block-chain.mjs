#!/usr/bin/env node
// Draws the blockchain figure: three blocks in a row (970,798 to 970,800).
// Each block is a header box listing its six fields as plain text (no cell
// borders), and below it a loose Merkle tree (four small leaf boxes, lines up
// through two small dots to a root dot) whose root is joined to the header.
// An arrow runs from each hashPrevBlock to the block before it; the leftmost
// arrow runs off to "..." for the earlier blocks. The point is the chain, so
// the rest is drawn lightly.
// Transparent background, single ink colour, so dark mode can invert it.
//
// Usage:
//   node scripts/block-chain.mjs [out.svg]

import { writeFileSync } from "node:fs";

const INK = "#1a1a2e";

const PAD = 20;
const LEAD = 60; // room on the left for the arrow to the earlier blocks
const BW = 170; // block width
const GAP = 70; // between blocks, where the arrows go
const INSET = 12;
const FIELDS = ["nVersion", "hashPrevBlock", "hashMerkleRoot", "nTime", "nBits", "nNonce"];
const LINE_H = 15;
const LEAF_W = 22;
const LEAF_H = 14;
const LEAF_GAP = 10;
const HEIGHTS = ["970,798", "970,799", "970,800"];

const Y = { title: PAD + 14, top: PAD + 26 };
Y.headerLabel = Y.top + 18;
Y.headerBox = Y.top + 26;
Y.firstField = Y.headerBox + 15;
Y.headerBoxBottom = Y.headerBox + FIELDS.length * LINE_H + 8;
Y.divider = Y.headerBoxBottom + 12;
Y.root = Y.divider + 16;
Y.level1 = Y.root + 22;
Y.leaves = Y.level1 + 20;
Y.txLabel = Y.leaves + LEAF_H + 18;
Y.bottom = Y.txLabel + 10;

const width = PAD + LEAD + HEIGHTS.length * BW + (HEIGHTS.length - 1) * GAP + PAD;
const height = Y.bottom + PAD;

const blockX = (i) => PAD + LEAD + i * (BW + GAP);
const fieldY = (f) => Y.firstField + FIELDS.indexOf(f) * LINE_H;

const text = (x, y, s, attrs = "", size = 14) =>
  `<text x="${x}" y="${y}" font-family="Georgia, serif" font-size="${size}" fill="${INK}" ${attrs}>${s}</text>`;
const mono = (x, y, s) =>
  `<text x="${x}" y="${y}" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="11" text-anchor="middle" fill="${INK}">${s}</text>`;
const line = (x1, y1, x2, y2, extra = "") =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="1.2" ${extra} />`;
const box = (x, y, w, h, rx = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="none" stroke="${INK}" stroke-width="1.2" />`;
const dot = (x, y, r = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}" />`;

const parts = [
  `<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${INK}" /></marker></defs>`,
];

HEIGHTS.forEach((h, i) => {
  const x = blockX(i);
  const cx = x + BW / 2;
  const hx = x + INSET;
  const hw = BW - 2 * INSET;

  parts.push(
    text(cx, Y.title, `block ${h}`, 'font-style="italic" text-anchor="middle" style="font-variant-numeric: lining-nums"'),
    `<rect x="${x}" y="${Y.top}" width="${BW}" height="${Y.bottom - Y.top}" rx="6" fill="none" stroke="${INK}" stroke-width="1.6" />`,
    text(hx, Y.headerLabel, "header", 'font-style="italic"', 13),
    box(hx, Y.headerBox, hw, Y.headerBoxBottom - Y.headerBox, 3),
    ...FIELDS.map((f) => mono(cx, fieldY(f) + 4, f)),
    line(x, Y.divider, x + BW, Y.divider, 'stroke-dasharray="5 3"'),
  );

  // Loose Merkle tree: four leaves -> two dots -> root dot -> header.
  const leafX = (k) => cx + (k - 1.5) * (LEAF_W + LEAF_GAP);
  const level1 = [0, 1].map((k) => (leafX(2 * k) + leafX(2 * k + 1)) / 2);
  for (let k = 0; k < 4; k++) parts.push(line(leafX(k), Y.leaves, level1[k >> 1], Y.level1));
  for (let k = 0; k < 2; k++) parts.push(line(level1[k], Y.level1, cx, Y.root));
  parts.push(line(cx, Y.root, cx, Y.headerBoxBottom));
  level1.forEach((lx) => parts.push(dot(lx, Y.level1, 2.5)));
  parts.push(dot(cx, Y.root));
  for (let k = 0; k < 4; k++) parts.push(box(leafX(k) - LEAF_W / 2, Y.leaves, LEAF_W, LEAF_H, 3));
  parts.push(text(cx, Y.txLabel, "transactions", 'font-style="italic" text-anchor="middle"', 13));

  // Arrow from this block's hashPrevBlock to the block before it.
  const ay = fieldY("hashPrevBlock");
  const toX = i === 0 ? PAD + 22 : blockX(i - 1) + BW + 4;
  parts.push(line(cx - 53, ay, toX, ay, 'marker-end="url(#arrow)"'));
});
parts.push(text(PAD, fieldY("hashPrevBlock") + 5, "…", "", 18));

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    ${parts.join("\n    ")}
</svg>
`;

const out = process.argv[2] ?? "block-chain.svg";
writeFileSync(out, svg);
console.log(`Wrote ${out}`);
