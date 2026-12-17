// module: text — VS22 (user decision 2026-12-11, A): English UI strings use straight quotes ' and ". The interface font
// (Source Han Sans TC) draws ’ “ ” one em wide, so "project’s" showed as "project’ s" and “No project” with gaps.
// Source check, no page: the English half of every T('中文', 'English') / tr(…) pair in the engine, the patches and
// the fishbone page. Comments and Chinese text keep their quotes; the shell bundle (no source) is not checked.
import { describe, it, expect } from 'vitest';
import fs from 'fs';

const files = ['legacy/app.en.html', 'legacy/app.zh-Hant.html', 'legacy/tools/fishbone.html',
  ...fs.readdirSync('legacy/patches').filter(f => f.endsWith('.js')).map(f => 'legacy/patches/' + f)];
const LIT = String.raw`'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|\x60(?:[^\x60\\]|\\.)*\x60`;
const PAIR = new RegExp(String.raw`\b(?:T|tr)\(\s*(?:${LIT})(?:\s*\+\s*(?:[\w$.]+|${LIT}))*\s*,\s*((?:${LIT})(?:\s*\+\s*(?:[\w$.()]+|${LIT}))*)`, 'g');

describe('VS22: English strings use straight quotes', () => {
  it('no ’ ‘ “ ” in the English half of T()/tr() pairs', () => {
    const bad = [];
    for (const f of files) {
      // generated from the patches; the tool pages before it (AV1: stored as plain text since then) are legacy/tools, of
      // which only the fishbone page is checked, as before
      const src = fs.readFileSync(f, 'utf8').replace(/<!-- v2-fix-embeds -->[\s\S]*?(?=<script id="v2-fix">)/, '').replace(/<script id="v2-fix">[\s\S]*?<\/script>/, '');
      for (const m of src.matchAll(PAIR)) if (/[‘’“”]/.test(m[1])) bad.push(`${f}: ${m[1].slice(0, 80)}`);
    }
    expect(bad).toEqual([]);
  });
  it('the English static help and notes have none either', () => {
    const lines = fs.readFileSync('legacy/app.en.html', 'utf8').split('\n');
    // line 251: the dialogs' static markup (help, templates, layout); 2361 keeps the D27 tidy's own “ ” on purpose
    expect(lines[250].replace(/<[^>]*>/g, ' ').match(/[A-Za-z ][‘’“”]|[‘’“”][A-Za-z]/g)).toBeNull();
  });
});
