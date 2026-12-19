#!/usr/bin/env node
// Plots the average number of hashes needed to find a proof-of-work,
// 2^256 / (target + 1), at every target change since the genesis block, on a
// log scale. Data: scripts/data/difficulty-adjustments.json (fetched from
// mempool.space's /api/v1/mining/difficulty-adjustments/all). mempool.space
// gives difficulty D = (starting target) / target, so the target is
// 0xffff * 2^208 / D. The line is a step: each value holds until the next
// change. Block 970,800 is marked with a dot.
// Transparent background, single ink colour, so dark mode can invert it.
//
// Usage:
//   node scripts/expected-hashes.mjs [out.svg]

import { readFileSync, writeFileSync } from "node:fs";

const INK = "#1a1a2e";
const out = process.argv[2] ?? "public/images/expected-hashes.svg";
const data = JSON.parse(readFileSync(new URL("./data/difficulty-adjustments.json", import.meta.url)));

const START_TARGET = 0xffff * 2 ** 208;
const expected = (D) => 2 ** 256 / (START_TARGET / D + 1);
const year = (t) => 1970 + t / (365.2425 * 86400);

const MARK_HEIGHT = 970800;
const markIdx = data.findLastIndex((r) => r.height <= MARK_HEIGHT);
// Block 970,800's nTime: 2026-10-10 17:53:08 UTC.
const MARK = { x: year(Date.UTC(2026, 9, 10, 17, 53, 8) / 1000), y: expected(data[markIdx].difficulty) };

const W = 720;
const H = 380;
const M = { left: 78, right: 24, top: 20, bottom: 50 };
const X0 = 2009;
const X1 = 2027;
const LOG0 = 9;
const LOG1 = 24;
const px = (x) => M.left + ((x - X0) / (X1 - X0)) * (W - M.left - M.right);
const py = (v) => H - M.bottom - ((Math.log10(v) - LOG0) / (LOG1 - LOG0)) * (H - M.top - M.bottom);

const serif = (x, y, s, attrs = "", size = 13) =>
  `<text x="${x}" y="${y}" font-family="Georgia, serif" font-size="${size}" fill="${INK}" style="font-variant-numeric: lining-nums" ${attrs}>${s}</text>`;
const line = (x1, y1, x2, y2, extra = `stroke-width="1.2"`) =>
  `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${INK}" ${extra} />`;

const parts = [];
const bottom = H - M.bottom;

// Axes.
parts.push(line(M.left, M.top, M.left, bottom));
parts.push(line(M.left, bottom, W - M.right, bottom));
for (let e = LOG0; e <= LOG1; e += 3) {
  const y = py(10 ** e);
  parts.push(line(M.left - 5, y, M.left, y));
  parts.push(line(M.left, y, W - M.right, y, `stroke-width="0.8" stroke-opacity="0.18"`));
  parts.push(serif(M.left - 9, y + 4, `10<tspan dy="-6" font-size="10">${e}</tspan>`, `text-anchor="end"`));
}
for (let yr = 2009; yr <= 2027; yr += 3) {
  const x = px(yr);
  parts.push(line(x, bottom, x, bottom + 5));
  parts.push(serif(x, bottom + 20, String(yr), `text-anchor="middle"`));
}
parts.push(serif(px((X0 + X1) / 2), H - 8, "year", `text-anchor="middle" font-style="italic"`));
parts.push(
  serif(18, (M.top + bottom) / 2, "average hashes per proof-of-work", `text-anchor="middle" font-style="italic" transform="rotate(-90 18 ${(M.top + bottom) / 2})"`),
);

// Step line.
let d = "";
data.forEach((r, i) => {
  const x = px(year(r.time));
  const y = py(expected(r.difficulty));
  d += i === 0 ? `M${x.toFixed(1)},${y.toFixed(1)}` : ` H${x.toFixed(1)} V${y.toFixed(1)}`;
});
d += ` H${px(year(data.at(-1).time) + 0.04).toFixed(1)}`;
parts.push(`<path d="${d}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" />`);

// Block 970,800.
parts.push(`<circle cx="${px(MARK.x).toFixed(1)}" cy="${py(MARK.y).toFixed(1)}" r="4" fill="${INK}" />`);
parts.push(serif(px(MARK.x) - 10, py(MARK.y) + 22, "block 970,800", `text-anchor="end" font-style="italic"`));

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    ${parts.join("\n    ")}
</svg>
`;
writeFileSync(out, svg);
console.log(`wrote ${out}; first ${expected(data[0].difficulty).toExponential(3)}, block 970,800 ${MARK.y.toExponential(3)}`);
