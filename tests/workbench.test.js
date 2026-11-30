'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const core = html.split('/* CORE:BEGIN */')[1].split('/* CORE:END */')[0];
const WB = new Function(core + '\nreturn WB;')();

function ready() {
  // The synthetic scenario with the evidence in place.
  const s = WB.exampleState();
  s.gate.evalCompleted = '120';
  s.routes.build.measured = true;
  s.routes.buy.measured = true;
  s.routes.redesign.measured = true;
  return s;
}
const route = (r, id) => r.routes.find((x) => x.id === id);

test('labor baseline is tasks x minutes / 60 x rate', () => {
  const s = WB.emptyState();
  s.workload = { tasks: '4800', minutes: '7', rate: '34' };
  const b = WB.baseline(s);
  assert.equal(b.monthly, 19040);
  assert.equal(b.yearly, 228480);
  assert.equal(b.complete, true);
});

test('baseline is incomplete, not NaN, when an input is missing', () => {
  const s = WB.emptyState();
  s.workload = { tasks: '100', minutes: '', rate: '40' };
  const b = WB.baseline(s);
  assert.equal(b.complete, false);
  assert.equal(b.monthly, null);
  assert.deepEqual(b.missing, ['minutes per task']);
});

test('first year cost is monthly x 12 plus setup', () => {
  const r = WB.evaluate(WB.exampleState());
  assert.equal(route(r, 'build').firstYear, 10400 * 12 + 18000);
  assert.equal(route(r, 'buy').firstYear, 13200 * 12 + 6000);
  assert.equal(route(r, 'redesign').firstYear, 14800 * 12 + 3500);
  assert.equal(route(r, 'current').firstYear, 228480);
});

test('comparison against the current process uses the same twelve months', () => {
  const r = WB.evaluate(WB.exampleState());
  assert.equal(route(r, 'build').vsCurrent, 228480 - 142800);
});

test('input parsing rejects negatives, NaN, text and booleans', () => {
  for (const bad of ['-1', 'abc', 'NaN', 'Infinity', '', null, undefined, true, false]) {
    assert.equal(WB.num(bad), null, String(bad));
  }
  assert.equal(WB.num('1,500'), 1500);
  assert.equal(WB.num(0), 0);
  assert.equal(WB.pct('100'), 100);
  assert.equal(WB.pct('100.1'), null);
});

test('the threshold boundary is inclusive: equal passes, a hair under fails', () => {
  const s = ready();
  s.gate.threshold = '93';
  assert.equal(route(WB.evaluate(s), 'build').status, 'pilot_candidate');
  s.routes.build.success = '92.9';
  const r = WB.evaluate(s);
  assert.equal(route(r, 'build').status, 'not_qualified');
  assert.match(route(r, 'build').gaps[0], /0\.1 points below the 93% threshold/);
});

test('the budget boundary is inclusive: equal passes, a dollar over fails', () => {
  const s = ready();
  s.gate.budget = '18000';
  assert.equal(route(WB.evaluate(s), 'build').status, 'pilot_candidate');
  s.gate.budget = '17999';
  const r = WB.evaluate(s);
  assert.equal(route(r, 'build').status, 'not_qualified');
  assert.match(route(r, 'build').gaps[0], /\$1 over the \$17,999 budget/);
});

test('synthetic scenario: build looks attractive but the gate holds at evidence required', () => {
  const r = WB.evaluate(WB.exampleState());
  assert.equal(route(r, 'build').status, 'evidence_required');
  assert.ok(route(r, 'build').gaps.some((g) => /0 of 120/.test(g)));
  assert.ok(route(r, 'build').gaps.some((g) => /is an estimate/.test(g)));
  assert.equal(route(r, 'buy').status, 'not_qualified');
  assert.equal(route(r, 'redesign').status, 'evidence_required');
  assert.equal(r.decision.code, 'evidence_required');
  assert.equal(r.decision.routeId, 'build');
});

test('with evidence in place the cheapest passing route becomes the pilot candidate', () => {
  const r = WB.evaluate(ready());
  assert.equal(r.decision.code, 'pilot_candidate');
  assert.equal(r.decision.routeId, 'build');
  assert.match(r.decision.detail, /does not approve production deployment/);
});

test('a favorable estimate alone never reaches pilot candidate', () => {
  const s = ready();
  s.routes.build.measured = false;
  assert.equal(route(WB.evaluate(s), 'build').status, 'evidence_required');
});

test('each gate requirement can block on its own', () => {
  const cases = {
    'evaluation incomplete': (s) => { s.gate.evalCompleted = '119'; },
    'no evaluation required set': (s) => { s.gate.evalRequired = ''; },
    'no written evaluation requirement': (s) => { s.gate.evalRequirement = '  '; },
    'no business owner': (s) => { s.gate.businessOwner = ''; },
    'no operating owner': (s) => { s.gate.operatingOwner = '   '; },
    'no escalation path': (s) => { s.gate.escalation = ' '; },
    'no stop condition': (s) => { s.gate.stopCondition = ''; },
    'a control missing': (s) => { s.gate.controls.rollback = false; }
  };
  for (const [name, mutate] of Object.entries(cases)) {
    const s = ready();
    mutate(s);
    const r = WB.evaluate(s);
    assert.equal(route(r, 'build').status, 'evidence_required', name);
    assert.notEqual(r.decision.code, 'pilot_candidate', name);
  }
});

test('when no proposed route qualifies the decision says so and offers stop', () => {
  const s = ready();
  s.gate.threshold = '99';
  const r = WB.evaluate(s);
  assert.equal(r.decision.code, 'no_route_qualifies');
  assert.match(r.decision.detail, /Stop here/);
});

test('an empty form is incomplete and never produces NaN or a recommendation', () => {
  const r = WB.evaluate(WB.emptyState());
  assert.equal(r.decision.code, 'incomplete');
  for (const x of r.routes) {
    assert.ok(x.firstYear === null);
    assert.notEqual(x.status, 'pilot_candidate');
  }
  const record = JSON.stringify(WB.buildRecord(WB.emptyState()));
  assert.ok(!/NaN|undefined/.test(record));
});

test('a route missing one estimate is incomplete and names what to enter', () => {
  const s = ready();
  s.routes.buy.success = '';
  const r = WB.evaluate(s);
  assert.equal(route(r, 'buy').status, 'incomplete');
  assert.match(route(r, 'buy').gaps[0], /success estimate/);
});

test('money formatting', () => {
  assert.equal(WB.money(174000), '$174,000');
  assert.equal(WB.money(0), '$0');
  assert.equal(WB.money(1234.5), '$1,234.50');
  assert.equal(WB.money(-500), '-$500');
  assert.equal(WB.money(null), 'Not entered');
});

test('the brief escapes everything a user can type', () => {
  const s = ready();
  const evil = '<script>alert(1)</script><img src=x onerror=alert(2)>';
  s.workflow.user = evil;
  s.workflow.process = evil;
  s.mao.model = evil;
  s.gate.businessOwner = evil;
  s.gate.stopCondition = evil;
  s.gate.evalRequirement = evil;
  s.workload.tasks = '<b>1</b>';
  const brief = WB.buildBrief(s, new Date('2026-11-30T00:00:00Z'));
  assert.ok(!brief.includes('<script>alert'));
  assert.ok(!brief.includes('<img src=x'));
  assert.ok(brief.includes('&lt;script&gt;'));
  assert.ok(brief.includes('Generated 2026-11-30'));
});

test('the brief marks synthetic inputs and states its limits', () => {
  const brief = WB.buildBrief(WB.exampleState(), new Date('2026-11-30T00:00:00Z'));
  assert.match(brief, /synthetic example inputs/);
  assert.match(brief, /does not invent vendor prices/);
  assert.match(brief, /does not approve production deployment/);
  const real = WB.buildBrief(Object.assign(WB.exampleState(), { synthetic: false }));
  assert.ok(!/synthetic example inputs/.test(real));
});

test('the record round trips: import of an export reproduces the inputs and the decision', () => {
  const s = ready();
  s.workflow.task = 'Review "quoted" text & symbols';
  const rec = WB.buildRecord(s, new Date('2026-11-30T00:00:00Z'));
  assert.equal(rec.schema, WB.SCHEMA);
  assert.equal(rec.version, 1);
  assert.ok(rec.formulas.first_year_cost);
  const back = WB.parseRecord(JSON.stringify(rec));
  assert.deepEqual(back, s);
  assert.deepEqual(WB.evaluate(back).decision, WB.evaluate(s).decision);
});

test('the record keeps the synthetic flag', () => {
  const rec = WB.buildRecord(WB.exampleState());
  assert.equal(rec.synthetic_inputs, true);
  assert.equal(WB.parseRecord(JSON.stringify(rec)).synthetic, true);
});

test('importing rejects files that are not records', () => {
  assert.throws(() => WB.parseRecord('not json'), /not valid JSON/);
  assert.throws(() => WB.parseRecord('{"a":1}'), /not an AI Decision Workbench record/);
  assert.throws(() => WB.parseRecord(JSON.stringify({ schema: WB.SCHEMA, version: 9, inputs: {} })), /version 9/);
});

test('importing ignores unknown fields and coerces nothing into a pass', () => {
  const rec = WB.buildRecord(ready());
  rec.inputs.gate.controls = { review: 'yes', rollback: 1, logging: true, limits: true };
  rec.inputs.routes.build.measured = 'true';
  const back = WB.parseRecord(JSON.stringify(rec));
  assert.equal(back.gate.controls.review, false);
  assert.equal(back.gate.controls.rollback, false);
  assert.equal(back.routes.build.measured, false);
  assert.notEqual(route(WB.evaluate(back), 'build').status, 'pilot_candidate');
});

test('the page contains no network calls or remote resources', () => {
  assert.ok(!/fetch\(|XMLHttpRequest|WebSocket|sendBeacon|<script[^>]+src=|<link[^>]+href=|https?:\/\/(?!www\.w3)/i.test(
    html.replace(/mailto:[^"]+/g, '').replace(/https:\/\/buy\.stripe\.com\/[A-Za-z0-9_]+/g, '').replace(/https:\/\/www\.andmaverick\.com\/mao-index/g, '').replace(/https:\/\/www\.joinleland\.com\/coach\/andrew-quillen\/ai-services/g, '').replace(/https:\/\/github\.com\/AndMaverick\/ai-decision-workbench\/blob\/main\/examples\/[a-z-]+\.md/g, '')
  ), 'index.html should not load or call anything remote');
});

test('prose in the page and README has no em dashes', () => {
  const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
  assert.ok(!html.includes('—'));
  assert.ok(!readme.includes('—'));
});

test('the written walkthrough matches what the Workbench computes', () => {
  const md = fs.readFileSync(path.join(__dirname, '..', 'examples', 'support-triage.md'), 'utf8');
  const r = WB.evaluate(WB.exampleState());
  const stated = [
    WB.money(r.baseline.monthly),
    WB.money(route(r, 'build').monthly),
    WB.money(route(r, 'build').firstYear),
    WB.money(r.baseline.yearly),
    WB.money(r.baseline.monthly - route(r, 'build').monthly)
  ];
  for (const figure of stated) assert.ok(md.includes(figure), figure + ' should appear in the walkthrough');
  const gate = WB.exampleState().gate;
  assert.ok(md.includes('| Evaluation cases required | ' + gate.evalRequired + ' |'));
  assert.ok(md.includes('| Evaluation cases completed | ' + gate.evalCompleted + ' |'));
});

test('the current process shows the optional current success figure without gating on it', () => {
  const s = ready();
  assert.equal(route(WB.evaluate(s), 'current').success, 91);
  s.workload.quality = '';
  const r = WB.evaluate(s);
  assert.equal(route(r, 'current').success, null);
  assert.equal(r.decision.code, 'pilot_candidate');
});

test('every relative link in the README points at a file that exists', () => {
  const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
  const links = [...readme.matchAll(/\]\((?!https?:|mailto:|#)([^)#]+)\)/g)].map((m) => m[1]);
  assert.ok(links.length >= 2);
  for (const l of links) assert.ok(fs.existsSync(path.join(__dirname, '..', l)), l + ' is missing');
});
