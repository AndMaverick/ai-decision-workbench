
const WB = (function () {
  'use strict';

  var SCHEMA = 'ai-decision-workbench/record';
  var VERSION = 1;
  var HORIZON_MONTHS = 12;

  var ROUTES = [
    { id: 'current', label: 'Keep the current process' },
    { id: 'build', label: 'Build an AI system' },
    { id: 'buy', label: 'Buy an AI product' },
    { id: 'redesign', label: 'Redesign the workflow' }
  ];
  var PROPOSED = ['build', 'buy', 'redesign'];

  var CONTROLS = [
    { id: 'review', label: 'A person reviews exceptions and low confidence cases' },
    { id: 'rollback', label: 'There is a written way back to the current process' },
    { id: 'logging', label: 'Inputs, outputs and actions are logged' },
    { id: 'limits', label: 'The system can only take the actions listed in the Action map' }
  ];

  // The choices the Atlas records. Anything outside these lists is treated as not chosen.
  var ENUMS = {
    signal: ['anecdote', 'observed', 'measured'],
    kind: ['judgment', 'rule', 'external'],
    actor: ['model', 'software', 'human'],
    data: ['public', 'internal', 'customer', 'regulated'],
    latency: ['batch', 'interactive'],
    team: ['none', 'some', 'strong'],
    pick: ['build', 'buy', 'redesign'],
    reason: ['fast', 'cheap', 'fit'],
    response: ['ignore', 'test', 'control', 'redesign']
  };
  var STEP_SLOTS = 5;
  var SPECIMENS = ['edge', 'bad', 'privacy', 'lockin', 'cost', 'drift'];

  function emptyAtlas() {
    var steps = [], garden = {}, i;
    for (i = 0; i < STEP_SLOTS; i++) steps.push({ name: '', kind: '', actor: '' });
    SPECIMENS.forEach(function (id) { garden[id] = ''; });
    return {
      pitch: '', signal: '', steps: steps,
      market: { data: '', latency: '', team: '', pick: '', reason: '', diligence: { data: false, exit: false, pricing: false } },
      garden: garden
    };
  }
  function oneOf(v, list) { return list.indexOf(v) !== -1 ? v : ''; }

  function blankRoute() { return { monthly: '', setup: '', success: '', measured: false }; }

  function emptyState() {
    var controls = {};
    CONTROLS.forEach(function (c) { controls[c.id] = false; });
    return {
      synthetic: false,
      workflow: { user: '', task: '', process: '', outcome: '' },
      workload: { tasks: '', minutes: '', rate: '', quality: '' },
      routes: { build: blankRoute(), buy: blankRoute(), redesign: blankRoute() },
      mao: { model: '', action: '', orchestration: '' },
      gate: {
        threshold: '', budget: '', evalRequirement: '', evalRequired: '', evalCompleted: '',
        businessOwner: '', operatingOwner: '', escalation: '', stopCondition: '', controls: controls
      },
      atlas: emptyAtlas()
    };
  }

  // A synthetic scenario. Every value is fictional. It matches examples/support-triage.md.
  function exampleState() {
    var s = emptyState();
    s.synthetic = true;
    s.workflow = {
      user: 'Customer support specialists at a fictional company',
      task: 'Classify each incoming ticket, draft a response for review, and recommend escalation',
      process: 'A specialist reads every ticket, checks the account, drafts a reply, and decides whether to escalate. The first test never sends a reply and never changes an account.',
      outcome: 'Reduce time to first useful response while keeping answer quality and escalation safety at or above current levels.'
    };
    s.workload = { tasks: '4800', minutes: '7', rate: '34', quality: '91' };
    s.routes = {
      build: { monthly: '10400', setup: '18000', success: '93', measured: false },
      buy: { monthly: '13200', setup: '6000', success: '89', measured: false },
      redesign: { monthly: '14800', setup: '3500', success: '96', measured: false }
    };
    s.mao = {
      model: 'A hosted language model classifies each ticket and drafts a reply. Quality is measured on a held out set of past tickets scored by the support quality lead.',
      action: 'The system may classify, draft and recommend escalation. It may not send a reply, close a ticket or change an account. A person approves every draft.',
      orchestration: 'Tickets arrive from the help desk queue. The model returns a class, a draft and an escalation flag. Exceptions and low confidence cases go to a human review queue, and a switch returns all tickets to manual handling.'
    };
    s.gate = {
      threshold: '92', budget: '18000',
      evalRequirement: 'A 120 case evaluation set that includes ambiguous requests and account specific exceptions, reviewed by support quality before any customer facing automation.',
      evalRequired: '120', evalCompleted: '0',
      businessOwner: 'Director of Customer Operations (fictional)',
      operatingOwner: 'Support quality lead (fictional)',
      escalation: 'The reviewing specialist escalates to the support quality lead the same day. Anything involving billing, security or a complaint goes to a person with no model draft.',
      stopCondition: 'Pause if quality falls below 92% or escalation misses exceed 1% in the pilot.',
      controls: { review: true, rollback: true, logging: true, limits: true }
    };
    s.atlas = {
      pitch: 'We should use AI on our support tickets.',
      signal: 'observed',
      steps: [
        { name: 'Read the ticket and classify it', kind: 'judgment', actor: 'model' },
        { name: 'Draft a reply for review', kind: 'judgment', actor: 'model' },
        { name: 'Recommend whether to escalate', kind: 'judgment', actor: 'model' },
        { name: 'A specialist approves and sends the reply', kind: 'external', actor: 'human' },
        { name: 'Update the account if needed', kind: 'external', actor: 'human' }
      ],
      market: { data: 'customer', latency: 'batch', team: 'some', pick: 'build', reason: 'fit', diligence: { data: true, exit: true, pricing: false } },
      garden: { edge: 'test', bad: 'control', privacy: 'control', lockin: 'test', cost: '', drift: 'test' }
    };
    return s;
  }

  // Returns a finite, non negative number, or null.
  function num(v) {
    if (v === '' || v === null || v === undefined || typeof v === 'boolean') return null;
    var n = typeof v === 'number' ? v : Number(String(v).replace(/,/g, '').trim());
    if (String(v).trim() === '') return null;
    return isFinite(n) && n >= 0 ? n : null;
  }
  function pct(v) {
    var n = num(v);
    return n !== null && n <= 100 ? n : null;
  }
  function txt(v) { return typeof v === 'string' ? v.trim() : ''; }

  function round(n, d) { var f = Math.pow(10, d); return Math.round(n * f) / f; }

  function money(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'Not entered';
    var neg = n < 0;
    var a = Math.abs(n);
    var whole = Math.abs(a - Math.round(a)) < 0.005;
    var s = a.toLocaleString('en-US', {
      minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2
    });
    return (neg ? '-' : '') + '$' + s;
  }
  function points(n) { return String(round(n, 1)); }

  function baseline(s) {
    var tasks = num(s.workload.tasks), minutes = num(s.workload.minutes), rate = num(s.workload.rate);
    var missing = [];
    if (tasks === null) missing.push('tasks per month');
    if (minutes === null) missing.push('minutes per task');
    if (rate === null) missing.push('loaded labor cost per hour');
    if (missing.length) return { complete: false, missing: missing, monthly: null, yearly: null };
    var monthly = tasks * minutes / 60 * rate;
    return { complete: true, missing: [], monthly: monthly, yearly: monthly * HORIZON_MONTHS };
  }

  function evaluateGate(s) {
    var g = s.gate;
    var required = num(g.evalRequired), completed = num(g.evalCompleted);
    var evalOk = required !== null && required > 0 && completed !== null && completed >= required;
    var evalMsg;
    if (required === null || required === 0) evalMsg = 'Set how many evaluation cases are required.';
    else if (completed === null) evalMsg = 'Enter how many of the ' + required + ' required evaluation cases are complete.';
    else if (completed < required) evalMsg = 'Complete the evaluation cases: ' + completed + ' of ' + required + ' are done.';
    else evalMsg = completed + ' of ' + required + ' evaluation cases are complete.';
    var requirementWritten = txt(g.evalRequirement) !== '';

    var ownersMissing = [];
    if (txt(g.businessOwner) === '') ownersMissing.push('business owner');
    if (txt(g.operatingOwner) === '') ownersMissing.push('operating owner');

    var controlsMissing = CONTROLS.filter(function (c) { return !g.controls || g.controls[c.id] !== true; })
      .map(function (c) { return c.label; });

    return {
      evaluation: { ok: evalOk, required: required, completed: completed, message: evalMsg, requirementWritten: requirementWritten },
      owners: { ok: ownersMissing.length === 0, missing: ownersMissing },
      controls: { ok: controlsMissing.length === 0, missing: controlsMissing },
      stop: { ok: txt(g.stopCondition) !== '' },
      escalation: { ok: txt(g.escalation) !== '' },
      threshold: pct(g.threshold),
      budget: num(g.budget)
    };
  }

  function evaluateRoute(id, s, base, gate) {
    var label = ROUTES.filter(function (r) { return r.id === id; })[0].label;
    if (id === 'current') {
      return {
        id: id, label: label, status: 'reference',
        monthly: base.monthly, setup: 0, firstYear: base.yearly, success: pct(s.workload.quality), vsCurrent: null,
        measured: null, gaps: base.complete ? [] : ['Enter the workload to compute the current labor baseline.']
      };
    }
    var r = s.routes[id];
    var monthly = num(r.monthly), setup = num(r.setup), success = pct(r.success);
    var out = {
      id: id, label: label, monthly: monthly, setup: setup, success: success,
      firstYear: null, vsCurrent: null, measured: r.measured === true, status: 'incomplete', gaps: []
    };
    if (monthly !== null && setup !== null) out.firstYear = monthly * HORIZON_MONTHS + setup;
    if (out.firstYear !== null && base.complete) out.vsCurrent = base.yearly - out.firstYear;

    var missing = [];
    if (monthly === null) missing.push('monthly operating estimate');
    if (setup === null) missing.push('setup estimate');
    if (success === null) missing.push('success estimate (0 to 100)');
    if (gate.threshold === null) missing.push('quality threshold');
    if (gate.budget === null) missing.push('setup budget');
    if (missing.length) {
      out.gaps.push('Enter the ' + missing.join(', ') + '.');
      return out;
    }

    var qualityOk = success >= gate.threshold;
    var budgetOk = setup <= gate.budget;
    if (!qualityOk) out.gaps.push('The success estimate of ' + points(success) + '% is ' + points(gate.threshold - success) + ' points below the ' + points(gate.threshold) + '% threshold.');
    if (!budgetOk) out.gaps.push('Setup of ' + money(setup) + ' is ' + money(setup - gate.budget) + ' over the ' + money(gate.budget) + ' budget.');
    if (!qualityOk || !budgetOk) { out.status = 'not_qualified'; return out; }

    if (!out.measured) out.gaps.push('The success estimate is an estimate. Replace it with a result measured on the completed evaluation cases.');
    if (!gate.evaluation.ok) out.gaps.push(gate.evaluation.message);
    if (!gate.evaluation.requirementWritten) out.gaps.push('Write the evaluation requirement.');
    if (!gate.owners.ok) out.gaps.push('Name the ' + gate.owners.missing.join(' and ') + '.');
    if (!gate.controls.ok) out.gaps.push('Put these controls in place: ' + gate.controls.missing.join('; ') + '.');
    if (!gate.escalation.ok) out.gaps.push('Write the escalation path: who a person calls when the system is wrong or unsure.');
    if (!gate.stop.ok) out.gaps.push('Write the stop condition.');
    out.status = out.gaps.length ? 'evidence_required' : 'pilot_candidate';
    return out;
  }

  function unique(list) {
    var seen = {}, out = [];
    list.forEach(function (x) { if (!seen[x]) { seen[x] = 1; out.push(x); } });
    return out;
  }

  function cheapest(list) {
    return list.slice().sort(function (a, b) { return a.firstYear - b.firstYear; })[0];
  }

  function evaluate(s) {
    var base = baseline(s);
    var gate = evaluateGate(s);
    var routes = ROUTES.map(function (r) { return evaluateRoute(r.id, s, base, gate); });
    var proposed = routes.filter(function (r) { return PROPOSED.indexOf(r.id) !== -1; });

    var pilots = proposed.filter(function (r) { return r.status === 'pilot_candidate'; });
    var pending = proposed.filter(function (r) { return r.status === 'evidence_required'; });
    var incomplete = proposed.filter(function (r) { return r.status === 'incomplete'; });
    var notes = base.complete ? [] : ['Enter the workload to compute the current labor baseline. Without it the routes cannot be compared with today.'];
    var decision;

    if (pilots.length) {
      var best = cheapest(pilots);
      decision = {
        code: 'pilot_candidate', title: 'Pilot candidate: ' + best.label,
        detail: best.label + ' has the lowest first year cost (' + money(best.firstYear) + ') among the routes that meet the threshold, fit the budget and pass the evidence gate. This makes it a candidate for a bounded pilot. It does not approve production deployment.',
        gaps: [], routeId: best.id
      };
    } else if (pending.length) {
      var lead = cheapest(pending);
      decision = {
        code: 'evidence_required', title: 'Evidence required',
        detail: (pending.length === 1 ? 'One route meets' : pending.length + ' routes meet') + ' the entered threshold and budget, but none passes the evidence gate. Among them ' + lead.label + ' has the lowest first year cost (' + money(lead.firstYear) + '). A favorable estimate is not a measured result, so the decision stays open until the evidence below exists.',
        gaps: unique([].concat.apply([], pending.map(function (r) { return r.gaps; }))), routeId: lead.id
      };
    } else if (!incomplete.length) {
      decision = {
        code: 'no_route_qualifies', title: 'No route qualifies as entered',
        detail: 'None of the proposed routes meets the quality threshold and the setup budget together. Stop here, or change the route, the threshold or the budget, then run the comparison again. The gap for each route is listed below.',
        gaps: [], routeId: null
      };
    } else {
      decision = {
        code: 'incomplete', title: 'Evidence required',
        detail: 'The comparison is not complete. Enter the missing estimates, then the Workbench can test each route against the threshold, the budget and the gate.',
        gaps: unique([].concat.apply([], incomplete.map(function (r) { return r.gaps; }))), routeId: null
      };
    }
    decision.notes = notes;
    return { baseline: base, gate: gate, routes: routes, decision: decision };
  }

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function para(v) {
    var t = txt(v);
    return t ? esc(t).replace(/\n/g, '<br>') : '<span class="none">Not entered</span>';
  }

  var STATUS_LABEL = {
    pilot_candidate: 'Pilot candidate', evidence_required: 'Evidence required', incomplete: 'Evidence required',
    not_qualified: 'Does not qualify', reference: 'Reference'
  };
  function statusLabel(code) { return STATUS_LABEL[code] || code; }

  function dateStamp(now) { return (now || new Date()).toISOString().slice(0, 10); }


  function signed(n) { return n >= 0 ? 'saves ' + money(n) : 'costs ' + money(-n) + ' more'; }

  // Four questions that stress the case, computed from the entries. They invent nothing.
  function stressTests(s) {
    var r = evaluate(s), base = r.baseline, cards = [];
    var proposed = r.routes.filter(function (x) { return PROPOSED.indexOf(x.id) !== -1; });

    var c1 = { title: 'What if volume is 25% lower?' };
    var withCost = proposed.filter(function (x) { return x.firstYear !== null; });
    if (!base.complete) c1.text = 'Enter the workload first. Then this card shows how far the case against today moves when volume falls.';
    else if (!withCost.length) c1.text = 'Enter the route estimates, then this card shows how the first year result moves when volume falls.';
    else {
      var low = base.monthly * 0.75;
      c1.text = 'At 25% lower volume the current process costs ' + money(low) + ' a month instead of ' + money(base.monthly) + '. First year against it: ' +
        withCost.map(function (x) { return x.label + ' ' + signed(base.yearly - x.firstYear) + ' now, ' + signed(low * 12 - x.firstYear) + ' at lower volume'; }).join('; ') +
        '. Your route estimates are typed in, so re-estimate them at the lower volume before you trust these figures.';
    }
    cards.push(c1);

    var c2 = { title: 'What if the measured quality is lower than the estimate?' };
    var thr = r.gate.threshold;
    var withQ = proposed.filter(function (x) { return x.success !== null; });
    if (thr === null || !withQ.length) c2.text = 'Enter the success estimates and the quality threshold first.';
    else c2.text = withQ.map(function (x) {
      var m = x.success - thr;
      return x.label + (m >= 0 ? ' clears the ' + points(thr) + '% threshold by ' + points(m) + ' points' : ' is ' + points(-m) + ' points under the ' + points(thr) + '% threshold');
    }).join('. ') + '. A measured result lower than the estimate by more than the margin fails the gate. That is why the gate asks for a measured result.';
    cards.push(c2);

    var c3 = { title: 'What if review takes twice as long?' };
    var q = proposed.filter(function (x) { return x.status === 'pilot_candidate' || x.status === 'evidence_required'; })
      .sort(function (a, b) { return a.firstYear - b.firstYear; });
    if (q.length >= 2) {
      var flip = (q[1].firstYear - q[0].firstYear) / HORIZON_MONTHS;
      var share = q[0].monthly > 0 ? ' (' + Math.round(flip / q[0].monthly * 100) + '%)' : '';
      c3.text = q[0].label + ' stays the lowest first year cost until its monthly cost rises by ' + money(Math.round(flip)) + share + '. If review takes twice as long, re-enter the monthly estimate and see whether you cross that line.';
    } else if (q.length === 1) {
      c3.text = 'Only ' + q[0].label + ' meets the threshold and budget, so there is no ranking to protect. The test is whether it holds against the current process when review takes longer.';
    } else c3.text = 'No route meets the threshold and the budget yet, so there is no ranking to test.';
    cards.push(c3);

    var c4 = { title: 'What does the setup estimate leave out?' };
    var withS = proposed.filter(function (x) { return x.setup !== null; });
    if (r.gate.budget === null || !withS.length) c4.text = 'Enter the setup estimates and the budget first.';
    else c4.text = withS.map(function (x) {
      var h = r.gate.budget - x.setup;
      return x.label + (h >= 0 ? ' leaves ' + money(h) + ' of the setup budget' : ' is ' + money(-h) + ' over the setup budget');
    }).join('. ') + '. Check what each estimate leaves out: integration, evaluation, monitoring, and the human time that remains.';
    cards.push(c4);
    return cards;
  }

  function buildRecord(s, now) {
    var r = evaluate(s);
    return {
      schema: SCHEMA, version: VERSION, generated_at: (now || new Date()).toISOString(),
      synthetic_inputs: s.synthetic === true,
      inputs: s,
      derived: {
        horizon_months: HORIZON_MONTHS,
        baseline: r.baseline,
        routes: r.routes,
        gate: r.gate,
        decision: r.decision
      },
      formulas: {
        monthly_labor_baseline: 'tasks per month x minutes per task / 60 x loaded labor cost per hour',
        first_year_cost: 'monthly operating estimate x 12 + one time setup estimate',
        qualifies: 'success estimate >= quality threshold AND setup estimate <= setup budget',
        pilot_candidate: 'qualifies AND success measured on completed evaluation cases AND owners named AND controls in place AND escalation path and stop condition written',
        against_current: 'current first year labor cost - route first year cost'
      },
      limits: 'Entered values are estimates unless marked as measured. The record does not validate vendor claims, review security, certify compliance or authorize deployment.'
    };
  }

  function parseRecord(text) {
    var data;
    try { data = JSON.parse(text); } catch (e) { throw new Error('That file is not valid JSON.'); }
    if (!data || data.schema !== SCHEMA || !data.inputs) throw new Error('That file is not an AI Decision Workbench record.');
    if (data.version !== VERSION) throw new Error('This record uses version ' + data.version + ' and this page reads version ' + VERSION + '.');
    var s = emptyState(), i = data.inputs;
    ['workflow', 'workload', 'mao'].forEach(function (k) {
      Object.keys(s[k]).forEach(function (f) { if (i[k] && i[k][f] !== undefined && i[k][f] !== null) s[k][f] = String(i[k][f]); });
    });
    Object.keys(s.routes).forEach(function (id) {
      var src = i.routes && i.routes[id];
      if (!src) return;
      ['monthly', 'setup', 'success'].forEach(function (f) { if (src[f] !== undefined && src[f] !== null) s.routes[id][f] = String(src[f]); });
      s.routes[id].measured = src.measured === true;
    });
    Object.keys(s.gate).forEach(function (f) {
      if (f === 'controls') return;
      if (i.gate && i.gate[f] !== undefined && i.gate[f] !== null) s.gate[f] = String(i.gate[f]);
    });
    CONTROLS.forEach(function (c) { s.gate.controls[c.id] = !!(i.gate && i.gate.controls && i.gate.controls[c.id] === true); });
    var a = i.atlas || {}, A = s.atlas, k;
    A.pitch = typeof a.pitch === 'string' ? a.pitch : '';
    A.signal = oneOf(a.signal, ENUMS.signal);
    for (k = 0; k < STEP_SLOTS; k++) {
      var st = a.steps && a.steps[k];
      if (!st) continue;
      A.steps[k].name = typeof st.name === 'string' ? st.name : '';
      A.steps[k].kind = oneOf(st.kind, ENUMS.kind);
      A.steps[k].actor = oneOf(st.actor, ENUMS.actor);
    }
    var m = a.market || {};
    ['data', 'latency', 'team', 'pick', 'reason'].forEach(function (f) { A.market[f] = oneOf(m[f], ENUMS[f]); });
    ['data', 'exit', 'pricing'].forEach(function (f) { A.market.diligence[f] = !!(m.diligence && m.diligence[f] === true); });
    SPECIMENS.forEach(function (id) { A.garden[id] = oneOf(a.garden && a.garden[id], ENUMS.response); });
    s.synthetic = data.synthetic_inputs === true;
    return s;
  }

  var BRIEF_CSS = 'body{font:16px/1.55 Georgia,serif;color:#1c1b19;max-width:820px;margin:32px auto;padding:0 20px}h1{font-size:2rem;margin:0 0 4px}h2{font-size:1.2rem;margin:30px 0 6px;border-top:1px solid #d9d4c8;padding-top:16px}table{border-collapse:collapse;width:100%;font:14px/1.4 system-ui,sans-serif}th,td{border-bottom:1px solid #d9d4c8;padding:7px 8px;text-align:left;vertical-align:top}th.n,td.n{text-align:right}.meta{color:#605d56;font:14px system-ui,sans-serif}.none{color:#8a867c;font-style:italic}.box{border:1px solid #1c1b19;padding:12px 16px;margin:14px 0}.syn{background:#fbefd2;border:1px solid #c9a24b;padding:10px 14px;font:14px system-ui,sans-serif;margin:14px 0}ul{padding-left:20px}.small{font:13px/1.45 system-ui,sans-serif;color:#605d56}';

  function buildBrief(s, now, extra) {
    var r = evaluate(s);
    var d = (extra && extra.verdict) || r.decision;
    var h = [];
    h.push('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>AI decision brief</title><style>' + BRIEF_CSS + '</style></head><body>');
    h.push('<h1>AI decision brief</h1>');
    h.push('<p class="meta">Generated ' + esc(dateStamp(now)) + ' with the AI Decision Workbench. Twelve month horizon, US dollars.</p>');
    if (s.synthetic) h.push('<div class="syn">This brief contains synthetic example inputs. Every number and name is fictional. It is not a real decision.</div>');

    h.push('<div class="box"><strong>' + esc(d.title) + '</strong><br>' + esc(d.detail) + '</div>');

    h.push('<h2>The work</h2>');
    h.push('<p><strong>Who and for whom.</strong> ' + para(s.workflow.user) + '</p>');
    h.push('<p><strong>Task.</strong> ' + para(s.workflow.task) + '</p>');
    h.push('<p><strong>How it is done today.</strong> ' + para(s.workflow.process) + '</p>');
    h.push('<p><strong>Business result to improve.</strong> ' + para(s.workflow.outcome) + '</p>');
    h.push('<p><strong>Workload.</strong> ' + esc(s.workload.tasks || 'Not entered') + ' tasks per month, ' + esc(s.workload.minutes || 'Not entered') + ' minutes each, loaded labor cost ' + esc(s.workload.rate ? '$' + s.workload.rate : 'Not entered') + ' per hour.</p>');
    h.push('<p><strong>Current labor baseline.</strong> ' + esc(money(r.baseline.monthly)) + ' per month, ' + esc(money(r.baseline.yearly)) + ' over twelve months.</p>');

    h.push('<h2>Route comparison</h2>');
    h.push('<table><thead><tr><th>Route</th><th class="n">Monthly operating</th><th class="n">Setup</th><th class="n">First year</th><th class="n">Against current</th><th class="n">Success estimate</th><th>Status</th></tr></thead><tbody>');
    r.routes.forEach(function (x) {
      var vs = x.id === 'current' ? 'Reference' : (x.vsCurrent === null ? 'Not entered' : (x.vsCurrent >= 0 ? money(x.vsCurrent) + ' lower' : money(-x.vsCurrent) + ' higher'));
      var succ = x.success === null ? 'Not entered' : points(x.success) + '%' + (x.id === 'current' ? ' entered' : (x.measured ? ' measured' : ' estimated'));
      h.push('<tr><td>' + esc(x.label) + '</td><td class="n">' + esc(money(x.monthly)) + '</td><td class="n">' + esc(money(x.setup)) + '</td><td class="n">' + esc(money(x.firstYear)) + '</td><td class="n">' + esc(vs) + '</td><td class="n">' + esc(succ) + '</td><td>' + esc(statusLabel(x.status)) + '</td></tr>');
    });
    h.push('</tbody></table>');
    h.push('<p class="small">First year cost is the monthly operating estimate times twelve, plus one time setup. A route qualifies only when its success estimate meets the quality threshold of ' + esc(r.gate.threshold === null ? 'Not entered' : points(r.gate.threshold) + '%') + ' and its setup fits the budget of ' + esc(money(r.gate.budget)) + '.</p>');
    r.routes.forEach(function (x) {
      if (x.id === 'current' || !x.gaps.length) return;
      h.push('<p><strong>' + esc(x.label) + ': what is missing</strong></p><ul>' + x.gaps.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul>');
    });

    h.push('<h2>Model, Action, Orchestration</h2>');
    h.push('<p><strong>Model.</strong> ' + para(s.mao.model) + '</p>');
    h.push('<p><strong>Action.</strong> ' + para(s.mao.action) + '</p>');
    h.push('<p><strong>Orchestration.</strong> ' + para(s.mao.orchestration) + '</p>');

    h.push('<h2>Evidence gate</h2>');
    h.push('<p><strong>Evaluation requirement.</strong> ' + para(s.gate.evalRequirement) + '</p>');
    h.push('<ul>');
    h.push('<li>Evaluation: ' + esc(r.gate.evaluation.message) + (r.gate.evaluation.ok ? '' : ' Not met.') + '</li>');
    h.push('<li>Business owner: ' + (txt(s.gate.businessOwner) ? esc(txt(s.gate.businessOwner)) : '<span class="none">Not named</span>') + '</li>');
    h.push('<li>Operating owner: ' + (txt(s.gate.operatingOwner) ? esc(txt(s.gate.operatingOwner)) : '<span class="none">Not named</span>') + '</li>');
    h.push('<li>Escalation path: ' + para(s.gate.escalation) + '</li>');
    h.push('<li>Stop condition: ' + para(s.gate.stopCondition) + '</li>');
    CONTROLS.forEach(function (c) { h.push('<li>' + (s.gate.controls[c.id] === true ? 'In place' : 'Not in place') + ': ' + esc(c.label) + '</li>'); });
    h.push('</ul>');
    h.push('<p class="small">Passing the gate makes a route a pilot candidate. It does not approve production deployment.</p>');

    if (d.gaps && d.gaps.length) {
      h.push('<h2>Next evidence to collect</h2><ul>' + d.gaps.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul>');
    }
    if (extra && extra.html) h.push(extra.html);
    h.push('<h2>Scope and limits</h2><p class="small">Every figure above is an entry made by the person using the Workbench. It is an estimate unless marked as measured. The tool does not invent vendor prices, verify performance claims, conduct a security review, certify compliance, test source code or authorize deployment. Review privacy, security, legal and operational requirements with the owners responsible for them.</p>');
    h.push('</body></html>');
    return h.join('\n');
  }

  return {
    ROUTES: ROUTES, PROPOSED: PROPOSED, CONTROLS: CONTROLS, ENUMS: ENUMS, STEP_SLOTS: STEP_SLOTS, SPECIMENS: SPECIMENS, HORIZON_MONTHS: HORIZON_MONTHS, para: para, txt: txt, points: points, SCHEMA: SCHEMA, VERSION: VERSION,
    emptyState: emptyState, exampleState: exampleState, num: num, pct: pct, money: money,
    baseline: baseline, evaluate: evaluate, stressTests: stressTests, esc: esc, buildBrief: buildBrief, buildRecord: buildRecord,
    parseRecord: parseRecord, statusLabel: statusLabel, dateStamp: dateStamp
  };
})();
