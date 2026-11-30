'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const block = (name) => html.split('/* ' + name + ':BEGIN */')[1].split('/* ' + name + ':END */')[0];
const WB = new Function(block('CORE') + '\nreturn WB;')();
const ATLAS = new Function('WB', block('ATLAS') + '\nreturn ATLAS;')(WB);
const WORLD = new Function('WB', 'ATLAS', block('WORLD') + '\nreturn WORLD;')(WB, ATLAS);

function ready() {
  const s = WB.exampleState();
  s.gate.evalCompleted = '120';
  for (const id of WB.PROPOSED) s.routes[id].measured = true;
  return s;
}
const titles = (s) => ATLAS.ripples(s).map((r) => r.id);
const blockIds = (s) => ATLAS.blockers(s).map((r) => r.id);

test('the synthetic example walks to evidence required, and with evidence the gate opens', () => {
  const v = ATLAS.verdict(WB.exampleState());
  assert.equal(v.code, 'evidence_required');
  assert.equal(ATLAS.gateSockets(WB.exampleState()).open, false);
  const r = ready();
  assert.deepEqual(blockIds(r), []);
  assert.equal(ATLAS.verdict(r).code, 'pilot_candidate');
  assert.equal(ATLAS.gateSockets(r).open, true);
});

test('skipping evaluation keeps the gate closed and says exactly what is missing', () => {
  const g = ATLAS.gateSockets(WB.exampleState());
  assert.equal(g.open, false);
  const ev = g.sockets.find((x) => x.id === 'eval');
  assert.equal(ev.ok, false);
  assert.match(ev.missing, /0 of 120/);
  assert.match(g.sockets.find((x) => x.id === 'measured').missing, /is an estimate/);
});

test('a step that changes something outside, given to a model alone, blocks the gate', () => {
  const s = ready();
  s.atlas.steps[3].actor = 'model';
  assert.ok(blockIds(s).includes('step_ext_model_4'));
  const v = ATLAS.verdict(s);
  assert.equal(v.code, 'evidence_required');
  assert.match(v.detail, /gate stays closed/);
  assert.equal(ATLAS.gateSockets(s).open, false);
});

test('a workflow with no person in it blocks the gate', () => {
  const s = ready();
  s.atlas.steps[3].actor = 'software';
  s.atlas.steps[4].actor = 'software';
  assert.ok(blockIds(s).includes('no_human'));
});

test('unassigned steps and a nearly empty belt block the gate', () => {
  const s = ready();
  s.atlas.steps[1].actor = '';
  assert.ok(blockIds(s).includes('step_open_2'));
  const t = ready();
  t.atlas.steps = WB.emptyState().atlas.steps;
  t.atlas.steps[0].name = 'Only one';
  assert.ok(blockIds(t).includes('belt_empty'));
});

test('a rule given to a model, and judgment given to software, are called out but do not block', () => {
  const s = ready();
  s.atlas.steps[0].kind = 'rule';
  s.atlas.steps[1].actor = 'software';
  assert.ok(titles(s).includes('step_rule_1'));
  assert.ok(titles(s).includes('step_judg_2'));
  assert.ok(!blockIds(s).includes('step_rule_1'));
});

test('claiming the limits control with an empty Action map is a contradiction that blocks', () => {
  const s = ready();
  s.mao.action = '';
  assert.ok(blockIds(s).includes('limits_empty'));
});

test('customer data with an unchecked data path blocks, and checking it clears the block', () => {
  const s = ready();
  s.atlas.market.diligence.data = false;
  assert.ok(blockIds(s).includes('data_unchecked'));
  s.atlas.market.diligence.data = true;
  assert.ok(!blockIds(s).includes('data_unchecked'));
  s.atlas.market.data = 'public';
  s.atlas.market.diligence.data = false;
  assert.ok(!blockIds(s).includes('data_unchecked'));
});

test('choosing for speed without checking the exit makes the Tether severe, and the Garden reflects it', () => {
  const s = ready();
  s.atlas.market.reason = 'fast';
  s.atlas.market.diligence.exit = false;
  assert.equal(ATLAS.severity(s, 'lockin'), 'high');
  s.atlas.garden.lockin = '';
  assert.ok(blockIds(s).includes('g_lockin'));
  const text = ATLAS.ripples(s).find((x) => x.id === 'g_lockin').text;
  assert.match(text, /chose for speed/);
  s.atlas.market.diligence.exit = true;
  assert.equal(ATLAS.severity(s, 'lockin'), 'low');
  assert.ok(!blockIds(s).includes('g_lockin'));
});

test('walking past a high severity specimen blocks, a medium one only shows in the register', () => {
  const s = ready();
  s.atlas.garden.bad = 'ignore';
  assert.ok(blockIds(s).includes('g_bad'));
  const t = ready();
  t.atlas.garden.edge = 'ignore';
  assert.ok(!blockIds(t).includes('g_edge'));
  const row = ATLAS.risks(t).find((x) => x.id === 'R-edge');
  assert.equal(row.status, 'Accepted without a fix');
  assert.equal(row.owner, 'Unassigned');
});

test('a control promised in the Garden must exist at the Gate', () => {
  const s = ready();
  s.gate.controls.review = false;
  assert.ok(blockIds(s).includes('promise_bad'));
  assert.equal(ATLAS.verdict(s).code, 'evidence_required');
});

test('a chosen route that has not passed the gate holds back a pilot candidate elsewhere', () => {
  const s = ready();
  s.atlas.market.pick = 'redesign';
  s.routes.redesign.measured = false;
  assert.ok(blockIds(s).includes('pick_not_ready'));
  const t = ready();
  t.atlas.market.pick = '';
  assert.ok(blockIds(t).includes('no_pick'));
});

test('an ungraded signal blocks, and an anecdote is called out against the baseline', () => {
  const s = ready();
  s.atlas.signal = '';
  assert.ok(blockIds(s).includes('signal_ungraded'));
  s.atlas.signal = 'anecdote';
  const r = ATLAS.ripples(s).find((x) => x.id === 'signal_story');
  assert.match(r.text, /\$19,040 a month/);
});

test('the Garden feeds the evaluation set, and skipped specimens are named', () => {
  const s = ready();
  const r = ATLAS.ripples(s).find((x) => x.id === 'eval_scope');
  assert.match(r.text, /edge cases/);
  assert.match(r.text, /volume and cost cases/);
});

test('progress counts planning entries, not evidence', () => {
  const e = ATLAS.progress(WB.emptyState());
  for (const k of Object.keys(e)) assert.equal(e[k].done, 0, k);
  const p = ATLAS.progress(WB.exampleState());
  assert.equal(p.signal.done, p.signal.total);
  assert.equal(p.gate.done, p.gate.total);
  assert.equal(p.garden.done, 5);
  assert.equal(p.control.done, 0);
});

test('an empty state is incomplete and produces no NaN or undefined anywhere', () => {
  const s = WB.emptyState();
  assert.equal(ATLAS.verdict(s).code, 'incomplete');
  const everything = JSON.stringify([ATLAS.ripples(s), ATLAS.risks(s), ATLAS.prototype(s), ATLAS.thirty(s), ATLAS.gateSockets(s), ATLAS.stressTests(s), ATLAS.record(s)]);
  assert.ok(!/NaN|undefined|null null/.test(everything));
});

test('the risk register covers all six specimens and the CSV resists formula injection', () => {
  const s = ready();
  assert.equal(ATLAS.risks(s).filter((x) => x.source === 'The Failure Garden').length, 6);
  s.gate.operatingOwner = '=HYPERLINK("http://x","y")';
  const csv = ATLAS.riskCSV(s);
  assert.ok(csv.includes('"\'=HYPERLINK(""http://x"",""y"")"'));
  assert.ok(!/,"=/.test(csv));
  assert.equal(csv.split('\r\n')[0], '"ID","Risk","Severity","Status","Planned response","Owner","Next step","Where it was found"');
});

test('the brief carries the whole walk and escapes everything typed', () => {
  const s = ready();
  const evil = '<script>alert(1)</script>';
  s.atlas.pitch = evil;
  s.atlas.steps[0].name = evil;
  s.gate.escalation = evil;
  const brief = ATLAS.brief(s, new Date('2026-11-30T00:00:00Z'));
  assert.ok(!brief.includes('<script>alert'));
  for (const h of ['The signal', 'The workflow map', 'The market choice', 'Risk register', 'Prototype plan', '30 day sequence', 'Escalation path']) assert.ok(brief.includes(h), h);
  assert.match(brief, /does not approve production deployment/);
});

test('the 30 day sequence follows the verdict', () => {
  const open = ATLAS.thirty(ready());
  assert.equal(open.length, 4);
  assert.match(open[0].title, /pilot in writing/);
  const closed = ATLAS.thirty(WB.exampleState());
  assert.match(closed[0].title, /evidence gaps/);
  const none = WB.exampleState();
  none.gate.threshold = '99';
  assert.match(ATLAS.thirty(none)[0].title, /Check the bar/);
});

test('the stress tests use only the entered numbers', () => {
  const [volume, quality, review, setup] = ATLAS.stressTests(WB.exampleState());
  assert.match(volume.text, /\$14,280 a month instead of \$19,040/);
  assert.match(quality.text, /clears the 92% threshold by 1 point\b/);
  assert.match(review.text, /rises by \$3,192 \(31%\)/);
  assert.match(setup.text, /\$12,000 of the setup budget/);
});

test('the record keeps the walk: export then import reproduces every entry', () => {
  const s = ready();
  s.atlas.garden.cost = 'redesign';
  s.atlas.market.diligence.pricing = true;
  const rec = ATLAS.record(s, new Date('2026-11-30T00:00:00Z'));
  assert.ok(Array.isArray(rec.derived.risk_register));
  assert.equal(rec.derived.verdict.code, 'pilot_candidate');
  const back = WB.parseRecord(JSON.stringify(rec));
  assert.deepEqual(back, s);
});

test('importing treats unknown choices as not chosen and never as a pass', () => {
  const rec = ATLAS.record(ready());
  rec.inputs.atlas.signal = 'rumor';
  rec.inputs.atlas.garden.bad = 'sure';
  rec.inputs.atlas.steps[3].actor = 'robot';
  rec.inputs.atlas.market.diligence.exit = 'yes';
  const back = WB.parseRecord(JSON.stringify(rec));
  assert.equal(back.atlas.signal, '');
  assert.equal(back.atlas.garden.bad, '');
  assert.equal(back.atlas.steps[3].actor, '');
  assert.equal(back.atlas.market.diligence.exit, false);
  assert.notEqual(ATLAS.verdict(back).code, 'pilot_candidate');
  const old = JSON.parse(JSON.stringify(rec));
  delete old.inputs.atlas;
  assert.doesNotThrow(() => WB.parseRecord(JSON.stringify(old)));
});

// Only what a person reads: every string value except identifiers.
function wording(o, out) {
  out = out || [];
  const skip = new Set(['id', 'stations', 'focusId', 'routeId', 'code', 'tone', 'room', 'severity', 'source']);
  if (typeof o === 'string') out.push(o);
  else if (Array.isArray(o)) o.forEach((x) => wording(x, out));
  else if (o && typeof o === 'object') Object.keys(o).forEach((k) => { if (!skip.has(k)) wording(o[k], out); });
  return out.join('\n');
}

test('the wording has no em dashes, no hyphenated words, and no stray markup', () => {
  const states = [WB.emptyState(), WB.exampleState(), ready()];
  const worst = ready();
  worst.atlas.steps[3].actor = 'model';
  worst.atlas.market.reason = 'fast';
  worst.atlas.market.diligence = { data: false, exit: false, pricing: false };
  worst.atlas.garden = { edge: 'ignore', bad: 'ignore', privacy: '', lockin: 'ignore', cost: 'ignore', drift: '' };
  states.push(worst);
  for (const s of states) {
    const words = wording([ATLAS.ripples(s), ATLAS.risks(s), ATLAS.prototype(s), ATLAS.thirty(s), ATLAS.gateSockets(s), ATLAS.stressTests(s), ATLAS.verdict(s)]);
    assert.ok(!words.includes('—'), 'em dash');
    assert.ok(!/[A-Za-z]-[A-Za-z]/.test(words.replace(/\(fictional\)/g, '')), 'hyphenated word: ' + (words.match(/.{12}[A-Za-z]-[A-Za-z].{12}/) || [''])[0]);
    assert.ok(!/<[a-z]/.test(words.replace(/\\u003c/g, '')), 'markup in wording');
  }
  for (const v of Object.values(WORLD.NOTES).concat(Object.values(WORLD.INTROS))) { assert.ok(!v.includes('—')); assert.ok(!/[A-Za-z]-[A-Za-z]/.test(v), v); }
  for (const st of WORLD.STATIONS) { assert.ok(!/[A-Za-z]-[A-Za-z]/.test(st.say + st.name), st.id); }
});

test('every entry in the state has a place in the world', () => {
  const leaves = [];
  (function walk(o, p) {
    for (const k of Object.keys(o)) {
      const v = o[k], q = p ? p + '.' + k : k;
      if (v && typeof v === 'object') walk(v, q); else leaves.push(q);
    }
  })(WB.emptyState(), '');
  const paths = new Set(WORLD.fieldPaths());
  for (const l of leaves) { if (l === 'synthetic') continue; assert.ok(paths.has(l), l + ' has no station'); }
  for (const p of paths) assert.ok(leaves.includes(p), p + ' is not in the state');
});

test('the six rooms, their stations and their field notes are laid out inside the room', () => {
  assert.equal(ATLAS.ROOMS.length, 6);
  for (const rm of ATLAS.ROOMS) {
    const geo = WORLD.ROOM_GEO[rm.id];
    const sts = WORLD.stationsIn(rm.id);
    assert.ok(sts.length >= 4, rm.id);
    sts.forEach((st, i) => {
      assert.ok(st.x > 80 && st.x < geo.w - 80, st.id + ' inside the room');
      if (i) assert.ok(st.x - sts[i - 1].x >= 220, st.id + ' spaced');
      assert.ok(st.name && st.say, st.id);
      assert.ok(st.view || st.fields.length, st.id);
    });
    assert.equal(geo.notes.length, 2);
    for (const n of geo.notes) assert.ok(WORLD.NOTES[n.id]);
  }
  assert.equal(Object.keys(WORLD.NOTES).length, 12);
});

test('every ripple points at a station that exists', () => {
  const ids = new Set(WORLD.STATIONS.map((x) => x.id));
  const states = [WB.emptyState(), WB.exampleState(), ready()];
  const worst = ready();
  worst.atlas.steps[3].actor = 'model';
  worst.gate.controls.review = false;
  worst.atlas.market.pick = 'redesign';
  worst.gate.escalation = '';
  states.push(worst);
  for (const s of states) for (const r of ATLAS.ripples(s)) for (const st of r.stations) assert.ok(ids.has(st), r.id + ' -> ' + st);
});

test('walking: gravity lands on the ground, bounds hold, platforms are one way', () => {
  const geo = WORLD.ROOM_GEO.signal;
  const p = WORLD.newPlayer(200);
  p.y = 100; p.onGround = false;
  for (let i = 0; i < 120; i++) WORLD.step(p, {}, 1 / 60, geo);
  assert.equal(p.y, WORLD.GROUND);
  assert.equal(p.onGround, true);
  const q = WORLD.newPlayer(40);
  for (let i = 0; i < 200; i++) WORLD.step(q, { left: true }, 1 / 60, geo);
  assert.ok(q.x >= WORLD.PLAYER_W / 2);
  for (let i = 0; i < 2000; i++) WORLD.step(q, { right: true }, 1 / 60, geo);
  assert.ok(q.x <= geo.w - WORLD.PLAYER_W / 2);
  // jump up through a platform from below and land on it
  const j = WORLD.newPlayer(geo.platforms[0].x + 80);
  WORLD.step(j, { jump: true }, 1 / 60, geo);
  for (let i = 0; i < 90; i++) WORLD.step(j, {}, 1 / 60, geo);
  assert.equal(j.y, geo.platforms[0].y);
  assert.equal(j.onGround, true);
  // the higher platform needs a second jump from the first
  const hi = geo.platforms[1];
  const k = WORLD.newPlayer(hi.x + 70); k.y = geo.platforms[0].y; k.onGround = true;
  const start = geo.platforms[0];
  k.x = Math.min(Math.max(k.x, start.x + 10), start.x + start.w - 10);
  assert.ok(WORLD.JUMP * WORLD.JUMP / 2 / 1850 > 110, 'a jump clears 110 pixels');
});

test('station and note interactions respect distance', () => {
  const p = WORLD.newPlayer(WORLD.stationById('pitch').x + 20);
  assert.equal(WORLD.nearest(p, 'signal').id, 'pitch');
  p.x = 10;
  assert.equal(WORLD.nearest(p, 'signal'), null);
  const n = WORLD.ROOM_GEO.signal.notes[0];
  const q = WORLD.newPlayer(n.x); q.y = n.y;
  assert.equal(WORLD.nearNote(q, 'signal', {}).id, n.id);
  assert.equal(WORLD.nearNote(q, 'signal', { [n.id]: true }), null);
});

test('the page ships accessible alternatives: station list, plain view, reduced motion, dialog', () => {
  assert.ok(html.includes('id="station-list"'));
  assert.ok(html.includes('id="v-plain"'));
  assert.ok(html.includes('prefers-reduced-motion'));
  assert.ok(html.includes('<dialog'));
  assert.ok(html.includes('aria-live'));
  assert.ok(!/localStorage|sessionStorage|document\.cookie/.test(html));
});
