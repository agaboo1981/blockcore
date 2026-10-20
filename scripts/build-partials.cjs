#!/usr/bin/env node
// Refreshes the shared blocks in every page that marks them.
//
//   <!-- @partial:header -->
//   ...generated...
//   <!-- @endpartial -->
//
// Everything between the two markers is replaced with partials/<name>.html, indented to match the
// opening marker. The markers stay, so the page keeps its own copy of the block and the drift
// between pages is fixed by running this instead of by copying markup by hand.
//
// Zero dependencies. Runs on `npm run partials`, and on prebuild.

const { readFileSync, writeFileSync, readdirSync, existsSync } = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const partialDir = path.join(root, 'partials');
const MARKER = /^([ \t]*)<!--\s*@partial:([a-z0-9-]+)\s*-->[\s\S]*?<!--\s*@endpartial\s*-->$/gm;

const pages = readdirSync(root).filter((f) => f.endsWith('.html'));
let touched = 0;
let blocks = 0;

for (const page of pages) {
  const file = path.join(root, page);
  const before = readFileSync(file, 'utf8');
  if (!before.includes('@partial:')) continue;

  const after = before.replace(MARKER, (_match, indent, name) => {
    const source = path.join(partialDir, `${name}.html`);
    if (!existsSync(source)) {
      console.error(`  ! ${page}: no partials/${name}.html`);
      return _match;
    }
    const body = readFileSync(source, 'utf8').replace(/\s+$/, '');
    const indented = indent
      ? body.split('\n').map((line) => (line ? indent + line : line)).join('\n')
      : body;
    blocks += 1;
    return `${indent}<!-- @partial:${name} -->\n${indented}\n${indent}<!-- @endpartial -->`;
  });

  if (after !== before) {
    writeFileSync(file, after);
    touched += 1;
    console.log(`  ${page}`);
  }
}

console.log(`partials: ${blocks} block(s) across ${touched} page(s)`);
