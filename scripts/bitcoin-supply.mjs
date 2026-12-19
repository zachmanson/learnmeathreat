#!/usr/bin/env node
// Plots the total of every block's newly minted bitcoin against time, from the
// genesis block to 2045 (the curve is computed up to block 6,930,000, where
// new bitcoin per block reaches 0, and clipped). Faint dotted vertical lines
// mark the halvings.
// New bitcoin per block starts at 50 BTC (5,000,000,000 satoshis) and halves,
// rounding down to a whole satoshi, every 210,000 blocks. Times: real block
// times (interpolated between the target changes in
// scripts/data/difficulty-adjustments.json) up to the last change, then
// 10 minutes per block after it. A dashed line marks 21 million and a dot
// marks block 970,800.
// Transparent background, single ink colour, so dark mode can invert it.
//
// Usage:
//   node scripts/bitcoin-supply.mjs [out.svg]

import { readFileSync, writeFileSync } from "node:fs";

const INK = "#1a1a2e";
const out = process.argv[2] ?? "public/images/bitcoin-supply.svg";
const data = JSON.parse(readFileSync(new URL("./data/difficulty-adjustments.json", import.meta.url)));

const year = (t) => 1970 + t / (365.2425 * 86400);
function timeOf(h) {
  const last = data.at(-1);
  if (h >= last.height) return last.time + (h - last.height) * 600;
  const i = data.findLastIndex((r) => r.height <= h);
  const a = data[i];
  const b = data[i + 1];
  return a.time + ((h - a.height) / (b.height - a.height)) * (b.time - a.time);
}

// Total supply in satoshis after each halving era, as exact integers.
const ERA = 210000n;
const points = [[year(timeOf(0)), 0]];
let total = 0n;
let subsidy = 5000000000n;
for (let era = 0n; subsidy > 0n; era++, subsidy /= 2n) {
  // One point every 2,016 blocks (one target period). Supply is linear in
  // height inside an era and block times are close to linear inside a
  // period, so straight lines between these points are the exact curve to
  // within a line width.
  for (let n = 2016n; n <= ERA; n += 2016n) {
    const h = era * ERA + n;
    points.push([year(timeOf(Number(h))), Number(total + subsidy * n) / 1e8]);
  }
  points.push([year(timeOf(Number((era + 1n) * ERA))), Number(total + subsidy * ERA) / 1e8]);
  total += subsidy * ERA;
}
const LAST = Number(total) / 1e8;

const MARK_H = 970800;
const markSupply = (() => {
  let s = 0n;
  let sub = 5000000000n;
  for (let h = 0n; h < BigInt(MARK_H) + 1n; h += ERA, sub /= 2n) {
    const n = BigInt(MARK_H) + 1n - h < ERA ? BigInt(MARK_H) + 1n - h : ERA;
    s += sub * n;
  }
  return Number(s) / 1e8;
})();
// Block 970,800's nTime: 2026-10-10 17:53:08 UTC.
const MARK = { x: year(Date.UTC(2026, 9, 10, 17, 53, 8) / 1000), y: markSupply };

const W = 720;
const H = 360;
const M = { left: 70, right: 24, top: 20, bottom: 50 };
const X0 = 2009;
const X1 = 2045;
const Y1 = 22;
const px = (x) => M.left + ((x - X0) / (X1 - X0)) * (W - M.left - M.right);
const py = (v) => H - M.bottom - (v / 1e6 / Y1) * (H - M.top - M.bottom);

const serif = (x, y, s, attrs = "", size = 13) =>
  `<text x="${x}" y="${y}" font-family="Georgia, serif" font-size="${size}" fill="${INK}" style="font-variant-numeric: lining-nums" ${attrs}>${s}</text>`;
const line = (x1, y1, x2, y2, extra = `stroke-width="1.2"`) =>
  `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${INK}" ${extra} />`;

const parts = [];
const bottom = H - M.bottom;
parts.push(line(M.left, M.top, M.left, bottom));
parts.push(line(M.left, bottom, W - M.right, bottom));
for (let v = 0; v <= 20; v += 5) {
  const y = py(v * 1e6);
  parts.push(line(M.left - 5, y, M.left, y));
  parts.push(serif(M.left - 9, y + 4, v === 0 ? "0" : `${v}M`, `text-anchor="end"`));
}
for (let yr = 2010; yr <= 2045; yr += 5) {
  const x = px(yr);
  parts.push(line(x, bottom, x, bottom + 5));
  parts.push(serif(x, bottom + 20, String(yr), `text-anchor="middle"`));
}
parts.push(serif(px((X0 + X1) / 2), H - 8, "year", `text-anchor="middle" font-style="italic"`));
parts.push(serif(16, (M.top + bottom) / 2, "total minted bitcoin", `text-anchor="middle" font-style="italic" transform="rotate(-90 16 ${(M.top + bottom) / 2})"`));

// 21 million.
parts.push(line(M.left, py(21e6), W - M.right, py(21e6), `stroke-width="1" stroke-dasharray="5 4" stroke-opacity="0.6"`));
parts.push(serif(W - M.right, py(21e6) - 7, "21 million", `text-anchor="end" font-style="italic"`));

// Halvings inside the plotted range, as faint vertical lines.
for (let h = Number(ERA); year(timeOf(h)) < X1; h += Number(ERA)) {
  const x = px(year(timeOf(h)));
  parts.push(line(x, M.top, x, bottom, `stroke-width="1" stroke-dasharray="2 4" stroke-opacity="0.45"`));
}

const d = points.map(([x, y], i) => `${i ? "L" : "M"}${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(" ");
parts.push(`<clipPath id="plot"><rect x="${M.left}" y="0" width="${W - M.left - M.right}" height="${H}" /></clipPath>`);
parts.push(`<path clip-path="url(#plot)" d="${d}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" />`);

parts.push(`<circle cx="${px(MARK.x).toFixed(1)}" cy="${py(MARK.y).toFixed(1)}" r="4" fill="${INK}" />`);
parts.push(serif(px(MARK.x) + 10, py(MARK.y) + 20, "block 970,800", `font-style="italic"`));

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    ${parts.join("\n    ")}
</svg>
`;
writeFileSync(out, svg);
console.log(`wrote ${out}; total ${LAST} BTC, at block 970,800 ${MARK.y} BTC, last point year ${points.at(-1)[0].toFixed(1)}`);
