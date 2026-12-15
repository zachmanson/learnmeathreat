// Unit tests for how src/lib/remark-directive-to-hast.mjs treats inline
// `:name` syntax. The site has no inline directives, so a colon in prose
// (a time like 17:53:08) must reach the page as the author typed it.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkDirective from 'remark-directive';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import { remarkDirectiveToHast } from '../src/lib/remark-directive-to-hast.mjs';

function render(markdown) {
  return String(
    unified()
      .use(remarkParse)
      .use(remarkDirective)
      .use(remarkDirectiveToHast)
      .use(remarkRehype)
      .use(rehypeStringify)
      .processSync(markdown)
  );
}

test('1. a time with seconds keeps its seconds', () => {
  assert.equal(
    render('The median was 16:54:16 UTC, and its own time is 17:53:08 UTC.'),
    '<p>The median was 16:54:16 UTC, and its own time is 17:53:08 UTC.</p>'
  );
});

test('2. brackets and braces after an inline colon are kept, with Markdown inside still rendered', () => {
  assert.equal(
    render('Ratio a:b[see **this** one]{x=1 .y} and c:d[] and e:f{g}.'),
    '<p>Ratio a:b[see <strong>this</strong> one]{x=1 .y} and c:d[] and e:f{g}.</p>'
  );
});

test('3. an algorithm keyword with no space after its colon still gets its own row', () => {
  assert.match(
    render(':::algorithm[Signing]\nInput:message\nOutput: signature\n:::\n'),
    /<p class="algorithm-io"><span class="algorithm-keyword">Input:<\/span> message<\/p>/
  );
});
