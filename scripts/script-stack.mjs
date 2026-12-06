#!/usr/bin/env node
// Draws the toy Script example from the locking scripts post: the scriptSig
// `OP_2` followed by the locking script `OP_3 OP_ADD OP_5 OP_EQUAL`. Each
// column is one opcode, with the stack drawn underneath it as it is after
// that opcode runs (bottom of the stack at the bottom). The item each opcode
// pushed is shaded. A dashed line separates the scriptSig from the locking
// script, which runs on the same stack.
//
// Usage:
//   node scripts/script-stack.mjs [script-stack.svg]

import { writeFileSync } from "node:fs";

const INK = "#1a1a2e";

// Each step: the opcode, which script it's from, and the stack afterwards
// (bottom first). The last item is always the one the opcode pushed.
const STEPS = [
  { op: "OP_2", from: "scriptSig", stack: ["2"] },
  { op: "OP_3", from: "locking", stack: ["2", "3"] },
  { op: "OP_ADD", from: "locking", stack: ["5"] },
  { op: "OP_5", from: "locking", stack: ["5", "5"] },
  { op: "OP_EQUAL", from: "locking", stack: ["1"] },
];

const COL_W = 96;
const BOX_W = 44;
const BOX_H = 30;
const PAD = 20;
const HEADER_H = 24; // "scriptSig" / "locking script" labels
const OP_H = 34; // opcode names
const MAX_DEPTH = Math.max(...STEPS.map((s) => s.stack.length));
const STACK_TOP = PAD + HEADER_H + OP_H + 10;
const FLOOR_Y = STACK_TOP + MAX_DEPTH * BOX_H;

const width = 2 * PAD + STEPS.length * COL_W;
const height = FLOOR_Y + PAD;

const colX = (i) => PAD + i * COL_W + COL_W / 2;
const SERIF = `font-family="Georgia, serif" style="font-variant-numeric: lining-nums"`;
const MONO = `font-family="ui-monospace, Consolas, monospace"`;

function text(x, y, content, attrs) {
  return `<text x="${x}" y="${y}" text-anchor="middle" fill="${INK}" ${attrs}>${content}</text>`;
}

function column(step, i) {
  const x = colX(i);
  const parts = [text(x, PAD + HEADER_H + 20, step.op, `${MONO} font-size="14"`)];
  // Floor of the stack, slightly wider than the boxes.
  parts.push(
    `<line x1="${x - BOX_W / 2 - 6}" y1="${FLOOR_Y}" x2="${x + BOX_W / 2 + 6}" y2="${FLOOR_Y}" stroke="${INK}" stroke-width="1.6" />`,
  );
  step.stack.forEach((item, depth) => {
    const y = FLOOR_Y - (depth + 1) * BOX_H;
    const pushed = depth === step.stack.length - 1;
    const fill = pushed ? `fill="${INK}" fill-opacity="0.15"` : `fill="none"`;
    parts.push(
      `<rect x="${x - BOX_W / 2}" y="${y}" width="${BOX_W}" height="${BOX_H}" ${fill} stroke="${INK}" stroke-width="1.2" />`,
    );
    parts.push(text(x, y + BOX_H / 2 + 6, item, `${SERIF} font-size="16"`));
  });
  return parts.join("\n    ");
}

function headers() {
  const firstLocking = STEPS.findIndex((s) => s.from === "locking");
  const divX = PAD + firstLocking * COL_W;
  const sigMid = (PAD + divX) / 2;
  const lockMid = (divX + PAD + STEPS.length * COL_W) / 2;
  return [
    text(sigMid, PAD + 14, "scriptSig", `${MONO} font-size="13"`),
    text(lockMid, PAD + 14, "locking script", `${SERIF} font-size="15" font-style="italic"`),
    `<line x1="${divX}" y1="${PAD}" x2="${divX}" y2="${FLOOR_Y}" stroke="${INK}" stroke-width="1.2" stroke-dasharray="5 3" />`,
  ].join("\n    ");
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    ${headers()}
    ${STEPS.map(column).join("\n    ")}
</svg>
`;

const out = process.argv[2] ?? "script-stack.svg";
writeFileSync(out, svg);
console.log(`Wrote ${out}`);
