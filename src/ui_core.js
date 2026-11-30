(function () {
  'use strict';
  var h = WB.esc;
  var $ = function (id) { return document.getElementById(id); };
  var state = WB.emptyState();
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ROOMS = ATLAS.ROOMS;
  function roomById(id) { return ROOMS.filter(function (r) { return r.id === id; })[0]; }

  var ui = {
    view: 'title', room: 'signal', player: WORLD.newPlayer(110), cam: 0, keys: {}, jumpHeld: false, near: null, nearNote: null,
    found: {}, visited: {}, seen: {}, sig: {}, stirred: {}, sound: false, particles: [], t: 0, lastFrame: 0, dlg: null, toastTimer: null, noteMsg: null
  };

  function getPath(obj, path) { return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, obj); }
  function setPath(obj, path, val) {
    var keys = path.split('.'), last = keys.pop();
    keys.reduce(function (o, k) { return o[k]; }, obj)[last] = val;
  }

  /* ---------- sound (off until the player turns it on) ---------- */
  var actx = null;
  function blip(freq, dur, type, vol, delay) {
    if (!ui.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + (delay || 0);
      o.type = type || 'triangle'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.07, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) { /* sound is optional */ }
  }
  var SFX = {
    open: function () { blip(520, 0.09); blip(780, 0.1, 'triangle', 0.06, 0.07); },
    good: function () { blip(660, 0.1); blip(880, 0.1, 'triangle', 0.07, 0.09); blip(1175, 0.16, 'triangle', 0.07, 0.18); },
    warn: function () { blip(330, 0.14, 'square', 0.04); blip(294, 0.2, 'square', 0.04, 0.12); },
    bad: function () { blip(180, 0.26, 'sawtooth', 0.05); },
    note: function () { blip(988, 0.08); blip(1319, 0.14, 'triangle', 0.06, 0.08); },
    jump: function () { blip(420, 0.12, 'sine', 0.05); },
    gate: function () { [523, 659, 784, 1047].forEach(function (f, i) { blip(f, 0.22, 'triangle', 0.08, i * 0.13); }); }
  };

  /* ---------- derived world ---------- */
  var cache = null;
  function world() {
    if (!cache) cache = { r: WB.evaluate(state), rip: ATLAS.ripples(state), v: ATLAS.verdict(state), prog: ATLAS.progress(state), gate: ATLAS.gateSockets(state) };
    return cache;
  }
  function tone(list) {
    if (list.some(function (x) { return x.tone === 'bad'; })) return 'bad';
    if (list.some(function (x) { return x.tone === 'warn'; })) return 'warn';
    if (list.some(function (x) { return x.tone === 'good'; })) return 'good';
    return list.length ? 'info' : '';
  }
  function stationRipples(id) { return world().rip.filter(function (x) { return x.stations.indexOf(id) !== -1; }); }
  function roomRipples(room) { return world().rip.filter(function (x) { return x.room === room; }); }

  function fieldFilled(f) {
    if (f.t === 'check') return true;
    if (f.t === 'steprow') return !!getPath(state, 'atlas.steps.' + f.i + '.name').trim() || f.i >= 2;
    if (f.t === 'stepactor') { var st = state.atlas.steps[f.i]; return !st.name.trim() || !!st.actor; }
    var v = getPath(state, f.p);
    return typeof v === 'string' ? v.trim() !== '' : !!v;
  }
  function stationDone(st) {
    if (!st.fields) return !!ui.visited[st.id];
    return !!ui.visited[st.id] && st.fields.every(fieldFilled);
  }
  function stationTone(st) {
    var rp = stationRipples(st.id);
    return tone(rp);
  }

  /* ---------- field rendering (dialog and plain view share it) ---------- */
  var uid = 0;
  function optionList(opts, sel) {
    return opts.map(function (o) { return '<option value="' + h(o.v) + '"' + (sel === o.v ? ' selected' : '') + '>' + h(o.l) + '</option>'; }).join('');
  }
  function fieldHTML(f, pre) {
    var id = pre + (++uid), v;
    if (f.t === 'text') { v = getPath(state, f.p); return '<div class="field"><label for="' + id + '">' + h(f.l) + (f.h ? '<span class="help">' + h(f.h) + '</span>' : '') + '</label><input type="text" id="' + id + '" data-bind="' + f.p + '" value="' + h(v) + '" autocomplete="off"></div>'; }
    if (f.t === 'area') { v = getPath(state, f.p); return '<div class="field"><label for="' + id + '">' + h(f.l) + (f.h ? '<span class="help">' + h(f.h) + '</span>' : '') + '</label><textarea id="' + id + '" data-bind="' + f.p + '">' + h(v) + '</textarea></div>'; }
    if (f.t === 'num') { v = getPath(state, f.p); return '<div class="field"><label for="' + id + '">' + h(f.l) + (f.h ? '<span class="help">' + h(f.h) + '</span>' : '') + '</label><input type="number" id="' + id + '" data-bind="' + f.p + '" value="' + h(v) + '" min="0"' + (f.max ? ' max="' + f.max + '"' : '') + ' step="any" inputmode="decimal"></div>'; }
    if (f.t === 'check') { return '<label class="check"><input type="checkbox" data-bind-check="' + f.p + '"' + (getPath(state, f.p) === true ? ' checked' : '') + '><span>' + h(f.l) + '</span></label>'; }
    if (f.t === 'pick') {
      v = getPath(state, f.p);
      return '<fieldset class="pick"><legend>' + h(f.l) + '</legend><div class="pickgrid">' + f.o.map(function (o, k) {
        var rid = id + '-' + k;
        return '<label class="pickcard" for="' + rid + '"><input type="radio" id="' + rid + '" name="' + id + '" data-bind-radio="' + f.p + '" value="' + h(o.v) + '"' + (v === o.v ? ' checked' : '') + '><span class="pt">' + h(o.l) + '</span>' + (o.d ? '<span class="pd">' + h(o.d) + '</span>' : '') + '</label>';
      }).join('') + '</div></fieldset>';
    }
    if (f.t === 'steprow') {
      var s1 = state.atlas.steps[f.i];
      return '<div class="steprow"><span class="stepno">Step ' + (f.i + 1) + '</span><input type="text" id="' + id + '" aria-label="Step ' + (f.i + 1) + ' name" data-bind="atlas.steps.' + f.i + '.name" value="' + h(s1.name) + '" placeholder="' + (f.i < 2 ? 'Name the step' : 'Optional') + '" autocomplete="off">' +
        '<select aria-label="Step ' + (f.i + 1) + ' type" data-bind="atlas.steps.' + f.i + '.kind"><option value="">What kind of step</option>' + optionList(WORLD.KIND_OPTS, s1.kind) + '</select></div>';
    }
    if (f.t === 'stepactor') {
      var s2 = state.atlas.steps[f.i], nm = s2.name.trim();
      var kl = WORLD.KIND_OPTS.filter(function (o) { return o.v === s2.kind; })[0];
      return '<div class="steprow"><span class="stepno">Step ' + (f.i + 1) + '</span><span class="stepname' + (nm ? '' : ' none') + '">' + (nm ? h(nm) + (kl ? ' <em>(' + h(kl.l.toLowerCase()) + ')</em>' : '') : 'Empty. Name it at the Belt.') + '</span>' +
        '<select aria-label="Who acts at step ' + (f.i + 1) + '" data-bind="atlas.steps.' + f.i + '.actor"' + (nm ? '' : ' disabled') + '><option value="">Who acts</option>' + optionList(WORLD.ACTOR_OPTS, s2.actor) + '</select></div>';
    }
    return '';
  }

  function rippleListHTML(list, empty) {
    if (!list.length) return '<li class="rip none">' + h(empty || 'Nothing yet. Make a choice and see what the world does.') + '</li>';
    return list.map(function (x) {
      return '<li class="rip t-' + x.tone + '"><span class="rmark" aria-hidden="true">' + ({ good: '+', warn: '!', bad: 'x', info: 'i' }[x.tone]) + '</span><span class="sr">' + ({ good: 'Good: ', warn: 'Caution: ', bad: 'Problem: ', info: 'Note: ' }[x.tone]) + '</span><strong>' + h(x.title) + '</strong><span class="rtext">' + h(x.text) + '</span></li>';
    }).join('');
  }

  /* ---------- result renderers (shared) ---------- */
  function verdictHTML(v) {
    var out = '<div class="decision d-' + v.code + '"><h3>' + h(v.title) + '</h3><p>' + h(v.detail) + '</p>';
    if (v.gaps && v.gaps.length) out += '<p><strong>What is missing</strong></p><ul class="gaps">' + v.gaps.map(function (g) { return '<li>' + h(g) + '</li>'; }).join('') + '</ul>';
    return out + '</div>';
  }
  function chip(code) { return '<span class="chip s-' + code + '">' + h(WB.statusLabel(code)) + '</span>'; }
  function routeTableHTML(r) {
    var rows = r.routes.map(function (x) {
      var vs = x.id === 'current' ? 'Reference' : (x.vsCurrent === null ? 'Not entered' : (x.vsCurrent >= 0 ? WB.money(x.vsCurrent) + ' lower' : WB.money(-x.vsCurrent) + ' higher'));
      var succ = x.success === null ? 'Not entered' : (Math.round(x.success * 10) / 10) + '%' + (x.id === 'current' ? ' entered' : (x.measured ? ' measured' : ' estimated'));
      return '<tr><th scope="row" class="rowh">' + h(x.label) + '</th><td class="num">' + h(WB.money(x.monthly)) + '</td><td class="num">' + h(WB.money(x.setup)) + '</td><td class="num">' + h(WB.money(x.firstYear)) + '</td><td class="num">' + h(vs) + '</td><td class="num">' + h(succ) + '</td><td>' + chip(x.status) + '</td></tr>';
    }).join('');
    return '<div class="tablewrap"><table><caption class="sr">Route comparison over twelve months</caption><thead><tr><th scope="col">Route</th><th scope="col" class="num">Monthly operating</th><th scope="col" class="num">Setup</th><th scope="col" class="num">First year</th><th scope="col" class="num">Against current, first year</th><th scope="col" class="num">Success</th><th scope="col">Status</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function socketsHTML(g) {
    return '<ul class="gate">' + g.sockets.map(function (x) {
      return '<li class="' + (x.ok ? 'ok' : 'no') + '"><span class="mark" aria-hidden="true">' + (x.ok ? '✓' : '✗') + '</span><span class="sr">' + (x.ok ? 'Met: ' : 'Not met: ') + '</span><strong>' + h(x.label) + '</strong>' + (x.ok ? '' : '<span class="rtext">' + h(x.missing) + '</span>') + '</li>';
    }).join('') + '</ul>';
  }
  function registerHTML() {
    var rows = ATLAS.risks(state).map(function (x) {
      return '<tr><td><strong>' + h(x.name) + '</strong><br><span class="muted small">' + h(x.risk) + '</span></td><td><span class="chip sev-' + x.severity + '">' + h(x.severity) + '</span></td><td>' + h(x.status) + '</td><td>' + h(x.next) + '</td><td>' + h(x.owner) + '</td></tr>';
    }).join('');
    return '<div class="tablewrap"><table><caption class="sr">Risk register</caption><thead><tr><th scope="col">Risk</th><th scope="col">Severity</th><th scope="col">Status</th><th scope="col">Next step</th><th scope="col">Owner</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function prototypeHTML() {
    return ATLAS.prototype(state).map(function (s) { return '<h3>' + h(s.h) + '</h3><ul class="plain">' + s.items.map(function (i) { return '<li>' + h(i) + '</li>'; }).join('') + '</ul>'; }).join('');
  }
  function thirtyHTML() {
    return ATLAS.thirty(state).map(function (w) {
      return '<div class="week"><div class="wk">Week ' + w.w + '</div><div><h3>' + h(w.title) + '</h3><ul class="plain">' + w.items.map(function (i) { return '<li>' + h(i) + '</li>'; }).join('') + '</ul><p class="decide"><strong>Decision point.</strong> ' + h(w.decide) + '</p></div></div>';
    }).join('');
  }
  function stressHTML() {
    return '<div class="stress">' + ATLAS.stressTests(state).map(function (c) { return '<div class="card"><h3>' + h(c.title) + '</h3><p>' + h(c.text) + '</p></div>'; }).join('') + '</div>';
  }
  /* Stripe Payment Links, one per written offer. Plain outbound anchors, no scripts, no network calls.
     Leave a value empty and that offer falls back to email. */
  var PAY = {{PAY_LINKS}};
  var MAIL = {{MAIL_LINK}};
  function buyLink(key, label) {
    var url = PAY[key];
    if (/^https:\/\/buy\.stripe\.com\/[A-Za-z0-9_]+$/.test(url)) {
      return '<a class="btn primary" href="' + url + '" target="_blank" rel="noopener noreferrer">' + h(label) + '</a>';
    }
    return '<a class="btn" href="' + MAIL + '">Ask about this</a>';
  }
  function payOpen() { return Object.keys(PAY).some(function (k) { return /^https:\/\/buy\.stripe\.com\//.test(PAY[k]); }); }
  var OFFERS_MODE = {{OFFERS_MODE}};
  /* Leland page: booking and payment stay on Leland. No prices, no Stripe, no email. */
  var LELAND_BOOK = {{LELAND_BOOK}};
  function lelandOffersHTML() {
    return '<div class="offers"><h3>Take it to a real review</h3><p>The Atlas organizes the decision. If you want your actual system, assumptions and evidence reviewed, book a session with Andrew on Leland. Booking and payment happen there, and nothing you entered in the Atlas is sent with it.</p>' +
      '<div class="buy"><a class="btn primary" href="' + LELAND_BOOK + '" target="_blank" rel="noopener noreferrer">Book on Leland</a></div>' +
      '<p class="small muted">See what a readout looks like first: <a href="https://github.com/AndMaverick/ai-decision-workbench/blob/main/examples/architecture-readout-sample.md" target="_blank" rel="noopener noreferrer">a sample readout on the synthetic example</a>.</p></div>';
  }
  function offersHTML() {
    if (OFFERS_MODE === 'leland') return lelandOffersHTML();
    function row(key, title, price, text) {
      return '<li><strong>' + h(title) + ', ' + h(price) + ':</strong> ' + h(text) + '<div class="buy">' + buyLink(key, 'Buy for ' + price) + '</div></li>';
    }
    return '<div class="offers"><h3>Commission an expert readout</h3><p>The Atlas organizes the decision. Andrew can review the specific system, assumptions and evidence with your team. Each offer has a fixed price and a defined scope.' + (payOpen() ? ' You can pay for any of them here.' : '') + '</p><ul>' +
      row('readout', 'AI Architecture Readout', '$500', 'one workflow, a concise Model, Action, Orchestration readout, and the next design gate.') +
      row('brief', 'Build or Buy Decision Brief', '$1,000', 'a written comparison of the options, their assumptions, and a bounded pilot recommendation.') +
      row('gate', 'AI Evaluation and Release Gate', '$2,000', 'review of one workflow, an evaluation plan, failure cases, ownership, and release criteria.') +
      row('counsel', 'Monthly AI Operating Counsel', '$3,500', 'eight hours over 30 days for linked product, architecture, evaluation, governance and economics decisions.') +
      '</ul><p class="small muted">See what the $500 readout looks like first: <a href="https://github.com/AndMaverick/ai-decision-workbench/blob/main/examples/architecture-readout-sample.md" target="_blank" rel="noopener noreferrer">a sample readout on the synthetic example</a>.</p><p class="small muted">Async review, preparation, written work, and any live session are included within the purchased time. Monthly counsel is a one time purchase; clients rebook when they want another month. ' + (payOpen() ? 'Payment is handled by Stripe on its own page, and nothing you entered in the Atlas is sent with it.' : '') + ' Questions first? <a href="' + MAIL + '">andrew@andmaverick.com</a></p>' + {{MAO_NOTE}} + '</div>';
  }
  function downloadButtons() {
    return '<div class="btns noprint"><button type="button" class="primary" data-action="dl-brief">Download the decision brief</button><button type="button" data-action="dl-register">Download the risk register (CSV)</button><button type="button" data-action="dl-plan">Download the plan (Markdown)</button><button type="button" data-action="dl-record">Download the record (JSON)</button></div>';
  }

  /* ---------- downloads ---------- */
  function download(name, mime, text) {
    var blob = new Blob([text], { type: mime }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  }
  var ACTIONS = {
    'dl-brief': function () { download('decision-brief-' + WB.dateStamp() + '.html', 'text/html', ATLAS.brief(state)); },
    'dl-register': function () { download('risk-register-' + WB.dateStamp() + '.csv', 'text/csv', ATLAS.riskCSV(state)); },
    'dl-plan': function () { download('prototype-plan-' + WB.dateStamp() + '.md', 'text/markdown', ATLAS.planMarkdown(state)); },
    'dl-record': function () { download('decision-record-' + WB.dateStamp() + '.json', 'application/json', JSON.stringify(ATLAS.record(state), null, 2)); },
    'import': function () { $('file-import').click(); },
    'print': function () { window.print(); }
  };
