
  /* ---------- the canvas world ---------- */
  var cv = $('cv'), ctx = cv.getContext('2d');
  var VW = WORLD.VIEW_W, VH = WORLD.VIEW_H, G = WORLD.GROUND;
  var INK = '#1d1b18', PAPER = '#f4ecd8';
  var COL = { teal: '#16928a', tealD: '#0b5c56', amber: '#f0a93b', red: '#d4503a', green: '#58a862', blue: '#5b80b8', plum: '#8a5aa3', stone: '#8d887a' };
  var THEME = {
    signal: { sky: ['#1b2348', '#3d4d8c'], far: '#2b3568', mid: '#232b57', ground: '#2a3160', top: '#4b5aa5', glow: COL.amber },
    floor: { sky: ['#d8cca6', '#f1e8cd'], far: '#c1b48d', mid: '#a99b73', ground: '#8e8160', top: '#b3a47c', glow: COL.teal },
    market: { sky: ['#f2b56a', '#fbe5b5'], far: '#e39f58', mid: '#cc8445', ground: '#b4803f', top: '#d19a5a', glow: COL.red },
    garden: { sky: ['#112a27', '#2b5a4b'], far: '#1c423a', mid: '#173730', ground: '#1d4136', top: '#2f6a55', glow: COL.green },
    gate: { sky: ['#291f3f', '#6c4b7d'], far: '#4b3a66', mid: '#3a2d55', ground: '#3b3252', top: '#5a4b7a', glow: COL.amber },
    control: { sky: ['#0e2d38', '#1f5a6e'], far: '#17475a', mid: '#12394a', ground: '#15414f', top: '#2a6d82', glow: COL.teal }
  };

  function zoomNow() { return (cv.clientWidth && cv.clientWidth < 700) ? 1.45 : 1; }
  function viewW() { return VW / zoomNow(); }
  function resizeCanvas() {
    var w = cv.clientWidth || VW, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var bw = Math.round(w * dpr);
    if (cv.width !== bw) { cv.width = bw; cv.height = Math.round(bw * VH / VW); }
  }
  window.addEventListener('resize', resizeCanvas);

  function rr(x, y, w, h2, r, fill, stroke, lw) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h2, r); else ctx.rect(x, y, w, h2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke !== null) { ctx.lineWidth = lw || 3; ctx.strokeStyle = stroke || INK; ctx.stroke(); }
  }
  function circ(x, y, r, fill, stroke, lw) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke !== null) { ctx.lineWidth = lw || 3; ctx.strokeStyle = stroke || INK; ctx.stroke(); }
  }
  function poly(pts, fill, stroke, lw) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke !== null) { ctx.lineWidth = lw || 3; ctx.strokeStyle = stroke || INK; ctx.lineJoin = 'round'; ctx.stroke(); }
  }
  function line(x1, y1, x2, y2, col, lw) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineWidth = lw || 3; ctx.strokeStyle = col || INK; ctx.lineCap = 'round'; ctx.stroke(); }
  function label(txt2, x, y, size, col, align, weight) {
    ctx.font = (weight || 700) + ' ' + (size || 14) + 'px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
    ctx.textAlign = align || 'center'; ctx.fillStyle = col || INK; ctx.textBaseline = 'alphabetic';
    ctx.fillText(txt2, x, y);
  }
  function tag(txt2, x, y, bg, fg) {
    ctx.font = '700 12px system-ui,sans-serif';
    var w = Math.ceil(ctx.measureText(txt2).width) + 16;
    rr(x - w / 2, y - 14, w, 22, 11, bg, INK, 2);
    label(txt2, x, y + 2, 12, fg || INK);
  }
  function fit(txt2, n) { txt2 = (txt2 || '').trim(); return txt2.length > n ? txt2.slice(0, n - 1) + '...' : txt2; }
  function sw(t, a, sp) { return reduceMotion ? 0 : Math.sin(t * (sp || 2) + (a || 0)); }

  /* backgrounds with parallax */
  function drawBackground(room, cam, t) {
    var th = THEME[room], g = ctx.createLinearGradient(0, 0, 0, G);
    g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, -200, VW, VH + 200);
    var i, x;
    if (room === 'signal') {
      for (i = 0; i < 40; i++) { x = (i * 197 + 40 - cam * 0.05) % VW; if (x < 0) x += VW; circ(x, 30 + (i * 53) % 190, 1.4, 'rgba(255,255,255,.7)', null); }
      for (i = 0; i < 7; i++) {
        x = ((i * 330 - cam * 0.25) % 2400 + 2400) % 2400 - 200;
        line(x, G, x, G - 190 - (i % 3) * 40, th.far, 6); line(x - 22, G, x, G - 190 - (i % 3) * 40, th.far, 3); line(x + 22, G, x, G - 190 - (i % 3) * 40, th.far, 3);
        var on = reduceMotion || Math.sin(t * 3 + i) > 0; circ(x, G - 190 - (i % 3) * 40, 5, on ? COL.red : '#5a2a2a', null);
        if (!reduceMotion) { var rad = ((t * 40 + i * 20) % 60); ctx.globalAlpha = 1 - rad / 60; circ(x, G - 190 - (i % 3) * 40, rad, null, 'rgba(240,169,59,.8)', 2); ctx.globalAlpha = 1; }
      }
    } else if (room === 'floor') {
      for (i = 0; i < 9; i++) { x = ((i * 260 - cam * 0.25) % 2340 + 2340) % 2340 - 200; rr(x, G - 150 - (i % 3) * 30, 150, 150 + (i % 3) * 30, 4, th.far, null); rr(x + 100, G - 230 - (i % 2) * 20, 22, 90, 2, th.mid, null); for (var k = 0; k < 3; k++) rr(x + 18 + k * 40, G - 120 - (i % 3) * 30, 24, 28, 3, 'rgba(255,248,220,.6)', null); }
    } else if (room === 'market') {
      for (i = 0; i < 9; i++) { x = ((i * 270 - cam * 0.25) % 2430 + 2430) % 2430 - 200; poly([[x, G], [x + 70, G - 150 - (i % 3) * 25], [x + 140, G]], th.far, null); }
      for (i = 0; i < 16; i++) { x = ((i * 130 - cam * 0.4) % 2080 + 2080) % 2080 - 100; poly([[x, 70 + sw(t, i) * 3], [x + 24, 70 + sw(t, i) * 3], [x + 12, 100]], i % 2 ? COL.red : COL.amber, null); }
      line(-100, 70, VW + 100, 70, 'rgba(60,30,10,.4)', 2);
    } else if (room === 'garden') {
      for (i = 0; i < 12; i++) { x = ((i * 220 - cam * 0.2) % 2640 + 2640) % 2640 - 200; circ(x + 40, G - 190 - (i % 3) * 25, 74, th.far, null); rr(x + 34, G - 140, 14, 140, 3, th.mid, null); }
      for (i = 0; i < 22; i++) { x = ((i * 91 - cam * 0.6 + sw(t, i, 0.7) * 20) % 1300 + 1300) % 1300 - 160; circ(x, 120 + (i * 37) % 260 + sw(t, i * 2, 1) * 8, 2.4, 'rgba(255,240,150,' + (0.5 + 0.4 * sw(t, i, 3)) + ')', null); }
    } else if (room === 'gate') {
      for (i = 0; i < 6; i++) { x = ((i * 400 - cam * 0.2) % 2400 + 2400) % 2400 - 300; poly([[x, G], [x + 180, G - 220 - (i % 3) * 40], [x + 360, G]], th.far, null); }
      circ(760, 120, 44, 'rgba(255,225,160,.8)', null);
    } else {
      for (i = 0; i < 12; i++) { x = ((i * 180 - cam * 0.25) % 2160 + 2160) % 2160 - 160; rr(x, G - 210, 100, 210, 4, th.far, null); for (var j = 0; j < 6; j++) circ(x + 20 + (j % 2) * 30, G - 190 + Math.floor(j / 2) * 30, 4, (i + j) % 3 === 0 && !reduceMotion && Math.sin(t * 4 + i * j) > 0 ? COL.amber : 'rgba(150,230,225,.5)', null); }
    }
    // ground
    ctx.fillStyle = th.ground; ctx.fillRect(0, G, VW, VH - G);
    ctx.fillStyle = th.top; ctx.fillRect(0, G, VW, 14);
    ctx.fillStyle = 'rgba(0,0,0,.14)';
    for (i = 0; i < 24; i++) { x = ((i * 90 - cam) % 2160 + 2160) % 2160 - 100; ctx.fillRect(x, G + 30 + (i % 3) * 24, 46, 4); }
    line(0, G, VW, G, INK, 4);
  }

  function drawPlatform(pl, room) {
    var th = THEME[room];
    rr(pl.x, pl.y, pl.w, 16, 6, th.top, INK, 3);
    rr(pl.x + 4, pl.y + 16, pl.w - 8, 8, 3, th.ground, INK, 2);
  }

  /* status glyph over a station */
  function statusMark(st, x, y, t) {
    var tn = stationTone(st), done = stationDone(st), bob = sw(t, x, 3) * 3;
    if (tn === 'bad') { circ(x, y + bob, 12, COL.red, INK, 3); label('!', x, y + 5 + bob, 16, '#fff'); }
    else if (tn === 'warn') { circ(x, y + bob, 12, COL.amber, INK, 3); label('?', x, y + 5 + bob, 15, INK); }
    else if (done) { circ(x, y + bob, 12, COL.green, INK, 3); label('✓', x, y + 5 + bob, 15, '#fff'); }
    else if (!ui.visited[st.id]) { circ(x, y + bob, 10, COL.teal, INK, 3); circ(x, y + bob, 3, '#fff', null); }
  }

  /* the stations */
  var DRAW = {};
  DRAW.balloon = function (st, t) {
    var x = st.x, A = state.atlas, found = w2().rip.some(function (r) { return r.id === 'problem_found'; });
    var s0 = found ? 0.42 : 1, by = G - 215 + sw(t, 1, 1.2) * 6 + (found ? 70 : 0);
    line(x, G - 8, x, by + 62 * s0, INK, 2);
    ctx.save(); ctx.translate(x, by); ctx.scale(s0, s0);
    ctx.beginPath(); ctx.ellipse(0, 0, 70, 78, 0, 0, Math.PI * 2); ctx.fillStyle = COL.amber; ctx.fill(); ctx.lineWidth = 4 / s0; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-24, -26, 14, 22, -0.5, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill();
    ctx.restore();
    if (!found) {
      var pitch = fit(A.pitch, 46) || 'WE SHOULD USE AI', lines3 = [''];
      pitch.split(' ').forEach(function (w3) { var cur = lines3[lines3.length - 1]; if ((cur + ' ' + w3).trim().length <= 12 || !cur) lines3[lines3.length - 1] = (cur + ' ' + w3).trim(); else if (lines3.length < 4) lines3.push(w3); });
      lines3.forEach(function (l3, i) { label(l3, x, by - (lines3.length - 1) * 9 + i * 18 + 4, 14, INK); });
    } else { label('pitch', x, by + 6, 11, INK); for (var i = 0; i < 5; i++) circ(x - 60 + i * 30, G - 30 - (i % 2) * 6, 3, 'rgba(240,169,59,.7)', null); }
    rr(x - 26, G - 14, 52, 14, 4, '#6b5b42', INK, 3);
  };
  DRAW.lantern = function (st, t) {
    var x = st.x, f = state.workflow, n = (f.user.trim() ? 1 : 0) + (f.task.trim() ? 1 : 0) + (f.outcome.trim() ? 1 : 0);
    rr(x - 5, G - 150, 10, 150, 3, '#4a3d2c', INK, 3);
    if (n) { var g = ctx.createRadialGradient(x, G - 175, 4, x, G - 175, 40 + n * 38); g.addColorStop(0, 'rgba(255,230,150,.95)'); g.addColorStop(1, 'rgba(255,230,150,0)'); ctx.fillStyle = g; ctx.fillRect(x - 160, G - 330, 320, 320); }
    rr(x - 22, G - 200, 44, 52, 8, n ? '#ffe39a' : '#3b3a47', INK, 3);
    for (var i = 0; i < n; i++) circ(x - 10 + i * 10, G - 176, 4, COL.amber, INK, 2);
    if (n === 3 && !reduceMotion) for (var k = 0; k < 8; k++) { var a = t * 0.8 + k * Math.PI / 4; line(x + Math.cos(a) * 36, G - 176 + Math.sin(a) * 36, x + Math.cos(a) * 52, G - 176 + Math.sin(a) * 52, 'rgba(255,230,150,.8)', 3); }
  };
  DRAW.meter = function (st, t) {
    var x = st.x, v = state.atlas.signal, val = { '': 0.05, anecdote: 0.25, observed: 0.6, measured: 0.92 }[v];
    rr(x - 60, G - 130, 120, 130, 8, '#3c4472', INK, 3);
    ctx.beginPath(); ctx.arc(x, G - 70, 44, Math.PI, 0); ctx.lineWidth = 12; ctx.strokeStyle = '#2a2f55'; ctx.stroke();
    var cols = [COL.red, COL.amber, COL.green];
    for (var i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x, G - 70, 44, Math.PI + i * Math.PI / 3, Math.PI + (i + 1) * Math.PI / 3 - 0.04); ctx.lineWidth = 8; ctx.strokeStyle = cols[i]; ctx.stroke(); }
    var ang = Math.PI + val * Math.PI + sw(t, 0, 6) * 0.02;
    line(x, G - 70, x + Math.cos(ang) * 40, G - 70 + Math.sin(ang) * 40, INK, 4); circ(x, G - 70, 6, INK, null);
    label({ '': 'ungraded', anecdote: 'a story', observed: 'watched', measured: 'counted' }[v], x, G - 24, 13, PAPER);
  };
  DRAW.counter = function (st, t) {
    var x = st.x, b = world().r.baseline;
    rr(x - 90, G - 70, 180, 70, 6, '#5b4a35', INK, 3); rr(x - 96, G - 80, 192, 14, 5, '#8a7352', INK, 3);
    for (var i = 0; i < 4; i++) { line(x - 62 + i * 40, G - 120, x - 62 + i * 40, G - 84, INK, 2); for (var j = 0; j < 3; j++) circ(x - 62 + i * 40, G - 112 + j * 10, 6, [COL.amber, COL.teal, COL.red][(i + j) % 3], INK, 2); }
    rr(x - 100, G - 168, 200, 38, 8, b.complete ? '#0f2f3a' : '#33343f', INK, 3);
    label(b.complete ? WB.money(b.monthly) + ' a month' : 'baseline blank', x, G - 143, 17, b.complete ? '#9ae6df' : '#999', 'center');
  };
  DRAW.desk = function (st) {
    var x = st.x; rr(x - 80, G - 66, 160, 66, 6, '#7a6444', INK, 3); rr(x - 90, G - 76, 180, 12, 4, '#a08660', INK, 3);
    rr(x - 52, G - 108, 54, 34, 3, PAPER, INK, 3); line(x - 44, G - 98, x - 8, G - 98, '#8a8678', 2); line(x - 44, G - 90, x - 16, G - 90, '#8a8678', 2);
    line(x + 40, G - 76, x + 40, G - 128, INK, 4); poly([[x + 24, G - 128], [x + 56, G - 128], [x + 46, G - 148], [x + 34, G - 148]], COL.amber, INK, 3);
  };
  DRAW.belt = function (st, t) {
    var steps = ATLAS.stepInfo(state), all = state.atlas.steps, x0 = st.x - 250;
    rr(x0 - 20, G - 38, 540, 22, 11, '#4d4a42', INK, 3);
    if (!reduceMotion) for (var i = 0; i < 18; i++) { var xx = x0 - 10 + ((i * 30 + t * 40) % 540); line(xx, G - 34, xx, G - 20, '#7d786b', 3); }
    for (var k = 0; k < 5; k++) { circ(x0 + k * 125 - 10 + 20, G - 6, 8, '#3a382f', INK, 2); }
    all.forEach(function (s0, i2) {
      var cx = x0 + i2 * 120 + 30, has = s0.name.trim(), col = { model: COL.teal, software: COL.blue, human: COL.amber }[s0.actor] || '#b9b3a1';
      if (!has) { rr(cx - 28, G - 90, 56, 52, 5, null, 'rgba(29,27,24,.35)', 2); return; }
      var bob = sw(t, i2, 2) * 1.2;
      rr(cx - 30, G - 94 + bob, 60, 56, 6, col, INK, 3);
      if (s0.kind === 'external') { ctx.save(); ctx.beginPath(); ctx.rect(cx - 30, G - 94 + bob, 60, 56); ctx.clip(); for (var q = -2; q < 8; q++) line(cx - 40 + q * 14, G - 36 + bob, cx - 14 + q * 14, G - 96 + bob, 'rgba(180,40,30,.55)', 6); ctx.restore(); rr(cx - 30, G - 94 + bob, 60, 56, 6, null, INK, 3); }
      label(String(i2 + 1), cx, G - 60 + bob, 22, s0.actor ? '#fff' : INK);
      label(fit(s0.name, 14), cx, G + 20, 11, PAPER, 'center', 600);
    });
  };
  DRAW.board = function (st, t) {
    var x = st.x; rr(x - 130, G - 190, 260, 190, 8, '#2c3a3a', INK, 4);
    label('WHO ACTS', x, G - 168, 13, PAPER);
    state.atlas.steps.forEach(function (s0, i) {
      var y = G - 146 + i * 28, has = s0.name.trim();
      label(String(i + 1), x - 108, y + 5, 13, PAPER);
      rr(x - 90, y - 10, 200, 20, 5, has ? 'rgba(255,255,255,.08)' : null, has ? null : 'rgba(255,255,255,.2)', 1);
      if (has) {
        var col = { model: COL.teal, software: COL.blue, human: COL.amber }[s0.actor] || '#777';
        circ(x - 76, y, 7, col, INK, 2);
        label(fit(s0.name, 20), x - 62, y + 4, 11, PAPER, 'left', 500);
        if (s0.kind === 'external' && s0.actor === 'model') { poly([[x + 118, y - 9], [x + 130, y + 9], [x + 106, y + 9]], COL.red, INK, 2); }
      }
    });
    rr(x - 4, G - 8, 8, 8, 2, INK, null);
  };
  DRAW.plate = function (st, t) {
    var x = st.x, m = state.mao, vals = [['M', m.model], ['A', m.action], ['O', m.orchestration]];
    vals.forEach(function (p, i) {
      var cx = x - 80 + i * 80, on = p[1].trim() !== '';
      rr(cx - 6, G - 70, 12, 70, 3, '#4a4a56', INK, 2);
      circ(cx, G - 100, 32, on ? [COL.teal, COL.amber, COL.plum][i] : '#555', INK, 4);
      label(p[0], cx, G - 90, 30, on ? '#fff' : '#999');
      if (on && !reduceMotion) circ(cx, G - 100, 38 + sw(t, i, 3) * 3, null, 'rgba(255,255,255,.35)', 2);
    });
  };
  DRAW.notice = function (st) {
    var x = st.x, m = state.atlas.market, items = [m.data || 'data?', m.latency || 'speed?', m.team || 'team?'];
    rr(x - 70, G - 190, 140, 190, 8, '#8b6a3e', INK, 4);
    items.forEach(function (it, i) { var on = [m.data, m.latency, m.team][i]; rr(x - 54, G - 170 + i * 52, 108, 40, 4, on ? PAPER : 'rgba(244,236,216,.4)', INK, 2); label(on ? it : it, x, G - 144 + i * 52, 14, INK); circ(x, G - 168 + i * 52, 4, COL.red, INK, 2); });
  };
  DRAW.stall = function (st, t) {
    var x = st.x, r = world().r.routes.filter(function (q) { return q.id === st.route; })[0], pick = state.atlas.market.pick === st.route;
    var name = { build: 'BUILD', buy: 'BUY', redesign: 'REDESIGN' }[st.route], col = { build: COL.teal, buy: COL.blue, redesign: COL.plum }[st.route];
    rr(x - 100, G - 90, 200, 90, 4, '#6a4f31', INK, 3);
    for (var i = 0; i < 8; i++) poly([[x - 112 + i * 28, G - 150], [x - 84 + i * 28, G - 150], [x - 84 + i * 28, G - 124 + sw(t, i, 3) * 1.5], [x - 98 + i * 28, G - 114 + sw(t, i, 3) * 1.5], [x - 112 + i * 28, G - 124]], i % 2 ? PAPER : col, INK, 2);
    rr(x - 112, G - 166, 224, 22, 4, col, INK, 3); label(name, x, G - 150, 16, '#fff');
    rr(x - 88, G - 84, 176, 40, 4, PAPER, INK, 2);
    label(r.monthly === null ? 'monthly ?' : WB.money(r.monthly) + ' / mo', x, G - 66, 14, INK); label(r.setup === null ? 'setup ?' : WB.money(r.setup) + ' setup', x, G - 50, 12, '#555', 'center', 600);
    if (pick) { line(x + 100, G - 166, x + 100, G - 230, INK, 3); poly([[x + 100, G - 230], [x + 142, G - 218 + sw(t, 1, 4) * 3], [x + 100, G - 206]], COL.amber, INK, 3); }
    var chain = pick && st.route !== 'redesign' && !state.atlas.market.diligence.exit;
    if (chain) { for (var c = 0; c < 6; c++) { circ(x - 60 + c * 24, G - 30 + sw(t, c, 2) * 2, 8, null, '#c9c3b0', 4); } circ(x - 70, G - 8, 12, '#333', INK, 3); }
    if (r.status && r.status !== 'incomplete') tag(WB.statusLabel(r.status), x, G - 180, { pilot_candidate: '#bfe5c7', evidence_required: '#f7e1a7', not_qualified: '#f0bcb2', reference: '#ddd' }[r.status]);
  };
  DRAW.ledger = function (st) {
    var x = st.x, m = state.atlas.market, d = m.diligence;
    rr(x - 8, G - 100, 16, 100, 3, '#4a3d2c', INK, 3);
    poly([[x - 90, G - 130], [x + 90, G - 130], [x + 110, G - 100], [x - 110, G - 100]], '#7a3b2a', INK, 3);
    rr(x - 80, G - 190, 160, 66, 6, PAPER, INK, 3);
    [['data', d.data], ['exit', d.exit], ['price', d.pricing]].forEach(function (c, i) { var cx = x - 50 + i * 50; rr(cx - 14, G - 178, 28, 28, 4, '#fff', INK, 2); if (c[1]) label('✓', cx, G - 156, 22, COL.green); label(c[0], cx, G - 134, 11, INK, 'center', 600); });
    if (m.pick) tag(ATLAS.routeLabel(m.pick), x, G - 208, '#bfe5c7');
  };
  var SPEC_NAME = ['edge', 'bad', 'privacy', 'lockin', 'cost', 'drift'];
  DRAW.spec = function (st, t) {
    var id = st.spec, x = st.x, resp = state.atlas.garden[id], sev = ATLAS.severity(state, id);
    var sc = resp === '' ? 1 : (resp === 'ignore' ? (sev === 'high' ? 1.25 : 1.1) : 0.62);
    var tint = resp === '' ? '#6f7f7a' : (resp === 'ignore' ? COL.red : COL.green);
    if (resp === '' && sev === 'low') sc = 0.7;
    ctx.save(); ctx.translate(x, G); ctx.scale(sc, sc);
    var w3 = sw(t, x, 2);
    if (id === 'edge') { for (var i = 0; i < 9; i++) { var a = -Math.PI + (i + 0.5) * Math.PI / 9; poly([[Math.cos(a) * 20, -30 + Math.sin(a) * 20], [Math.cos(a) * 74, -30 + Math.sin(a) * 74 + w3 * 3], [Math.cos(a + 0.18) * 20, -30 + Math.sin(a + 0.18) * 20]], tint, INK, 3); } circ(0, -30, 26, resp === '' ? '#59655f' : tint, INK, 4); circ(-8, -34, 3, '#fff', null); circ(8, -34, 3, '#fff', null); }
    else if (id === 'bad') { [[-40, -60, 38], [0, -86, 46], [42, -58, 36], [0, -44, 44]].forEach(function (c, i) { circ(c[0], c[1] + w3 * 3, c[2], i === 3 ? (resp === '' ? '#7d8a84' : tint) : 'rgba(235,235,240,.92)', INK, 3); }); circ(-12, -58, 4, INK, null); circ(12, -58, 4, INK, null); ctx.beginPath(); ctx.arc(0, -46, 10, 0.1 * Math.PI, 0.9 * Math.PI); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); }
    else if (id === 'privacy') { for (var j = 0; j < 5; j++) { ctx.beginPath(); ctx.moveTo(-60 + j * 30, 0); ctx.quadraticCurveTo(-30 + j * 30, -50 + w3 * 6, -20 + j * 26, -90 - j * 6); ctx.lineWidth = 8; ctx.strokeStyle = tint; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); } rr(-16, -64, 32, 40, 6, '#c9c3b0', INK, 3); circ(0, -48, 6, INK, null); rr(-2, -48, 4, 14, 1, INK, null); if (resp === '' || resp === 'ignore') for (var d = 0; d < 3; d++) circ(-20 + d * 20, -10 + ((t * 30 + d * 20) % 30), 3, 'rgba(120,200,255,.8)', null); }
    else if (id === 'lockin') { rr(-8, -150, 16, 150, 3, '#6b5b42', INK, 3); for (var k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(-10, -k * 24); ctx.bezierCurveTo(50 + w3 * 4, -k * 24 - 16, -50, -k * 24 - 10, 10, -k * 24 - 24); ctx.lineWidth = sev === 'high' ? 14 : (sev === 'low' ? 5 : 9); ctx.strokeStyle = tint; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); } }
    else if (id === 'cost') { var hgt = sev === 'low' ? 40 : 70; for (var m2 = 0; m2 < 14; m2++) { var gx = -70 + m2 * 10; poly([[gx - 5, 0], [gx + w3 * 4, -hgt - (m2 % 4) * 14], [gx + 5, 0]], m2 % 2 ? tint : '#3a7f46', INK, 2); } }
    else { for (var q = 0; q < 9; q++) { var mx = Math.cos(t * 1.2 + q) * 50 + (q - 4) * 10, my = -70 + Math.sin(t * 1.7 + q * 1.3) * 32; poly([[mx, my], [mx - 14, my - 8], [mx - 10, my + 6]], tint, INK, 2); poly([[mx, my], [mx + 14, my - 8], [mx + 10, my + 6]], tint, INK, 2); } rr(-4, -20, 8, 20, 2, '#6b5b42', INK, 2); }
    ctx.restore();
    if (resp === '') { ctx.fillStyle = 'rgba(190,205,200,.28)'; ctx.beginPath(); ctx.ellipse(x, G - 40, 90, 70, 0, 0, Math.PI * 2); ctx.fill(); label('?', x, G - 50, 30, 'rgba(255,255,255,.7)'); }
    else tag(ATLAS.RESPONSE_LABEL[resp], x, G + 22, resp === 'ignore' ? '#f0bcb2' : '#bfe5c7');
  };
  DRAW.vane = function (st, t) {
    var x = st.x; rr(x - 4, G - 170, 8, 170, 2, '#4a4a56', INK, 3);
    var a = sw(t, 0, 1) * 0.3; ctx.save(); ctx.translate(x, G - 170); ctx.rotate(a);
    poly([[-50, 0], [30, -10], [50, 0], [30, 10]], COL.amber, INK, 3); poly([[-50, 0], [-68, -16], [-68, 16]], COL.amber, INK, 3); ctx.restore();
    [[-50, G - 230], [30, G - 250], [90, G - 224]].forEach(function (c, i) { ctx.fillStyle = 'rgba(210,220,230,.9)'; circ(x + c[0], c[1] + sw(t, i, 1.5) * 4, 30, 'rgba(210,220,230,.92)', INK, 3); });
    for (var i = 0; i < 6; i++) line(x - 60 + i * 18, G - 205 + sw(t, i, 1.5) * 4, x - 66 + i * 18 + ((t * 80) % 18), G - 160, 'rgba(120,190,255,.7)', 2);
  };
  DRAW.post = function (st) {
    var x = st.x, g = state.gate;
    rr(x - 5, G - 200, 10, 200, 3, '#6b5b42', INK, 3);
    rr(x - 100, G - 196, 170, 44, 6, PAPER, INK, 3); label('BAR', x - 80, G - 176, 12, '#555', 'left'); label(g.threshold !== '' ? g.threshold + '% success' : 'not set', x - 20, G - 164, 16, INK, 'center');
    rr(x - 70, G - 140, 170, 44, 6, PAPER, INK, 3); label('BUDGET', x - 56, G - 120, 12, '#555', 'left'); label(g.budget !== '' ? WB.money(WB.num(g.budget)) : 'not set', x + 24, G - 108, 16, INK, 'center');
  };
  DRAW.table = function (st, t) {
    var x = st.x, g = world().r.gate, req = g.evaluation.required || 0, done = g.evaluation.completed || 0, p = req ? Math.min(1, done / req) : 0;
    rr(x - 100, G - 70, 200, 70, 6, '#5b4a35', INK, 3); rr(x - 110, G - 80, 220, 14, 5, '#8a7352', INK, 3);
    for (var i = 0; i < 12; i++) { var on = i / 12 < p; rr(x - 90 + i * 15, G - 110 - (i % 3) * 3, 12, 26, 2, on ? COL.green : '#d8d1bd', INK, 2); }
    rr(x - 80, G - 160, 160, 26, 6, '#1f2f35', INK, 3); label(req ? done + ' of ' + req + ' cases' : 'no cases set', x, G - 142, 14, '#9ae6df');
  };
  DRAW.desks = function (st) {
    var x = st.x, g = state.gate;
    [[-60, g.businessOwner, 'BUSINESS'], [60, g.operatingOwner, 'OPERATING']].forEach(function (d, i) {
      var cx = x + d[0], on = d[1].trim() !== ''; rr(cx - 46, G - 60, 92, 60, 5, '#6a5236', INK, 3); rr(cx - 52, G - 68, 104, 12, 4, '#8f7650', INK, 3);
      if (on) { circ(cx, G - 104, 14, '#e9c9a0', INK, 3); rr(cx - 17, G - 90, 34, 24, 8, [COL.teal, COL.plum][i], INK, 3); }
      else { rr(cx - 20, G - 108, 40, 40, 4, null, 'rgba(244,236,216,.5)', 2); }
      rr(cx - 40, G - 60 + 10, 80, 20, 3, PAPER, INK, 2); label(on ? fit(d[1], 12) : d[2], cx, G - 36, 11, INK, 'center', 600);
    });
  };
  DRAW.bell = function (st, t) {
    var x = st.x, on = state.gate.escalation.trim() !== '', a = on ? sw(t, 0, 4) * 0.12 : 0;
    rr(x - 70, G - 190, 140, 10, 3, '#4a3d2c', INK, 3); rr(x - 5, G - 190, 10, 190, 3, '#4a3d2c', INK, 3);
    ctx.save(); ctx.translate(x, G - 180); ctx.rotate(a);
    poly([[-8, 0], [8, 0], [34, 70], [-34, 70]], on ? COL.amber : '#807b6b', INK, 3); circ(0, 76, 6, INK, null);
    ctx.restore();
    if (on) line(x, G - 100, x, G - 30, '#c9a14a', 3); else { line(x, G - 100, x, G - 80, '#8a8678', 3); label('no rope', x + 40, G - 70, 11, PAPER); }
  };
  DRAW.lever = function (st, t) {
    var x = st.x, c = state.gate.controls, stop = state.gate.stopCondition.trim() !== '';
    rr(x - 70, G - 80, 140, 80, 6, '#3d4047', INK, 3);
    ['review', 'rollback', 'logging', 'limits'].forEach(function (k, i) { circ(x - 45 + i * 30, G - 62, 8, c[k] ? COL.green : '#55202a', INK, 2); });
    line(x, G - 30, x + (stop ? -24 : 24), G - 120, '#c9c3b0', 8); line(x, G - 30, x + (stop ? -24 : 24), G - 120, INK, 3); circ(x + (stop ? -24 : 24), G - 124, 11, COL.red, INK, 3);
    label(stop ? 'way back written' : 'no way back', x, G - 14, 11, PAPER, 'center', 600);
  };
  DRAW.door = function (st, t) {
    var x = st.x, gs = world().gate, open = gs.open, th = THEME.gate;
    rr(x - 130, G - 290, 260, 290, 10, '#4a3d6a', INK, 5);
    ctx.beginPath(); ctx.arc(x, G - 190, 80, Math.PI, 0); ctx.lineTo(x + 80, G); ctx.lineTo(x - 80, G); ctx.closePath();
    ctx.fillStyle = open ? '#ffe9a8' : '#201a33'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    if (open) { var g = ctx.createRadialGradient(x, G - 130, 10, x, G - 130, 220); g.addColorStop(0, 'rgba(255,240,180,.8)'); g.addColorStop(1, 'rgba(255,240,180,0)'); ctx.fillStyle = g; ctx.fillRect(x - 240, G - 360, 480, 360); }
    else { line(x - 80, G - 160, x + 80, G - 100, '#8d887a', 8); line(x + 80, G - 160, x - 80, G - 100, '#8d887a', 8); rr(x - 16, G - 148, 32, 34, 5, '#c9c3b0', INK, 3); }
    gs.sockets.forEach(function (s0, i) { var a = Math.PI + (i + 0.5) * Math.PI / gs.sockets.length; var cx = x + Math.cos(a) * 108, cy = G - 190 + Math.sin(a) * 108; circ(cx, cy, 11, s0.ok ? COL.green : '#2a2236', INK, 3); if (s0.ok && !reduceMotion) circ(cx, cy, 15 + sw(t, i, 4) * 2, null, 'rgba(120,230,150,.6)', 2); });
    if (open) { rr(x + 130, G - 18, 300, 18, 4, '#cdbd96', INK, 3); }
  };
  DRAW.console = function (st, t) {
    var x = st.x, v = world().v, col = { pilot_candidate: COL.green, evidence_required: COL.amber, no_route_qualifies: COL.red, incomplete: '#7b8791' }[v.code];
    rr(x - 80, G - 60, 160, 60, 6, '#27424d', INK, 3);
    rr(x - 60, G - 150, 120, 84, 8, '#0b1b20', INK, 4); rr(x - 52, G - 142, 104, 68, 4, col, null);
    ctx.globalAlpha = 0.28; for (var i = 0; i < 5; i++) rr(x - 44, G - 134 + i * 12, 70 - (i % 3) * 14, 5, 2, '#fff', null); ctx.globalAlpha = 1;
    if (!reduceMotion) { ctx.globalAlpha = 0.12; rr(x - 52, G - 142 + ((t * 40) % 68), 104, 6, 0, '#fff', null); ctx.globalAlpha = 1; }
    rr(x - 10, G - 66, 20, 8, 2, '#0b1b20', INK, 2);
  };
  function w2() { return world(); }

  /* the surveyor and the guide */
  function drawPlayer(p, t) {
    var x = p.x, y = p.y, f = p.face, walk = Math.abs(p.vx) > 25 && p.onGround, ph = p.t * 9, leg = walk ? Math.sin(ph) * 6 : 0, bob = walk ? Math.abs(Math.sin(ph)) * 2 : 0;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, G + 4 + (y < G ? 0 : 0), 16 - (G - y) * 0.03, 5, 0, 0, Math.PI * 2); ctx.fill();
    line(x - 5, y - 14, x - 5 + leg, y, INK, 5); line(x + 5, y - 14, x + 5 - leg, y, INK, 5);
    rr(x - 12, y - 38 - bob, 24, 28, 8, COL.teal, INK, 3);
    rr(x - 12, y - 22 - bob, 24, 6, 0, '#c58a2b', null);
    line(x + f * 12, y - 32 - bob, x + f * 20, y - 20 - bob + leg * 0.3, INK, 4);
    circ(x + f * 22, y - 14 - bob + leg * 0.3, 5, COL.amber, INK, 2);
    circ(x, y - 48 - bob, 12, '#efcfa6', INK, 3);
    ctx.fillStyle = '#7b4b28'; ctx.beginPath(); ctx.ellipse(x, y - 55 - bob, 20, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    rr(x - 10, y - 68 - bob, 20, 14, 5, '#7b4b28', INK, 3);
    circ(x + f * 5, y - 48 - bob, 1.8, INK, null);
  }
  function drawGuide(p, t) {
    var gx = p.x - p.face * 38 + sw(t, 0, 2) * 3, gy = p.y - 92 + sw(t, 1, 2.5) * 6;
    var g = ctx.createRadialGradient(gx, gy, 2, gx, gy, 26); g.addColorStop(0, 'rgba(255,240,170,.9)'); g.addColorStop(1, 'rgba(255,240,170,0)'); ctx.fillStyle = g; ctx.fillRect(gx - 30, gy - 30, 60, 60);
    line(gx, gy - 12, gx, gy - 4, INK, 2); poly([[gx, gy - 4], [gx + 7, gy + 8], [gx, gy + 14], [gx - 7, gy + 8]], '#f6e08a', INK, 2); circ(gx, gy - 14, 3, null, INK, 2);
  }

  function drawNote(n, t) {
    if (ui.found[n.id]) return;
    var y = n.y - 20 + sw(t, n.x, 2.5) * 4;
    var g = ctx.createRadialGradient(n.x, y, 2, n.x, y, 30); g.addColorStop(0, 'rgba(255,230,150,.75)'); g.addColorStop(1, 'rgba(255,230,150,0)'); ctx.fillStyle = g; ctx.fillRect(n.x - 32, y - 32, 64, 64);
    rr(n.x - 11, y - 14, 22, 28, 3, PAPER, INK, 2.5); line(n.x - 6, y - 6, n.x + 6, y - 6, INK, 2); line(n.x - 6, y, n.x + 6, y, INK, 2); line(n.x - 6, y + 6, n.x + 2, y + 6, INK, 2);
  }

  function burst(x, y, col, n) {
    if (reduceMotion) return;
    for (var i = 0; i < (n || 14); i++) { var a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 140; ui.particles.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 90, life: 0.8 + Math.random() * 0.5, col: col }); }
  }

  function draw() {
    resizeCanvas();
    var k = cv.width / VW, zm = zoomNow(); ctx.setTransform(k * zm, 0, 0, k * zm, 0, -(VH - VH / zm) * k * zm);
    var geo = WORLD.ROOM_GEO[ui.room], t = ui.t, cam = ui.cam;
    drawBackground(ui.room, cam, t);
    ctx.save(); ctx.translate(-cam, 0);
    geo.platforms.forEach(function (pl) { drawPlatform(pl, ui.room); });
    WORLD.stationsIn(ui.room).forEach(function (st) {
      var fn = DRAW[st.kind]; if (fn) fn(st, t);
      statusMark(st, st.x, G - (st.kind === 'balloon' ? 310 : (st.kind === 'door' ? 310 : (st.kind === 'vane' ? 275 : (st.kind === 'spec' ? 210 : 235)))), t);
      if (ui.near && ui.near.id === st.id) { rr(st.x - 44, G + 34, 88, 26, 13, PAPER, INK, 3); label(st.name.length > 16 ? 'Press E' : 'Press E', st.x, G + 52, 13, INK); }
      else label(st.name, st.x, G + 60, 13, 'rgba(255,255,255,.88)', 'center', 600);
    });
    geo.notes.forEach(function (n) { drawNote(n, t); });
    drawGuide(ui.player, t); drawPlayer(ui.player, t);
    ui.particles.forEach(function (q) { ctx.globalAlpha = Math.max(0, Math.min(1, q.life)); circ(q.x, q.y, 3, q.col, null); ctx.globalAlpha = 1; });
    ctx.restore();
    if (ui.noteMsg && ui.noteMsg.until > ui.t) {
      var msg = ui.noteMsg.text, vw = viewW(), oy = VH - VH / zoomNow(), bw = Math.min(660, vw - 24), cx2 = vw / 2;
      var fs = zoomNow() > 1 ? 15 : 17;
      ctx.font = '600 ' + fs + 'px Georgia,serif';
      var lines = [], cur = '';
      msg.split(' ').forEach(function (w3) { if (ctx.measureText(cur + ' ' + w3).width > bw - 40) { lines.push(cur.trim()); cur = w3; } else cur += ' ' + w3; });
      lines.push(cur.trim());
      var bh = 34 + lines.length * (fs + 5);
      rr(cx2 - bw / 2, oy + 14, bw, bh, 12, PAPER, INK, 3); label('FIELD NOTE', cx2, oy + 34, 11, COL.tealD);
      lines.forEach(function (l, i) { ctx.font = '600 ' + fs + 'px Georgia,serif'; ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.fillText(l, cx2, oy + 56 + i * (fs + 5)); });
    }
  }

  /* ---------- loop and input ---------- */
  function updateParticles(dt) {
    ui.particles.forEach(function (q) { q.vy += 420 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; });
    ui.particles = ui.particles.filter(function (q) { return q.life > 0; });
  }
  function frame(ts) {
    requestAnimationFrame(frame);
    if (ui.view !== 'room') { ui.lastFrame = 0; return; }
    var dt = ui.lastFrame ? (ts - ui.lastFrame) / 1000 : 0.016; ui.lastFrame = ts; ui.t += dt;
    var geo = WORLD.ROOM_GEO[ui.room];
    var frozen = !!ui.dlg;
    if (!frozen) {
      var inp = { left: ui.keys.left, right: ui.keys.right, jump: ui.keys.jump };
      var wasGround = ui.player.onGround;
      WORLD.step(ui.player, inp, dt, geo);
      if (wasGround && !ui.player.onGround && ui.player.vy < 0) SFX.jump();
      ui.near = WORLD.nearest(ui.player, ui.room);
      var nn = WORLD.nearNote(ui.player, ui.room, ui.found);
      if (nn) { ui.found[nn.id] = true; ui.noteMsg = { text: WORLD.NOTES[nn.id], until: ui.t + 7 }; burst(nn.x, nn.y, '#ffe39a', 18); SFX.note(); updateHUD(); }
      if (ui.keys.act) { ui.keys.act = false; if (ui.near) openStation(ui.near.id); }
    }
    var target = Math.max(0, Math.min(geo.w - viewW(), ui.player.x - viewW() / 2));
    ui.cam += (target - ui.cam) * (reduceMotion ? 1 : Math.min(1, dt * 6));
    updateParticles(dt);
    var pr = $('prompt');
    var txt3 = ui.near ? 'Near ' + ui.near.name + '. Press E, Enter or tap it to open.' : '';
    if (pr.textContent !== txt3) pr.textContent = txt3;
    draw();
  }

  var KEYMAP = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ArrowUp: 'jump', w: 'jump', W: 'jump', ' ': 'jump' };
  function typing(e) { var tg = e.target; return tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable); }
  window.addEventListener('keydown', function (e) {
    if (ui.view !== 'room' || ui.dlg || typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    var tg = e.target;
    if (KEYMAP[e.key]) { ui.keys[KEYMAP[e.key]] = true; if (e.key === ' ' || e.key.indexOf('Arrow') === 0) e.preventDefault(); }
    else if ((e.key === 'e' || e.key === 'E' || (e.key === 'Enter' && tg === cv))) { ui.keys.act = true; e.preventDefault(); }
    else if (e.key === 'm' || e.key === 'M') show('map');
  });
  window.addEventListener('keyup', function (e) { if (KEYMAP[e.key]) ui.keys[KEYMAP[e.key]] = false; });
  window.addEventListener('blur', function () { ui.keys = {}; });

  function hold(btn, key) {
    var on = function (e) { e.preventDefault(); ui.keys[key] = true; if (key === 'act') return; };
    var off = function () { if (key !== 'act') ui.keys[key] = false; };
    btn.addEventListener('pointerdown', on); btn.addEventListener('pointerup', off); btn.addEventListener('pointerleave', off); btn.addEventListener('pointercancel', off);
  }
  hold($('t-left'), 'left'); hold($('t-right'), 'right'); hold($('t-jump'), 'jump'); hold($('t-act'), 'act');

  cv.addEventListener('click', function (e) {
    var rect = cv.getBoundingClientRect(), zm = zoomNow(), sx = VW / rect.width / zm, wx = (e.clientX - rect.left) * sx + ui.cam, wy = (e.clientY - rect.top) * sx + (VH - VH / zm);
    var hit = null, best = 80;
    WORLD.stationsIn(ui.room).forEach(function (st) { var d = Math.abs(st.x - wx); if (d < best && wy > 40 && wy < G + 70) { best = d; hit = st; } });
    if (hit) { ui.player.x = Math.max(30, hit.x - 36); openStation(hit.id); } else cv.focus({ preventScroll: true });
  });
  /* a small celebration when the gate opens */
  var gateWas = false;
  var origAfter = afterChange;
  afterChange = function (quiet) {
    origAfter(quiet);
    var open = world().gate.open;
    if (open && !gateWas && !quiet) { toast('Every socket is lit. Passing the gate makes a route a pilot candidate. It does not approve production.', 'good', 'The Launch Gate opened.'); SFX.gate(); if (ui.view === 'room' && ui.room === 'gate') burst(ui.player.x, ui.player.y - 60, '#ffe39a', 40); }
    gateWas = open;
  };

  /* ---------- boot ---------- */
  buildMap();
  $('rooms-list').innerHTML = ROOMS.map(function (rm) { return '<li><b><span class="n">' + rm.no + '</span>' + h(rm.name) + '</b><span class="small muted">' + h(rm.goal) + '</span></li>'; }).join('');
  $('btn-menu').addEventListener('click', openMenu);
  $('btn-sound').addEventListener('click', function () { ui.sound = !ui.sound; if (ui.sound) SFX.good(); updateHUD(); });
  $('btn-plain').addEventListener('click', function () { show(ui.view === 'plain' ? 'map' : 'plain'); });
  afterChange(true);
  show('title');
  requestAnimationFrame(frame);
  window.__atlas = { get state() { return state; }, ui: ui, show: show, enterRoom: enterRoom, openStation: openStation, loadState: loadState, world: world };
})();
