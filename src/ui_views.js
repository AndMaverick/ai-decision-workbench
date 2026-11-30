
  /* ---------- toasts ---------- */
  var pending = [], flushTimer = null;
  function toast(msg, kind, strong) {
    var host = $('toasts');
    var el = document.createElement('div');
    el.className = 'toast t-' + (kind || 'info');
    el.innerHTML = (strong ? '<strong>' + h(strong) + '</strong> ' : '') + h(msg);
    host.appendChild(el);
    while (host.children.length > 3) host.removeChild(host.firstChild);
    setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 400); }, 6500);
  }
  function flushToasts() {
    flushTimer = null;
    if (!pending.length) return;
    var list = pending.slice(0, 2), rest = pending.length - list.length; pending = [];
    list.forEach(function (x) {
      var rm = roomById(x.room);
      if (x.room !== ui.room || ui.view !== 'room') toast(x.title + '.', x.tone, 'Something stirred in ' + rm.name + ':');
      else toast(x.text.split('. ')[0].replace(/\.$/, '') + '.', x.tone, x.title + '.');
    });
    if (rest > 0) toast(rest + ' more consequence' + (rest > 1 ? 's' : '') + ' found. The room lists them.', 'info');
    var worst = tone(list);
    (SFX[worst] || SFX.good)();
  }

  /* ---------- keeping the world current ---------- */
  function sigOf(list) { return list.map(function (x) { return x.id + x.tone + (x.block ? '!' : ''); }).join('|'); }
  function afterChange(quiet) {
    cache = null;
    var w = world();
    w.rip.forEach(function (x) {
      var key = x.id + '|' + x.tone;
      if (!ui.seen[key]) {
        ui.seen[key] = 1;
        if (!quiet && x.tone !== 'info' && !(x.tone === 'warn' && /has not been met|has no grade|belt is nearly|baseline is blank|No route chosen|No one to call|no way back/.test(x.title))) pending.push(x);
      }
    });
    ROOMS.forEach(function (rm) {
      var s = sigOf(roomRipples(rm.id));
      if (ui.sig[rm.id] !== undefined && ui.sig[rm.id] !== s && !quiet && !(rm.id === ui.room && (ui.view === 'room' || ui.dlg))) ui.stirred[rm.id] = true;
      ui.sig[rm.id] = s;
    });
    if (!quiet && pending.length && !flushTimer) flushTimer = setTimeout(flushToasts, 650);
    if (quiet) pending = [];
    updateHUD();
    refreshOpen();
  }

  function attention(room) { return roomRipples(room).filter(function (x) { return x.tone === 'bad'; }).length; }

  function updateHUD() {
    var w = world(), nav = $('lanterns');
    nav.innerHTML = ROOMS.map(function (rm) {
      var p = w.prog[rm.id], lit = p.done === p.total, att = attention(rm.id);
      return '<button type="button" class="lantern' + (lit ? ' lit' : (p.done ? ' part' : '')) + (ui.stirred[rm.id] ? ' stirred' : '') + '" data-room="' + rm.id + '"' + (ui.view === 'room' && ui.room === rm.id ? ' aria-current="true"' : '') +
        ' aria-label="' + h(rm.name) + ': ' + p.done + ' of ' + p.total + ' lit' + (att ? ', ' + att + ' need attention' : '') + (ui.stirred[rm.id] ? ', something changed here' : '') + '">' +
        '<span class="lamp" aria-hidden="true"></span><span class="lname">' + h(rm.no + '. ' + rm.short) + '</span></button>';
    }).join('');
    $('notes-count').textContent = Object.keys(ui.found).length + ' of 12';
    $('syn-chip').hidden = !state.synthetic;
    $('btn-sound').setAttribute('aria-pressed', ui.sound ? 'true' : 'false');
    $('btn-sound').textContent = ui.sound ? 'Sound on' : 'Sound off';
    if (ui.view === 'map') renderMap();
    if (ui.view === 'room') renderRoomPanels();
  }

  function refreshOpen() {
    if (ui.dlg && ui.dlg.station) {
      var st = ui.dlg.station, el = $('dlg-rip');
      if (el) {
        var list = st.view === 'door' ? roomRipples('gate') : (st.view === 'vane' ? roomRipples('garden') : stationRipples(st.id));
        el.innerHTML = rippleListHTML(list);
      }
    }
    if (ui.view === 'plain') updatePlainLive();
  }

  /* ---------- views ---------- */
  function show(view) {
    ui.view = view;
    ['title', 'map', 'room', 'plain'].forEach(function (v) { $('v-' + v).hidden = v !== view; });
    $('hud-nav').hidden = view === 'title';
    document.body.setAttribute('data-view', view);
    if (view === 'map') renderMap();
    if (view === 'plain') renderPlain();
    if (view === 'room') { resizeCanvas(); renderRoomPanels(); }
    updateHUD();
    window.scrollTo(0, 0);
    ui.lastFrame = 0;
  }

  var MAP_POS = { signal: [15, 70], floor: [30, 30], market: [48, 72], garden: [64, 28], gate: [80, 68], control: [85, 20] };
  function buildMap() {
    var pts = ROOMS.map(function (rm) { return MAP_POS[rm.id][0] + ',' + (MAP_POS[rm.id][1] * 0.56); }).join(' ');
    var svg = '<svg class="mapsvg" viewBox="0 0 100 56" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="dots" width="2" height="2" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".18" fill="currentColor" opacity=".25"/></pattern></defs>' +
      '<rect width="100" height="56" fill="url(#dots)"/>' +
      '<ellipse cx="14" cy="38" rx="13" ry="9" class="land l1"/><ellipse cx="31" cy="18" rx="12" ry="8" class="land l2"/><ellipse cx="50" cy="39" rx="13" ry="9" class="land l3"/><ellipse cx="66" cy="17" rx="13" ry="9" class="land l4"/><ellipse cx="82" cy="37" rx="12" ry="9" class="land l5"/><ellipse cx="93" cy="14" rx="9" ry="7" class="land l6"/>' +
      '<polyline points="' + pts + '" class="trail"/></svg>';
    var nodes = ROOMS.map(function (rm) {
      return '<button type="button" class="node" data-room="' + rm.id + '" style="left:' + MAP_POS[rm.id][0] + '%;top:' + MAP_POS[rm.id][1] + '%"><span class="nno">' + rm.no + '</span><span class="nname">' + h(rm.name) + '</span><span class="nsub" data-sub="' + rm.id + '"></span></button>';
    }).join('');
    $('mapbox').innerHTML = svg + nodes + '<div id="avatar" class="avatar" aria-hidden="true"></div>';
  }
  function renderMap() {
    var w = world();
    ROOMS.forEach(function (rm) {
      var node = document.querySelector('.node[data-room="' + rm.id + '"]');
      if (!node) return;
      var p = w.prog[rm.id], att = attention(rm.id);
      node.className = 'node' + (p.done === p.total ? ' lit' : (p.done ? ' part' : '')) + (ui.stirred[rm.id] ? ' stirred' : '') + (att ? ' warn' : '');
      var sub = node.querySelector('.nsub');
      sub.textContent = p.done + ' of ' + p.total + ' lit' + (att ? ', ' + att + ' need attention' : '') + (ui.stirred[rm.id] ? ', something changed' : '');
    });
    var av = $('avatar');
    if (av) { av.style.left = MAP_POS[ui.room][0] + '%'; av.style.top = (MAP_POS[ui.room][1] - 9) + '%'; }
    var v = w.v;
    $('map-verdict').className = 'decision d-' + v.code;
    $('map-verdict').innerHTML = '<h3>' + h(v.title) + '</h3><p>' + h(v.code === 'incomplete' ? 'The Atlas is still mostly dark. Walk the rooms in any order. Your choices change what the later rooms show.' : v.detail) + '</p>';
  }

  function renderRoomPanels() {
    var rm = roomById(ui.room), p = world().prog[ui.room];
    $('room-name').textContent = rm.no + '. ' + rm.name;
    $('room-goal').textContent = WORLD.INTROS[ui.room];
    var sl = WORLD.stationsIn(ui.room).map(function (st) {
      var tn = stationTone(st), done = stationDone(st);
      var status = done ? 'Done' : (ui.visited[st.id] ? 'Started' : 'Not visited');
      if (tn === 'bad') status += ', problem found'; else if (tn === 'warn') status += ', caution';
      return '<li><button type="button" class="stbtn" data-station="' + st.id + '"><span class="dot ' + (tn || (done ? 'good' : '')) + '" aria-hidden="true"></span><span><strong>' + h(st.name) + '</strong><span class="small muted"> ' + h(status) + '</span></span></button></li>';
    }).join('');
    $('station-list').innerHTML = sl;
    $('room-ripples').innerHTML = rippleListHTML(roomRipples(ui.room), 'Nothing yet. Open a station and make a choice.');
    $('room-lit').textContent = p.done + ' of ' + p.total + ' lit';
    var nfound = WORLD.ROOM_GEO[ui.room].notes.filter(function (n) { return ui.found[n.id]; }).length;
    $('room-notes').textContent = nfound + ' of 2 field notes found here';
    $('cv').setAttribute('aria-label', rm.name + '. A side view of the room. Use the list of stations beside it to reach every part without walking.');
  }

  function enterRoom(id) {
    ui.room = id; ui.noteMsg = null; ui.player = WORLD.newPlayer(110); ui.cam = 0; ui.stirred[id] = false; ui.particles = [];
    show('room');
    if (!ui.greeted) { ui.greeted = true; toast('Walk up to anything and press E. Every choice changes what the other rooms show.', 'info', 'Plumb:'); }
    $('cv').focus({ preventScroll: true });
    SFX.open();
  }

  /* ---------- dialogs ---------- */
  function viewHTML(st) {
    var w = world(), v = w.v, r = w.r;
    var dark = ROOMS.filter(function (rm) { return rm.id !== 'control' && w.prog[rm.id].done !== w.prog[rm.id].total; });
    var warn = dark.length ? '<div class="banner">These outputs are only as complete as the rooms behind them. Not yet lit: ' + h(dark.map(function (rm) { return rm.name; }).join(', ')) + '.</div>' : '';
    if (st.view === 'door') return verdictHTML(v) + '<h3>The sockets</h3>' + socketsHTML(w.gate) + '<h3>The routes</h3>' + routeTableHTML(r) + '<p class="small muted">Passing the gate makes a route a pilot candidate. It does not approve production deployment.</p>';
    if (st.view === 'vane') return stressHTML();
    if (st.view === 'brief') return warn + verdictHTML(v) + '<h3>The routes</h3>' + routeTableHTML(r) + '<p class="small muted">The full brief adds the signal, the workflow map, the market choice, the risk register, the prototype plan and the 30 day sequence. Every figure is an entry you made. It is an estimate unless marked as measured.</p>' + downloadButtons();
    if (st.view === 'register') return warn + registerHTML() + '<div class="btns noprint"><button type="button" class="primary" data-action="dl-register">Download the risk register (CSV)</button></div>';
    if (st.view === 'prototype') return warn + prototypeHTML() + '<div class="btns noprint"><button type="button" class="primary" data-action="dl-plan">Download the plan (Markdown)</button></div>';
    if (st.view === 'thirty') return warn + thirtyHTML() + '<div class="btns noprint"><button type="button" class="primary" data-action="dl-plan">Download the plan (Markdown)</button></div>';
    if (st.view === 'record') {
      var notes = Object.keys(WORLD.NOTES).filter(function (k) { return ui.found[k]; });
      return '<p>Everything you entered stays in this page. Nothing is sent anywhere. Save the record to keep your run, or bring a saved one back.</p>' + downloadButtons() +
        '<div class="btns noprint"><button type="button" data-action="import">Import a saved record</button><button type="button" data-action="print">Print this page</button></div>' +
        '<h3>Field notes you found (' + notes.length + ' of 12)</h3>' + (notes.length ? '<ul class="plain">' + notes.map(function (k) { return '<li>' + h(WORLD.NOTES[k]) + '</li>'; }).join('') + '</ul>' : '<p class="muted">None yet. They are hidden on the ledges in every room.</p>') +
        offersHTML() + '<p class="limits">This tool helps teams organize a decision. It does not conduct a security review, certify compliance, test source code, validate vendor claims, or authorize deployment. Review privacy, security, legal and operational requirements with the owners responsible for them.</p>';
    }
    return '';
  }

  function openDialog(html, station) {
    var d = $('dlg');
    d.innerHTML = html;
    ui.dlg = { station: station || null };
    if (!d.open) d.showModal();
    var first = d.querySelector('input:not([type=radio]),textarea,select,button.primary,[data-action]');
    var f = d.querySelector('.dlg-body input:not([type=radio]):not([type=checkbox]),.dlg-body textarea,.dlg-body input[type=radio]:checked,.dlg-body input[type=radio],.dlg-body select,.dlg-body input[type=checkbox]');
    (f || d.querySelector('.closebtn')).focus({ preventScroll: true });
    d.scrollTop = 0;
    refreshOpen();
  }
  function openStation(id) {
    var st = WORLD.stationById(id), rm = roomById(st.room);
    ui.visited[id] = true;
    var body = st.view ? viewHTML(st) : st.fields.map(function (f) { return fieldHTML(f, 'd'); }).join('');
    var showNotes = !(st.view && ['brief', 'register', 'prototype', 'thirty', 'record'].indexOf(st.view) !== -1);
    var extra = '';
    if (st.route) extra = '<div id="route-live"></div>';
    openDialog('<div class="dlg-in"><div class="dlg-head"><div><div class="eyebrow">' + h(rm.name) + '</div><h2 id="dlg-title">' + h(st.name) + '</h2></div><button type="button" class="closebtn" data-action="close">Close</button></div>' +
      '<p class="say"><span class="who">Plumb</span> ' + h(st.say) + '</p><div class="dlg-body">' + body + extra + '</div>' +
      (showNotes ? '<section class="notes" aria-labelledby="dn"><h3 id="dn">The world responds</h3><ul class="riplist" id="dlg-rip" aria-live="polite"></ul></section>' : '') + '</div>', st);
    $('dlg').setAttribute('aria-labelledby', 'dlg-title');
    SFX.open();
    afterChange(true);
    if (ui.view === 'room') renderRoomPanels();
  }
  function closeDialog() { var d = $('dlg'); if (d.open) d.close(); }
  $('dlg').addEventListener('close', function () {
    ui.dlg = null;
    if (pending.length) { clearTimeout(flushTimer); flushTimer = null; flushToasts(); }
    updateHUD();
    if (ui.view === 'room') $('cv').focus({ preventScroll: true });
  });

  function openMenu() {
    openDialog('<div class="dlg-in"><div class="dlg-head"><div><div class="eyebrow">Decision Atlas</div><h2 id="dlg-title">Menu</h2></div><button type="button" class="closebtn" data-action="close">Close</button></div>' +
      '<div class="dlg-body"><div class="btns"><button type="button" class="primary" data-action="example">Load the synthetic example</button><button type="button" data-action="clear">Clear everything</button><button type="button" data-action="import">Import a saved record</button><button type="button" data-action="dl-record">Download the record (JSON)</button></div>' +
      '<div class="btns"><button type="button" data-action="sound">' + (ui.sound ? 'Turn sound off' : 'Turn sound on') + '</button><button type="button" data-action="plain">' + (ui.view === 'plain' ? 'Back to the world' : 'Use the plain view') + '</button><button type="button" data-action="title">Title screen</button></div>' +
      '<p class="small muted">Nothing is saved between visits. Download the record to keep your run. Walk with the arrow keys or A and D, jump with Space, use what is near with E or Enter. Every station is also in a list under the room.</p></div></div>', null);
    $('dlg').setAttribute('aria-labelledby', 'dlg-title');
  }

  /* ---------- plain view ---------- */
  function renderPlain() {
    uid = 0;
    var out = '<div class="wrap"><div class="eyebrow">Decision Atlas, plain view</div><h1>The same decision, as a form.</h1><p class="lede">Every room and every consequence from the world, in reading order. Nothing here differs from the world except how you move through it.</p>' +
      '<div class="btns noprint"><button type="button" class="primary" data-action="world">Back to the world</button><button type="button" data-action="example">Load the synthetic example</button><button type="button" data-action="clear">Clear everything</button><button type="button" data-action="import">Import a saved record</button></div>';
    ROOMS.filter(function (rm) { return rm.id !== 'control'; }).forEach(function (rm) {
      out += '<section class="step" aria-labelledby="ph-' + rm.id + '"><div class="step-no">Room ' + rm.no + '</div><h2 id="ph-' + rm.id + '">' + h(rm.name) + '</h2><p class="hint">' + h(WORLD.INTROS[rm.id]) + '</p>';
      WORLD.stationsIn(rm.id).forEach(function (st) {
        if (!st.fields) return;
        out += '<div class="card pcard"><h3>' + h(st.name) + '</h3><p class="hint">' + h(st.say) + '</p>' + st.fields.map(function (f) { return fieldHTML(f, 'p'); }).join('') + '</div>';
      });
      out += '<h3 style="margin-top:14px">What the world noticed</h3><ul class="riplist" data-live-room="' + rm.id + '"></ul></section>';
    });
    out += '<section id="plain-results" class="step"><div class="step-no">Room 6</div><h2>The Control Room</h2><div id="plain-live"></div></section>' + offersHTML() + '</div>';
    $('v-plain').innerHTML = out;
    updatePlainLive();
  }
  function updatePlainLive() {
    var w = world();
    document.querySelectorAll('[data-live-room]').forEach(function (el) { el.innerHTML = rippleListHTML(roomRipples(el.getAttribute('data-live-room'))); });
    var el = $('plain-live');
    if (!el) return;
    el.innerHTML = verdictHTML(w.v) + routeTableHTML(w.r) + '<h3 style="margin-top:22px">The Launch Gate</h3>' + socketsHTML(w.gate) + '<h3 style="margin-top:22px">Stress tests</h3>' + stressHTML() +
      '<h3 style="margin-top:22px">Risk register</h3>' + registerHTML() + '<h2 style="margin-top:30px">Prototype plan</h2>' + prototypeHTML() + '<h2 style="margin-top:30px">30 day sequence</h2>' + thirtyHTML() + downloadButtons() +
      '<p class="small muted" style="margin-top:14px">Passing the gate makes a route a pilot candidate. It does not approve production deployment.</p>';
  }

  /* ---------- state loading ---------- */
  function loadState(s, room, quiet) {
    $('toasts').innerHTML = ''; state = s; ui.seen = {}; ui.sig = {}; ui.stirred = {}; pending = []; ui.visited = {};
    if (s.synthetic) WORLD.STATIONS.forEach(function (st) { ui.visited[st.id] = true; });
    cache = null;
    afterChange(true);
    $('import-error').hidden = true;
    if (room) { if (room === 'map') show('map'); else enterRoom(room); }
    else if (ui.view === 'plain') renderPlain();
  }

  /* ---------- events ---------- */
  function onEdit(e) {
    var el = e.target, p;
    if (!el.getAttribute) return;
    if ((p = el.getAttribute('data-bind'))) setPath(state, p, el.value);
    else if ((p = el.getAttribute('data-bind-check'))) setPath(state, p, el.checked);
    else if ((p = el.getAttribute('data-bind-radio'))) { if (!el.checked) return; setPath(state, p, el.value); }
    else return;
    if (state.synthetic && el.type !== 'radio') { /* the example stays marked until Clear */ }
    afterChange();
    if (e.type === 'change') { /* choices land on change */ }
  }
  document.addEventListener('input', onEdit);
  document.addEventListener('change', onEdit);

  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-action],[data-room],[data-station],[data-go]') : null;
    if (!el) return;
    var a = el.getAttribute('data-action');
    if (a) {
      if (a === 'close') closeDialog();
      else if (a === 'begin') enterRoom('signal');
      else if (a === 'map') { closeDialog(); show('map'); }
      else if (a === 'example') { closeDialog(); loadState(WB.exampleState(), 'control'); toast('Every number and name here is fictional. Walk back through the rooms to see how each choice changed what you find.', 'info', 'Synthetic example loaded.'); }
      else if (a === 'clear') { closeDialog(); loadState(WB.emptyState(), 'map'); }
      else if (a === 'sound') { ui.sound = !ui.sound; if (ui.sound) SFX.good(); closeDialog(); updateHUD(); }
      else if (a === 'plain') { closeDialog(); show(ui.view === 'plain' ? 'map' : 'plain'); }
      else if (a === 'world') show('map');
      else if (a === 'title') { closeDialog(); show('title'); }
      else if (a === 'menu') openMenu();
      else if (ACTIONS[a]) ACTIONS[a]();
      return;
    }
    var rm = el.getAttribute('data-room');
    if (rm) { closeDialog(); enterRoom(rm); return; }
    var sid = el.getAttribute('data-station');
    if (sid) { openStation(sid); return; }
  });

  $('file-import').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      try { closeDialog(); loadState(WB.parseRecord(String(rd.result)), ui.view === 'plain' ? null : 'map'); toast('Your saved run is back. Everything you entered was restored.', 'good', 'Record imported.'); }
      catch (err) { var b = $('import-error'); b.textContent = err.message; b.hidden = false; show(ui.view === 'title' ? 'title' : ui.view); }
      e.target.value = '';
    };
    rd.readAsText(f);
  });
