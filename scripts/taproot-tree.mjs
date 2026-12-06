#!/usr/bin/env node
// Draws the Taproot figure: four scripts in a Merkle tree, whose root h_root
// is hashed together with the internal key P into the tweak t, which shifts
// P into the output key Q. It's marked up as a script path spend of script
// s_3, in the same style as the Merkle proof figure (merkle-tree.mjs):
// shaded boxes are computed by the node, dashed boxes are supplied in the
// witness, faded boxes are never seen.
//
// Usage:
//   node scripts/taproot-tree.mjs [out.svg]

import { writeFileSync } from "node:fs";

const INK = "#1a1a2e";

const NODE_W = 64;
const NODE_H = 30;
const GAP_X = 22;
const LEVEL_H = 70;
const PAD = 20;

const COL_W = NODE_W + GAP_X;
const ROWS = 6; // Q, t, (P and h_root), h_12/h_34, leaf hashes, scripts

const width = 2 * PAD + 5 * NODE_W + 4 * GAP_X; // P's column + 4 script columns
const height = 2 * PAD + ROWS * NODE_H + (ROWS - 1) * (LEVEL_H - NODE_H);

// col is measured in columns from the left (0 = P's column, 1..4 = scripts),
// row from the top (0 = Q, 5 = scripts).
const cx = (col) => PAD + col * COL_W + NODE_W / 2;
const topY = (row) => PAD + row * LEVEL_H;

const sub = (base, s) =>
  `<tspan font-style="italic">${base}</tspan><tspan baseline-shift="-25%" font-size="11">${s}</tspan>`;
const sym = (base) => `<tspan font-style="italic">${base}</tspan>`;

// role: "path" = computed by the node, "given" = supplied in the witness,
// "other" = never seen.
const nodes = {
  s1: { col: 1, row: 5, label: sub("s", 1), role: "other" },
  s2: { col: 2, row: 5, label: sub("s", 2), role: "other" },
  s3: { col: 3, row: 5, label: sub("s", 3), role: "path" },
  s4: { col: 4, row: 5, label: sub("s", 4), role: "other" },
  h1: { col: 1, row: 4, label: sub("h", 1), role: "other" },
  h2: { col: 2, row: 4, label: sub("h", 2), role: "other" },
  h3: { col: 3, row: 4, label: sub("h", 3), role: "path" },
  h4: { col: 4, row: 4, label: sub("h", 4), role: "given" },
  h12: { col: 1.5, row: 3, label: sub("h", 12), role: "given" },
  h34: { col: 3.5, row: 3, label: sub("h", 34), role: "path" },
  root: { col: 2.5, row: 2, label: sub("h", "root"), role: "path" },
  P: { col: 0, row: 2, label: sym("P"), role: "given" },
  t: { col: 1.6, row: 1, label: sym("t"), role: "path" },
  Q: { col: 1, row: 0, label: sym("Q"), role: "path" },
};

// [child, parent]: each parent is computed from the children below it.
const edges = [
  ["s1", "h1"], ["s2", "h2"], ["s3", "h3"], ["s4", "h4"],
  ["h1", "h12"], ["h2", "h12"], ["h3", "h34"], ["h4", "h34"],
  ["h12", "root"], ["h34", "root"],
  ["P", "t"], ["root", "t"],
  ["P", "Q"], ["t", "Q"],
];

const STYLE = {
  path: `fill="${INK}" fill-opacity="0.15" stroke="${INK}" stroke-width="1.2"`,
  given: `fill="none" stroke="${INK}" stroke-width="1.6" stroke-dasharray="5 3"`,
  other: `fill="none" stroke="${INK}" stroke-width="1.2" stroke-opacity="0.35"`,
};

function box(n) {
  const x = cx(n.col) - NODE_W / 2;
  const y = topY(n.row);
  const textOpacity = n.role === "other" ? 0.35 : 1;
  return `<rect x="${x}" y="${y}" width="${NODE_W}" height="${NODE_H}" rx="4" ${STYLE[n.role]} />
    <text x="${cx(n.col)}" y="${y + NODE_H / 2 + 5}" font-family="Georgia, serif" font-size="16" style="font-variant-numeric: lining-nums" text-anchor="middle" fill="${INK}" fill-opacity="${textOpacity}">${n.label}</text>`;
}

// Line from the top of a child to the bottom of its parent. Thick when the
// child is on the computed path, faded when either end is never seen.
function edge(child, parent) {
  const faded = child.role === "other" || parent.role === "other";
  const thick = child.role === "path";
  return `<line x1="${cx(child.col)}" y1="${topY(child.row)}" x2="${cx(parent.col)}" y2="${topY(parent.row) + NODE_H}" stroke="${INK}" stroke-width="${thick ? 2.4 : 1.2}" stroke-opacity="${faded ? 0.35 : 1}" />`;
}

const parts = [
  ...edges.map(([c, p]) => edge(nodes[c], nodes[p])),
  ...Object.values(nodes).map(box),
];

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    ${parts.join("\n    ")}
</svg>
`;

const out = process.argv[2] ?? "taproot-tree.svg";
writeFileSync(out, svg);
console.log(`Wrote ${out}`);
