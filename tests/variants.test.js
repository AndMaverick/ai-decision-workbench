'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { build, VARIANTS } = require('../build.js');

const ROOT = path.join(__dirname, '..');
const MAO_URL = 'https://www.andmaverick.com/mao-index';
const urls = (html) => new Set(html.match(/https?:\/\/[^\s"'<)\\]+/g) || []);

test('the committed pages match what src/ builds', () => {
  Object.keys(VARIANTS).forEach((name) => {
    const have = fs.readFileSync(path.join(ROOT, VARIANTS[name].file), 'utf8');
    assert.equal(have, build(name), VARIANTS[name].file + ' is out of date. Run node build.js.');
  });
});

test('the Leland page does not mention the MAO Index', () => {
  const html = build('leland');
  assert.ok(!/mao-index/i.test(html), 'no MAO Index link');
  assert.ok(!/MAO Index/.test(html), 'no MAO Index wording');
});

test('each page greets its own audience and not the other', () => {
  const leland = build('leland');
  const mao = build('mao');
  assert.ok(leland.includes('Here from Leland?'));
  assert.ok(!leland.includes('Came from the MAO Index?'));
  assert.ok(mao.includes('Came from the MAO Index?'));
  assert.ok(!mao.includes('Here from Leland?'));
});

test('the MAO Index page links to the Index and says why the Atlas exists', () => {
  const html = build('mao');
  assert.equal(html.split(MAO_URL).length - 1, 1, 'exactly one link to the Index');
  assert.ok(html.includes('Came from the MAO Index?'));
});

test('the two pages differ only by the MAO Index link', () => {
  const a = urls(build('leland'));
  const b = urls(build('mao'));
  assert.deepEqual([...a].filter((u) => !b.has(u)), []);
  assert.deepEqual([...b].filter((u) => !a.has(u)), [MAO_URL]);
});

test('both pages compile and carry no leftover placeholders', () => {
  Object.keys(VARIANTS).forEach((name) => {
    const html = build(name);
    assert.ok(!/\{\{[A-Z_]+\}\}/.test(html));
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    assert.ok(scripts.length > 0);
    scripts.forEach((s) => assert.doesNotThrow(() => new vm.Script(s)));
  });
});

test('both pages tighten the title screen when framed by another site', () => {
  Object.keys(VARIANTS).forEach((name) => {
    const html = build(name);
    assert.ok(html.includes('.framed .skyline{display:none}'));
    assert.ok(html.includes("classList.add('framed')"));
  });
});
