/* desedit · Fondos animados de IA
   Escenas en canvas, mismo estilo y colores de la marca.
   Uso: AIBG.start('neural' | 'embed' | 'attention' | 'hub' | 'agents' | 'chat' | 'monitor' | 'cost', contenedor, canvas) */
(function () {
  'use strict';
  var TAU = Math.PI * 2, MONO = '"Courier New", monospace';

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(k) { return k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }
  function rgba(c, a) { return 'rgba(' + c + ',' + clamp(a, 0, 1).toFixed(3) + ')'; }

  function palette() {
    var v = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toLowerCase();
    var dark = v !== '#ffffff' && v !== '#fff';
    return {
      dark: dark,
      ACC: dark ? '91,139,255' : '37,84,232',
      CY: dark ? '34,211,238' : '8,145,178',
      OK: dark ? '52,211,153' : '5,150,105',
      BAD: dark ? '255,93,93' : '220,38,38',
      WARN: dark ? '251,191,36' : '217,119,6',
      INK: dark ? '207,224,255' : '23,58,173',
      BG: dark ? '10,15,28' : '255,255,255',
      k: dark ? 1 : .85
    };
  }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function glow(ctx, x, y, r, c, a) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }

  function chip(ctx, S, x, y, text, c, a, fill) {
    ctx.font = '600 11px ' + MONO;
    var w = ctx.measureText(text).width + 16, h = 20;
    rr(ctx, x - w / 2, y - h / 2, w, h, 6);
    ctx.fillStyle = fill ? rgba(c, a * .18) : rgba(S.C.BG, a * .85); ctx.fill();
    ctx.lineWidth = 1; ctx.strokeStyle = rgba(c, a); ctx.stroke();
    ctx.fillStyle = rgba(c, a); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + .5);
    ctx.textAlign = 'left';
    return w;
  }

  function caption(ctx, S, text) {
    if (S.W < 900) return;
    ctx.font = '600 11px ' + MONO; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = rgba(S.C.CY, .8); ctx.fillText(text, S.W - 24, S.H - 22);
    ctx.textAlign = 'left';
  }

  /* Zona en la que se dibuja: a la derecha del texto en escritorio, todo el ancho en móvil */
  function region(S) {
    var x0 = S.W > 1200 ? S.W / 2 + 20 : S.W > 760 ? S.W * .42 : 0;
    return { x0: x0, x1: S.W - 16, w: S.W - 16 - x0 };
  }

  var WORDS = ['resumen', 'factura', 'pedido', 'respuesta', 'SQL', 'ticket', 'contrato', 'informe', 'borrador', 'stock', 'acta', 'alta', 'oferta', 'cliente', 'manual'];

  /* ============ 1. Red neuronal: capas, pesos y activaciones ============ */
  function Neural(max) {
    var layers = [], edges = [], pulses = [], words = [], chips = [], spawn = 0;
    var OUT = ['copilot', 'claude', 'gemini', 'llm-local'];
    return {
      build: function (S) {
        layers = []; edges = []; pulses = []; words = []; chips = [];
        var L = clamp(Math.round(S.W / 320), 3, 5), xs = S.W * .1, xe = S.W * .9;
        var cap = clamp(Math.floor((S.H - 120) / 110), 3, 5);
        for (var i = 0; i < L; i++) {
          var k = i / (L - 1), n = Math.max(3, Math.round(cap * (.55 + .45 * Math.sin(Math.PI * k))));
          if (i === L - 1) n = Math.min(n, 4);
          var col = [], gap = (S.H - 80) / Math.max(1, n - 1), y0 = S.H / 2 - gap * (n - 1) / 2;
          if (n === 1) y0 = S.H / 2;
          for (var j = 0; j < n; j++) col.push({ x: xs + (xe - xs) * k, y: y0 + gap * j, ph: rnd(0, TAU), act: 0, out: [], label: i === L - 1 ? OUT[j] : '' });
          layers.push(col);
        }
        for (i = 0; i < L - 1; i++) layers[i].forEach(function (a) {
          layers[i + 1].forEach(function (b) {
            if (Math.random() < .45) { var e = { a: a, b: b, w: rnd(-1, 1) }; edges.push(e); a.out.push(e); }
          });
          if (!a.out.length) { var b = pick(layers[i + 1]), e = { a: a, b: b, w: rnd(.3, 1) }; edges.push(e); a.out.push(e); }
        });
        for (i = 1; i < L; i++) layers[i].forEach(function (b) {
          if (!edges.some(function (e) { return e.b === b; })) { var a = pick(layers[i - 1]), e = { a: a, b: b, w: 1 }; edges.push(e); a.out.push(e); }
        });
        var nc = 0;
        for (i = 0; i < nc; i++) chips.push({ x: rnd(0, S.W), y: rnd(0, S.H), v: rnd(4, 10), w: pick(WORDS) });
      },
      draw: function (S) {
        var ctx = S.ctx, C = S.C, t = S.t, i, n;
        /* tokens que flotan al fondo */
        ctx.font = '10px ' + MONO; ctx.textBaseline = 'middle';
        for (i = 0; i < chips.length; i++) {
          var c = chips[i]; c.y -= c.v * S.dt; if (c.y < -20) { c.y = S.H + 20; c.x = rnd(0, S.W); c.w = pick(WORDS); }
          var tw = ctx.measureText(c.w).width + 12;
          rr(ctx, c.x, c.y - 8, tw, 16, 5); ctx.strokeStyle = rgba(C.ACC, .07 * C.k); ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = rgba(C.ACC, .11 * C.k); ctx.fillText(c.w, c.x + 6, c.y);
        }
        /* posiciones con un leve vaivén */
        layers.forEach(function (col) { col.forEach(function (p) {
          p.cx = p.x + Math.sin(t * .6 + p.ph) * 3; p.cy = p.y + Math.cos(t * .5 + p.ph) * 4;
          var dx = p.cx - S.mouse.x, dy = p.cy - S.mouse.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d < 150) p.act = Math.max(p.act, .6 * (1 - d / 150));
          p.act *= Math.pow(.25, S.dt);
        }); });
        /* conexiones */
        ctx.lineWidth = 1;
        for (i = 0; i < edges.length; i++) {
          var e = edges[i], hot = Math.max(e.a.act, e.b.act);
          ctx.strokeStyle = rgba(C.ACC, (.06 + .25 * hot) * C.k);
          ctx.beginPath(); ctx.moveTo(e.a.cx, e.a.cy); ctx.lineTo(e.b.cx, e.b.cy); ctx.stroke();
        }
        /* señales que recorren la red */
        spawn -= S.dt;
        if (spawn < 0 && pulses.length < max) { spawn = rnd(1.2, 2); var s = pick(layers[0]); s.act = 1; pulses.push({ e: pick(s.out), p: 0, sp: rnd(.9, 1.5) }); }
        for (i = pulses.length - 1; i >= 0; i--) {
          var pk = pulses[i], A = pk.e.a, B = pk.e.b;
          pk.p += pk.sp * S.dt;
          if (pk.p >= 1) {
            B.act = 1; pulses.splice(i, 1);
            if (B.out.length) {
              pulses.push({ e: pick(B.out), p: 0, sp: rnd(.9, 1.5) });
              if (false) pulses.push({ e: pick(B.out), p: 0, sp: rnd(.9, 1.5) });
            } else if (false) words.push({ x: B.cx + 14, y: B.cy, a: 1, w: pick(WORDS) });
            continue;
          }
          var x = A.cx + (B.cx - A.cx) * pk.p, y = A.cy + (B.cy - A.cy) * pk.p;
          var q = Math.max(0, pk.p - .18), tx = A.cx + (B.cx - A.cx) * q, ty = A.cy + (B.cy - A.cy) * q;
          var lg = ctx.createLinearGradient(tx, ty, x, y);
          lg.addColorStop(0, rgba(C.CY, 0)); lg.addColorStop(1, rgba(C.CY, .7));
          ctx.strokeStyle = lg; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke();
          ctx.fillStyle = rgba(C.INK, 1); ctx.beginPath(); ctx.arc(x, y, 1.8, 0, TAU); ctx.fill();
        }
        /* neuronas */
        ctx.font = '10px ' + MONO; ctx.textBaseline = 'middle';
        layers.forEach(function (col, li) { col.forEach(function (p) {
          var edge = li === 0 || li === layers.length - 1, r = edge ? 4.6 : 3.4;
          if (p.act > .05) glow(ctx, p.cx, p.cy, r * 4, C.CY, .3 * p.act);
          ctx.beginPath(); ctx.arc(p.cx, p.cy, r, 0, TAU);
          ctx.fillStyle = rgba(C.BG, .9); ctx.fill();
          ctx.lineWidth = 1.4; ctx.strokeStyle = rgba(p.act > .3 ? C.CY : C.ACC, .55 + .45 * p.act); ctx.stroke();
          if (p.act > .3) { ctx.fillStyle = rgba(C.CY, p.act); ctx.beginPath(); ctx.arc(p.cx, p.cy, r * .45, 0, TAU); ctx.fill(); }
          if (p.label && S.W > 560) { ctx.fillStyle = rgba(C.ACC, .35 + .4 * p.act); ctx.textAlign = 'right'; ctx.fillText(p.label, p.cx - 10, p.cy - 11); ctx.textAlign = 'left'; }
        }); });
        /* tokens generados a la salida */
        ctx.font = '600 10px ' + MONO;
        for (i = words.length - 1; i >= 0; i--) {
          var w = words[i]; w.a -= .55 * S.dt; w.x += 10 * S.dt; w.y -= 6 * S.dt;
          if (w.a <= 0) { words.splice(i, 1); continue; }
          if (w.x > S.W - 10) continue;
          ctx.fillStyle = rgba(C.CY, w.a * .9); ctx.fillText(w.w, Math.min(w.x, S.W - ctx.measureText(w.w).width - 6), w.y);
        }
        if (S.mouse.x > -500) for (n = 0; n < layers.length; n++) layers[n].forEach(function (p) {
          var dx = p.cx - S.mouse.x, dy = p.cy - S.mouse.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d < 150) { ctx.strokeStyle = rgba(C.ACC, .25 * (1 - d / 150)); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(S.mouse.x, S.mouse.y); ctx.lineTo(p.cx, p.cy); ctx.stroke(); }
        });
      }
    };
  }

  /* ============ 2. Espacio de embeddings: búsqueda semántica ============ */
  function Embed(max) {
    var CL = ['facturas', 'contratos', 'manuales', 'correos', 'tickets', 'pedidos', 'actas'];
    var pts = [], cent = [], q = null, qt = 1.5, ang = 0;
    function proj(S, X, Y, Z) {
      var ca = Math.cos(ang), sa = Math.sin(ang), x = X * ca + Z * sa, z = -X * sa + Z * ca;
      var f = 1 / (1 - z * .25), sx = S.W * .4, sy = S.H * .36;
      return { x: S.W / 2 + x * sx * f, y: S.H / 2 + Y * sy * f, z: z, f: f };
    }
    return {
      build: function (S) {
        pts = []; cent = []; q = null;
        var n = clamp(Math.round(S.W * S.H / 3800), 60, max);
        for (var c = 0; c < CL.length; c++) {
          var a = c / CL.length * TAU + rnd(-.2, .2);
          cent.push({ X: Math.cos(a) * rnd(.55, .9), Y: rnd(-.7, .7), Z: Math.sin(a) * rnd(.55, .9), label: CL[c] });
        }
        for (var i = 0; i < n; i++) {
          var k = i % CL.length, C0 = cent[k];
          pts.push({ c: k, X: C0.X + rnd(-.22, .22), Y: C0.Y + rnd(-.22, .22), Z: C0.Z + rnd(-.22, .22), ph: rnd(0, TAU), hit: 0 });
        }
      },
      draw: function (S) {
        var ctx = S.ctx, C = S.C, i;
        ang += S.dt * .06;
        var P = pts.map(function (p) { var r = proj(S, p.X + Math.sin(S.t * .4 + p.ph) * .015, p.Y + Math.cos(S.t * .35 + p.ph) * .015, p.Z); r.p = p; return r; });
        P.sort(function (a, b) { return a.z - b.z; });
        /* consulta que viaja hasta el grupo más parecido */
        qt -= S.dt;
        if (!q && qt < 0) {
          var tc = Math.floor(rnd(0, CL.length)), cc = cent[tc];
          q = { c: tc, sx: rnd(-1.1, 1.1), sy: rnd(-.9, .9), sz: rnd(-.6, .6), tx: cc.X, ty: cc.Y, tz: cc.Z, k: 0, life: 0 };
        }
        var qp = null;
        if (q) {
          q.k = Math.min(1, q.k + S.dt * .55);
          var e = ease(q.k);
          qp = proj(S, q.sx + (q.tx - q.sx) * e, q.sy + (q.ty - q.sy) * e, q.sz + (q.tz - q.sz) * e);
          if (q.k >= 1) q.life += S.dt;
          if (q.life > 2.8) { q = null; qt = rnd(1.2, 2.4); qp = null; }
        }
        /* vecinos más cercanos */
        var nn = [];
        if (qp && q.k > .9) {
          nn = P.filter(function (r) { return r.p.c === q.c; }).map(function (r) { var dx = r.x - qp.x, dy = r.y - qp.y; return { r: r, d: dx * dx + dy * dy }; })
                .sort(function (a, b) { return a.d - b.d; }).slice(0, 6);
          var fade = q.life < 2.2 ? 1 : 1 - (q.life - 2.2) / .6;
          nn.forEach(function (o) { o.r.p.hit = Math.max(o.r.p.hit, fade); });
        }
        for (i = 0; i < P.length; i++) {
          var r = P[i], p = r.p, a = (.25 + .55 * (r.z + 1) / 2) * C.k, s = 1.6 + 1.8 * r.f;
          p.hit *= Math.pow(.4, S.dt);
          if (p.hit > .05) glow(ctx, r.x, r.y, 14, C.CY, .5 * p.hit);
          ctx.fillStyle = rgba(p.hit > .1 ? C.CY : C.ACC, Math.max(a, p.hit));
          ctx.beginPath(); ctx.arc(r.x, r.y, s, 0, TAU); ctx.fill();
        }
        /* etiquetas de cada grupo */
        ctx.font = '10px ' + MONO; ctx.textBaseline = 'middle';
        cent.forEach(function (c0, k) {
          var r = proj(S, c0.X, c0.Y - .32, c0.Z);
          ctx.fillStyle = rgba(C.ACC, (.25 + .35 * (r.z + 1) / 2) * C.k + (q && q.c === k && q.k > .9 ? .3 : 0));
          ctx.fillText(c0.label, r.x - 20, r.y);
        });
        if (qp) {
          nn.forEach(function (o) { ctx.strokeStyle = rgba(C.CY, .6); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(qp.x, qp.y); ctx.lineTo(o.r.x, o.r.y); ctx.stroke(); });
          glow(ctx, qp.x, qp.y, 22, C.CY, .6);
          ctx.fillStyle = rgba(C.INK, 1); ctx.beginPath(); ctx.arc(qp.x, qp.y, 3.4, 0, TAU); ctx.fill();
          ctx.font = '600 10px ' + MONO; ctx.fillStyle = rgba(C.CY, .95);
          ctx.fillText(q.k < .9 ? 'consulta' : 'consulta → ' + CL[q.c], qp.x + 10, qp.y - 12);
        }
      }
    };
  }

  /* ============ 3. Atención de un transformer ============ */
  function Attention() {
    var SENT = [
      [['¿Qué', 'licencias', 'no', 'se', 'usan', '?'], '7 licencias de Copilot sin uso en 30 días'],
      [['Resume', 'el', 'contrato', 'de', 'Acme'], 'Duración 2 años · renovación automática'],
      [['¿Cuánto', 'stock', 'queda', 'del', 'pedido', '2041', '?'], 'Quedan 120 unidades en el almacén 2'],
      [['Clasifica', 'este', 'ticket', 'de', 'IT'], 'Categoría: accesos · prioridad media'],
      [['¿Qué', 'modelo', 'es', 'más', 'barato', '?'], 'Modelo pequeño: mismo acierto, 6 veces menos coste']
    ];
    var si = 0, tok = [], W = [], q = 0, qt = 0, phase = 0, typed = 0, fade = 1, layer = 12, head = 3;
    function setup(S) {
      var s = SENT[si][0], R = region(S), ctx = S.ctx;
      ctx.font = '600 12px ' + MONO;
      var ws = s.map(function (w) { return ctx.measureText(w).width + 18; }), gap = 10;
      var tot = ws.reduce(function (a, b) { return a + b; }, 0) + gap * (s.length - 1);
      var sc = Math.min(1, (R.w - 20) / tot), x = R.x0 + Math.max(10, (R.w - tot * sc) / 2);
      tok = s.map(function (w, i) { var o = { w: w, x: x, bw: ws[i] * sc }; x += (ws[i] + gap) * sc; return o; });
      W = s.map(function (_, i) { var row = [], sum = 0; for (var j = 0; j <= i; j++) { var v = Math.pow(Math.random(), 2.2) + (j === i ? .3 : 0); row.push(v); sum += v; } return row.map(function (v) { return v / sum; }); });
      q = 0; qt = 0; phase = 0; typed = 0; fade = 1; layer = Math.floor(rnd(4, 28)); head = Math.floor(rnd(1, 12));
    }
    return {
      build: function (S) { setup(S); },
      draw: function (S) {
        var ctx = S.ctx, C = S.C, R = region(S), base = S.H * (S.W > 760 ? .70 : .78), i, j;
        qt += S.dt;
        if (phase === 0 && qt > .85) { qt = 0; if (q < tok.length - 1) q++; else phase = 1; }
        if (phase === 1) { typed += S.dt * 22; if (typed > SENT[si][1].length + 30) phase = 2; }
        if (phase === 2) { fade -= S.dt * 1.4; if (fade <= 0) { si = (si + 1) % SENT.length; setup(S); } }
        ctx.globalAlpha = Math.max(0, fade);
        /* rejilla de capas al fondo */
        for (i = 0; i < 5; i++) {
          var lx = R.x0 + R.w * (.08 + i * .2);
          ctx.strokeStyle = rgba(C.ACC, .08 * C.k); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(lx, S.H * .12); ctx.lineTo(lx, base + 40); ctx.stroke();
        }
        /* arcos de atención: dos cabezas */
        for (var h = 0; h < 2; h++) {
          var col = h ? C.CY : C.ACC;
          for (j = 0; j <= q; j++) {
            var a = tok[q], b = tok[j], wgt = W[q][(j + h * 2) % (q + 1)];
            var ax = a.x + a.bw / 2, bx = b.x + b.bw / 2, lift = 26 + Math.abs(ax - bx) * .45 + h * 14;
            ctx.strokeStyle = rgba(col, (.12 + .85 * wgt) * C.k); ctx.lineWidth = .8 + 3.2 * wgt;
            ctx.beginPath(); ctx.moveTo(ax, base - 14); ctx.bezierCurveTo(ax, base - 14 - lift, bx, base - 14 - lift, bx, base - 14); ctx.stroke();
          }
        }
        /* tokens de entrada */
        for (i = 0; i < tok.length; i++) {
          var o = tok[i], on = i === q && phase === 0, seen = i <= q;
          rr(ctx, o.x, base - 12, o.bw, 24, 6);
          ctx.fillStyle = rgba(on ? C.CY : C.ACC, on ? .2 : seen ? .08 : .03); ctx.fill();
          ctx.strokeStyle = rgba(on ? C.CY : C.ACC, seen ? .85 : .35); ctx.lineWidth = 1.2; ctx.stroke();
          ctx.font = '600 12px ' + MONO; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
          ctx.fillStyle = rgba(on ? C.CY : C.ACC, seen ? .95 : .45);
          ctx.fillText(o.w, o.x + o.bw / 2, base + .5, o.bw - 6);
          ctx.textAlign = 'left';
          if (on) glow(ctx, o.x + o.bw / 2, base, 40, C.CY, .25);
        }
        /* barras de probabilidad del siguiente token */
        if (phase === 0 && S.W > 760) {
          var px = R.x0 + R.w * .08, py = S.H * .14;
          ctx.font = '10px ' + MONO; ctx.fillStyle = rgba(C.ACC, .6); ctx.fillText('siguiente token', px, py - 10);
          for (i = 0; i < 4; i++) {
            var pv = [.62, .21, .1, .05][i] * (.9 + .1 * Math.sin(S.t * 3 + i));
            rr(ctx, px, py + i * 14, 120, 6, 3); ctx.fillStyle = rgba(C.ACC, .12); ctx.fill();
            rr(ctx, px, py + i * 14, 120 * pv, 6, 3); ctx.fillStyle = rgba(i ? C.ACC : C.CY, i ? .5 : .9); ctx.fill();
          }
        }
        /* respuesta generada */
        if (phase >= 1) {
          var txt = SENT[si][1].slice(0, Math.floor(typed));
          ctx.font = '600 12px ' + MONO; ctx.textBaseline = 'middle';
          var tx = R.x0 + Math.max(10, R.w * .08), ty = S.H * (S.W > 760 ? .3 : .22);
          ctx.fillStyle = rgba(C.CY, .55); ctx.fillText('respuesta', tx, ty - 22);
          ctx.fillStyle = rgba(C.INK, .95); ctx.fillText(txt, tx, ty, R.w - 30);
          if (Math.floor(S.t * 2.5) % 2 === 0) { var cw = Math.min(ctx.measureText(txt).width, R.w - 30); ctx.fillStyle = rgba(C.CY, .9); ctx.fillRect(tx + cw + 3, ty - 7, 7, 14); }
        }
        ctx.globalAlpha = 1;
        caption(ctx, S, 'ATENCIÓN · CAPA ' + layer + ' · CABEZA ' + head);
      }
    };
  }

  /* ============ 4. Hub de integraciones: la IA llama a tus aplicaciones ============ */
  function Hub() {
    var APPS = ['Outlook', 'Teams', 'SharePoint', 'Drive', 'Gmail', 'ERP', 'CRM', 'SQL'];
    var CALLS = ['search_docs', 'get_pedido', 'send_mail', 'list_tickets', 'read_sheet', 'query_sql', 'crear_tarea', 'get_cliente'];
    var calls = [], ct = 0, cx, cy, Rr, flash = APPS.map(function () { return 0; });
    return {
      build: function (S) {
        var R = region(S);
        cx = S.W > 760 ? R.x0 + R.w * .52 : S.W * .5; cy = S.H * .5;
        Rr = Math.min(S.H * .36, R.w * .4, 240); calls = [];
      },
      draw: function (S) {
        var ctx = S.ctx, C = S.C, i, rot = S.t * .05;
        var pos = APPS.map(function (_, i) { var a = rot + i / APPS.length * TAU; return { x: cx + Math.cos(a) * Rr * 1.15, y: cy + Math.sin(a) * Rr * .82 }; });
        /* órbitas */
        ctx.lineWidth = 1;
        for (i = 1; i <= 3; i++) {
          ctx.strokeStyle = rgba(C.ACC, (.07 + i * .03) * C.k); ctx.setLineDash(i === 3 ? [3, 6] : []);
          ctx.beginPath(); ctx.ellipse(cx, cy, Rr * i / 2.6, Rr * i / 2.6 * .72, 0, 0, TAU); ctx.stroke();
        }
        ctx.setLineDash([]);
        /* radios */
        pos.forEach(function (p) { ctx.strokeStyle = rgba(C.ACC, .16 * C.k); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p.x, p.y); ctx.stroke(); });
        /* llamadas de herramientas */
        ct -= S.dt;
        if (ct < 0) { ct = rnd(.35, .8); var k = Math.floor(rnd(0, APPS.length)); calls.push({ k: k, p: 0, back: false, err: Math.random() < .1, name: CALLS[k], retry: false }); }
        for (i = calls.length - 1; i >= 0; i--) {
          var c = calls[i], P0 = pos[c.k], s = c.back ? 1 - c.p : c.p;
          c.p += S.dt * .7;
          if (c.p >= 1) {
            if (!c.back) { c.back = true; c.p = 0; flash[c.k] = 1; }
            else if (c.err && !c.retry) { c.retry = true; c.err = false; c.back = false; c.p = 0; }
            else { calls.splice(i, 1); continue; }
          }
          var x = cx + (P0.x - cx) * s, y = cy + (P0.y - cy) * s;
          var col = c.back ? (c.err ? C.BAD : c.retry ? C.OK : C.CY) : C.ACC;
          glow(ctx, x, y, 10, col, .6);
          ctx.fillStyle = rgba(col, 1); ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU); ctx.fill();
          if (!c.back && c.p > .15 && c.p < .8 && S.W > 560) { ctx.font = '10px ' + MONO; ctx.fillStyle = rgba(C.ACC, .75); ctx.fillText(c.name + '()', x + 8, y - 8); }
          if (c.back && c.err && S.W > 560) { ctx.font = '10px ' + MONO; ctx.fillStyle = rgba(C.BAD, .85); ctx.fillText('timeout · reintento', x + 8, y - 8); }
        }
        /* aplicaciones */
        pos.forEach(function (p, i) {
          flash[i] *= Math.pow(.2, S.dt);
          if (flash[i] > .05) glow(ctx, p.x, p.y, 40, C.CY, .3 * flash[i]);
          chip(ctx, S, p.x, p.y, APPS[i], flash[i] > .05 ? C.CY : C.ACC, .85, flash[i] > .05);
        });
        /* núcleo */
        glow(ctx, cx, cy, Rr * .45, C.ACC, .22);
        for (i = 0; i < 2; i++) {
          ctx.strokeStyle = rgba(i ? C.CY : C.ACC, .8); ctx.lineWidth = 1.5; ctx.setLineDash([10, 8]); ctx.lineDashOffset = (i ? -1 : 1) * S.t * 20;
          ctx.beginPath(); ctx.arc(cx, cy, 26 + i * 10, 0, TAU); ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.fillStyle = rgba(C.BG, .92); ctx.beginPath(); ctx.arc(cx, cy, 20, 0, TAU); ctx.fill();
        ctx.font = '700 12px ' + MONO; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = rgba(C.CY, 1); ctx.fillText('IA', cx, cy + .5); ctx.textAlign = 'left';
        caption(ctx, S, 'MCP · ' + calls.length + ' LLAMADAS EN CURSO');
      }
    };
  }

  /* ============ 5. Agentes coordinados ============ */
  function Agents() {
    var NAMES = ['lector', 'analista', 'verificador', 'redactor'];
    var TASKS = ['factura #3381', 'pedido #2041', 'ticket #518', 'oferta Acme', 'contrato #77', 'alta usuario'];
    var nodes = [], coord, task = null, done = [], cyc = 0;
    var ST = ['esperando', 'pensando…', 'usando herramienta', 'hecho'];
    return {
      build: function (S) {
        var R = region(S), n = NAMES.length, y = S.H * .66;
        coord = { x: R.x0 + R.w * .5, y: S.H * .24 };
        nodes = NAMES.map(function (nm, i) { return { x: R.x0 + R.w * (.12 + .76 * i / (n - 1)), y: y + (i % 2 ? 10 : -10), name: nm, st: 0, act: 0 }; });
        task = null; done = [];
      },
      draw: function (S) {
        var ctx = S.ctx, C = S.C, i;
        /* nueva tarea */
        if (!task) { task = { name: TASKS[cyc++ % TASKS.length], stage: -1, p: 0, hold: 0 }; nodes.forEach(function (n) { n.st = 0; }); }
        /* enlaces */
        ctx.lineWidth = 1;
        nodes.forEach(function (n, i) {
          ctx.strokeStyle = rgba(C.ACC, .22 * C.k); ctx.beginPath(); ctx.moveTo(coord.x, coord.y); ctx.lineTo(n.x, n.y); ctx.stroke();
          if (i < nodes.length - 1) { var m = nodes[i + 1]; ctx.strokeStyle = rgba(C.ACC, .14 * C.k); ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(m.x, m.y); ctx.stroke(); }
        });
        /* correlación: el verificador cruza su resultado con el del lector */
        var ver = nodes[2], lec = nodes[0], corr = task.stage === 2 && task.p > .2;
        ctx.setLineDash([4, 6]); ctx.lineDashOffset = -S.t * 30;
        ctx.strokeStyle = rgba(corr ? C.CY : C.ACC, corr ? .9 : .14 * C.k); ctx.lineWidth = corr ? 1.6 : 1;
        ctx.beginPath(); ctx.moveTo(lec.x, lec.y + 26); ctx.quadraticCurveTo((lec.x + ver.x) / 2, Math.max(lec.y, ver.y) + 110, ver.x, ver.y + 26); ctx.stroke();
        ctx.setLineDash([]);
        if (corr && S.W > 560) { ctx.font = '10px ' + MONO; ctx.fillStyle = rgba(C.CY, .9); ctx.textAlign = 'center'; ctx.fillText('correlación de resultados', (lec.x + ver.x) / 2, Math.max(lec.y, ver.y) + 84); ctx.textAlign = 'left'; }
        /* avance de la tarea: coordinador → agentes → coordinador */
        var from, to;
        task.p += S.dt * (task.stage === -1 || task.stage === nodes.length ? 1 : .55);
        if (task.stage === -1) { from = coord; to = nodes[0]; }
        else if (task.stage < nodes.length) { from = nodes[task.stage]; to = task.stage < nodes.length - 1 ? nodes[task.stage + 1] : coord; nodes[task.stage].st = task.p < .45 ? 1 : task.p < .8 ? 2 : 3; nodes[task.stage].act = 1; }
        if (task.stage === nodes.length) {
          task.hold += S.dt;
          if (task.hold > 1.6) { done.unshift({ name: task.name, a: 1 }); if (done.length > 4) done.pop(); task = null; }
        } else if (task.p >= 1) {
          if (task.stage >= 0) nodes[task.stage].st = 3;
          task.stage++; task.p = 0;
        }
        if (task && task.stage < nodes.length && from && to) {
          var k = task.stage === -1 ? ease(task.p) : ease(clamp((task.p - .8) / .2, 0, 1));
          var x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k;
          glow(ctx, x, y, 14, C.CY, .6); chip(ctx, S, x, y - 60, task.name, C.CY, .9, true);
          ctx.fillStyle = rgba(C.INK, 1); ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill();
        }
        /* agentes */
        nodes.forEach(function (n) {
          n.act *= Math.pow(.3, S.dt);
          var on = n.st === 1 || n.st === 2, col = n.st === 3 ? C.OK : on ? C.CY : C.ACC;
          if (on) glow(ctx, n.x, n.y, 44, C.CY, .3);
          ctx.fillStyle = rgba(C.BG, .92); ctx.beginPath(); ctx.arc(n.x, n.y, 20, 0, TAU); ctx.fill();
          ctx.strokeStyle = rgba(col, .9); ctx.lineWidth = 1.6; ctx.stroke();
          if (on) { ctx.strokeStyle = rgba(C.CY, .9); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(n.x, n.y, 26, S.t * 4, S.t * 4 + 1.6); ctx.stroke(); }
          ctx.font = '600 11px ' + MONO; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = rgba(col, .95); ctx.fillText(n.st === 3 ? '✓' : '●', n.x, n.y + .5);
          if (S.W > 560) { ctx.fillStyle = rgba(C.ACC, .85); ctx.fillText(n.name, n.x, n.y - 36); ctx.font = '10px ' + MONO; ctx.fillStyle = rgba(col, .75); ctx.fillText(ST[n.st], n.x, n.y + 40); }
          ctx.textAlign = 'left';
        });
        /* coordinador */
        glow(ctx, coord.x, coord.y, 50, C.ACC, .25);
        rr(ctx, coord.x - 58, coord.y - 18, 116, 36, 10);
        ctx.fillStyle = rgba(C.BG, .92); ctx.fill(); ctx.strokeStyle = rgba(C.ACC, .9); ctx.lineWidth = 1.6; ctx.stroke();
        ctx.font = '700 11px ' + MONO; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = rgba(C.INK, .95); ctx.fillText('coordinador', coord.x, coord.y + .5);
        if (task && task.stage === nodes.length) { ctx.fillStyle = rgba(C.OK, .95); ctx.fillText('✓ ' + task.name + ' completado', coord.x, coord.y - 32); }
        ctx.textAlign = 'left';
        if (S.W > 1000) { ctx.font = '10px ' + MONO; done.forEach(function (d, i) { ctx.fillStyle = rgba(C.OK, .7 - i * .15); ctx.fillText('✓ ' + d.name, S.W - 160, S.H * .14 + i * 16); }); }
        caption(ctx, S, 'ORQUESTACIÓN · ' + NAMES.length + ' AGENTES');
      }
    };
  }

  /* ============ 6. Chat con recuperación de documentos ============ */
  function Chat() {
    var CONV = [
      ['¿Cómo reinicio el router de la planta 2?', 'Apaga el equipo 30 s y sigue los pasos 4–7 del procedimiento.', 'manual_red.pdf · p. 12'],
      ['¿Cuántos días de vacaciones me quedan?', 'Te quedan 9 días. Puedes pedirlos desde el portal del empleado.', 'politica_rrhh.docx'],
      ['Par de apriete del modelo X200', '45 N·m en los tornillos M8, según la ficha técnica rev. C.', 'ficha_X200.pdf · p. 3'],
      ['Resume el acta de la reunión de ayer', 'Se aprobó el piloto y la revisión de licencias queda para el día 15.', 'acta_comite.docx']
    ];
    var DOCS = ['manual_red.pdf', 'politica_rrhh.docx', 'ficha_X200.pdf', 'acta_comite.docx', 'wiki/soporte', 'tickets_2025'];
    var msgs = [], ci = 0, step = 0, timer = 0, scroll = 0;
    function wrap(ctx, text, max) {
      var w = text.split(' '), lines = [], cur = '';
      w.forEach(function (x) { var t = cur ? cur + ' ' + x : x; if (ctx.measureText(t).width > max && cur) { lines.push(cur); cur = x; } else cur = t; });
      if (cur) lines.push(cur); return lines;
    }
    return {
      build: function (S) { msgs = []; step = 0; timer = 0; scroll = 0; },
      draw: function (S) {
        var ctx = S.ctx, C = S.C, R = region(S), i;
        var pw = Math.min(400, R.w - 30), px = S.W > 760 ? R.x0 + (R.w - pw) * .35 : (S.W - pw) / 2, bottom = S.H - 40;
        var docX = Math.min(S.W - 70, px + pw + 70), showDocs = S.W > 1000;
        timer += S.dt;
        var cv = CONV[ci];
        if (step === 0 && timer > .6) { msgs.push({ who: 'u', text: cv[0], a: 0 }); step = 1; timer = 0; }
        else if (step === 1 && timer > .8) { msgs.push({ who: 'b', text: '', full: cv[1], src: cv[2], a: 0, typing: true, k: 0 }); step = 2; timer = 0; }
        else if (step === 2) { var m = msgs[msgs.length - 1]; if (timer > 1.1) { m.typing = false; m.k += S.dt * 38; if (m.k >= m.full.length) { m.k = m.full.length; step = 3; timer = 0; } } m.text = m.full.slice(0, Math.floor(m.k)); }
        else if (step === 3 && timer > 2.4) { step = 0; timer = 0; ci = (ci + 1) % CONV.length; }
        /* documentos de origen */
        if (showDocs) {
          ctx.font = '10px ' + MONO; ctx.textBaseline = 'middle';
          DOCS.forEach(function (d, i) {
            var y = S.H * .16 + i * ((S.H * .68) / (DOCS.length - 1)), act = step === 2 && msgs.length && d === cv[2].split(' ')[0];
            rr(ctx, docX - 8, y - 12, 18, 24, 3); ctx.strokeStyle = rgba(act ? C.CY : C.ACC, act ? .95 : .35); ctx.lineWidth = 1.2; ctx.stroke();
            ctx.beginPath(); ctx.moveTo(docX - 4, y - 4); ctx.lineTo(docX + 6, y - 4); ctx.moveTo(docX - 4, y + 2); ctx.lineTo(docX + 4, y + 2); ctx.stroke();
            ctx.fillStyle = rgba(act ? C.CY : C.ACC, act ? .95 : .4); ctx.fillText(d, docX + 18, y);
            if (act) {
              var lg = ctx.createLinearGradient(docX - 10, y, px + pw, bottom - 60);
              lg.addColorStop(0, rgba(C.CY, .8)); lg.addColorStop(1, rgba(C.CY, 0));
              ctx.strokeStyle = lg; ctx.setLineDash([4, 5]); ctx.lineDashOffset = S.t * 30; ctx.beginPath(); ctx.moveTo(docX - 10, y); ctx.lineTo(px + pw - 20, bottom - 50); ctx.stroke(); ctx.setLineDash([]);
            }
          });
        }
        /* mensajes, de abajo arriba */
        ctx.font = '12px Inter, system-ui, sans-serif'; ctx.textBaseline = 'top';
        var y = bottom, lh = 17;
        for (i = msgs.length - 1; i >= 0; i--) {
          var m = msgs[i]; m.a = Math.min(1, m.a + S.dt * 3);
          var bw = pw * .78, lines = m.typing ? [] : wrap(ctx, m.text || ' ', bw - 24);
          var bh = (m.typing ? 1 : lines.length) * lh + 18 + (m.src && !m.typing && m.text === m.full ? 24 : 0);
          y -= bh + 12;
          if (y < 10) { msgs.splice(0, i + 1); break; }
          var bx = m.who === 'u' ? px + pw - bw : px, col = m.who === 'u' ? C.ACC : C.CY;
          ctx.globalAlpha = m.a;
          rr(ctx, bx, y + (1 - m.a) * 8, bw, bh, 12);
          ctx.fillStyle = rgba(col, m.who === 'u' ? .14 : .08); ctx.fill(); ctx.strokeStyle = rgba(col, .6); ctx.lineWidth = 1; ctx.stroke();
          if (m.typing) {
            for (var d = 0; d < 3; d++) { ctx.fillStyle = rgba(C.CY, .4 + .5 * Math.max(0, Math.sin(S.t * 6 - d * .7))); ctx.beginPath(); ctx.arc(bx + 18 + d * 10, y + bh / 2, 3, 0, TAU); ctx.fill(); }
          } else {
            ctx.fillStyle = rgba(C.INK, .95);
            lines.forEach(function (l, k) { ctx.fillText(l, bx + 12, y + 9 + k * lh); });
            if (m.src && m.text === m.full) {
              ctx.font = '10px ' + MONO; ctx.fillStyle = rgba(C.CY, .85); ctx.fillText('fuente: ' + m.src, bx + 12, y + 9 + lines.length * lh + 6);
              ctx.font = '12px Inter, system-ui, sans-serif';
            }
          }
          ctx.globalAlpha = 1;
        }
        caption(ctx, S, 'RAG · RESPUESTAS CON FUENTE');
      }
    };
  }

  /* ============ 7. Monitorización: métricas, alertas y resolución ============ */
  function Monitor() {
    var SER = [
      { name: 'latencia (ms)', base: .35, noise: .08, th: .78 },
      { name: 'tokens / min', base: .5, noise: .14, th: .92 },
      { name: 'GPU %', base: .45, noise: .1, th: .85 }
    ];
    var ALERTS = ['TIMEOUT API', 'TOKEN CADUCADO', 'GPU AL 95 %', 'SYNC FALLIDA', 'ERROR 500', 'COLA SATURADA'];
    var N = 90, acc = 0, ev = [];
    return {
      build: function (S) {
        SER.forEach(function (s) { s.v = []; for (var i = 0; i < N; i++) s.v.push(s.base + rnd(-s.noise, s.noise)); s.spike = 0; });
        ev = [];
      },
      draw: function (S) {
        var ctx = S.ctx, C = S.C, R = region(S), i;
        acc += S.dt;
        if (acc > .09) {
          acc = 0;
          SER.forEach(function (s, k) {
            var last = s.v[s.v.length - 1], nv = last + (s.base - last) * .2 + rnd(-s.noise, s.noise) * .6;
            if (s.spike > 0) { nv = s.th + .1 + rnd(0, .06); s.spike--; }
            else if (Math.random() < .006) { s.spike = 6; ev.push({ s: k, x: N - 1, label: pick(ALERTS), t: 0 }); }
            s.v.push(clamp(nv, .05, 1)); s.v.shift();
          });
          ev.forEach(function (e) { e.x--; }); ev = ev.filter(function (e) { return e.x > -2; });
        }
        ev.forEach(function (e) { e.t += S.dt; });
        var gx = R.x0 + 20, gw = R.w - 40, gh = Math.min(90, (S.H - 110) / 3 - 18), gy = S.H * .12;
        SER.forEach(function (s, k) {
          var y0 = gy + k * (gh + 34);
          ctx.font = '10px ' + MONO; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = rgba(C.ACC, .7); ctx.fillText(s.name, gx, y0 - 8);
          rr(ctx, gx, y0, gw, gh, 6); ctx.strokeStyle = rgba(C.ACC, .18 * C.k); ctx.lineWidth = 1; ctx.stroke();
          for (i = 1; i < 4; i++) { ctx.strokeStyle = rgba(C.ACC, .06 * C.k); ctx.beginPath(); ctx.moveTo(gx, y0 + gh * i / 4); ctx.lineTo(gx + gw, y0 + gh * i / 4); ctx.stroke(); }
          var ty = y0 + gh * (1 - s.th);
          ctx.setLineDash([4, 5]); ctx.strokeStyle = rgba(C.WARN, .55); ctx.beginPath(); ctx.moveTo(gx, ty); ctx.lineTo(gx + gw, ty); ctx.stroke(); ctx.setLineDash([]);
          ctx.beginPath();
          for (i = 0; i < N; i++) { var x = gx + gw * i / (N - 1), y = y0 + gh * (1 - s.v[i]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
          ctx.strokeStyle = rgba(k === 1 ? C.CY : C.ACC, .9); ctx.lineWidth = 1.6; ctx.stroke();
          ctx.lineTo(gx + gw, y0 + gh); ctx.lineTo(gx, y0 + gh); ctx.closePath();
          var g = ctx.createLinearGradient(0, y0, 0, y0 + gh); g.addColorStop(0, rgba(k === 1 ? C.CY : C.ACC, .18)); g.addColorStop(1, rgba(C.ACC, 0));
          ctx.fillStyle = g; ctx.fill();
          var lx = gx + gw, ly = y0 + gh * (1 - s.v[N - 1]);
          glow(ctx, lx, ly, 10, C.CY, .6); ctx.fillStyle = rgba(C.INK, 1); ctx.beginPath(); ctx.arc(lx, ly, 2.4, 0, TAU); ctx.fill();
          ev.filter(function (e) { return e.s === k; }).forEach(function (e) {
            var ex = gx + gw * e.x / (N - 1), ey = y0 + gh * (1 - s.v[clamp(e.x, 0, N - 1)]) , fixed = e.t > 2.2, col = fixed ? C.OK : C.BAD;
            if (!fixed) glow(ctx, ex, ey, 16 + 6 * Math.sin(S.t * 8), C.BAD, .5);
            ctx.fillStyle = rgba(col, 1); ctx.beginPath(); ctx.arc(ex, ey, 3.2, 0, TAU); ctx.fill();
            if (S.W > 560) { ctx.font = '600 10px ' + MONO; ctx.fillStyle = rgba(col, .95); ctx.fillText(fixed ? '✓ resuelto' : '⚠ ' + e.label, Math.min(ex + 8, gx + gw - 110), Math.max(y0 + 12, ey - 8)); }
          });
        });
        var open = ev.filter(function (e) { return e.t <= 2.2; }).length;
        caption(ctx, S, open ? 'ALERTAS ABIERTAS · ' + open : 'TODOS LOS SISTEMAS OPERATIVOS · 99,9 %');
      }
    };
  }

  /* ============ 8. Costes: licencias sin uso y modelos más eficientes ============ */
  function Cost() {
    var ROWS = ['Copilot', 'Gemini', 'Claude', 'ChatGPT'];
    var seats = [], scan = -1, hist = [], cost = 1, hold = 0, mode = 0, mt = 0;
    var MODELS = [['modelo grande', 1], ['modelo mediano', .45], ['modelo pequeño', .16]];
    function reset() {
      seats = ROWS.map(function () { var r = []; for (var i = 0; i < 12; i++) r.push({ s: Math.random() < .3 ? 1 : 0, f: 0 }); return r; });
      scan = -1; cost = 1; hist = []; for (var i = 0; i < 60; i++) hist.push(1); hold = 0; mode = 0; mt = 0;
    }
    return {
      build: function (S) { reset(); },
      draw: function (S) {
        var ctx = S.ctx, C = S.C, R = region(S), i, j;
        var gx = R.x0 + 20, gw = R.w - 40, cell = clamp(Math.floor((gw - 90) / 12) - 4, 10, 20), gy = S.H * .12;
        /* barrido de revisión */
        scan += S.dt * .35;
        var idle = 0, total = 0, rec = 0;
        ROWS.forEach(function (nm, r) {
          var y = gy + r * (cell + 12);
          ctx.font = '10px ' + MONO; ctx.textBaseline = 'middle'; ctx.fillStyle = rgba(C.ACC, .75); ctx.fillText(nm, gx, y + cell / 2);
          seats[r].forEach(function (s, c) {
            var x = gx + 80 + c * (cell + 4); total++;
            if (s.s === 1 && scan > r + c / 12 + .1) { s.s = 2; s.f = 1; }
            if (s.s === 1) idle++; if (s.s === 2) rec++;
            s.f *= Math.pow(.3, S.dt);
            rr(ctx, x, y, cell, cell, 3);
            if (s.s === 0) { ctx.fillStyle = rgba(C.ACC, .55); ctx.fill(); }
            else if (s.s === 1) { ctx.strokeStyle = rgba(C.WARN, .55 + .4 * Math.sin(S.t * 4 + c)); ctx.lineWidth = 1.4; ctx.stroke(); }
            else { ctx.setLineDash([2, 3]); ctx.strokeStyle = rgba(C.OK, .7); ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]); if (s.f > .05) glow(ctx, x + cell / 2, y + cell / 2, 18, C.OK, .6 * s.f); }
          });
          if (scan > r && scan < r + 1.2) { var sx = gx + 80 + (scan - r) * 12 * (cell + 4); ctx.strokeStyle = rgba(C.CY, .9); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, y - 3); ctx.lineTo(sx, y + cell + 3); ctx.stroke(); }
        });
        /* leyenda */
        var ly = gy + ROWS.length * (cell + 12) + 6;
        if (S.W > 560) {
          ctx.font = '10px ' + MONO;
          [[C.ACC, 'en uso'], [C.WARN, 'sin uso'], [C.OK, 'reasignada']].forEach(function (l, k) {
            var x = gx + 80 + k * 110; ctx.fillStyle = rgba(l[0], .9); ctx.fillRect(x, ly, 8, 8); ctx.fillText(l[1], x + 14, ly + 4);
          });
        }
        /* selección de modelo por tarea */
        mt += S.dt; if (mt > 2.2 && mode < MODELS.length - 1 && scan > ROWS.length) { mt = 0; mode++; }
        var my = ly + 34;
        if (S.W > 560) {
          ctx.font = '10px ' + MONO; ctx.fillStyle = rgba(C.ACC, .7); ctx.fillText('modelo para la tarea', gx, my);
          MODELS.forEach(function (m, k) {
            var x = gx + 230 + k * 132, on = k === mode;
            chip(ctx, S, x, my, m[0], on ? C.CY : C.ACC, on ? .95 : .35, on);
          });
        }
        /* curva de coste mensual */
        var target = (1 - .6 * rec / Math.max(1, total)) * (.8 + .2 * MODELS[mode][1]);
        cost += (target - cost) * Math.min(1, S.dt * 1.5);
        if (Math.floor(S.t * 10) !== Math.floor((S.t - S.dt) * 10)) { hist.push(cost); hist.shift(); }
        var cy0 = my + 34, ch = clamp(S.H - cy0 - 60, 50, 130);
        ctx.font = '10px ' + MONO; ctx.fillStyle = rgba(C.ACC, .7); ctx.fillText('coste mensual de IA', gx, cy0 - 6);
        rr(ctx, gx, cy0, gw, ch, 6); ctx.strokeStyle = rgba(C.ACC, .16 * C.k); ctx.lineWidth = 1; ctx.stroke();
        ctx.beginPath();
        for (i = 0; i < hist.length; i++) { var x = gx + gw * i / (hist.length - 1), y = cy0 + ch * (1.15 - hist[i]) / .85 * .9; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.strokeStyle = rgba(C.CY, .95); ctx.lineWidth = 1.8; ctx.stroke();
        ctx.lineTo(gx + gw, cy0 + ch); ctx.lineTo(gx, cy0 + ch); ctx.closePath();
        var g = ctx.createLinearGradient(0, cy0, 0, cy0 + ch); g.addColorStop(0, rgba(C.CY, .18)); g.addColorStop(1, rgba(C.CY, 0)); ctx.fillStyle = g; ctx.fill();
        var save = Math.round((1 - cost) * 100);
        ctx.font = '700 14px ' + MONO; ctx.textAlign = 'right'; ctx.fillStyle = rgba(C.OK, .95);
        ctx.fillText('−' + save + ' %', gx + gw - 10, cy0 + 18); ctx.textAlign = 'left';
        /* reinicio del ciclo */
        if (mode === MODELS.length - 1 && idle === 0) { hold += S.dt; if (hold > 4) reset(); }
        caption(ctx, S, 'LICENCIAS SIN USO · ' + idle + ' · REASIGNADAS · ' + rec);
      }
    };
  }

  var SCENES = {
    neural: function (o) { return Neural(o.max || 3); }, embed: function (o) { return Embed(o.max || 260); },
    attention: Attention, hub: Hub, agents: Agents, chat: Chat, monitor: Monitor, cost: Cost
  };

  function start(kind, host, cv, opts) {
    if (!host || !cv || !cv.getContext) return;
    opts = opts || {};
    var scene = (SCENES[kind] || SCENES.neural)(opts);
    var ctx = cv.getContext('2d'), reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var S = { ctx: ctx, W: 0, H: 0, t: 0, dt: 1 / 60, mouse: { x: -999, y: -999 }, C: palette() };
    var visible = true, raf = 0, last = 0, n = 0;
    function size() {
      var r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
      S.W = r.width; S.H = r.height; cv.width = Math.max(1, Math.round(S.W * d)); cv.height = Math.max(1, Math.round(S.H * d));
      ctx.setTransform(d, 0, 0, d, 0, 0); S.C = palette(); scene.build(S);
    }
    function still() { for (var i = 0; i < 300; i++) { S.dt = 1 / 30; S.t += S.dt; ctx.clearRect(0, 0, S.W, S.H); scene.draw(S); } }
    function tick(now) {
      raf = 0;
      S.dt = clamp((now - last) / 1000, .001, .05); last = now; S.t += S.dt;
      if (n++ % 60 === 0) S.C = palette();
      ctx.clearRect(0, 0, S.W, S.H); scene.draw(S);
      if (visible && !document.hidden) raf = requestAnimationFrame(tick);
    }
    function go() { if (!reduce && !raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } }
    size();
    if (reduce) still(); else go();
    host.addEventListener('mousemove', function (e) { var r = cv.getBoundingClientRect(); S.mouse.x = e.clientX - r.left; S.mouse.y = e.clientY - r.top; });
    host.addEventListener('mouseleave', function () { S.mouse.x = S.mouse.y = -999; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; go(); }).observe(host);
    document.addEventListener('visibilitychange', go);
    var rt = 0;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { size(); if (reduce) still(); }, 120); });
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', function () { S.C = palette(); if (reduce) still(); });
  }

  window.AIBG = { start: start };
})();
