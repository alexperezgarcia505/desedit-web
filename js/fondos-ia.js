/* desedit · fondo único animado: aurora suave + red de nodos con pulsos (estética del chatbot) */
(function () {
  'use strict';
  var root = document.documentElement, mq = matchMedia('(prefers-color-scheme: dark)');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  try { var saved = localStorage.getItem('de-theme'); if (saved) root.setAttribute('data-theme', saved); } catch (e) {}
  function isDark() { var t = root.getAttribute('data-theme'); return t ? t === 'dark' : mq.matches; }

  function start(name, el, cv) {
    if (!el || !cv) return;
    var ctx = cv.getContext('2d'), W = 0, H = 0, nodes = [], waves = [], vis = true, raf = 0, last = 0, t = 0;
    var seed = String(name || '').split('').reduce(function (a, c) { return a + c.charCodeAt(0); }, 0);
    var m = { x: -999, y: -999, sx: 0, sy: 0, on: false };
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function size() {
      var r = el.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      nodes = []; var n = Math.min(110, Math.round(W * H / 9000));
      for (var i = 0; i < n; i++) { var z = rnd(.35, 1); nodes.push({ x: rnd(0, W), y: rnd(0, H), z: z, vx: rnd(-14, 14) * z, vy: rnd(-14, 14) * z, ox: 0, oy: 0, a: 0 }); }
      draw(0);
    }
    function rgba(c, a) { return 'rgba(' + c + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')'; }
    function glow(x, y, r, c, a) {
      var g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    function fade(x) { return W < 760 ? .55 : .3 + .7 * Math.min(1, x / (W * .65)); }
    function draw(dt) {
      dt *= .45; t += dt; var dark = isDark(), R = Math.max(W, H) * .5, s = seed % 7, i, j;
      var blue = dark ? '124,165,255' : '49,95,244', vio = dark ? '167,139,250' : '117,84,233', cyan = dark ? '34,211,238' : '8,145,178';
      m.sx += ((m.on ? m.x : W * .75) - m.sx) * Math.min(1, dt * 5); m.sy += ((m.on ? m.y : H * .4) - m.sy) * Math.min(1, dt * 5);
      var px = (m.sx / W - .5) || 0, py = (m.sy / H - .5) || 0;
      ctx.clearRect(0, 0, W, H);
      glow(W * (.78 + .14 * Math.sin(t * .27 + s)) + px * 40, H * (.25 + .2 * Math.cos(t * .31)), R, blue, dark ? .26 : .22);
      glow(W * (.5 + .2 * Math.cos(t * .23 + s)) - px * 60, H * (.9 + .12 * Math.sin(t * .29)), R * .85, vio, dark ? .24 : .2);
      glow(W * (.12 + .12 * Math.sin(t * .21)), H * (.7 + .2 * Math.cos(t * .25 + s)), R * .7, cyan, dark ? .16 : .15);
      /* cintas de señal que se curvan hacia el cursor */
      [blue, vio, cyan].forEach(function (c, k) {
        for (var l = 0; l < 5; l++) {
          ctx.beginPath();
          for (var x = 0; x <= W + 16; x += 16) {
            var pull = m.on ? Math.exp(-Math.pow((x - m.sx) / 170, 2)) : 0;
            var y = H * (.68 + .1 * k) + Math.sin(x * .006 + t * (.6 + k * .25) + l * .22 + s) * (34 + k * 9) + Math.sin(x * .013 - t * .4 + k) * 14 + l * 7;
            y += (m.sy - y) * pull * .2;
            x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.strokeStyle = rgba(c, (dark ? .22 : .3) * (1 - l * .16)); ctx.lineWidth = 1; ctx.stroke();
        }
      });
      waves = waves.filter(function (w) { w.r += 200 * dt; return w.r < 70; });
      nodes.forEach(function (p) {
        p.x = (p.x + p.vx * dt + W) % W; p.y = (p.y + p.vy * dt + H) % H;
        var X = p.x + px * 18 * p.z, Y = p.y + py * 12 * p.z, dx = X - m.x, dy = Y - m.y, d = Math.hypot(dx, dy) || 1;
        var f = m.on && d < 170 ? (1 - d / 170) * 18 : 0, tx = dx / d * f, ty = dy / d * f;
        p.a *= Math.pow(.15, dt);
        waves.forEach(function (w) {
          var wx = X - w.x, wy = Y - w.y, wd = Math.hypot(wx, wy) || 1, q = Math.max(0, 1 - Math.abs(wd - w.r) / 20) * (1 - w.r / 70);
          tx += wx / wd * q * 8; ty += wy / wd * q * 8; p.a = Math.max(p.a, q * .5);
        });
        p.ox += (tx - p.ox) * Math.min(1, dt * 8); p.oy += (ty - p.oy) * Math.min(1, dt * 8);
        p.X = X + p.ox; p.Y = Y + p.oy;
      });
      for (i = 0; i < nodes.length; i++) {
        var a = nodes[i];
        for (j = i + 1; j < nodes.length; j++) {
          var b = nodes[j], d = Math.hypot(a.X - b.X, a.Y - b.Y);
          if (d > 120 || Math.abs(a.z - b.z) > .35) continue;
          var al = (1 - d / 120) * (dark ? .45 : .6) * a.z * fade(a.X) + Math.max(a.a, b.a) * .4;
          ctx.strokeStyle = rgba(blue, al); ctx.lineWidth = a.z; ctx.beginPath(); ctx.moveTo(a.X, a.Y); ctx.lineTo(b.X, b.Y); ctx.stroke();
          if ((i + j * 3 + seed) % 9 === 0) { var q = (t * .6 + i * .13) % 1; glow(a.X + (b.X - a.X) * q, a.Y + (b.Y - a.Y) * q, 7, cyan, al * 2.5); }
        }
        var md = m.on ? Math.hypot(a.X - m.x, a.Y - m.y) : 999;
        if (md < 200) { ctx.strokeStyle = rgba(vio, (1 - md / 200) * .8); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(a.X, a.Y); ctx.stroke(); }
        if (a.z > .8) glow(a.X, a.Y, 11 + a.a * 14, vio, .35 + a.a * .4);
        ctx.fillStyle = rgba(blue, (.45 + a.z * .5) * fade(a.X) + a.a); ctx.beginPath(); ctx.arc(a.X, a.Y, a.z * 2.4 + a.a * 2, 0, 7); ctx.fill();
      }
      waves.forEach(function (w) { ctx.strokeStyle = rgba(cyan, .45 * (1 - w.r / 70)); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, 7); ctx.stroke(); });
    }
    function loop(now) {
      draw(Math.min(.05, (now - last) / 1000 || 0)); last = now;
      raf = vis && !document.hidden && !still ? requestAnimationFrame(loop) : 0;
    }
    function run() { if (!raf && vis && !document.hidden && !still) { last = performance.now(); raf = requestAnimationFrame(loop); } }
    function at(e) { var r = el.getBoundingClientRect(); m.x = e.clientX - r.left; m.y = e.clientY - r.top; m.on = !still; }
    el.addEventListener('pointermove', at);
    el.addEventListener('pointerdown', function (e) { if (still) return; at(e); waves.push({ x: m.x, y: m.y, r: 0 }); });
    ['pointerleave', 'pointercancel'].forEach(function (n) { el.addEventListener(n, function () { m.on = false; }); });
    el.addEventListener('pointerup', function (e) { if (e.pointerType === 'touch') m.on = false; });
    addEventListener('resize', size);
    document.addEventListener('visibilitychange', run);
    new MutationObserver(function () { draw(0); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    mq.addEventListener('change', function () { draw(0); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; run(); }).observe(el);
    size(); run();
  }

  document.addEventListener('DOMContentLoaded', function () {
    var header = document.querySelector('header'); if (!header) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'de-theme';
    function label() {
      b.textContent = isDark() ? '☀' : '☾';
      var en = root.lang === 'en';
      b.setAttribute('aria-label', isDark() ? (en ? 'Light mode' : 'Modo claro') : (en ? 'Dark mode' : 'Modo oscuro'));
    }
    b.onclick = function () {
      var v = isDark() ? 'light' : 'dark'; root.setAttribute('data-theme', v);
      try { localStorage.setItem('de-theme', v); } catch (e) {}
      label();
    };
    mq.addEventListener('change', label); label(); document.body.appendChild(b);
  });

  window.AIBG = { start: start };
})();
