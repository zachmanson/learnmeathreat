#!/usr/bin/env node
// Draws the "what a miner can change" figure for the proof-of-work post.
// Top: the 80-byte block header as one bar, each field's width to scale with
// its size in bytes. The fill says what the miner can do with each field.
// Fills are told apart by pattern, not by how dark they are, so the caption
// still holds once dark mode inverts the figure:
//   empty               fixed (hashPrevBlock, nBits)
//   filled              free (nNonce, and the 16 free bits of nVersion,
//                       drawn as half of the nVersion cell)
//   hatched             can move inside a window (nTime)
//   dotted              changes only when a transaction changes
//                       (hashMerkleRoot, and the coinbase txid leaf)
// Bottom: a small Merkle tree (8 leaves) whose root is hashMerkleRoot. The
// coinbase transaction, with its extraNonce marked inside the scriptSig,
// feeds the leftmost leaf; the path from that leaf to the root is drawn
// heavy and shaded, the rest of the tree faded.
// Transparent background, single ink colour, so dark mode can invert it.
//
// Usage:
//   node scripts/mining-search-space.mjs [out.svg]

import { writeFileSync } from "node:fs";

const INK = "#1a1a2e";
const out = process.argv[2] ?? "public/images/mining-search-space.svg";

const W = 760;
const BAR_X = 40;
const BAR_W = 680;
const BYTE = BAR_W / 80;
const BAR_Y = 78;
const BAR_H = 36;

const FIELDS = [
  { name: "nVersion", bytes: 4, kind: "half" },
  { name: "hashPrevBlock", bytes: 32, kind: "fixed" },
  { name: "hashMerkleRoot", bytes: 32, kind: "indirect" },
  { name: "nTime", bytes: 4, kind: "window" },
  { name: "nBits", bytes: 4, kind: "fixed" },
  { name: "nNonce", bytes: 4, kind: "free" },
];

let x = BAR_X;
for (const f of FIELDS) {
  f.x = x;
  f.w = f.bytes * BYTE;
  x += f.w;
}
const field = (name) => FIELDS.find((f) => f.name === name);

const serif = (x, y, s, attrs = "", size = 14) =>
  `<text x="${x}" y="${y}" font-family="Georgia, serif" font-size="${size}" fill="${INK}" style="font-variant-numeric: lining-nums" ${attrs}>${s}</text>`;
const mono = (x, y, s, attrs = "", size = 11) =>
  `<text x="${x}" y="${y}" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="${size}" fill="${INK}" ${attrs.includes("text-anchor") ? "" : `text-anchor="middle"`} ${attrs}>${s}</text>`;
const line = (x1, y1, x2, y2, extra = "") =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" ${extra.includes("stroke-width") ? "" : `stroke-width="1.2"`} ${extra} />`;
const rect = (x, y, w, h, extra = `fill="none"`) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${INK}" stroke-width="1.2" ${extra} />`;

const DARK = `fill="${INK}" fill-opacity="0.4"`;
const DOTTED = `fill="url(#dots)"`;

const parts = [
  `<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="${INK}" stroke-width="1.6" stroke-opacity="0.6" /></pattern><pattern id="dots" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.1" fill="${INK}" fill-opacity="0.7" /></pattern></defs>`,
  serif(BAR_X, 24, "header", `font-style="italic"`),
];

// Header cells.
for (const f of FIELDS) {
  if (f.kind === "half") parts.push(`<rect x="${f.x}" y="${BAR_Y}" width="${f.w / 2}" height="${BAR_H}" ${DARK} />`);
  if (f.kind === "free") parts.push(`<rect x="${f.x}" y="${BAR_Y}" width="${f.w}" height="${BAR_H}" ${DARK} />`);
  if (f.kind === "window") parts.push(`<rect x="${f.x}" y="${BAR_Y}" width="${f.w}" height="${BAR_H}" fill="url(#hatch)" />`);
  if (f.kind === "indirect") parts.push(`<rect x="${f.x}" y="${BAR_Y}" width="${f.w}" height="${BAR_H}" ${DOTTED} />`);
  parts.push(rect(f.x, BAR_Y, f.w, BAR_H));
  // Byte counts under each cell.
  parts.push(serif(f.x + f.w / 2, BAR_Y + BAR_H + 15, String(f.bytes), `text-anchor="middle"`, 11));
}

// Labels go above the bar (inside, they'd clash with the patterns): wide
// cells centred over the cell, 4-byte cells with leader lines.
for (const f of FIELDS.filter((f) => f.bytes === 32)) parts.push(mono(f.x + f.w / 2, 66, f.name));
const above = [
  { f: field("nVersion"), lx: field("nVersion").x + 17, row: 0, anchor: "middle" },
  { f: field("nTime"), lx: field("nTime").x + 17, row: 1, anchor: "end" },
  { f: field("nBits"), lx: field("nBits").x + 17, row: 0, anchor: "middle" },
  { f: field("nNonce"), lx: field("nNonce").x + 17, row: 1, anchor: "start" },
];
for (const a of above) {
  const cx = a.f.x + a.f.w / 2;
  const ty = a.row === 0 ? 46 : 62;
  let tx = cx;
  if (a.anchor === "end") tx = cx + 10;
  if (a.anchor === "start") tx = cx - 10;
  parts.push(mono(tx, ty, a.f.name, `text-anchor="${a.anchor}"`));
  parts.push(line(cx, ty + 4, cx, BAR_Y, `stroke-opacity="0.6"`));
}

// Merkle tree under hashMerkleRoot.
const mr = field("hashMerkleRoot");
const ROOT = { x: mr.x + mr.w / 2, y: 166 };
const LEAVES = 8;
const LEAF_GAP = 34;
const LEAF_W = 22;
const LEAF_H = 14;
const levelsY = [286, 246, 206, ROOT.y]; // leaves, L1, L2, root
const leafX = (i) => ROOT.x + (i - (LEAVES - 1) / 2) * LEAF_GAP;

const nodes = []; // [level][i] = {x, y, onPath}
nodes[0] = Array.from({ length: LEAVES }, (_, i) => ({ x: leafX(i), y: levelsY[0], onPath: i === 0 }));
for (let l = 1; l <= 3; l++) {
  nodes[l] = [];
  for (let i = 0; i < nodes[l - 1].length / 2; i++) {
    const a = nodes[l - 1][2 * i];
    const b = nodes[l - 1][2 * i + 1];
    nodes[l].push({ x: (a.x + b.x) / 2, y: levelsY[l], onPath: i === 0 });
  }
}

const HEAVY = `stroke-width="2.2"`;
const FADED = `stroke-opacity="0.35"`;
for (let l = 1; l <= 3; l++) {
  nodes[l].forEach((p, i) => {
    for (const c of [nodes[l - 1][2 * i], nodes[l - 1][2 * i + 1]]) {
      parts.push(line(c.x, c.y, p.x, p.y, c.onPath ? HEAVY : FADED));
    }
  });
}
// Root up to hashMerkleRoot.
parts.push(line(ROOT.x, ROOT.y, ROOT.x, BAR_Y + BAR_H + 22, HEAVY));
// Internal dots.
for (let l = 1; l <= 3; l++)
  for (const p of nodes[l]) {
    parts.push(
      p.onPath
        ? `<circle cx="${p.x}" cy="${p.y}" r="4.5" fill="${INK}" />`
        : `<circle cx="${p.x}" cy="${p.y}" r="3" fill="${INK}" fill-opacity="0.35" />`,
    );
  }
// Leaves (txids), drawn over the line ends.
for (const p of nodes[0]) {
  const lx = p.x - LEAF_W / 2;
  const ly = p.y;
  if (p.onPath) {
    parts.push(`<rect x="${lx}" y="${ly}" width="${LEAF_W}" height="${LEAF_H}" ${DOTTED} stroke="${INK}" stroke-width="2.2" />`);
  } else {
    parts.push(`<rect x="${lx}" y="${ly}" width="${LEAF_W}" height="${LEAF_H}" fill="none" stroke="${INK}" stroke-width="1.2" stroke-opacity="0.35" />`);
  }
}
parts.push(serif(nodes[0][LEAVES - 1].x + LEAF_W / 2 + 10, levelsY[0] + 11, "txids", `font-style="italic"`, 13));
parts.push(serif(ROOT.x + 14, ROOT.y + 4, "Merkle root", `font-style="italic"`, 13));

// Coinbase transaction, bottom left, feeding leaf 1.
const CB = { x: 70, y: 268, w: 220, h: 74 };
parts.push(rect(CB.x, CB.y, CB.w, CB.h, `fill="none" rx="4"`));
parts.push(serif(CB.x + 10, CB.y + 18, "coinbase transaction", `font-style="italic"`, 13));
const SS = { x: CB.x + 10, y: CB.y + 34, h: 28 };
parts.push(mono(SS.x + 30, SS.y - 4, "scriptSig", "", 10));
const segs = [
  { label: "height", w: 54, shade: false },
  { label: "extraNonce", w: 86, shade: true },
  { label: "…", w: 60, shade: false },
];
let sx = SS.x;
for (const s of segs) {
  if (s.shade) parts.push(`<rect x="${sx}" y="${SS.y}" width="${s.w}" height="${SS.h}" ${DARK} />`);
  parts.push(rect(sx, SS.y, s.w, SS.h));
  parts.push(mono(sx + s.w / 2, SS.y + SS.h / 2 + 4, s.label, "", 10.5));
  sx += s.w;
}
// Line from the coinbase box to leaf 1 (its txid).
const leaf1 = nodes[0][0];
parts.push(line(CB.x + CB.w, CB.y + 30, leaf1.x - LEAF_W / 2, leaf1.y + LEAF_H / 2, HEAVY));

const H = CB.y + CB.h + 20;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    ${parts.join("\n    ")}
</svg>
`;
writeFileSync(out, svg);
console.log(`wrote ${out}`);
