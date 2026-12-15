// Turns inline directives back into plain text.
//
// The site has no inline directives, but remark-directive reads any colon
// followed by a letter or digit in prose as one, so "17:53:08" parses as
// "17:53" plus a directive named "08". Left alone, that directive renders as
// an empty <div>.
//
// Used by both passes that parse posts with remark-directive: the per-file
// render (remark-directive-to-hast.mjs) and the label registry scan
// (label-registry.mjs). Both need it, or a heading containing a time would
// render correctly while \ref links to it lost the seconds.

import { visit } from 'unist-util-visit';

function mergeAdjacentText(children) {
  const out = [];
  for (const child of children) {
    const previous = out[out.length - 1];
    if (child.type === 'text' && previous?.type === 'text') {
      out[out.length - 1] = { type: 'text', value: previous.value + child.value };
    } else out.push(child);
  }
  return out;
}

// Puts back the source text of every inline `:name[label]{attributes}`. The
// label's children are kept as nodes so Markdown inside it still renders; only
// the syntax around them is copied from the source. Text nodes are joined back
// up afterwards, since later steps (algorithm keywords, labels and refs)
// match patterns within a single text node.
export function restoreInlineDirectives(tree, source) {
  const changedParents = new Set();
  const sourceText = (from, to) => ({ type: 'text', value: source.slice(from.offset, to.offset) });

  visit(tree, 'textDirective', (node, index, parent) => {
    const { start, end } = node.position;
    const first = node.children[0];
    const last = node.children[node.children.length - 1];
    const restored = first
      ? [sourceText(start, first.position.start), ...node.children, sourceText(last.position.end, end)]
      : [sourceText(start, end)];
    parent.children.splice(index, 1, ...restored);
    changedParents.add(parent);
    return index; // revisit from here: the label may hold inline directives too
  });

  for (const parent of changedParents) parent.children = mergeAdjacentText(parent.children);
}
