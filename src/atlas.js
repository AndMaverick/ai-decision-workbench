/* ATLAS:BEGIN */
const ATLAS = (function (WB) {
  'use strict';
  var money = WB.money, esc = WB.esc, txt = WB.txt;

  var ROOMS = [
    { id: 'signal', no: 1, short: 'Signal', name: 'The Signal Room', mao: '', goal: 'Find the real problem under the pitch.' },
    { id: 'floor', no: 2, short: 'Floor', name: 'The Workflow Floor', mao: 'Action and Orchestration', goal: 'Decide where a model acts, where software acts, and where a person stays responsible.' },
    { id: 'market', no: 3, short: 'Market', name: 'The Model Market', mao: 'Model', goal: 'Compare build, buy and redesign against your own constraints.' },
    { id: 'garden', no: 4, short: 'Garden', name: 'The Failure Garden', mao: '', goal: 'Meet the failures before launch does.' },
    { id: 'gate', no: 5, short: 'Gate', name: 'The Launch Gate', mao: '', goal: 'Set the evidence that would earn a release.' },
    { id: 'control', no: 6, short: 'Control', name: 'The Control Room', mao: '', goal: 'Leave with a brief, a risk register, a prototype plan and a 30 day sequence.' }
  ];

  var SPECIMENS = {
    edge: { name: 'The Thornling', what: 'An input that looks nothing like the ones you tested' },
    bad: { name: 'The Confident Fog', what: 'A fluent answer that is wrong' },
    privacy: { name: 'The Leakroot', what: 'Sensitive data reaching a place nobody approved' },
    lockin: { name: 'The Tether', what: 'Dependence on one provider that you cannot leave' },
    cost: { name: 'The Weed Patch', what: 'Operating costs the estimate left out' },
    drift: { name: 'The Moth Swarm', what: 'Quality that decays after launch without anyone noticing' }
  };
  var RESPONSE_LABEL = { '': 'Not examined', ignore: 'Accepted without a fix', test: 'Becomes a test', control: 'Gets a control', redesign: 'Designed out' };

  function t(v) { return typeof v === 'string' ? v.trim() : ''; }
  function short(v, n) { var x = t(v).replace(/\s+/g, ' '); return x.length > n ? x.slice(0, n - 1).trim() + '...' : x; }
  function routeLabel(id) { var r = WB.ROUTES.filter(function (x) { return x.id === id; })[0]; return r ? r.label : ''; }
  function routeOf(r, id) { return r.routes.filter(function (x) { return x.id === id; })[0]; }
  function routeShort(id) { return { build: 'the build route', buy: 'the buy route', redesign: 'the redesign route' }[id] || 'the route'; }
  function lowerFirst(x) { return x.charAt(0).toLowerCase() + x.slice(1); }

  function stepInfo(s) {
    var list = [];
    s.atlas.steps.forEach(function (st, i) {
      if (t(st.name)) list.push({ i: i, n: i + 1, name: short(st.name, 60), kind: st.kind, actor: st.actor });
    });
    return list;
  }

  function severity(s, id) {
    var A = s.atlas, m = A.market, d = m.diligence;
    if (id === 'bad') return 'high';
    if (id === 'privacy') return m.data === 'public' ? 'low' : (m.data === 'internal' ? 'medium' : (m.data ? 'high' : 'medium'));
    if (id === 'lockin') return d.exit ? 'low' : (m.reason === 'fast' ? 'high' : 'medium');
    if (id === 'cost') return d.pricing ? 'low' : 'medium';
    return 'medium';
  }

  // Everything the world notices about the entries. Each ripple is one consequence.
  function ripples(s) {
    var out = [], A = s.atlas, m = A.market, d = m.diligence, g = s.gate;
    var r = WB.evaluate(s), base = r.baseline, steps = stepInfo(s);
    function add(o) { out.push({ id: o.id, room: o.room, tone: o.tone, title: o.title, text: o.text, stations: o.stations || [], block: !!o.block, gap: o.gap || '' }); }

    // The Signal Room
    var hasProblem = t(s.workflow.user) && t(s.workflow.task) && t(s.workflow.outcome);
    if (t(A.pitch) && !hasProblem) add({ id: 'pitch_loud', room: 'signal', tone: 'warn', title: 'The pitch is still louder than the problem', stations: ['pitch', 'problem'], text: 'You wrote down the AI idea before the problem. Name who does the work, what the task is, and which business result has to move. Until you do, the pitch stays up there, bigger than anything under it.' });
    if (hasProblem) add({ id: 'problem_found', room: 'signal', tone: 'good', title: 'The problem is out in the open', stations: ['pitch', 'problem'], text: 'The work is ' + lowerFirst(short(s.workflow.task, 90)) + '. The result the business already measures is ' + lowerFirst(short(s.workflow.outcome, 110)) + '. Any idea, AI or not, can now be tested against that.' });
    if (A.signal === 'anecdote') add({ id: 'signal_story', room: 'signal', tone: 'warn', title: 'The signal is a story', stations: ['signal', 'counter'], text: 'Someone said it in a meeting. That is a reason to look, not a reason to build.' + (base.complete ? ' The labor baseline of ' + money(base.monthly) + ' a month rests on it, and so does every saving the world computes from here.' : ' Every saving the world computes from here will inherit this weakness.') });
    else if (A.signal === 'observed') add({ id: 'signal_seen', room: 'signal', tone: 'info', title: 'Someone watched the work', stations: ['signal', 'counter'], text: 'Better than a story. Count it next, so the baseline comes from a count and not from a guess.' });
    else if (A.signal === 'measured') add({ id: 'signal_counted', room: 'signal', tone: 'good', title: 'The signal is counted', stations: ['signal', 'counter'], text: 'You have a measurement behind the problem. The baseline can carry weight.' });
    else add({ id: 'signal_ungraded', room: 'signal', tone: 'warn', block: true, title: 'The signal has no grade', stations: ['signal'], gap: 'Say how you know the problem is real: a story, an observation or a count.', text: 'Say how you know the problem is real: someone told you, someone watched it, or someone counted it.' });
    if (base.complete) add({ id: 'baseline_known', room: 'signal', tone: 'info', title: 'Today this work costs ' + money(base.monthly) + ' a month', stations: ['counter'], text: 'That is ' + money(base.yearly) + ' over twelve months in labor, from your three numbers. Every route in the Market is held against it.' });
    else add({ id: 'baseline_blank', room: 'signal', tone: 'warn', title: 'The baseline is blank', stations: ['counter'], text: 'Enter tasks per month, minutes per task and the loaded hourly cost. Nothing in the Market can be compared with today until you do.' });

    // The Workflow Floor
    var assigned = steps.filter(function (x) { return x.actor && x.kind; });
    var modelSteps = assigned.filter(function (x) { return x.actor === 'model'; });
    var humanSteps = assigned.filter(function (x) { return x.actor === 'human'; });
    if (steps.length < 2) add({ id: 'belt_empty', room: 'floor', tone: 'warn', block: true, title: 'The belt is nearly empty', stations: ['belt', 'board'], gap: 'Name at least two steps of the workflow.', text: 'Name at least two steps. Hand offs are where AI systems fail, and you cannot see a hand off in a single step.' });
    steps.forEach(function (x) {
      var q = '"' + x.name + '"';
      if (!x.actor || !x.kind) {
        add({ id: 'step_open_' + x.n, room: 'floor', tone: 'warn', block: true, title: 'Step ' + x.n + ' has no owner', stations: ['belt', 'board'], gap: 'Say what kind of step ' + x.n + ' is and who performs it.', text: q + ' is on the belt, but it is missing its type or its owner. A step nobody owns is where the failure will land.' });
      } else if (x.kind === 'rule' && x.actor === 'model') {
        add({ id: 'step_rule_' + x.n, room: 'floor', tone: 'warn', title: 'Step ' + x.n + ': a rule would do', stations: ['board'], text: q + ' turns the same input into the same output. Software does that exactly and almost for free. A model adds cost and variation here.' });
      } else if (x.kind === 'judgment' && x.actor === 'software') {
        add({ id: 'step_judg_' + x.n, room: 'floor', tone: 'warn', title: 'Step ' + x.n + ': software will meet an input it cannot read', stations: ['board'], text: q + ' depends on interpreting messy input. Plain software fails on the first odd case. Give it to a model with review, or to a person.' });
      } else if (x.kind === 'external' && x.actor === 'model') {
        add({ id: 'step_ext_model_' + x.n, room: 'floor', tone: 'bad', block: true, title: 'Step ' + x.n + ': nobody is checking the action', stations: ['board'], gap: 'Put a person or an approval step in front of step ' + x.n + ', or take the action away from the model.', text: q + ' changes something outside the system, and you gave it to a model alone. A confident wrong answer becomes a real event. Put a person or an approval step in front of it.' });
      } else if (x.kind === 'external' && x.actor === 'software' && modelSteps.length) {
        add({ id: 'step_ext_soft_' + x.n, room: 'floor', tone: 'info', title: 'Step ' + x.n + ': software acts', stations: ['board'], text: q + ' is done by software. That is fine if what feeds it is checked. Make sure no model output reaches it without a person or a rule in between.' });
      } else if (x.kind === 'external' && x.actor === 'human') {
        add({ id: 'step_ext_human_' + x.n, room: 'floor', tone: 'good', title: 'Step ' + x.n + ': a person owns the action', stations: ['board'], text: q + ' changes something outside the system and a person does it. That is where responsibility should sit.' });
      }
    });
    if (assigned.length >= 2 && !humanSteps.length) add({ id: 'no_human', room: 'floor', tone: 'bad', block: true, title: 'No person appears anywhere', stations: ['board'], gap: 'Give at least one step to a person, ideally where a mistake costs the most.', text: 'Every step belongs to a model or to software. When the output is wrong, nobody is responsible for noticing. Add a person at the step where a mistake costs the most.' });
    if (assigned.length >= 2 && !modelSteps.length) add({ id: 'no_model', room: 'floor', tone: 'info', title: 'No step uses a model', stations: ['board'], text: 'You have described a better workflow, not an AI system. That may be the answer. The Redesign stall in the Market exists for this.' });
    if (!t(s.mao.action)) add({ id: 'action_unwritten', room: 'floor', tone: 'warn', title: 'The action boundary is unwritten', stations: ['mao'], text: 'Write what the system may do with its output. This is where a confident answer becomes a real consequence.' });
    if (g.controls.limits === true && !t(s.mao.action)) add({ id: 'limits_empty', room: 'floor', tone: 'bad', block: true, title: 'The limits control has nothing to limit', stations: ['mao', 'rollback'], gap: 'Write the Action map, or take back the claim that the system is limited to it.', text: 'You marked that the system can only take the actions in the Action map, and the Action map is empty. A limit nobody wrote down is not a limit.' });

    // The Model Market
    var diligenceCount = (d.data ? 1 : 0) + (d.exit ? 1 : 0) + (d.pricing ? 1 : 0);
    var sensitive = m.data === 'customer' || m.data === 'regulated';
    if (sensitive) add({ id: 'data_bar', room: 'market', tone: 'info', title: 'Your data raises the bar', stations: ['notice'], text: 'With ' + m.data + ' data, every route has to answer where the data goes, how long it is kept, and who can see it. The Garden will ask.' });
    if (!m.pick) add({ id: 'no_pick', room: 'market', tone: 'warn', block: true, title: 'No route chosen', stations: ['ledger'], gap: 'Choose a route in the Market and say why.', text: 'Choose a route and say why. The brief needs a position you can defend to someone who was not in the room.' });
    else {
      var pr = routeOf(r, m.pick);
      var lead = r.decision.routeId;
      if (pr && pr.status === 'not_qualified') add({ id: 'pick_fails', room: 'market', tone: 'bad', title: 'Your pick does not clear your own bar', stations: ['ledger', 'stall_' + m.pick], text: pr.label + ' misses the line you set. ' + pr.gaps.join(' ') });
      else if (lead && lead !== m.pick) add({ id: 'pick_differs', room: 'market', tone: 'info', title: 'The numbers lead somewhere else', stations: ['ledger'], text: routeLabel(lead) + ' has the lowest first year cost among the routes that clear your bar. You picked ' + routeShort(m.pick) + '. That can be right. Say why, because the brief shows both.' });
      else if (lead && lead === m.pick) add({ id: 'pick_agrees', room: 'market', tone: 'good', title: 'Your pick and the numbers agree', stations: ['ledger'], text: routeLabel(m.pick) + ' leads on first year cost among the routes that clear your bar. The evidence still has to earn it.' });
      if (r.decision.code === 'pilot_candidate' && pr && pr.status !== 'pilot_candidate') add({ id: 'pick_not_ready', room: 'market', tone: 'bad', block: true, title: 'Your chosen route has not passed the gate', stations: ['ledger'], gap: routeLabel(m.pick) + ' has not passed the evidence gate: ' + lowerFirst(pr.gaps.join(' ')), text: 'Another route would pass, but the one you chose has not. ' + pr.gaps.join(' ') });
      if (m.pick === 'build' && m.team === 'none') add({ id: 'build_no_team', room: 'market', tone: 'warn', title: 'You picked build with no team to run it', stations: ['ledger', 'notice'], text: 'Setup is one cost. Owning, monitoring and updating the system is another, and it falls on a team you said you do not have. Check whether the monthly estimate includes it.' });
      if (m.pick !== 'redesign' && !d.exit) add({ id: 'exit_unchecked', room: 'market', tone: 'warn', title: 'The exit is unchecked', stations: ['ledger'], text: 'You have not confirmed that you can export your data, your prompts and your evaluation set, and move to another provider. That is how a good choice becomes a trap.' });
      if (m.pick !== 'redesign' && !d.pricing) add({ id: 'pricing_unchecked', room: 'market', tone: 'warn', title: 'The pricing is unchecked', stations: ['ledger'], text: 'You do not yet know how usage is priced, or what the bill does if volume doubles.' });
      if (m.pick !== 'redesign' && sensitive && !d.data) add({ id: 'data_unchecked', room: 'market', tone: 'bad', block: true, title: 'Customer data may leave your boundary unchecked', stations: ['ledger'], gap: 'Confirm where the data goes, how long it is kept and who can see it.', text: 'You handle ' + m.data + ' data and have not checked where it goes, how long it is kept, or who can see it. Until you have, that is the first thing a reviewer will ask and you cannot answer.' });
      if (m.pick === 'redesign') add({ id: 'redesign_note', room: 'market', tone: 'info', title: 'Changing the work needs no model', stations: ['ledger', 'stall_redesign'], text: 'It is the easiest option to reverse. If it wins, this stops being an AI project and becomes a process project. Make sure the business owner accepts that.' });
    }
    if (m.reason === 'fast') add({ id: 'reason_fast', room: 'market', tone: 'warn', title: 'You chose for speed', stations: ['ledger'], text: 'The demo looked quick. Speed to a demo says little about what it costs to operate every day. Something in the Failure Garden has changed because of this.' });
    else if (m.reason === 'cheap') add({ id: 'reason_cheap', room: 'market', tone: 'info', title: 'You chose on price', stations: ['ledger'], text: 'Sticker price leaves out review time, evaluation and monitoring. The Garden has a patch of weeds for this.' });
    else if (m.reason === 'fit') add({ id: 'reason_fit', room: 'market', tone: diligenceCount >= 2 ? 'good' : 'warn', title: diligenceCount >= 2 ? 'You say it fits, and the checks back you up' : 'You say it fits, and the checks are thin', stations: ['ledger'], text: diligenceCount >= 2 ? 'You ticked ' + diligenceCount + ' of 3 checks. Fit means you tested the choice against your constraints, and you did.' : 'Fit means you tested the choice against your constraints. Tick only the checks you actually completed, and complete the rest.' });

    // The Failure Garden
    var gardenNames = { edge: 'edge cases', bad: 'wrong but plausible outputs', privacy: 'privacy probes', lockin: 'a switching test', cost: 'volume and cost cases', drift: 'repeat runs after every change' };
    var promise = { bad: ['review'], privacy: ['logging', 'limits'], drift: ['logging'] };
    var controlText = { edge: 'low confidence cases go to a person', bad: 'a person reviews output before anything happens', privacy: 'logging and a hard limit on what the system can touch', lockin: 'a second route you can switch to', cost: 'a spend limit with an alert', drift: 'an alert on quality with a named owner' };
    var scen = {
      edge: 'A ' + lowerFirst(short(s.workflow.task, 60) || 'task') + ' arrives that looks nothing like the ones you tested: context missing, two requests in one, or a language you did not plan for.',
      bad: 'The model returns a fluent answer that is wrong. A person approves it because it reads well.',
      privacy: m.data === 'public' ? 'Your data is public, so the exposure is small. Check what gets logged anyway.' : 'A prompt, a log or a vendor retention window carries ' + (m.data || 'sensitive') + ' data somewhere nobody approved.',
      lockin: d.exit ? 'You checked the exit. The vine is thin.' : (m.reason === 'fast' ? 'You chose for speed and never checked the exit. The vine is already around the post, and it is thick.' : 'You cannot yet say how you would leave. The vine is already around the post.'),
      cost: d.pricing ? 'You know how usage is priced. The weeds are short.' : (m.reason === 'cheap' ? 'You chose on price, and the estimate leaves out review time, evaluation upkeep, monitoring and volume growth. The weeds are taller than the estimate.' : 'The monthly estimate leaves out review time, evaluation upkeep, monitoring and volume growth.'),
      drift: 'The model, the prompt or the inputs change after launch. Quality slides and no one is looking.'
    };
    WB.SPECIMENS.forEach(function (id) {
      var resp = A.garden[id], sev = severity(s, id), nm = SPECIMENS[id].name, high = sev === 'high';
      var st = ['spec_' + id];
      if (resp === '') add({ id: 'g_' + id, room: 'garden', tone: 'warn', block: high, title: nm + ' has not been met', stations: st, gap: 'Walk up to ' + nm + ' in the Failure Garden and decide what you will do about it.', text: scen[id] });
      else if (resp === 'ignore') add({ id: 'g_' + id, room: 'garden', tone: 'bad', block: high, title: 'You walked past ' + nm, stations: st, gap: 'Answer ' + nm + ' with a test, a control or a redesign.', text: 'You accepted this risk with no fix and no owner. That can be a real decision. It goes into the register as accepted.' });
      else if (resp === 'test') add({ id: 'g_' + id, room: 'garden', tone: 'good', title: nm + ' becomes a test', stations: st, text: 'Its cases join the evaluation set, so the Launch Gate now asks for ' + gardenNames[id] + '.' });
      else if (resp === 'control') add({ id: 'g_' + id, room: 'garden', tone: 'good', title: nm + ' gets a control', stations: st, text: 'The plan is ' + controlText[id] + '.' + (promise[id] ? ' The Launch Gate will hold you to it.' : '') });
      else if (resp === 'redesign') add({ id: 'g_' + id, room: 'garden', tone: 'good', title: nm + ' is designed out', stations: st, text: 'You narrowed what the system touches so this risk mostly cannot occur. Write down what you removed.' });
      if (promise[id] && resp === 'control') {
        var miss = promise[id].filter(function (c) { return g.controls[c] !== true; });
        if (miss.length) add({ id: 'promise_' + id, room: 'gate', tone: 'bad', block: true, title: nm + ' was promised a control the gate does not have', stations: ['rollback', 'spec_' + id], gap: 'Put the ' + miss.join(' and ') + ' control in place, or change your answer to ' + nm + '.', text: 'In the Garden you answered ' + nm + ' with a control. The Gate says the ' + miss.join(' and ') + ' control is not in place. One of the two is wrong.' });
      }
    });
    var tested = WB.SPECIMENS.filter(function (id) { return A.garden[id] === 'test'; }).map(function (id) { return gardenNames[id]; });
    var skipped = WB.SPECIMENS.filter(function (id) { return (A.garden[id] === '' || A.garden[id] === 'ignore') && severity(s, id) !== 'low'; }).map(function (id) { return gardenNames[id]; });
    if (tested.length) add({ id: 'eval_scope', room: 'gate', tone: 'info', title: 'The Garden added to your evaluation set', stations: ['evidence'], text: 'Your evaluation set should include ' + tested.join(', ') + '.' + (skipped.length ? ' It has nothing for ' + skipped.join(', ') + ', because you walked past them.' : '') });
    else if (skipped.length) add({ id: 'eval_scope_gap', room: 'gate', tone: 'warn', title: 'Nothing from the Garden reached the evaluation set', stations: ['evidence'], text: 'You have no tests planned for ' + skipped.join(', ') + '. An evaluation set made only of easy cases proves very little.' });

    // The Launch Gate
    if (!g.escalation || !t(g.escalation)) add({ id: 'no_escalation', room: 'gate', tone: 'warn', title: 'No one to call', stations: ['escalation'], text: 'Write who a person escalates to when the system is wrong or unsure, and how fast. An escalation path nobody named is a hope.' });
    if (!t(g.stopCondition)) add({ id: 'no_stop', room: 'gate', tone: 'warn', title: 'There is no way back written', stations: ['rollback'], text: 'Write the measured result that ends the pilot, and who acts on it.' });
    return out;
  }

  function blockers(s) {
    return ripples(s).filter(function (x) { return x.block; });
  }

  // The world's verdict. The core gate decides the economics and the evidence. The world adds what the walk found.
  function verdict(s) {
    var r = WB.evaluate(s), core = r.decision, bl = blockers(s);
    var focus = s.atlas.market.pick || core.routeId || null;
    var v = { code: core.code, title: core.title, detail: core.detail, gaps: core.gaps.slice(), routeId: core.routeId, focusId: focus, blockers: bl.map(function (x) { return x.gap || x.title; }) };
    if (bl.length) {
      var extra = bl.map(function (x) { return x.gap || x.title; });
      if (core.code === 'pilot_candidate') {
        v.code = 'evidence_required'; v.title = 'Evidence required';
        v.detail = 'The numbers and the evidence gate would make ' + routeShort(core.routeId) + ' a pilot candidate, but the walk through the Atlas found ' + (bl.length === 1 ? 'one unresolved issue' : bl.length + ' unresolved issues') + '. The gate stays closed until they are resolved.';
        v.gaps = extra;
      } else {
        v.gaps = core.gaps.concat(extra.filter(function (x) { return core.gaps.indexOf(x) === -1; }));
      }
    }
    return v;
  }

  function gateSockets(s) {
    var r = WB.evaluate(s), v = verdict(s), g = r.gate, focus = v.focusId, fr = focus ? routeOf(r, focus) : null;
    var socks = [];
    socks.push({ id: 'bar', label: 'The bar and the budget', ok: g.threshold !== null && g.budget !== null && !!fr && fr.status !== 'not_qualified' && fr.status !== 'incomplete',
      missing: g.threshold === null || g.budget === null ? 'Set the quality threshold and the setup budget.' : (!fr ? 'Choose a route in the Market.' : (fr.status === 'not_qualified' || fr.status === 'incomplete' ? fr.gaps.join(' ') : '')) });
    socks.push({ id: 'eval', label: 'The evaluation set', ok: g.evaluation.ok && g.evaluation.requirementWritten,
      missing: [g.evaluation.ok ? '' : g.evaluation.message, g.evaluation.requirementWritten ? '' : 'Write the evaluation requirement.'].filter(Boolean).join(' ') });
    socks.push({ id: 'measured', label: 'A measured result', ok: !!fr && fr.measured === true && g.evaluation.ok,
      missing: !fr ? 'Choose a route first.' : 'The success figure for ' + routeShort(focus) + ' is an estimate. Replace it with a result measured on the completed evaluation cases.' });
    socks.push({ id: 'owners', label: 'Two named owners', ok: g.owners.ok, missing: 'Name the ' + g.owners.missing.join(' and ') + '.' });
    socks.push({ id: 'escalation', label: 'An escalation path', ok: g.escalation.ok, missing: 'Write who a person calls when the system is wrong or unsure.' });
    socks.push({ id: 'stop', label: 'A way back', ok: g.stop.ok, missing: 'Write the measured result that ends the pilot, and who acts on it.' });
    socks.push({ id: 'controls', label: 'Four controls', ok: g.controls.ok, missing: 'Put these in place: ' + g.controls.missing.join('; ') + '.' });
    var bl = blockers(s);
    socks.push({ id: 'world', label: 'What the walk found', ok: bl.length === 0, missing: bl.map(function (x) { return x.gap || x.title; }).join(' ') });
    socks.forEach(function (x) { if (x.ok) x.missing = ''; });
    return { sockets: socks, open: socks.every(function (x) { return x.ok; }) && v.code === 'pilot_candidate' };
  }

  // How far each room is from lit. This counts planning entries, not evidence.
  function progress(s) {
    var A = s.atlas, g = s.gate, base = WB.baseline(s), r = WB.evaluate(s);
    var steps = stepInfo(s), assigned = steps.filter(function (x) { return x.actor && x.kind; });
    function cnt(list) { return { done: list.filter(Boolean).length, total: list.length }; }
    var routesDone = WB.PROPOSED.map(function (id) { var x = routeOf(r, id); return x.monthly !== null && x.setup !== null && x.success !== null; });
    var m = A.market;
    var p = {
      signal: cnt([!!t(A.pitch), !!t(s.workflow.user), !!t(s.workflow.task), !!t(s.workflow.outcome), !!A.signal, base.complete]),
      floor: cnt([!!t(s.workflow.process), assigned.length >= 2 && assigned.length === steps.length, !!t(s.mao.model), !!t(s.mao.action), !!t(s.mao.orchestration)]),
      market: cnt([!!(m.data && m.latency && m.team), routesDone[0], routesDone[1], routesDone[2], !!(m.pick && m.reason)]),
      garden: cnt(WB.SPECIMENS.map(function (id) { return !!A.garden[id]; })),
      gate: cnt([r.gate.threshold !== null && r.gate.budget !== null, r.gate.evaluation.requirementWritten && r.gate.evaluation.required > 0, r.gate.owners.ok, r.gate.escalation.ok, r.gate.stop.ok, r.gate.controls.ok])
    };
    var rest = ['signal', 'floor', 'market', 'garden', 'gate'].every(function (k) { return p[k].done === p[k].total; });
    p.control = { done: rest ? 1 : 0, total: 1 };
    return p;
  }

  function nextOwner(s, which) {
    var v = which === 'business' ? txt(s.gate.businessOwner) : txt(s.gate.operatingOwner);
    return v || (which === 'business' ? 'the business owner' : 'the operating owner');
  }

  var NEXT = {
    edge: { ignore: 'None. Accepted.', test: 'Add edge cases to the evaluation set.', control: 'Send low confidence cases to a person.', redesign: 'Narrow the scope so this input never reaches the model.', '': 'Decide how to meet it.' },
    bad: { ignore: 'None. Accepted.', test: 'Add wrong but plausible outputs to the evaluation set.', control: 'Require review before anything happens, and show the reviewer what the answer relied on.', redesign: 'Remove the action this output could trigger.', '': 'Decide how to meet it.' },
    privacy: { ignore: 'None. Accepted.', test: 'Add privacy probes to the evaluation set.', control: 'Log what leaves, limit what the system can touch, and confirm retention.', redesign: 'Keep the sensitive fields out of the model path.', '': 'Decide how to meet it.' },
    lockin: { ignore: 'None. Accepted.', test: 'Write the exit plan, export your data, prompts and evaluation set, and try switching once.', control: 'Keep a second route ready to switch to.', redesign: 'Choose the route that avoids dependence.', '': 'Decide how to meet it.' },
    cost: { ignore: 'None. Accepted.', test: 'Run the numbers again at lower volume and at twice the review time.', control: 'Set a monthly spend limit with an alert.', redesign: 'Reduce what the model handles.', '': 'Decide how to meet it.' },
    drift: { ignore: 'None. Accepted.', test: 'Run the evaluation set after every change and every month.', control: 'Alert on quality with a named owner.', redesign: 'Freeze the inputs the system accepts.', '': 'Decide how to meet it.' }
  };

  function risks(s) {
    var A = s.atlas, rows = [], owner = txt(s.gate.operatingOwner) || 'Unassigned';
    WB.SPECIMENS.forEach(function (id) {
      var resp = A.garden[id], sp = SPECIMENS[id];
      var status = resp === '' ? 'Not examined' : (resp === 'ignore' ? 'Accepted without a fix' : 'Fix planned');
      rows.push({ id: 'R-' + id, risk: sp.what, name: sp.name, severity: severity(s, id), response: RESPONSE_LABEL[resp], status: status,
        owner: resp === 'ignore' || resp === '' ? 'Unassigned' : owner, next: NEXT[id][resp], source: 'The Failure Garden' });
    });
    stepInfo(s).forEach(function (x) {
      if (x.kind === 'external' && x.actor === 'model') rows.push({ id: 'R-step-' + x.n, risk: 'A model changes something outside the system alone: ' + x.name, name: 'Unchecked action', severity: 'high', response: 'Open', status: 'Open', owner: 'Unassigned', next: 'Put a person or an approval step in front of it.', source: 'The Workflow Floor' });
    });
    return rows;
  }

  function csvCell(v) {
    var x = String(v === null || v === undefined ? '' : v).replace(/\r?\n/g, ' ');
    if (/^[=+\-@\t]/.test(x)) x = "'" + x;
    return '"' + x.replace(/"/g, '""') + '"';
  }
  function riskCSV(s) {
    var head = ['ID', 'Risk', 'Severity', 'Status', 'Planned response', 'Owner', 'Next step', 'Where it was found'];
    var lines = [head.map(csvCell).join(',')];
    risks(s).forEach(function (x) { lines.push([x.id, x.risk, x.severity, x.status, x.response, x.owner, x.next, x.source].map(csvCell).join(',')); });
    return lines.join('\r\n') + '\r\n';
  }

  function focusRoute(s) { var v = verdict(s); return v.focusId; }

  function prototype(s) {
    var A = s.atlas, g = s.gate, r = WB.evaluate(s), v = verdict(s), steps = stepInfo(s);
    var fid = v.focusId, fr = fid ? routeOf(r, fid) : null;
    var modelSteps = steps.filter(function (x) { return x.actor === 'model'; });
    var rest = steps.filter(function (x) { return x.actor && x.actor !== 'model'; });
    var secs = [];
    secs.push({ h: 'What this prototype is', items: [fid ? 'A bounded test of ' + routeShort(fid) + ' on one workflow: ' + lowerFirst(short(s.workflow.task, 120) || 'the task you named') + '.' : 'No route is chosen yet, so there is nothing to prototype. Choose a route in the Model Market first.', 'It is a test of the decision, not a first release.'] });
    secs.push({ h: 'In scope', items: modelSteps.length ? modelSteps.map(function (x) { return 'Step ' + x.n + ': ' + x.name; }).concat(t(s.mao.action) ? ['Allowed actions: ' + short(s.mao.action, 220)] : ['Allowed actions: not written yet.']) : ['No step is assigned to a model yet.'] });
    secs.push({ h: 'Out of scope', items: (rest.length ? rest.map(function (x) { return 'Step ' + x.n + ' stays with ' + (x.actor === 'human' ? 'a person' : 'software') + ': ' + x.name; }) : []).concat(['Anything not listed in the Action map.', 'Any step that changes something outside the system without a person approving it.']) });
    var th = r.gate.threshold, req = r.gate.evaluation.required;
    var scope = WB.SPECIMENS.filter(function (id) { return A.garden[id] === 'test'; }).map(function (id) { return SPECIMENS[id].what.toLowerCase(); });
    secs.push({ h: 'How it is judged', items: [
      th === null ? 'Set the quality threshold.' : 'Success at or above ' + WB.points(th) + '%, measured on completed evaluation cases, not estimated.',
      req ? 'An evaluation set of ' + req + ' cases, ' + r.gate.evaluation.completed + ' complete today.' : 'Set how many evaluation cases are required.',
      t(g.evalRequirement) ? 'The set must contain: ' + short(g.evalRequirement, 260) : 'Write what the set must contain.'
    ].concat(scope.length ? ['The Garden asked for cases on: ' + scope.join('; ') + '.'] : []) });
    secs.push({ h: 'Controls that ship with it', items: WB.CONTROLS.map(function (c) { return (g.controls[c.id] === true ? 'In place: ' : 'Not in place: ') + c.label + '.'; }) });
    secs.push({ h: 'Stop condition', items: [t(g.stopCondition) ? g.stopCondition.trim() : 'Not written yet. Write it before anything runs.', t(g.escalation) ? 'Escalation: ' + short(g.escalation, 240) : 'Escalation path: not written yet.'] });
    var how = { build: ['Wire a minimal version against a hosted model, with the controls above in place from day one.', 'Run it in review only mode on the evaluation set before it sees live work.', 'Log every input, output and action so the pilot can be reconstructed.'],
      buy: ['Run the vendor trial against your evaluation set, not the vendor demo set.', 'Get the answers on data handling, export and pricing in writing before the trial starts.', 'Keep the current process running beside it so there is a way back.'],
      redesign: ['Change the workflow with no model in it and measure the same outcome.', 'Use the same baseline and the same twelve month horizon as the other routes.', 'If it holds, you have your answer without any AI cost.'] };
    secs.push({ h: 'First build steps', items: fid ? how[fid] : ['Choose a route first.'] });
    secs.push({ h: 'What it will not tell you', items: ['It will not approve production deployment.', 'It will not validate a vendor claim beyond what your own evaluation set measures.', 'It does not replace a security, privacy or legal review by the people responsible for them.'] });
    return secs;
  }

  function thirty(s) {
    var v = verdict(s), r = WB.evaluate(s), gaps = v.gaps.slice(0, 3);
    var bo = nextOwner(s, 'business'), oo = nextOwner(s, 'operating');
    var fr = v.focusId ? routeShort(v.focusId) : 'the route you choose';
    var gapText = gaps.length ? gaps.map(function (x) { return lowerFirst(x.replace(/\.$/, '')); }).join('; ') : 'close the open items in the register';
    var weeks;
    if (v.code === 'pilot_candidate') weeks = [
      { w: 1, title: 'Fix the pilot in writing', items: [bo + ' and ' + oo + ' sign the scope, the stop condition and the escalation path.', 'Confirm the four controls are working, not just ticked.', 'Freeze the evaluation set so nobody tunes to it.'], decide: 'Is the written scope the one both owners accept?' },
      { w: 2, title: 'Run it in review only mode', items: ['Run ' + fr + ' on live work with a person approving every output.', 'Log every input, output and action.', 'Compare against the current process daily.'], decide: 'Is quality at or above the threshold on live work?' },
      { w: 3, title: 'Watch the stop condition', items: [oo + ' reviews the log twice a week against the stop condition.', 'Work through the open items in the risk register.', 'Run the cost numbers again with real review time.'], decide: 'Has anything crossed the stop condition?' },
      { w: 4, title: 'Read out and decide', items: ['Write a one page readout from measured results.', 'Decide whether to widen, hold or stop.', 'Record what you learned in the decision record.'], decide: 'Widen the pilot, hold it, or stop.' }
    ];
    else if (v.code === 'no_route_qualifies') weeks = [
      { w: 1, title: 'Check the bar', items: ['Ask whether the threshold and the budget are the right ones, and who set them.', 'Read the signal again. Is the problem as large as the pitch said?', 'List what each route would have to change to qualify.'], decide: 'Move the bar, change a route, or stop?' },
      { w: 2, title: 'Look at redesign again', items: ['Test whether changing the work solves the problem with no model.', 'Price it the same way: monthly cost, setup, twelve months.', 'Check the estimates against someone who does the work.'], decide: 'Does a cheaper route now clear the bar?' },
      { w: 3, title: 'Run the comparison again', items: ['Enter the revised numbers and read the verdict.', 'Walk the Failure Garden again with the new route.', 'Name the one fact that would change your mind.'], decide: 'Is there a route worth an evaluation?' },
      { w: 4, title: 'Stop or restart', items: ['If nothing qualifies, write the stop decision and what was learned.', 'If something does, build the evaluation set first.', bo + ' signs either outcome.'], decide: 'Stop here, or restart with a changed route.' }
    ];
    else weeks = [
      { w: 1, title: 'Close the evidence gaps', items: ['Gaps to close first: ' + gapText + '.', 'Start the evaluation set with ' + (r.gate.evaluation.required || 'the required number of') + ' cases, including the ones the Garden asked for.', oo + ' owns the list.'], decide: 'Is every gap on the list owned by a named person?' },
      { w: 2, title: 'Build and score the evaluation set', items: ['Score every case against the written requirement.', 'Include ambiguous cases and the ones that need escalation.', 'Do not tune the system to the set while it is being scored.'], decide: 'Is the set complete and scored by someone other than the builder?' },
      { w: 3, title: 'Measure the route', items: ['Run ' + fr + ' on the set and record the measured success.', 'Replace the estimate with the measurement in the Workbench.', 'Run the cost numbers again with the real review time.'], decide: 'Does the measured result clear the threshold?' },
      { w: 4, title: 'Decide', items: ['Open the Atlas again with the measured numbers and read the verdict.', 'If the gate opens, plan a bounded pilot. If it does not, revise the route or stop.', bo + ' makes the call in writing.'], decide: 'Pilot, revise, or stop.' }
    ];
    return weeks;
  }

  function planMarkdown(s, now) {
    var v = verdict(s), L = [];
    L.push('# Prototype plan and 30 day sequence', '');
    if (s.synthetic) L.push('> Synthetic example inputs. Every number and name is fictional.', '');
    L.push('Verdict: ' + v.title, '', v.detail, '');
    prototype(s).forEach(function (sec) { L.push('## ' + sec.h, ''); sec.items.forEach(function (i) { L.push('- ' + i); }); L.push(''); });
    L.push('## 30 day sequence', '');
    thirty(s).forEach(function (w) { L.push('### Week ' + w.w + ': ' + w.title, ''); w.items.forEach(function (i) { L.push('- ' + i); }); L.push('- Decision point: ' + w.decide, ''); });
    L.push('Generated ' + WB.dateStamp(now) + ' with the Decision Atlas. This plan does not approve production deployment.');
    return L.join('\n') + '\n';
  }

  function listHTML(items) { return '<ul>' + items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>'; }

  function briefExtras(s) {
    var A = s.atlas, m = A.market, h = [], v = verdict(s);
    var grade = { anecdote: 'a story someone told', observed: 'something someone watched', measured: 'a count', '': 'not graded' }[A.signal];
    h.push('<h2>The signal</h2><p><strong>The pitch as it was said.</strong> ' + WB.para(A.pitch) + '</p><p><strong>How the problem is known.</strong> ' + esc(grade) + '.</p>');
    h.push('<h2>The workflow map</h2>');
    var steps = stepInfo(s), K = { judgment: 'Judgment on messy input', rule: 'A fixed rule', external: 'Changes something outside' }, Ac = { model: 'A model', software: 'Software', human: 'A person' };
    if (steps.length) h.push('<table><thead><tr><th>Step</th><th>What it is</th><th>Who acts</th></tr></thead><tbody>' + steps.map(function (x) { return '<tr><td>' + x.n + '. ' + esc(x.name) + '</td><td>' + esc(K[x.kind] || 'Not set') + '</td><td>' + esc(Ac[x.actor] || 'Not assigned') + '</td></tr>'; }).join('') + '</tbody></table>');
    else h.push('<p><span class="none">No steps entered</span></p>');
    h.push('<h2>The market choice</h2>');
    var lab = { public: 'public', internal: 'internal', customer: 'customer', regulated: 'regulated', batch: 'minutes are fine', interactive: 'seconds matter', none: 'no team to run it', some: 'a small team', strong: 'a strong team', fast: 'it looked fast', cheap: 'it was the cheapest', fit: 'it fits the constraints' };
    h.push('<ul><li>Data: ' + esc(lab[m.data] || 'Not entered') + '</li><li>Latency: ' + esc(lab[m.latency] || 'Not entered') + '</li><li>Team: ' + esc(lab[m.team] || 'Not entered') + '</li><li>Route chosen: ' + esc(m.pick ? routeLabel(m.pick) : 'Not chosen') + '</li><li>Why: ' + esc(lab[m.reason] || 'Not entered') + '</li>' +
      '<li>' + (m.diligence.data ? 'Checked' : 'Not checked') + ': where the data goes, how long it is kept, who sees it</li><li>' + (m.diligence.exit ? 'Checked' : 'Not checked') + ': exporting data, prompts and the evaluation set, and switching</li><li>' + (m.diligence.pricing ? 'Checked' : 'Not checked') + ': how usage is priced and what doubling volume does</li></ul>');
    h.push('<h2>Risk register</h2><table><thead><tr><th>Risk</th><th>Severity</th><th>Status</th><th>Next step</th><th>Owner</th></tr></thead><tbody>' + risks(s).map(function (x) { return '<tr><td>' + esc(x.name + ': ' + x.risk) + '</td><td>' + esc(x.severity) + '</td><td>' + esc(x.status) + '</td><td>' + esc(x.next) + '</td><td>' + esc(x.owner) + '</td></tr>'; }).join('') + '</tbody></table>');
    h.push('<h2>Prototype plan</h2>');
    prototype(s).forEach(function (sec) { h.push('<p><strong>' + esc(sec.h) + '</strong></p>' + listHTML(sec.items)); });
    h.push('<h2>30 day sequence</h2>');
    thirty(s).forEach(function (w) { h.push('<p><strong>Week ' + w.w + ': ' + esc(w.title) + '</strong></p>' + listHTML(w.items.concat(['Decision point: ' + w.decide]))); });
    return { verdict: v, html: h.join('\n') };
  }

  function brief(s, now) { return WB.buildBrief(s, now, briefExtras(s)); }

  function record(s, now) {
    var rec = WB.buildRecord(s, now);
    var v = verdict(s);
    rec.derived.verdict = { code: v.code, title: v.title, detail: v.detail, gaps: v.gaps, focus_route: v.focusId };
    rec.derived.risk_register = risks(s);
    rec.derived.gate_sockets = gateSockets(s).sockets;
    return rec;
  }

  // Four questions that stress the case, computed from the entries. They invent nothing.
  function pts(n) { return WB.points(n) + (WB.points(n) === '1' ? ' point' : ' points'); }
  function signed(n) { return n >= 0 ? 'saves ' + money(n) : 'costs ' + money(-n) + ' more'; }
  function stressTests(s) {
    var r = WB.evaluate(s), base = r.baseline, cards = [];
    var proposed = r.routes.filter(function (x) { return WB.PROPOSED.indexOf(x.id) !== -1; });
    var c1 = { title: 'What if volume is 25% lower?' };
    var withCost = proposed.filter(function (x) { return x.firstYear !== null; });
    if (!base.complete) c1.text = 'Enter the workload first. Then this card shows how the case against today moves when volume falls.';
    else if (!withCost.length) c1.text = 'Enter the route estimates, then this card shows how the first year result moves when volume falls.';
    else {
      var low = base.monthly * 0.75;
      c1.text = 'At 25% lower volume the current process costs ' + money(low) + ' a month instead of ' + money(base.monthly) + '. First year against it: ' +
        withCost.map(function (x) { return lowerFirst(x.label) + ' ' + signed(base.yearly - x.firstYear) + ' as entered, ' + signed(low * WB.HORIZON_MONTHS - x.firstYear) + ' at lower volume'; }).join('; ') +
        '. Your route estimates are typed in, so enter them again at the lower volume before you trust these figures.';
    }
    cards.push(c1);
    var c2 = { title: 'What if the measured quality is lower than the estimate?' };
    var thr = r.gate.threshold, withQ = proposed.filter(function (x) { return x.success !== null; });
    if (thr === null || !withQ.length) c2.text = 'Enter the success estimates and the quality threshold first.';
    else c2.text = withQ.map(function (x) {
      var mg = x.success - thr;
      return x.label + (mg >= 0 ? ' clears the ' + WB.points(thr) + '% threshold by ' + pts(mg) : ' is ' + pts(-mg) + ' under the ' + WB.points(thr) + '% threshold');
    }).join('. ') + '. A measured result lower than the estimate by more than the margin fails the gate. That is why the gate asks for a measured result.';
    cards.push(c2);
    var c3 = { title: 'What if review takes twice as long?' };
    var q = proposed.filter(function (x) { return x.status === 'pilot_candidate' || x.status === 'evidence_required'; }).sort(function (a, b) { return a.firstYear - b.firstYear; });
    if (q.length >= 2) {
      var flip = (q[1].firstYear - q[0].firstYear) / WB.HORIZON_MONTHS;
      var share = q[0].monthly > 0 ? ' (' + Math.round(flip / q[0].monthly * 100) + '%)' : '';
      c3.text = q[0].label + ' stays the lowest first year cost until its monthly cost rises by ' + money(Math.round(flip)) + share + '. If review takes twice as long, enter the monthly estimate again and see whether you cross that line.';
    } else if (q.length === 1) c3.text = 'Only ' + lowerFirst(q[0].label) + ' clears the threshold and the budget, so there is no ranking to protect. The test is whether it still beats the current process when review takes longer.';
    else c3.text = 'No route clears the threshold and the budget yet, so there is no ranking to test.';
    cards.push(c3);
    var c4 = { title: 'What does the setup estimate leave out?' };
    var withS = proposed.filter(function (x) { return x.setup !== null; });
    if (r.gate.budget === null || !withS.length) c4.text = 'Enter the setup estimates and the budget first.';
    else c4.text = withS.map(function (x) {
      var hd = r.gate.budget - x.setup;
      return x.label + (hd >= 0 ? ' leaves ' + money(hd) + ' of the setup budget' : ' is ' + money(-hd) + ' over the setup budget');
    }).join('. ') + '. Check what each estimate leaves out: integration, evaluation, monitoring and the human time that remains.';
    cards.push(c4);
    return cards;
  }

  return {
    ROOMS: ROOMS, SPECIMENS: SPECIMENS, RESPONSE_LABEL: RESPONSE_LABEL,
    ripples: ripples, blockers: blockers, verdict: verdict, gateSockets: gateSockets, progress: progress,
    risks: risks, riskCSV: riskCSV, prototype: prototype, thirty: thirty, planMarkdown: planMarkdown,
    brief: brief, record: record, stressTests: stressTests, severity: severity, stepInfo: stepInfo, routeLabel: routeLabel
  };
})(WB);
/* ATLAS:END */
