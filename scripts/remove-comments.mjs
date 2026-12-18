#!/usr/bin/env node
/**
 * Removes code comments from the project in one go.
 *
 *   node scripts/remove-comments.mjs           → preview: lists what would change, changes nothing
 *   node scripts/remove-comments.mjs --write   → removes the comments
 *
 * Folders: src/  server/src/  server/tests/      Files: .js .jsx .mjs .css
 * Not touched: node_modules, dist, .env files, index.html, package.json, this scripts folder.
 *
 * Comments that tools need are kept: eslint-…, @ts-…, prettier-ignore, @vite-ignore,
 * @refresh, global …, #__PURE__ / @__PURE__, @license, @preserve and /*! … *\/, and the
 * one comment inside an otherwise empty block such as `catch {}` (ESLint asks for it).
 *
 * JavaScript is read with a real parser (espree, installed with ESLint), so text that only
 * looks like a comment — "http://…" in a string, a regex, a template — is never cut.
 * Every changed file is parsed again afterwards; if one would break, it is left as it was.
 */
import fs from 'node:fs';
import path from 'node:path';
import * as espree from 'espree';

const ROOT = process.cwd();
const WRITE = process.argv.includes('--write');
const FOLDERS = ['src', 'server/src', 'server/tests'];
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', '.git', 'coverage']);
const JS_EXT = new Set(['.js', '.jsx', '.mjs', '.cjs']);
const KEEP = /^\s*(eslint|@ts-|prettier-ignore|@vite-ignore|@refresh|global\s|#__PURE__|@__PURE__|@license|@preserve|webpackChunkName)/;

const PARSE_OPTIONS = {
  ecmaVersion: 'latest',
  sourceType: 'module',
  ecmaFeatures: { jsx: true },
  comment: true,
  range: true,
};

function listFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) listFiles(path.join(dir, entry.name), out);
    } else {
      const ext = path.extname(entry.name);
      if (JS_EXT.has(ext) || ext === '.css') out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

const keepComment = (text) => text.startsWith('!') || KEEP.test(text);

/** Comment ranges in JavaScript/JSX; a JSX comment `{/* … *\/}` is removed with its braces. */
function jsRanges(code) {
  const ast = espree.parse(code, PARSE_OPTIONS);
  const ranges = [];
  const containers = [];
  const emptyBlocks = []; // `catch {}` etc.: ESLint (no-empty) accepts them only with a comment inside
  const walk = (node) => {
    if (!node || typeof node.type !== 'string') return;
    if (node.type === 'JSXExpressionContainer' && node.expression?.type === 'JSXEmptyExpression') {
      containers.push(node.range);
    }
    if ((node.type === 'BlockStatement' && !node.body.length) || (node.type === 'SwitchStatement' && !node.cases.length)) {
      emptyBlocks.push(node.range);
    }
    for (const key of Object.keys(node)) {
      if (key === 'parent') continue;
      const value = node[key];
      if (Array.isArray(value)) value.forEach(walk);
      else if (value && typeof value === 'object' && typeof value.type === 'string') walk(value);
    }
  };
  walk(ast);

  const inEmptyBlock = (c) => emptyBlocks.some(([s, e]) => c.range[0] > s && c.range[1] < e);
  const comments = (ast.comments || []).filter((c) => !inEmptyBlock(c));
  for (const [start, end] of containers) {
    const inside = comments.filter((c) => c.range[0] >= start && c.range[1] <= end);
    if (inside.length && inside.every((c) => !keepComment(c.value))) ranges.push([start, end]);
  }
  for (const comment of comments) {
    if (keepComment(comment.value)) continue;
    const [start, end] = comment.range;
    if (ranges.some(([s, e]) => start >= s && end <= e)) continue; // removed with its JSX braces
    ranges.push([start, end]);
  }
  return { ranges, count: comments.filter((c) => !keepComment(c.value)).length };
}

/** Comment ranges in CSS (strings are skipped, so "/*" inside quotes is safe). */
function cssRanges(code) {
  const ranges = [];
  let i = 0;
  while (i < code.length) {
    const ch = code[i];
    if (ch === '"' || ch === "'") {
      i += 1;
      while (i < code.length && code[i] !== ch) i += code[i] === '\\' ? 2 : 1;
      i += 1;
    } else if (ch === '/' && code[i + 1] === '*') {
      const close = code.indexOf('*/', i + 2);
      const end = close === -1 ? code.length : close + 2;
      if (!keepComment(code.slice(i + 2, end - 2))) ranges.push([i, end]);
      i = end;
    } else {
      i += 1;
    }
  }
  return { ranges, count: ranges.length };
}

const isBlank = (text) => /^[ \t\r]*$/.test(text);
const lineStartOf = (code, index) => code.lastIndexOf('\n', index - 1) + 1;
const lineEndOf = (code, index) => {
  const n = code.indexOf('\n', index);
  return n === -1 ? code.length : n;
};

/** Widen each range so that whole comment lines disappear and no stray spaces are left. */
function widen(code, [start, end]) {
  const ls = lineStartOf(code, start);
  const le = lineEndOf(code, end);
  const before = code.slice(ls, start);
  const after = code.slice(end, le);
  if (isBlank(before) && isBlank(after)) return [ls, Math.min(le + 1, code.length), true];
  if (isBlank(after)) {
    let s = start;
    while (s > ls && (code[s - 1] === ' ' || code[s - 1] === '\t')) s -= 1;
    return [s, end, false];
  }
  let e = end;
  while (e < le && (code[e] === ' ' || code[e] === '\t')) e += 1;
  return [start, e, false];
}

function removeRanges(code, ranges) {
  const widened = ranges.map((r) => widen(code, r)).sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const r of widened) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) {
      last[1] = Math.max(last[1], r[1]);
      last[2] = last[2] && r[2];
    } else merged.push([...r]);
  }
  // A removed block of whole lines between two blank lines (or at the top of the file)
  // would leave a double gap: take one blank line with it.
  for (const r of merged) {
    if (!r[2]) continue;
    const nextEnd = lineEndOf(code, r[1]);
    const nextBlank = r[1] < code.length && isBlank(code.slice(r[1], nextEnd));
    const prevBlank = r[0] === 0 || (r[0] >= 1 && isBlank(code.slice(lineStartOf(code, r[0] - 1), r[0] - 1)));
    if (nextBlank && prevBlank) r[1] = Math.min(nextEnd + 1, code.length);
  }
  let out = '';
  let pos = 0;
  for (const [s, e] of merged) {
    if (s < pos) continue;
    out += code.slice(pos, s);
    pos = e;
  }
  return out + code.slice(pos);
}

const files = FOLDERS.flatMap((folder) => listFiles(path.join(ROOT, folder)));
if (!files.length) {
  console.error('❌ No src/ or server/ folder here. Run this from the project folder, e.g. D:\\update-front-end');
  process.exit(1);
}

let changedFiles = 0;
let removed = 0;
const problems = [];

for (const file of files) {
  const rel = path.relative(ROOT, file);
  const code = fs.readFileSync(file, 'utf8');
  const isCss = path.extname(file) === '.css';
  let result;
  try {
    result = isCss ? cssRanges(code) : jsRanges(code);
  } catch (error) {
    problems.push(`${rel}: could not be read (${error.message}) — left as it is`);
    continue;
  }
  if (!result.ranges.length) continue;

  const next = removeRanges(code, result.ranges);
  if (!isCss) {
    try {
      espree.parse(next, PARSE_OPTIONS);
    } catch (error) {
      problems.push(`${rel}: would break after removing comments (${error.message}) — left as it is`);
      continue;
    }
  }
  changedFiles += 1;
  removed += result.count;
  console.log(`${WRITE ? '✂️ ' : '•'} ${rel}  (${result.count} comment${result.count === 1 ? '' : 's'})`);
  if (WRITE) fs.writeFileSync(file, next, 'utf8');
}

console.log('');
for (const problem of problems) console.log(`⚠️  ${problem}`);
if (WRITE) {
  console.log(`✅ Removed ${removed} comments from ${changedFiles} files.`);
  console.log('   Next: npm run build   (and start the server once) to confirm everything still runs.');
} else {
  console.log(`Preview only: ${removed} comments in ${changedFiles} files would be removed. Nothing was changed.`);
  console.log('To remove them:  node scripts/remove-comments.mjs --write');
}