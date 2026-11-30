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

test('the main and Leland pages do not mention the MAO Index', () => {
  ['main', 'leland'].forEach((name) => {
    const html = build(name);
    assert.ok(!/mao-index/i.test(html), name + ': no MAO Index link');
    assert.ok(!/MAO Index/.test(html), name + ': no MAO Index wording');
  });
});

test('the main page keeps the AndMaverick brand and has no audience lead in', () => {
  const html = build('main');
  assert.ok(html.includes('<div class="eyebrow">AndMaverick</div>'));
  assert.ok(html.includes('Decision Atlas by AndMaverick LLC'));
  assert.ok(!html.includes('Here from Leland?') && !html.includes('Came from the MAO Index?'));
  assert.ok(!/joinleland/.test(html));
});

test('the Leland page carries no outside brand, repository link, payment link or email', () => {
  const html = build('leland');
  assert.ok(!/andmaverick/i.test(html), 'no AndMaverick branding');
  assert.ok(!/github/i.test(html), 'no GitHub reference');
  assert.ok(!/stripe/i.test(html), 'no payment processor');
  assert.ok(!/mailto:|@[a-z0-9-]+\.(com|io)/i.test(html), 'no email');
  const external = [...urls(html)].filter((u) => !/^https?:\/\/www\.w3/.test(u));
  assert.deepEqual(external, ['https://www.joinleland.com/coach/andrew-quillen/ai-services']);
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

test('booking and payment: Leland page stays on Leland, MAO page pays directly', () => {
  const leland = build('leland');
  const mao = build('mao');
  assert.ok(!/buy\.stripe\.com/.test(leland), 'no Stripe on the Leland page');
  assert.ok(!/mailto:/.test(leland), 'no email route on the Leland page');
  assert.ok(leland.includes('https://www.joinleland.com/coach/andrew-quillen/ai-services'));
  assert.ok(!/joinleland/.test(mao), 'no Leland link on the MAO page');
  assert.equal((mao.match(/buy\.stripe\.com\/[A-Za-z0-9_]+/g) || []).length, 4, 'four payment links on the MAO page');
});

test('the Leland page is the only one that names Leland, and the MAO link only appears on the MAO page', () => {
  const a = urls(build('leland'));
  assert.ok(![...a].some((u) => u.startsWith(MAO_URL)));
  assert.ok(urls(build('mao')).has(MAO_URL));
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
