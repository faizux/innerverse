(function () {
  var SCENES = window.IV_SCENES, PATTERNS = window.IV_PATTERNS, DURATIONS = window.IV_DURATIONS;
  var Panel = window.IVUI.Panel, D = window.IVUI.D, SOUNDS = window.IVMixer.SOUNDS;
  var sceneEl = document.getElementById('scene'), uiRoot = document.getElementById('uiRoot');
  var orbHolder = document.getElementById('orbHolder'), orbEl = document.getElementById('orb');
  var body = document.body;

  /* ---------- Persistence (this device only) ---------- */
  var PREF_KEY = 'innervrse.prefs.v4', STAT_KEY = 'innervrse.stats.v3';
  function load(key, fb) { try { return Object.assign({}, fb, JSON.parse(localStorage.getItem(key) || '{}')); } catch (e) { return fb; } }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  function sceneById(id) { return SCENES.filter(function (s) { return s.id === id; })[0]; }
  var prefs = load(PREF_KEY, { scene: 'beach', pattern: 'calm', duration: 5, chime: true, muted: false });
  if (!sceneById(prefs.scene)) prefs.scene = SCENES[0].id;
  if (!PATTERNS[prefs.pattern]) prefs.pattern = 'calm';
  var stats = load(STAT_KEY, { sessions: 0, seconds: 0, days: [], last: null, perScene: {} });

  /* ---------- Audio ---------- */
  var mixer = new window.IVMixer();
  mixer.muted = prefs.muted;
  var mix = {};

  /* ---------- Images ---------- */
  var imgs = {};
  function img(src) {
    if (!imgs[src]) { var i = new Image(); i.onload = function () { redrawAll(); }; i.src = src; imgs[src] = i; }
    return imgs[src];
  }

  /* ---------- State ---------- */
  var S = { screen: 'splash', tab: 'worlds', page: 0, uiHidden: false, inVR: false };
  var pacer = null, elapsed = 0, target = 0, counted = false, lastSessionSeconds = 0;
  var ui = null, P = {};

  /* Panel placement copied from the original home.html (htmlembed at 256 px per metre). */
  var PPU = 256;
  function makePanels() {
    ui = sceneEl.components['iv-ui'];
    P.splash = ui.add(new Panel(uiRoot, { name: 'splash', R: 4.4, arc: [-40, 40], y: 1.5, h: 3.6, ppm: PPU, ss: 2, order: 11, draw: drawSplash }));
    P.header = ui.add(new Panel(uiRoot, { name: 'header', flat: true, w: 4.91, h: 0.63, pos: [0.06, 3.9, -4.95], ppm: PPU, ss: 2, order: 6, draw: drawHeader }));
    P.nav = ui.add(new Panel(uiRoot, { name: 'nav', flat: true, w: 1.3125, h: 3.3125, pos: [-2.8, 1.5, -4], rot: 45, ppm: PPU, ss: 2, order: 11, draw: drawNav }));
    P.center = ui.add(new Panel(uiRoot, { name: 'center', flat: true, w: 4.3125, h: 3.3125, pos: [0, 1.5, -4.4], ppm: PPU, ss: 2, order: 11, draw: drawCenter }));
    P.mixer = ui.add(new Panel(uiRoot, { name: 'mixer', flat: true, w: 1.3125, h: 3.3125, pos: [2.8, 1.5, -4], rot: -45, ppm: PPU, ss: 2, order: 11, draw: drawMixer }));
    P.bar = ui.add(new Panel(uiRoot, { name: 'bar', flat: true, w: 3.8, h: 0.72, pos: [0.115, -0.6, -4.05], ppm: PPU, ss: 2, order: 14, draw: drawBar }));
    ui.onClick = onClick;
  }

  function redrawAll() { for (var k in P) P[k].redraw(); }

  var extras = [];   // original backdrop + wandering kid, faded together with the menu panels
  function layout() {
    var menuUp = S.screen !== 'splash' && !S.uiHidden;
    P.splash.show(S.screen === 'splash');
    ['header', 'nav', 'center', 'mixer'].forEach(function (k) { P[k].show(menuUp); });
    P.bar.show(S.screen !== 'splash');
    orbHolder.setAttribute('visible', S.screen === 'session' && S.uiHidden);
    redrawAll();
  }
  function stepExtras() {
    var o = P.nav ? P.nav.opacity : 0;
    extras.forEach(function (e) {
      var m = e.getObject3D('mesh'); if (!m) return;
      m.material.opacity = o * (e.id === 'backdropCurve' ? 0.95 : 1);
      m.renderOrder = e.id === 'backdropCurve' ? 4 : 20;
      m.material.depthTest = false;   // UI floats above the world (water/terrain must not cut it)
      e.object3D.visible = (e.id === 'kid' ? P.nav.opacity : o) > 0.001;
      if (e.id === 'kid') m.material.opacity = P.nav.opacity;
    });
  }

  /* ---------- Original 2022 visual language (style.css) ---------- */
  var TEAL = '#0B5467', BTN = 'rgba(11, 85, 103, 0.87)', CARD = 'rgba(159, 226, 191, 0.30)';
  var FONT = 'Roboto, -apple-system, "Segoe UI", Arial, sans-serif';
  var PAD = 40, CW = 1024;   // .dark padding and .main content width
  function rtext(c, s, x, y, o) {
    o = o || {};
    c.font = (o.weight || 700) + ' ' + (o.size || 32) + 'px ' + FONT;
    c.textAlign = o.align || 'center'; c.textBaseline = o.base || 'alphabetic';
    if (o.shadow !== false) { c.shadowColor = TEAL; c.shadowBlur = 10; }
    c.fillStyle = o.color || '#fff'; c.fillText(s, x, y);
    c.shadowBlur = 0; c.shadowColor = 'transparent';
  }
  function tw(c, s, size, weight) { c.font = (weight || 400) + ' ' + size + 'px ' + FONT; return c.measureText(s).width; }
  function rwrap(c, s, x, y, maxW, lh, o) {
    o = o || {}; c.font = (o.weight || 400) + ' ' + (o.size || 32) + 'px ' + FONT;
    var words = s.split(' '), line = '';
    for (var i = 0; i < words.length; i++) {
      var t = line ? line + ' ' + words[i] : words[i];
      c.font = (o.weight || 400) + ' ' + (o.size || 32) + 'px ' + FONT;
      if (c.measureText(t).width > maxW && line) { rtext(c, line, x, y, Object.assign({ align: 'left' }, o)); line = words[i]; y += lh; } else line = t;
    }
    if (line) rtext(c, line, x, y, Object.assign({ align: 'left' }, o));
    return y + lh;
  }
  function card(c, p) { D.rr(c, 0, 0, p.w, p.h, 50); c.fillStyle = CARD; c.fill(); }
  // a.button / a.cbutton: teal, radius 20, white text; hover turns white with grey text; active glows.
  function obtn(c, p, id, label, x, y, w, h, o) {
    o = o || {};
    var hov = p.hover && p.hover.id === id && (o.data === undefined || p.hover.data === o.data), on = !!o.active;
    if (on) { c.shadowColor = '#00d2ff'; c.shadowBlur = 40; }
    D.rr(c, x, y, w, h, o.r || 20);
    c.fillStyle = (on || hov) ? '#ffffff' : (o.fill || BTN); c.fill();
    c.shadowBlur = 0; c.shadowColor = 'transparent';
    if (label) rtext(c, label, x + w / 2, y + h / 2 + 2, { base: 'middle', size: o.size || 32, weight: o.weight || 400, color: on ? TEAL : hov ? '#888' : '#fff', shadow: !(on || hov) });
    p.hit(id, x, y, w, h, o.data);
  }
  // .cbutton sized to its text (padding 20px 30px)
  function cbtn(c, p, id, label, xRight, y, o) {
    o = o || {}; var w = tw(c, label, o.size || 32) + 60;
    obtn(c, p, id, label, xRight - w, y, w, o.h || 77, Object.assign({ fill: TEAL }, o));
    return xRight - w;
  }
  // a.pageno: white pill at 60% with teal 22px text
  function pill(c, x, y, s, o) {
    o = o || {}; var w = tw(c, s, o.size || 22, 400) + 40, h = o.h || 46;
    if (o.right) x -= w; if (o.center) x -= w / 2;
    D.rr(c, x, y, w, h, h / 2); c.fillStyle = 'rgba(255,255,255,0.6)'; c.fill();
    rtext(c, s, x + w / 2, y + h / 2 + 1, { base: 'middle', size: o.size || 22, weight: 400, color: TEAL, shadow: false });
    return w;
  }
  // The glowing blue-to-green pill of the original HIDE UI / sound buttons.
  function gpill(c, p, id, label, x, y, w, h) {
    var hov = p.hover && p.hover.id === id;
    c.shadowColor = hov ? 'rgba(95, 242, 160, 0.95)' : 'rgba(95, 242, 160, 0.6)'; c.shadowBlur = hov ? 26 : 16;
    var g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#3b7bf8'); g.addColorStop(1, '#5ef0a0');
    D.rr(c, x, y, w, h, h / 2); c.fillStyle = g; c.fill(); c.shadowBlur = 0; c.shadowColor = 'transparent';
    rtext(c, label, x + w / 2, y + h / 2 + 2, { base: 'middle', size: 38, weight: 700, color: '#0a3546', shadow: false });
    p.hit(id, x, y, w, h);
  }
  function drawImg(c, src, x, y, w, h) { var i = img(src); if (i.complete && i.naturalWidth) c.drawImage(i, x, y, w, h); }

  /* ---------- Splash (original FinalSplash card + Enter Experience button) ---------- */
  // One curved surface, like the original FinalSplash curved image: the aurora card with everything on it.
  function drawSplash(c, p) {
    drawImg(c, 'assets/ui/backdrop.webp', 0, 0, p.w, p.h);
    var ih = 690, iw = ih * 3000 / 1567, ix = (p.w - iw) / 2;
    drawImg(c, 'assets/ui/splash-content.webp', ix, 30, iw, ih);
    var bw = 520, bh = bw * 154 / 700, bx = p.w / 2 - bw / 2, by = 722;
    var hov = p.hover && p.hover.id === 'enter';
    if (hov) { c.shadowColor = '#00d2ff'; c.shadowBlur = 40; }
    drawImg(c, hov ? 'assets/ui/enter-hover.png' : 'assets/ui/enter.png', bx, by, bw, bh);
    c.shadowBlur = 0; c.shadowColor = 'transparent';
    p.hit('enter', bx, by, bw, bh);
    rtext(c, 'Designed & Developed by Faizul Hassan', p.w / 2, by + bh + 46, { size: 28, weight: 500 });
  }

  /* ---------- Home ---------- */
  function drawHeader(c, p) {
    c.globalAlpha = 0.5; drawImg(c, 'assets/ui/header.webp', 0, 0, p.w, p.h); c.globalAlpha = 1;
    rtext(c, 'Welcome to innerVRse', p.w / 2, p.h / 2 + 4, { base: 'middle', size: 65, weight: 700 });
  }

  var NAV = [['worlds', 'Landscapes'], ['breathe', 'Breathe'], ['sounds', 'Sounds'], ['activity', 'MyActivity'], ['guide', 'Instructions'], ['about', 'About'], ['exit', 'Logout']];
  function drawNav(c, p) {
    card(c, p);
    rtext(c, 'Navigation', p.w / 2, 112, { size: 37 });
    var y = 156;
    NAV.forEach(function (n) { obtn(c, p, 'nav', n[1], PAD, y, p.w - PAD * 2, 58, { data: n[0], active: S.tab === n[0] }); y += 78; });
  }

  function drawCenter(c, p) {
    card(c, p);
    ({ worlds: centerWorlds, breathe: centerBreathe, sounds: centerSounds, activity: centerActivity, guide: centerGuide, about: centerAbout, done: centerDone }[S.tab] || centerWorlds)(c, p);
  }
  function h2(c, p, t) { rtext(c, t, p.w / 2, 116, { size: 45 }); }
  var BOTTOM = 690;   // top of the bottom row of buttons in the centre screen

  var PER_PAGE = 6;
  function centerWorlds(c, p) {
    var pages = Math.ceil(SCENES.length / PER_PAGE); S.page = Math.max(0, Math.min(S.page || 0, pages - 1));
    h2(c, p, 'Choose from ' + SCENES.length + ' Landscapes');
    var tw_ = 330, th = 220, gap = 9, x0 = PAD + (CW - (tw_ * 3 + gap * 2)) / 2, y0 = 166;
    SCENES.slice(S.page * PER_PAGE, S.page * PER_PAGE + PER_PAGE).forEach(function (s, i) {
      var x = x0 + (i % 3) * (tw_ + gap), y = y0 + Math.floor(i / 3) * (th + 18);
      var hov = p.hover && p.hover.id === 'world' && p.hover.data === s.id, on = s.id === prefs.scene;
      c.save();
      if (hov) { c.translate(x + tw_ / 2, y + th / 2); c.scale(1.05, 1.05); c.translate(-x - tw_ / 2, -y - th / 2); }
      if (on) { c.shadowColor = '#00d2ff'; c.shadowBlur = 34; }
      D.rr(c, x, y, tw_, th, 22); c.fillStyle = on ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.26)'; c.fill();
      c.shadowBlur = 0; c.shadowColor = 'transparent';
      D.image(c, img(s.thumb), x + 26, y + 24, tw_ - 52, th - 48, 16);
      if (hov || on) {
        var lw = tw(c, s.name, 22, 500) + 32;
        D.rr(c, x + tw_ / 2 - lw / 2, y + th - 62, lw, 36, 18); c.fillStyle = 'rgba(255,255,255,0.85)'; c.fill();
        rtext(c, s.name, x + tw_ / 2, y + th - 43, { base: 'middle', size: 22, weight: 500, color: TEAL, shadow: false });
      }
      c.restore();
      p.hit('world', x, y, tw_, th, s.id);
    });
    var right = PAD + CW - 30, last = S.page === pages - 1;
    if (S.page > 0) obtn(c, p, 'page', 'Prev Page', PAD + 30, BOTTOM, tw(c, 'Prev Page', 32) + 60, 77, { data: S.page - 1, fill: TEAL });
    if (!last) right = cbtn(c, p, 'page', 'Next Page', right, BOTTOM, { data: S.page + 1 }) - 18;
    var sx = cbtn(c, p, 'begin', 'Start Session', right, BOTTOM);
    var label = (S.page + 1) + '/' + pages;
    if (S.page === 0) pill(c, PAD + 20, BOTTOM + 16, label);
    else pill(c, (PAD + 30 + tw(c, 'Prev Page', 32) + 60 + sx) / 2, BOTTOM + 16, label, { center: true });
  }

  // Little breath-shape diagram: rise on inhale, flat on hold, fall on exhale.
  function breathShape(c, steps, x, y, w, h, col) {
    var total = steps.reduce(function (a, s) { return a + s[1]; }, 0), px = x, lvl = 0;
    c.beginPath(); c.moveTo(x, y + h);
    steps.forEach(function (st) {
      var sw = w * st[1] / total, to = st[0] === 'Breathe in' ? 1 : st[0] === 'Breathe out' ? 0 : lvl;
      if (to !== lvl) c.bezierCurveTo(px + sw * 0.5, y + h - h * lvl, px + sw * 0.5, y + h - h * to, px + sw, y + h - h * to);
      else c.lineTo(px + sw, y + h - h * to);
      px += sw; lvl = to;
    });
    c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; c.stroke();
    c.lineTo(x + w, y + h); c.closePath(); c.globalAlpha = 0.18; c.fillStyle = col; c.fill(); c.globalAlpha = 1;
  }
  function centerBreathe(c, p) {
    h2(c, p, 'Breathing Rhythm');
    var gap = 26, keys = Object.keys(PATTERNS), cw = (CW - gap * 2) / 3, y = 160, ch = 262;
    keys.forEach(function (k, i) {
      var pt = PATTERNS[k], x = PAD + i * (cw + gap), on = prefs.pattern === k, hov = p.hover && p.hover.id === 'pattern' && p.hover.data === k;
      if (on) { c.shadowColor = '#00d2ff'; c.shadowBlur = 40; }
      D.rr(c, x, y, cw, ch, 26); c.fillStyle = on ? '#ffffff' : hov ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.26)'; c.fill();
      c.shadowBlur = 0; c.shadowColor = 'transparent';
      c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,0.55)'; c.stroke();
      var col = on ? TEAL : '#fff';
      rtext(c, pt.name, x + cw / 2, y + 56, { size: 40, color: col, shadow: !on });
      breathShape(c, pt.steps, x + 34, y + 82, cw - 68, 70, on ? '#3193AD' : 'rgba(255,255,255,0.9)');
      rtext(c, pt.label + ' sec', x + cw / 2, y + 196, { size: 28, weight: 500, color: col, shadow: !on });
      rtext(c, pt.hint, x + cw / 2, y + 234, { size: 21, weight: 400, color: on ? '#3a7684' : '#fff', shadow: !on });
      p.hit('pattern', x, y, cw, ch, k);
    });
    var ry = 540;
    rtext(c, 'Session Length', PAD, ry - 18, { align: 'left', size: 30 });
    var x = PAD;
    DURATIONS.forEach(function (d) { obtn(c, p, 'duration', d.label, x, ry, 148, 62, { data: d.min, active: prefs.duration === d.min, size: 28 }); x += 162; });
    var cx = PAD + CW - 300;
    rtext(c, 'Breath Chime', cx, ry - 18, { align: 'left', size: 30 });
    obtn(c, p, 'chime', 'On', cx, ry, 140, 62, { data: 'on', active: prefs.chime, size: 28 });
    obtn(c, p, 'chime', 'Off', cx + 160, ry, 140, 62, { data: 'off', active: !prefs.chime, size: 28 });
    var pt = PATTERNS[prefs.pattern], cyc = pt.steps.reduce(function (a, s) { return a + s[1]; }, 0);
    var sum = pt.name + ' · ' + (prefs.duration ? prefs.duration + ' min · about ' + Math.round(prefs.duration * 60 / cyc) + ' breaths' : 'open session · end whenever you like');
    pill(c, PAD, BOTTOM + 16, sum, { size: 24 });
    cbtn(c, p, 'begin', 'Start Session', PAD + CW - 30, BOTTOM);
  }

  // Sound row in the style of the original BG Sound Tuning artwork (icon (1..6).png).
  function soundRow(c, p, id, label, x, y, w, h, o) {
    o = o || {};
    var v = mix[id] || 0, on = v > 0, hov = p.hover && p.hover.data === id;
    D.rr(c, x, y, w, h, 18); c.fillStyle = hov ? 'rgba(255,255,255,0.78)' : on ? 'rgba(255,255,255,0.68)' : 'rgba(255,255,255,0.45)'; c.fill();
    c.save(); if ('letterSpacing' in c) c.letterSpacing = '1px';
    rtext(c, label + (mixer.isLoading(id) ? ' …' : ''), x + w / 2, y + h * 0.34, { base: 'middle', size: o.size || Math.round(h * 0.3), weight: 500, color: on ? '#111' : 'rgba(17,17,17,0.6)', shadow: false });
    c.restore();
    var ss = h * 0.38, sx = x + 12, sy = y + h * 0.69 - ss / 2;
    D.speaker(c, sx, sy, ss, !on, TEAL);
    p.hit('snd', x, y, sx + ss + 6 - x, h, id);
    var tx = sx + ss + 10, tww = x + w - 18 - tx, ty = sy + ss / 2, th = Math.max(8, h * 0.12);
    D.rr(c, tx, ty - th / 2, tww, th, th / 2); c.fillStyle = on ? '#3193AD' : 'rgba(49,147,173,0.55)'; c.fill();
    c.beginPath(); c.arc(tx + tww * v, ty, th * 1.15, 0, Math.PI * 2); c.fillStyle = TEAL; c.fill();
    c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,0.5)'; c.stroke();
    p.hit('vol', tx - 12, y + h * 0.5, tww + 24, h * 0.5, id);
  }

  // Noisli-style library: icon tiles that light up when playing, with a volume line underneath.
  function soundTile(c, p, snd, x, y, w, h) {
    var v = mix[snd.id] || 0, on = v > 0, hov = p.hover && p.hover.data === snd.id;
    if (on) { c.shadowColor = 'rgba(0, 210, 255, 0.55)'; c.shadowBlur = 24; }
    D.rr(c, x, y, w, h, 22); c.fillStyle = on ? (hov ? '#ffffff' : 'rgba(255,255,255,0.92)') : hov ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.22)'; c.fill();
    c.shadowBlur = 0; c.shadowColor = 'transparent';
    c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,0.55)'; c.stroke();
    var col = on ? TEAL : '#ffffff', is = 60;
    if (!on) { c.shadowColor = TEAL; c.shadowBlur = 8; }
    D.icon(c, snd.icon, x + w / 2 - is / 2, y + 26, is, col, 1.7);
    c.shadowBlur = 0; c.shadowColor = 'transparent';
    var lab = snd.label + (mixer.isLoading(snd.id) ? ' …' : ''), fs = tw(c, lab, 21, 500) > w - 10 ? 18 : 21;
    rtext(c, lab, x + w / 2, y + 120, { size: fs, weight: 500, color: col, shadow: !on });
    p.hit('snd', x, y, w, h - (on ? 54 : 0), snd.id);
    if (on) {
      var tx = x + 16, tww = w - 32, ty = y + h - 30;
      D.rr(c, tx, ty - 4, tww, 8, 4); c.fillStyle = 'rgba(11,84,103,0.25)'; c.fill();
      D.rr(c, tx, ty - 4, Math.max(8, tww * v), 8, 4); c.fillStyle = '#3193AD'; c.fill();
      c.beginPath(); c.arc(tx + tww * v, ty, 11, 0, Math.PI * 2); c.fillStyle = TEAL; c.fill();
      p.hit('vol', tx - 12, y + h - 54, tww + 24, 54, snd.id);
    }
  }

  function centerSounds(c, p) {
    h2(c, p, 'Sound Library');
    rtext(c, 'Layer sounds to make your own soundscape. Select a sound to switch it on, then set its volume.', p.w / 2, 158, { size: 24, weight: 400 });
    var cols = 8, gap = 12, w = (CW - gap * (cols - 1)) / cols, h = 196, top = 186;
    SOUNDS.forEach(function (snd, i) {
      soundTile(c, p, snd, PAD + (i % cols) * (w + gap), top + Math.floor(i / cols) * (h + gap), w, h);
    });
    var y = top + 2 * (h + gap) + 34;
    rtext(c, 'PRESETS', PAD, y, { align: 'left', size: 20, weight: 500 });
    var bw = (CW - 12 * (PRESETS.length - 1)) / PRESETS.length, x = PAD;
    PRESETS.forEach(function (pr) { obtn(c, p, 'preset', pr[1], x, y + 16, bw, 62, { data: pr[0], size: 21 }); x += bw + 12; });
  }

  function centerActivity(c, p) {
    h2(c, p, 'My Activity');
    var gap = 26, w = (CW - gap * 2) / 3, y = 162, th = 210;
    [[String(stats.sessions), 'Sessions'], [String(Math.round(stats.seconds / 60)), 'Minutes of calm'], [String(streak()), 'Day streak']].forEach(function (t, i) {
      var x = PAD + i * (w + gap);
      D.rr(c, x, y, w, th, 26); c.fillStyle = 'rgba(255,255,255,0.28)'; c.fill();
      rtext(c, t[0], x + w / 2, y + 120, { size: 96 });
      rtext(c, t[1], x + w / 2, y + 172, { size: 30, weight: 500 });
    });
    var yy = 450;
    if (stats.last) {
      var ls = sceneById(stats.last.scene);
      rtext(c, 'Last session: ' + (ls ? ls.name : '') + ' · ' + Math.max(1, Math.round(stats.last.seconds / 60)) + ' min · ' + new Date(stats.last.at).toLocaleDateString(), PAD, yy, { align: 'left', size: 30, weight: 400 });
      var fav = Object.keys(stats.perScene).sort(function (a, b) { return stats.perScene[b] - stats.perScene[a]; })[0];
      if (fav && sceneById(fav)) rtext(c, 'Favourite landscape: ' + sceneById(fav).name, PAD, yy + 50, { align: 'left', size: 30, weight: 400 });
    } else rwrap(c, 'No sessions yet. Pick a landscape and press Start Session. Even three minutes of slow breathing helps.', PAD, yy, CW, 42, { size: 32 });
    pill(c, PAD + 20, BOTTOM + 16, 'Saved privately on this device');
    cbtn(c, p, 'begin', 'Start Session', PAD + CW - 30, BOTTOM);
  }

  function centerGuide(c, p) {
    rtext(c, 'General Guide', p.w / 2, 112, { size: 52 });
    var y = 186, steps = [
      'Find a comfortable spot to sit or lie down in.',
      'Make sure you are in a comfortable position and that you will not be disturbed for the duration of the meditation.',
      'Close your eyes and take a few deep breaths.',
      'Once you are relaxed, put on your virtual reality headset and choose an environment of your liking.',
      'Focus your attention on your breath and let go of all other thoughts.',
      'When you are finished, take a few deep breaths and slowly open your eyes.'
    ];
    steps.forEach(function (s) {
      D.rr(c, PAD + 14, y - 22, 14, 14, 1); c.fillStyle = '#fff'; c.fill();
      y = rwrap(c, s, PAD + 44, y, CW - 50, 42, { size: 35 }) + 4;
    });
    obtn(c, p, 'tab', 'Okay, Lets Start', PAD, Math.max(y + 24, BOTTOM - 20), CW, 58, { data: 'worlds', fill: TEAL });
  }

  function centerAbout(c, p) {
    h2(c, p, 'About innerVRse');
    var y = 190;
    y = rwrap(c, 'A virtual reality experience featuring calm landscapes and soothing sound to help you relax and find inner peace. Built for the browser, phones and VR headsets.', PAD, y, CW, 44, { size: 34 }) + 10;
    rtext(c, 'Designed & Developed by Faizul Hassan', PAD, y + 20, { align: 'left', size: 36 });
    rtext(c, 'Built in 2022 · library upgrades, fixes and minor tweaks in 2026', PAD, y + 70, { align: 'left', size: 26, weight: 400 });
    rtext(c, 'A-Frame · WebXR · Web Audio · 360° footage by Atmosphaeres', PAD, y + 108, { align: 'left', size: 22, weight: 400 });
    rwrap(c, 'Sound loops by kvgarlic, Falcet, stephan, ezwa, alex36917, Lisa Redfern, Digifish music, gluckose, SDLx, Luftrum and felix.blume (CC0, CC BY, public domain) via the Blanket project.', PAD, y + 160, CW - 340, 30, { size: 22 });
    cbtn(c, p, 'link', 'shipaiwith.me', PAD + CW - 30, BOTTOM);
  }

  function centerDone(c, p) {
    var m = Math.max(1, Math.round(lastSessionSeconds / 60));
    drawImg(c, 'assets/img/man.png', p.w / 2 - 130, 60, 260, 270);
    rtext(c, 'Session complete', p.w / 2, 400, { size: 52 });
    rtext(c, 'You took ' + m + ' minute' + (m === 1 ? '' : 's') + ' for yourself in ' + sceneById(prefs.scene).name + '.', p.w / 2, 456, { size: 32, weight: 400 });
    obtn(c, p, 'keep', 'Keep Breathing', p.w / 2 - 380, 540, 350, 77, {});
    obtn(c, p, 'tab', 'Back to Landscapes', p.w / 2 + 30, 540, 350, 77, { fill: TEAL, data: 'worlds' });
  }

  function soundById(id) { return SOUNDS.filter(function (x) { return x.id === id; })[0]; }

  // Right screen: BG Sound Tuning lists whatever is playing, in the same style as the Sound Library tiles.
  var MIXMAX = 5;
  function mixRow(c, p, snd, x, y, w, h) {
    var v = mix[snd.id] || 0, hov = p.hover && p.hover.data === snd.id && p.hover.id === 'off';
    c.shadowColor = 'rgba(0, 210, 255, 0.45)'; c.shadowBlur = 18;
    D.rr(c, x, y, w, h, 22); c.fillStyle = 'rgba(255,255,255,0.92)'; c.fill();
    c.shadowBlur = 0; c.shadowColor = 'transparent';
    c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,0.55)'; c.stroke();
    var is = 44, ix = x + 14, iy = y + (h - is) / 2;
    if (hov) { D.rr(c, ix - 6, iy - 6, is + 12, is + 12, 14); c.fillStyle = 'rgba(11,84,103,0.12)'; c.fill(); }
    D.icon(c, snd.icon, ix, iy, is, TEAL, 1.7);
    p.hit('off', x, y, is + 28, h, snd.id);
    var lx = ix + is + 14, lab = snd.label + (mixer.isLoading(snd.id) ? ' …' : '');
    rtext(c, lab, lx, y + 34, { align: 'left', size: tw(c, lab, 24, 500) > x + w - 20 - lx ? 20 : 24, weight: 500, color: TEAL, shadow: false });
    var tx = lx, tww = x + w - 22 - tx, ty = y + h - 28;
    D.rr(c, tx, ty - 4, tww, 8, 4); c.fillStyle = 'rgba(11,84,103,0.22)'; c.fill();
    D.rr(c, tx, ty - 4, Math.max(8, tww * v), 8, 4); c.fillStyle = '#3193AD'; c.fill();
    c.beginPath(); c.arc(tx + tww * v, ty, 11, 0, Math.PI * 2); c.fillStyle = TEAL; c.fill();
    p.hit('vol', tx - 12, y + 44, tww + 24, h - 44, snd.id);
  }
  function drawMixer(c, p) {
    card(c, p);
    rtext(c, 'BG Sound', p.w / 2, 100, { size: 34 });
    rtext(c, 'Tuning', p.w / 2, 140, { size: 34 });
    var on = SOUNDS.filter(function (s) { return (mix[s.id] || 0) > 0; });
    rtext(c, on.length ? 'Now playing · tap an icon to stop' : 'Now playing', p.w / 2, 182, { size: 18, weight: 400 });
    var x = 26, w = p.w - 52, y = 204, h = 92;
    if (!on.length) {
      rwrap(c, 'Nothing is playing. Open the Sound Library to layer sounds.', p.w / 2, 280, w - 20, 34, { size: 24, weight: 400, align: 'center' });
    }
    on.slice(0, MIXMAX).forEach(function (snd) { mixRow(c, p, snd, x, y, w, h); y += h + 12; });
    if (on.length > MIXMAX) rtext(c, '+' + (on.length - MIXMAX) + ' more in Sound Library', p.w / 2, y + 16, { size: 18, weight: 400 });
    var bw = (w - 12) / 2;
    obtn(c, p, 'nav', 'Library', x, 760, bw, 56, { data: 'sounds', size: 22, active: S.tab === 'sounds' });
    obtn(c, p, 'mixreset', 'Reset', x + bw + 12, 760, bw, 56, { size: 22 });
  }

  var PRESETS = [
    ['world', 'World mix', null],
    ['rainy', 'Rainy retreat', { rain: 0.7, thunder: 0.3, fire: 0.35, music: 0.3 }],
    ['ocean', 'Ocean calm', { waves: 0.8, wind: 0.25, birds: 0.2, music: 0.45 }],
    ['forest', 'Night forest', { night: 0.7, stream: 0.4, wind: 0.2 }],
    ['cozy', 'Cozy cafe', { cafe: 0.6, rain: 0.35, fire: 0.25 }],
    ['focus', 'Deep focus', { brown: 0.55, rain: 0.3 }],
    ['random', 'Surprise me', 'random']
  ];
  function applyPreset(id) {
    var pr = PRESETS.filter(function (x) { return x[0] === id; })[0]; if (!pr) return;
    if (pr[2] === null) { resetMix(); return; }
    var m = {};
    if (pr[2] === 'random') {
      var pool = SOUNDS.filter(function (s) { return ['white', 'pink', 'train', 'cafe'].indexOf(s.id) < 0; }).sort(function () { return Math.random() - 0.5; });
      pool.slice(0, 3).forEach(function (s) { m[s.id] = Math.round((0.3 + Math.random() * 0.5) * 20) / 20; });
    } else m = Object.assign({}, pr[2]);
    mix = {}; SOUNDS.forEach(function (s) { mix[s.id] = m[s.id] || 0; });
    mixer.setMix(mix, 1.5); redrawAll();
  }

  // Bottom: the original HIDE UI and sound images (hidebtn / sound_button), plus END and timer in a session.
  function drawBar(c, p) {
    var cx = p.w / 2, cy = p.h / 2;
    var hw = 307, hh = 169, sw = 166;
    var hx = cx - 109 - hw / 2, sx = cx + 109 - sw / 2;
    function glow(id) { if (p.hover && p.hover.id === id) { c.shadowColor = 'rgba(95,242,160,0.9)'; c.shadowBlur = 24; } }
    glow('toggleui'); drawImg(c, S.uiHidden ? 'assets/ui/showui.png' : 'assets/ui/hideui.png', hx, cy - hh / 2, hw, hh);
    c.shadowBlur = 0; c.shadowColor = 'transparent'; p.hit('toggleui', hx + 20, cy - hh / 2 + 20, hw - 40, hh - 40);
    glow('sound'); drawImg(c, mixer.muted ? 'assets/ui/sound-off.png' : 'assets/ui/sound-on.png', sx, cy - sw / 2, sw, sw);
    c.shadowBlur = 0; c.shadowColor = 'transparent'; p.hit('sound', sx + 20, cy - sw / 2 + 20, sw - 40, sw - 40);
    if (S.screen === 'session') {
      gpill(c, p, 'end', 'END', hx - 200, cy - 44, 200, 88);
      var t = fmtTimer();
      D.rr(c, sx + sw + 4, cy - 40, 190, 80, 40); c.fillStyle = 'rgba(255,255,255,0.65)'; c.fill();
      rtext(c, t, sx + sw + 99, cy + 2, { base: 'middle', size: 40, weight: 700, color: TEAL, shadow: false });
    }
  }


  /* ---------- Actions ---------- */
  function onClick(p, h) {
    mixer.ensure(); mixer.click();
    switch (h.id) {
      case 'enter': enterHome(); break;
      case 'tile': selectScene(h.data); break;
      case 'nav':
        if (h.data === 'exit') { toSplash(); break; }
        S.tab = h.data; if (S.screen === 'done') S.screen = 'home'; redrawAll(); break;
      case 'tab': S.tab = h.data; if (S.screen === 'done') S.screen = 'home'; redrawAll(); break;
      case 'world': selectScene(h.data); break;
      case 'pattern': prefs.pattern = h.data; save(PREF_KEY, prefs); redrawAll(); break;
      case 'duration': prefs.duration = h.data; save(PREF_KEY, prefs); redrawAll(); break;
      case 'chime': prefs.chime = h.data ? h.data === 'on' : !prefs.chime; save(PREF_KEY, prefs); redrawAll(); break;
      case 'begin': begin(); break;
      case 'keep': keepGoing(); break;
      case 'link': if (!S.inVR) window.open('https://shipaiwith.me', '_blank', 'noopener'); break;
      case 'snd': mix[h.data] = mix[h.data] > 0 ? 0 : 0.6; mixer.setLevel(h.data, mix[h.data]); P.mixer.redraw(); P.center.redraw(); break;
      case 'page': S.page = h.data; P.center.redraw(); break;
      case 'off': mix[h.data] = 0; mixer.setLevel(h.data, 0); P.mixer.redraw(); P.center.redraw(); break;
      case 'vol': mix[h.data] = Math.max(0.05, D.sliderValue(h)); mixer.setLevel(h.data, mix[h.data]); P.mixer.redraw(); P.center.redraw(); break;
      case 'preset': applyPreset(h.data); break;
      case 'mixreset': resetMix(); break;
      case 'toggleui': S.uiHidden = !S.uiHidden; layout(); break;
      case 'end': endSession(); break;
      case 'sound': toggleSound(); break;
    }
  }

  function worldMix() { var m = {}, d = sceneById(prefs.scene).audio.mix; SOUNDS.forEach(function (s) { m[s.id] = d[s.id] || 0; }); return m; }
  function resetMix() { mix = worldMix(); mixer.setChord(sceneById(prefs.scene).audio.chord); mixer.setMix(mix, 1.5); if (P.mixer) { P.mixer.redraw(); P.center.redraw(); } }

  function selectScene(id) {
    var s = sceneById(id); if (!s) return;
    prefs.scene = id; save(PREF_KEY, prefs);
    sceneEl.setAttribute('iv-world', 'scene', id);
    orbEl.setAttribute('breath-orb', 'color', s.accent);
    if (S.screen !== 'splash') resetMix();
    redrawAll();
  }

  function enterHome() {
    S.screen = 'home'; S.tab = 'worlds'; S.uiHidden = false;
    sceneEl.setAttribute('iv-world', 'scene', prefs.scene);
    mixer.ensure(); resetMix();
    layout();
  }

  function toSplash() {
    S.screen = 'splash';
    sceneEl.setAttribute('iv-world', 'scene', 'splashsky');
    mixer.setMix({}, 1.5);
    layout();
  }

  function toggleSound() { mixer.ensure(); mixer.setMuted(!mixer.muted); prefs.muted = mixer.muted; save(PREF_KEY, prefs); P.bar.redraw(); }

  /* ---------- Session ---------- */
  function Pacer(pattern) { this.steps = pattern.steps; this.total = this.steps.reduce(function (a, s) { return a + s[1]; }, 0); this.t = 0; this.idx = -1; }
  Pacer.prototype.update = function (dt) {
    this.t = (this.t + dt) % this.total;
    var acc = 0, i = 0;
    while (i < this.steps.length - 1 && this.t >= acc + this.steps[i][1]) { acc += this.steps[i][1]; i++; }
    var st = this.steps[i], prev = this.steps[(i - 1 + this.steps.length) % this.steps.length];
    var pr = (this.t - acc) / st[1], e = 0.5 - 0.5 * Math.cos(Math.PI * pr), changed = i !== this.idx; this.idx = i;
    return { label: st[0], value: prev[2] + (st[2] - prev[2]) * e, changed: changed };
  };

  function begin() {
    mixer.ensure();
    pacer = new Pacer(PATTERNS[prefs.pattern]);
    elapsed = 0; target = prefs.duration * 60; counted = false;
    S.screen = 'session'; S.uiHidden = true;
    layout();
  }

  function dayKey(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function streak() {
    var set = {}; (stats.days || []).forEach(function (k) { set[k] = 1; });
    var n = 0, d = new Date();
    if (!set[dayKey(d)]) d.setDate(d.getDate() - 1);
    while (set[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function record() {
    lastSessionSeconds = elapsed;
    if (counted || elapsed < 30) return;
    counted = true;
    stats.sessions += 1; stats.seconds += Math.round(elapsed);
    var k = dayKey(new Date()); if (stats.days.indexOf(k) < 0) stats.days.push(k); stats.days = stats.days.slice(-60);
    stats.perScene[prefs.scene] = (stats.perScene[prefs.scene] || 0) + Math.round(elapsed);
    stats.last = { scene: prefs.scene, seconds: Math.round(elapsed), at: Date.now() };
    save(STAT_KEY, stats);
  }

  function complete() {
    record();
    mixer.chime(392, 1.4); setTimeout(function () { mixer.chime(523.25, 1.2); }, 450);
    S.screen = 'done'; S.tab = 'done'; S.uiHidden = false;
    layout();
  }
  function endSession() {
    record();
    if (elapsed >= 30) { S.screen = 'done'; S.tab = 'done'; } else { S.screen = 'home'; S.tab = 'worlds'; }
    S.uiHidden = false; layout();
  }
  function keepGoing() { S.screen = 'session'; S.uiHidden = true; target = 0; counted = false; layout(); }

  function fmt(sec) { sec = Math.max(0, Math.floor(sec)); return Math.floor(sec / 60) + ':' + ('0' + (sec % 60)).slice(-2); }
  function fmtTimer() { return target ? fmt(target - elapsed) : fmt(elapsed); }

  var lastTimer = '';
  window.InnerVRse = {
    tick: function (t, dt) {
      if (extras.length) stepExtras();
      if (S.screen !== 'session' || !pacer) return;
      dt = Math.min(dt || 16, 100) / 1000;
      elapsed += dt;
      var b = pacer.update(dt), orb = orbEl.components['breath-orb'];
      if (orb) { orb.setLevel(b.value); orb.setLabel(b.label, true); }
      if (b.changed && prefs.chime) {
        if (b.label === 'Breathe in') mixer.chime(392, 0.8);
        else if (b.label === 'Breathe out') mixer.chime(293.66, 0.7);
      }
      var tt = fmtTimer(); if (tt !== lastTimer) { lastTimer = tt; P.bar.redraw(); }
      if (target && elapsed >= target) complete();
    },
    state: S,
    act: function (id, data) { onClick(null, { id: id, data: data }); }
  };

  /* ---------- Keyboard ---------- */
  window.addEventListener('keydown', function (e) {
    if (e.key === 'm' || e.key === 'M') toggleSound();
    else if ((e.key === 'h' || e.key === 'H') && S.screen !== 'splash') { S.uiHidden = !S.uiHidden; layout(); }
    else if (e.key === 'Escape' && S.screen === 'session') endSession();
    else if (e.key === 'Enter' && S.screen === 'splash') enterHome();
  });
  document.addEventListener('visibilitychange', function () { if (!mixer.ctx) return; if (document.hidden) mixer.ctx.suspend(); else mixer.ctx.resume(); });

  /* ---------- VR ---------- */
  if (navigator.xr && navigator.xr.isSessionSupported) {
    navigator.xr.isSessionSupported('immersive-vr').then(function (ok) { if (ok) document.getElementById('vrButton').hidden = false; }).catch(function () {});
  }
  sceneEl.addEventListener('enter-vr', function () { if (sceneEl.is('vr-mode')) { S.inVR = true; body.classList.add('in-vr'); document.getElementById('reticle').object3D.visible = false; } });
  sceneEl.addEventListener('exit-vr', function () { S.inVR = false; body.classList.remove('in-vr'); document.getElementById('reticle').object3D.visible = !coarse && ui.locked(); });

  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) document.getElementById('hint').textContent = 'Move your phone or drag to look around · tap to select';

  // Original camera: fov 61.5 on a wide screen. Narrower screens widen it so the side screens stay in view.
  function fitFov() {
    var cam = document.getElementById('cam'), a = window.innerWidth / window.innerHeight;
    var need = 2 * Math.atan(Math.tan(44 * Math.PI / 180) / a) * 180 / Math.PI;
    cam.setAttribute('camera', 'fov', Math.min(100, Math.max(61.5, need)));
  }
  // Desktop navigation like the original: pointer lock mouse-look with the gaze ring selecting.
  var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  function setupGaze() {
    var cam = document.getElementById('cam'), ret = document.getElementById('reticle');
    ui.gaze = !coarse;
    if (coarse) cam.setAttribute('look-controls', 'pointerLockEnabled', false);
    // Draw the ring above everything (the panels are transparent and would otherwise cover it).
    var setOrder = function () { var m = ret.getObject3D('mesh'); if (m) m.renderOrder = 10001; };
    setOrder(); ret.addEventListener('object3dset', setOrder);
    var syncRing = function () { ret.object3D.visible = !coarse && !S.inVR && ui.locked(); };
    syncRing(); document.addEventListener('pointerlockchange', syncRing);
    ret.addEventListener('click', function () {
      ret.object3D.scale.set(0.3, 0.3, 0.3);
      var t0 = performance.now();
      (function grow() { var k = Math.min(1, (performance.now() - t0) / 150); ret.object3D.scale.setScalar(0.3 + 0.7 * k); if (k < 1) requestAnimationFrame(grow); })();
    });
  }
  window.addEventListener('resize', fitFov);

  /* ---------- Boot ---------- */
  function boot() {
    fitFov();
    makePanels();
    setupGaze();
    extras = [document.getElementById('backdropCurve'), document.getElementById('kid')];
    sceneEl.setAttribute('iv-world', 'scene', 'splashsky');
    orbEl.setAttribute('breath-orb', 'color', sceneById(prefs.scene).accent);
    mix = worldMix();
    mixer.onChange = function () { if (P.mixer) { P.mixer.redraw(); P.center.redraw(); } };
    SCENES.forEach(function (s) { img(s.thumb); });
    var ready = function () { layout(); setTimeout(function () { body.classList.add('is-ready'); }, 300); };
    setTimeout(function () {
      if (document.fonts && document.fonts.load) {
        Promise.all(['700 40px Roboto', '500 40px Roboto', '400 20px Roboto', '300 40px Fraunces'].map(function (f) { return document.fonts.load(f); })).then(ready, ready);
      } else ready();
    }, 50);
  }
  if (sceneEl.hasLoaded) boot(); else sceneEl.addEventListener('loaded', boot);
})();
