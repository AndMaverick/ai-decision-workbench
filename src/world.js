/* WORLD:BEGIN */
const WORLD = (function (WB, ATLAS) {
  'use strict';
  var VIEW_W = 960, VIEW_H = 540, GROUND = 440;
  var JUMP = 700, GRAVITY = 1850, SPEED = 250, PLAYER_W = 28, PLAYER_H = 46;

  function T(p, l, h) { return { t: 'text', p: p, l: l, h: h || '' }; }
  function A(p, l, h) { return { t: 'area', p: p, l: l, h: h || '' }; }
  function N(p, l, h, max) { return { t: 'num', p: p, l: l, h: h || '', max: max }; }
  function P(p, l, o, h) { return { t: 'pick', p: p, l: l, o: o, h: h || '' }; }
  function C(p, l) { return { t: 'check', p: p, l: l }; }

  var KIND_OPTS = [
    { v: 'judgment', l: 'Judgment on messy input' },
    { v: 'rule', l: 'A fixed rule' },
    { v: 'external', l: 'Changes something outside' }
  ];
  var ACTOR_OPTS = [{ v: 'model', l: 'A model' }, { v: 'software', l: 'Software' }, { v: 'human', l: 'A person' }];
  var RESP = function (id, labels) {
    return P('atlas.garden.' + id, 'What do you do about it?', [
      { v: 'ignore', l: 'Walk past it', d: labels[0] },
      { v: 'test', l: 'Turn it into a test', d: labels[1] },
      { v: 'control', l: 'Put a control on it', d: labels[2] },
      { v: 'redesign', l: 'Design it out', d: labels[3] }
    ]);
  };

  var STATIONS = [
    // The Signal Room
    { id: 'pitch', room: 'signal', x: 260, kind: 'balloon', name: 'The Pitch', say: 'Every project starts with a sentence like this one. Write it exactly as it was said to you. Do not improve it.',
      fields: [A('atlas.pitch', 'The pitch, as it was said to you', 'For example: "We should use AI for our support tickets."')] },
    { id: 'problem', room: 'signal', x: 620, kind: 'lantern', name: 'The Problem', say: 'Under every pitch there is a person trying to get something done. Find them.',
      fields: [T('workflow.user', 'Who does this work, and for whom'), T('workflow.task', 'The task'), A('workflow.outcome', 'The business result this must improve', 'A result the business already measures, not a model metric.')] },
    { id: 'signal', room: 'signal', x: 980, kind: 'meter', name: 'The Signal Meter', say: 'How do you know the problem is real? Be honest about the grade. The world reads it.',
      fields: [P('atlas.signal', 'How the problem is known', [
        { v: 'anecdote', l: 'A story', d: 'Someone said it in a meeting or a message.' },
        { v: 'observed', l: 'Something watched', d: 'Someone sat with the work and saw it.' },
        { v: 'measured', l: 'A count', d: 'Someone counted it over a period.' }])] },
    { id: 'counter', room: 'signal', x: 1340, kind: 'counter', name: 'The Counter', say: 'Put today on the table. Three numbers make the baseline every route will be held against.',
      fields: [N('workload.tasks', 'Tasks per month'), N('workload.minutes', 'Minutes per task'), N('workload.rate', 'Loaded labor cost per hour (USD)'),
        N('workload.quality', 'Current task success, percent (optional)', 'Shown beside each route. It does not change the gate.', 100)] },

    // The Workflow Floor
    { id: 'process', room: 'floor', x: 250, kind: 'desk', name: 'The Walkthrough', say: 'Describe how the work is done today, the way you would explain it to someone starting tomorrow.',
      fields: [A('workflow.process', 'How it is done today')] },
    { id: 'belt', room: 'floor', x: 640, kind: 'belt', name: 'The Belt', say: 'Put the steps on the belt, in order. Up to five. Then say what kind of step each one is.',
      fields: [0, 1, 2, 3, 4].map(function (i) { return { t: 'steprow', i: i }; }) },
    { id: 'board', room: 'floor', x: 1050, kind: 'board', name: 'The Assignment Board', say: 'Who acts at each step? A model, software, or a person. Where a step changes something outside, think about who is responsible.',
      fields: [0, 1, 2, 3, 4].map(function (i) { return { t: 'stepactor', i: i }; }) },
    { id: 'mao', room: 'floor', x: 1450, kind: 'plate', name: 'The MAO Plate', say: 'Model, Action, Orchestration. One box each. Say it plainly enough that someone could challenge it.',
      fields: [A('mao.model', 'Model: what performs the reasoning, and how will its quality be evaluated?'), A('mao.action', 'Action: what may the system do with its output?'), A('mao.orchestration', 'Orchestration: how are tools, handoffs, exceptions and recovery coordinated?')] },

    // The Model Market
    { id: 'notice', room: 'market', x: 230, kind: 'notice', name: 'The Notice Board', say: 'Before you shop, pin up your constraints. Every stall is held against them.',
      fields: [
        P('atlas.market.data', 'The most sensitive data involved', [{ v: 'public', l: 'Public' }, { v: 'internal', l: 'Internal' }, { v: 'customer', l: 'Customer' }, { v: 'regulated', l: 'Regulated' }]),
        P('atlas.market.latency', 'How fast an answer is needed', [{ v: 'batch', l: 'Minutes are fine' }, { v: 'interactive', l: 'Seconds matter' }]),
        P('atlas.market.team', 'Who could run and maintain a system', [{ v: 'none', l: 'No team for it' }, { v: 'some', l: 'A small team' }, { v: 'strong', l: 'A strong team' }])] },
    { id: 'stall_build', room: 'market', x: 620, kind: 'stall', route: 'build', name: 'The Workshop', say: 'Build. You own it, and you own everything that goes wrong with it. Enter your own estimates.',
      fields: [N('routes.build.monthly', 'Monthly operating estimate (USD)'), N('routes.build.setup', 'One time setup estimate (USD)'), N('routes.build.success', 'Success estimate, percent', '', 100)] },
    { id: 'stall_buy', room: 'market', x: 960, kind: 'stall', route: 'buy', name: 'The Shop', say: 'Buy. Someone else owns the machinery, and you rent their judgment. Enter your own estimates.',
      fields: [N('routes.buy.monthly', 'Monthly operating estimate (USD)'), N('routes.buy.setup', 'One time setup estimate (USD)'), N('routes.buy.success', 'Success estimate, percent', '', 100)] },
    { id: 'stall_redesign', room: 'market', x: 1300, kind: 'stall', route: 'redesign', name: 'The Drafting Table', say: 'Redesign. Change the work and see if the problem goes away. No model required.',
      fields: [N('routes.redesign.monthly', 'Monthly operating estimate (USD)'), N('routes.redesign.setup', 'One time setup estimate (USD)'), N('routes.redesign.success', 'Success estimate, percent', '', 100)] },
    { id: 'ledger', room: 'market', x: 1700, kind: 'ledger', name: 'The Ledger', say: 'Pick a route, say why, and tick only the checks you actually did. The world will take the checks at their word.',
      fields: [
        P('atlas.market.pick', 'The route you choose', [{ v: 'build', l: 'Build an AI system' }, { v: 'buy', l: 'Buy an AI product' }, { v: 'redesign', l: 'Redesign the workflow' }]),
        P('atlas.market.reason', 'The main reason', [
          { v: 'fast', l: 'It looked fast', d: 'The demo was quick and impressive.' },
          { v: 'cheap', l: 'It was the cheapest', d: 'It had the lowest sticker price.' },
          { v: 'fit', l: 'It fits my constraints', d: 'I tested it against the Notice Board.' }]),
        C('atlas.market.diligence.data', 'I checked where the data goes, how long it is kept, and who can see it'),
        C('atlas.market.diligence.exit', 'I checked that I can export my data, prompts and evaluation set, and switch'),
        C('atlas.market.diligence.pricing', 'I checked how usage is priced and what the bill does if volume doubles')] },

    // The Failure Garden
    { id: 'spec_edge', room: 'garden', x: 260, kind: 'spec', spec: 'edge', name: 'The Thornling', say: 'It grows where the input stops looking like your examples.', fields: [RESP('edge', ['Accept it as it is.', 'Add edge cases to the evaluation set.', 'Send low confidence cases to a person.', 'Narrow the scope so this input never arrives.'])] },
    { id: 'spec_bad', room: 'garden', x: 620, kind: 'spec', spec: 'bad', name: 'The Confident Fog', say: 'It sounds right. That is the whole problem.', fields: [RESP('bad', ['Accept it as it is.', 'Add wrong but plausible outputs to the evaluation set.', 'Require review before anything happens.', 'Remove the action this output could trigger.'])] },
    { id: 'spec_privacy', room: 'garden', x: 980, kind: 'spec', spec: 'privacy', name: 'The Leakroot', say: 'It reaches under the fence, into logs, prompts and vendor retention windows.', fields: [RESP('privacy', ['Accept it as it is.', 'Add privacy probes to the evaluation set.', 'Log what leaves and limit what the system can touch.', 'Keep sensitive fields out of the model path.'])] },
    { id: 'spec_lockin', room: 'garden', x: 1340, kind: 'spec', spec: 'lockin', name: 'The Tether', say: 'It grows from the choice you made in the Market.', fields: [RESP('lockin', ['Accept it as it is.', 'Write the exit plan and try switching once.', 'Keep a second route ready.', 'Choose the route that avoids dependence.'])] },
    { id: 'spec_cost', room: 'garden', x: 1700, kind: 'spec', spec: 'cost', name: 'The Weed Patch', say: 'Operating cost grows slowly and then all at once.', fields: [RESP('cost', ['Accept it as it is.', 'Run the numbers again at lower volume and twice the review time.', 'Set a monthly spend limit with an alert.', 'Reduce what the model handles.'])] },
    { id: 'spec_drift', room: 'garden', x: 2060, kind: 'spec', spec: 'drift', name: 'The Moth Swarm', say: 'Quality does not fall off a cliff. It drifts.', fields: [RESP('drift', ['Accept it as it is.', 'Run the evaluation set after every change and every month.', 'Alert on quality, with a named owner.', 'Freeze the inputs the system accepts.'])] },
    { id: 'vane', room: 'garden', x: 2360, kind: 'vane', name: 'The Weather Vane', say: 'Four storms, computed from your own numbers. They invent nothing.', view: 'vane' },

    // The Launch Gate
    { id: 'bar', room: 'gate', x: 240, kind: 'post', name: 'The Bar', say: 'Where is the line a route has to clear? Set it before you see the result, not after.',
      fields: [N('gate.threshold', 'Quality threshold, percent success', '', 100), N('gate.budget', 'Setup budget (USD)')] },
    { id: 'evidence', room: 'gate', x: 600, kind: 'table', name: 'The Evidence Table', say: 'What counts as proof? An estimate is not a measured result. Mark a figure as measured only if it was.',
      fields: [A('gate.evalRequirement', 'Evaluation requirement', 'What the evaluation set must contain and how a case counts as passed.'), N('gate.evalRequired', 'Evaluation cases required'), N('gate.evalCompleted', 'Evaluation cases completed'),
        C('routes.build.measured', 'The build success figure was measured on completed evaluation cases'), C('routes.buy.measured', 'The buy success figure was measured on completed evaluation cases'), C('routes.redesign.measured', 'The redesign success figure was measured on completed evaluation cases')] },
    { id: 'owners', room: 'gate', x: 960, kind: 'desks', name: 'The Owners Post', say: 'Two names. One for the business result and one for operating the system. Not a team. People.',
      fields: [T('gate.businessOwner', 'Business owner'), T('gate.operatingOwner', 'Operating owner')] },
    { id: 'escalation', room: 'gate', x: 1320, kind: 'bell', name: 'The Escalation Bell', say: 'When the system is wrong or unsure, who gets called, and how fast?',
      fields: [A('gate.escalation', 'Escalation path')] },
    { id: 'rollback', room: 'gate', x: 1680, kind: 'lever', name: 'The Rollback Lever', say: 'Write the way back while everyone still likes the project. Then say which controls are really in place.',
      fields: [A('gate.stopCondition', 'Stop or rollback condition', 'The measured result that ends the pilot, and who acts on it.'),
        C('gate.controls.review', 'A person reviews exceptions and low confidence cases'), C('gate.controls.rollback', 'There is a written way back to the current process'),
        C('gate.controls.logging', 'Inputs, outputs and actions are logged'), C('gate.controls.limits', 'The system can only take the actions listed in the Action map')] },
    { id: 'door', room: 'gate', x: 2000, kind: 'door', name: 'The Gate', say: 'It opens when the evidence is in. It shows exactly what is missing when it is not.', view: 'door' },

    // The Control Room
    { id: 'brief', room: 'control', x: 260, kind: 'console', name: 'The Decision Brief', say: 'One document for someone who was not in the room.', view: 'brief' },
    { id: 'register', room: 'control', x: 620, kind: 'console', name: 'The Risk Register', say: 'Every risk the walk found, with a status, an owner and a next step.', view: 'register' },
    { id: 'prototype', room: 'control', x: 980, kind: 'console', name: 'The Prototype Plan', say: 'What to build first, what to leave alone, and how it will be judged.', view: 'prototype' },
    { id: 'thirty', room: 'control', x: 1340, kind: 'console', name: 'The 30 Day Sequence', say: 'Four weeks. Each ends with a decision point.', view: 'thirty' },
    { id: 'record', room: 'control', x: 1640, kind: 'console', name: 'The Record', say: 'Save the run, bring a saved one back, or talk to Andrew about the parts only judgment can settle.', view: 'record' }
  ];

  var ROOM_GEO = {
    signal: { w: 1600, platforms: [{ x: 420, y: GROUND - 110, w: 170 }, { x: 740, y: GROUND - 215, w: 150 }, { x: 1150, y: GROUND - 110, w: 170 }],
      notes: [{ id: 'n1', x: 505, y: GROUND - 150 }, { id: 'n2', x: 815, y: GROUND - 255 }] },
    floor: { w: 1800, platforms: [{ x: 430, y: GROUND - 110, w: 170 }, { x: 830, y: GROUND - 215, w: 160 }, { x: 1260, y: GROUND - 110, w: 170 }],
      notes: [{ id: 'n3', x: 515, y: GROUND - 150 }, { id: 'n4', x: 910, y: GROUND - 255 }] },
    market: { w: 2000, platforms: [{ x: 420, y: GROUND - 110, w: 150 }, { x: 800, y: GROUND - 215, w: 150 }, { x: 1480, y: GROUND - 110, w: 170 }],
      notes: [{ id: 'n5', x: 495, y: GROUND - 150 }, { id: 'n6', x: 875, y: GROUND - 255 }] },
    garden: { w: 2500, platforms: [{ x: 430, y: GROUND - 110, w: 150 }, { x: 800, y: GROUND - 215, w: 150 }, { x: 1520, y: GROUND - 110, w: 150 }, { x: 1880, y: GROUND - 215, w: 150 }],
      notes: [{ id: 'n7', x: 505, y: GROUND - 150 }, { id: 'n8', x: 1955, y: GROUND - 255 }] },
    gate: { w: 2200, platforms: [{ x: 410, y: GROUND - 110, w: 150 }, { x: 1130, y: GROUND - 215, w: 140 }, { x: 1500, y: GROUND - 110, w: 150 }],
      notes: [{ id: 'n9', x: 485, y: GROUND - 150 }, { id: 'n10', x: 1200, y: GROUND - 255 }] },
    control: { w: 1800, platforms: [{ x: 430, y: GROUND - 110, w: 150 }, { x: 800, y: GROUND - 215, w: 150 }, { x: 1150, y: GROUND - 110, w: 150 }],
      notes: [{ id: 'n11', x: 505, y: GROUND - 150 }, { id: 'n12', x: 875, y: GROUND - 255 }] }
  };

  var NOTES = {
    n1: 'A pitch names a tool. A problem names a person.',
    n2: 'Ask what happens if the team does nothing for a quarter. If the answer is a shrug, you have found your first stop condition.',
    n3: 'If you replaced the model tomorrow, what else would have to change? If the answer is everything, the system is too tightly tied to one vendor or one prompt.',
    n4: 'Before you blame the model, look at the handoffs. That is where a good system tends to come apart.',
    n5: 'A demo is one good day. Operating cost is every day.',
    n6: 'Ask what it costs to leave before you ask what it costs to start.',
    n7: 'The cases that matter are the ones you would rather not test.',
    n8: 'A confident answer and a correct answer look the same until someone checks.',
    n9: 'A favorable estimate is not a measured result.',
    n10: 'Write the stop condition while everyone still likes the project.',
    n11: 'A brief is finished when someone who was not in the room can act on it.',
    n12: 'The tool organizes the decision. Applying it to your company is still work for someone with judgment.'
  };

  var INTROS = {
    signal: 'Somebody said, "We should use AI." Find the person and the problem under that sentence.',
    floor: 'Walk the work. At each step, decide who acts: a model, software, or a person who stays responsible.',
    market: 'Three stalls and a ledger. Bring your own numbers. Nothing here has a price tag you did not write.',
    garden: 'This is where launch problems grow before launch. What you chose earlier decides what is waiting here.',
    gate: 'The gate opens for evidence, not for enthusiasm. It will tell you exactly what is missing.',
    control: 'Everything you decided arrives here as something someone else can act on.'
  };

  function stationsIn(room) { return STATIONS.filter(function (x) { return x.room === room; }); }
  function stationById(id) { return STATIONS.filter(function (x) { return x.id === id; })[0]; }

  function newPlayer(x) { return { x: x || 120, y: GROUND, vx: 0, vy: 0, onGround: true, face: 1, t: 0 }; }

  // One physics step. Platforms are one way: you can jump up through them and land on top.
  function step(p, inp, dt, geo) {
    if (dt > 0.05) dt = 0.05;
    var dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    var target = dir * SPEED;
    var k = p.onGround ? 14 : 6;
    p.vx += (target - p.vx) * Math.min(1, k * dt);
    if (dir) p.face = dir;
    if (inp.jump && p.onGround) { p.vy = -JUMP; p.onGround = false; }
    var prevY = p.y;
    p.vy += GRAVITY * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.x < PLAYER_W / 2) { p.x = PLAYER_W / 2; p.vx = 0; }
    if (p.x > geo.w - PLAYER_W / 2) { p.x = geo.w - PLAYER_W / 2; p.vx = 0; }
    var landed = false;
    if (p.vy >= 0) {
      geo.platforms.forEach(function (pl) {
        if (prevY <= pl.y + 0.5 && p.y >= pl.y && p.x + PLAYER_W / 2 > pl.x && p.x - PLAYER_W / 2 < pl.x + pl.w) { p.y = pl.y; landed = true; }
      });
      if (p.y >= GROUND) { p.y = GROUND; landed = true; }
    }
    if (landed) { p.vy = 0; p.onGround = true; }
    else if (p.onGround) {
      // walked off a ledge
      var onSomething = p.y >= GROUND - 0.5 || geo.platforms.some(function (pl) { return Math.abs(p.y - pl.y) < 1 && p.x + PLAYER_W / 2 > pl.x && p.x - PLAYER_W / 2 < pl.x + pl.w; });
      if (!onSomething) p.onGround = false;
    }
    p.t += dt * (Math.abs(p.vx) > 20 ? 1 : 0);
    return p;
  }

  function nearest(p, room) {
    var best = null, bd = 70;
    stationsIn(room).forEach(function (st) { var d = Math.abs(st.x - p.x); if (d < bd) { bd = d; best = st; } });
    return best;
  }
  function nearNote(p, room, found) {
    var hit = null;
    ROOM_GEO[room].notes.forEach(function (n) { if (!found[n.id] && Math.abs(n.x - p.x) < 34 && Math.abs((n.y) - p.y) < 60) hit = n; });
    return hit;
  }

  // The entries that belong to stations, so every typed field has a place in the world.
  function fieldPaths() {
    var out = [];
    STATIONS.forEach(function (st) {
      (st.fields || []).forEach(function (f) {
        if (f.t === 'steprow') { out.push('atlas.steps.' + f.i + '.name'); out.push('atlas.steps.' + f.i + '.kind'); }
        else if (f.t === 'stepactor') out.push('atlas.steps.' + f.i + '.actor');
        else out.push(f.p);
      });
    });
    return out;
  }

  return {
    VIEW_W: VIEW_W, VIEW_H: VIEW_H, GROUND: GROUND, JUMP: JUMP, SPEED: SPEED, PLAYER_W: PLAYER_W, PLAYER_H: PLAYER_H,
    KIND_OPTS: KIND_OPTS, ACTOR_OPTS: ACTOR_OPTS, STATIONS: STATIONS, ROOM_GEO: ROOM_GEO, NOTES: NOTES, INTROS: INTROS,
    stationsIn: stationsIn, stationById: stationById, newPlayer: newPlayer, step: step, nearest: nearest, nearNote: nearNote, fieldPaths: fieldPaths
  };
})(WB, ATLAS);
/* WORLD:END */
