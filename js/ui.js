/*
 * InnerVRse in-world UI.
 * Curved glass panels drawn with Canvas 2D onto cylinder segments that wrap around the viewer,
 * like the original 2022 design. Works with the mouse, touch and VR laser pointers:
 * every panel is an A-Frame entity with class "clickable", and hits are resolved from the
 * ray's UV coordinate back to rectangles registered while drawing.
 */
(function () {
  var THREE = AFRAME.THREE;
  var SS = 1.6;        // canvas supersampling
  var PPM = 400;       // logical canvas pixels per metre

  function curvedGeometry(R, a0, a1, h, segs) {
    var pos = [], uv = [], idx = [];
    for (var i = 0; i <= segs; i++) {
      var u = i / segs, a = (a0 + (a1 - a0) * u) * Math.PI / 180, x = Math.sin(a) * R, z = -Math.cos(a) * R;
      pos.push(x, -h / 2, z, x, h / 2, z); uv.push(u, 0, u, 1);
      if (i < segs) { var b = i * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    return g;
  }

  function Panel(root, o) {
    this.o = o; this.name = o.name;
    var ppm = o.ppm || PPM;
    var arcLen = o.flat ? o.w : Math.abs(o.arc[1] - o.arc[0]) * Math.PI / 180 * o.R;
    this.w = Math.round(arcLen * ppm); this.h = Math.round(o.h * ppm);
    var ss = o.ss || SS; this.ss = ss;
    this.canvas = document.createElement('canvas');
    this.canvas.width = Math.round(this.w * ss); this.canvas.height = Math.round(this.h * ss);
    this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, side: THREE.DoubleSide, depthWrite: false, depthTest: false, fog: false, opacity: 0, toneMapped: false });
    var geo = o.flat ? new THREE.PlaneGeometry(o.w, o.h) : curvedGeometry(o.R, o.arc[0], o.arc[1], o.h, Math.max(16, Math.round(arcLen * 14)));
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.renderOrder = o.order || 10;
    this.el = document.createElement('a-entity');
    if (o.flat) {
      this.el.setAttribute('position', o.pos.join(' '));
      this.el.setAttribute('rotation', '0 ' + (o.rot || 0) + ' 0');
    } else this.el.setAttribute('position', '0 ' + o.y + ' 0');
    this.el.classList.add('clickable');
    this.el.panel = this;
    root.appendChild(this.el);
    var self = this;
    this.el.addEventListener('loaded', function () { self.el.setObject3D('mesh', self.mesh); });
    this.hits = []; this.hover = null; this.opacity = 0; this.target = 0;
    this.el.object3D.visible = false;
  }

  Panel.prototype.redraw = function () {
    var c = this.ctx;
    c.setTransform(this.ss, 0, 0, this.ss, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    this.hits = [];
    this.o.draw(c, this);
    this.tex.needsUpdate = true;
  };
  Panel.prototype.hit = function (id, x, y, w, h, data) { this.hits.push({ id: id, x: x, y: y, w: w, h: h, data: data }); };
  Panel.prototype.find = function (uv) {
    if (!uv) return null;
    var x = uv.x * this.w, y = (1 - uv.y) * this.h;
    for (var i = this.hits.length - 1; i >= 0; i--) {
      var r = this.hits[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { id: r.id, data: r.data, rx: (x - r.x) / r.w, ry: (y - r.y) / r.h, w: r.w, h: r.h };
    }
    return null;
  };
  Panel.prototype.show = function (v) { this.target = v ? 1 : 0; if (v) this.el.object3D.visible = true; };
  Panel.prototype.step = function (dt) {
    if (this.opacity === this.target) return;
    var s = dt * 3.2;
    this.opacity = this.target > this.opacity ? Math.min(1, this.opacity + s) : Math.max(0, this.opacity - s);
    this.mat.opacity = this.opacity;
    this.el.object3D.visible = this.opacity > 0.001;
    if (this.target === 0 && this.opacity === 0) this.hover = null;
  };
  Panel.prototype.interactive = function () { return this.target === 1 && this.opacity > 0.5; };

  /* ---------- drawing helpers ---------- */
  var D = {
    rr: function (c, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    },
    glass: function (c, x, y, w, h, r, opts) {
      opts = opts || {};
      var g = c.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, opts.a || 'rgba(28, 120, 128, 0.52)');
      g.addColorStop(1, opts.b || 'rgba(78, 60, 160, 0.48)');
      D.rr(c, x, y, w, h, r); c.fillStyle = g; c.fill();
      c.lineWidth = 1.5; c.strokeStyle = opts.line || 'rgba(255,255,255,0.38)'; c.stroke();
    },
    text: function (c, s, x, y, o) {
      o = o || {};
      c.font = (o.weight || 500) + ' ' + (o.size || 22) + 'px ' + (o.serif ? 'Fraunces, Georgia, serif' : 'Inter, system-ui, sans-serif');
      c.textAlign = o.align || 'left'; c.textBaseline = o.base || 'alphabetic';
      c.fillStyle = o.color || '#fff';
      if (o.shadow !== false) { c.shadowColor = 'rgba(3, 25, 40, 0.7)'; c.shadowBlur = o.blur || 8; }
      c.fillText(s, x, y); c.shadowBlur = 0; c.shadowColor = 'transparent';
    },
    wrap: function (c, s, x, y, maxW, lh, o) {
      o = o || {};
      c.font = (o.weight || 400) + ' ' + (o.size || 18) + 'px ' + (o.serif ? 'Fraunces, Georgia, serif' : 'Inter, system-ui, sans-serif');
      var words = s.split(' '), line = '', yy = y;
      for (var i = 0; i < words.length; i++) {
        var t = line ? line + ' ' + words[i] : words[i];
        if (c.measureText(t).width > maxW && line) { D.text(c, line, x, yy, o); line = words[i]; yy += lh; } else line = t;
      }
      if (line) D.text(c, line, x, yy, o);
      return yy + lh;
    },
    button: function (c, p, id, label, x, y, w, h, o) {
      o = o || {};
      var hov = p.hover && p.hover.id === id && (o.data === undefined || p.hover.data === o.data);
      var on = !!o.active;
      D.rr(c, x, y, w, h, o.r == null ? h / 2 : o.r);
      if (on) { c.fillStyle = o.activeFill || '#ffffff'; }
      else if (o.primary) { c.fillStyle = hov ? '#14a39a' : '#0e7f86'; }
      else { c.fillStyle = hov ? 'rgba(255,255,255,0.32)' : 'rgba(11, 84, 103, 0.62)'; }
      c.fill();
      c.lineWidth = 1.5; c.strokeStyle = on ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.28)'; c.stroke();
      if (label) D.text(c, label, x + w / 2, y + h / 2 + 1, { align: 'center', base: 'middle', size: o.size || 20, weight: 600, color: on ? '#0b4f5e' : '#fff', shadow: !on });
      p.hit(id, x, y, w, h, o.data);
      return hov;
    },
    image: function (c, img, x, y, w, h, r) {
      if (!img || !img.complete || !img.naturalWidth) { D.rr(c, x, y, w, h, r); c.fillStyle = 'rgba(255,255,255,0.15)'; c.fill(); return; }
      c.save(); D.rr(c, x, y, w, h, r); c.clip();
      var ir = img.naturalWidth / img.naturalHeight, br = w / h, sw, sh, sx, sy;
      if (ir > br) { sh = img.naturalHeight; sw = sh * br; sx = (img.naturalWidth - sw) / 2; sy = 0; } else { sw = img.naturalWidth; sh = sw / br; sx = 0; sy = (img.naturalHeight - sh) / 2; }
      c.drawImage(img, sx, sy, sw, sh, x, y, w, h); c.restore();
    },
    speaker: function (c, x, y, s, muted, color) {
      c.save(); c.translate(x, y); c.scale(s / 24, s / 24);
      c.fillStyle = color || '#fff'; c.strokeStyle = color || '#fff'; c.lineWidth = 2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(3, 9); c.lineTo(7, 9); c.lineTo(12, 4.5); c.lineTo(12, 19.5); c.lineTo(7, 15); c.lineTo(3, 15); c.closePath(); c.fill();
      if (muted) { c.beginPath(); c.moveTo(16, 9); c.lineTo(22, 15); c.moveTo(22, 9); c.lineTo(16, 15); c.stroke(); }
      else { c.beginPath(); c.arc(13, 12, 4.5, -0.8, 0.8); c.stroke(); c.beginPath(); c.arc(13, 12, 8.5, -0.8, 0.8); c.stroke(); }
      c.restore();
    },
    eye: function (c, x, y, s, closed) {
      c.save(); c.translate(x, y); c.scale(s / 24, s / 24); c.strokeStyle = '#fff'; c.lineWidth = 2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(2, 12); c.quadraticCurveTo(12, 2, 22, 12); c.quadraticCurveTo(12, 22, 2, 12); c.stroke();
      c.beginPath(); c.arc(12, 12, 3.2, 0, Math.PI * 2); c.stroke();
      if (closed) { c.beginPath(); c.moveTo(4, 20); c.lineTo(20, 4); c.stroke(); }
      c.restore();
    }
  };


  var ICONS = {
    rain: ['M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25', 'M8 19v2 M8 13v2 M16 19v2 M16 13v2 M12 21v2 M12 15v2'],
    thunder: ['M19 16.9A5 5 0 0 0 18 7h-1.26a8 8 0 1 0-11.62 9', 'M13 11l-4 6h6l-4 6'],
    wind: ['M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2', 'M9.6 4.6A2 2 0 1 1 11 8H2', 'M12.6 19.4A2 2 0 1 0 14 16H2'],
    waves: ['M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1', 'M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1', 'M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1'],
    drop: ['M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z'],
    bird: ['M16 7h.01', 'M3.4 18H12a8 8 0 0 0 8-8V7a4 4 0 0 0-7.28-2.3L2 20', 'M20 7l2 .5-2 .5', 'M10 18v3', 'M14 17.75V21', 'M7 18a6 6 0 0 0 3.84-10.61'],
    moon: ['M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z', 'M19 2v4', 'M21 4h-4'],
    flame: ['M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z'],
    cup: ['M17 8h1a4 4 0 1 1 0 8h-1', 'M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z', 'M6 2v2', 'M10 2v2', 'M14 2v2'],
    train: ['M8 3.1V7a4 4 0 0 0 8 0V3.1', 'M9 15l-1-1', 'M15 15l1-1', 'M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z', 'M8 19l-2 3', 'M16 19l2 3'],
    boat: ['M22 18H2a4 4 0 0 0 4 4h12a4 4 0 0 0 4-4Z', 'M21 14 10 2 3 14h18Z', 'M10 2v16'],
    bubbles: ['M7.2 14.8a2 2 0 0 1 2 2', 'M15 7a3 3 0 1 0 0 0.01Z', 'M9 18a4 4 0 1 0 0 .01Z', 'M18.5 15.5a2.5 2.5 0 1 0 0 .01Z'],
    note: ['M9 18V5l12-2v13', 'M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z', 'M21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'],
    noise: ['M2 13a2 2 0 0 0 2-2V7a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0V4a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0v-4a2 2 0 0 1 2-2']
  };
  var iconCache = {};
  D.icon = function (c, name, x, y, size, color, lw) {
    var paths = iconCache[name] || (iconCache[name] = (ICONS[name] || []).map(function (d) { return new Path2D(d); }));
    c.save(); c.translate(x, y); c.scale(size / 24, size / 24);
    c.strokeStyle = color || '#fff'; c.lineWidth = lw || 1.8; c.lineCap = 'round'; c.lineJoin = 'round';
    paths.forEach(function (p) { c.stroke(p); }); c.restore();
  };
  D.slider = function (c, p, id, data, x, y, w, v, o) {
    o = o || {};
    D.rr(c, x, y - 3, w, 6, 3); c.fillStyle = o.track || 'rgba(11, 84, 103, 0.75)'; c.fill();
    D.rr(c, x, y - 3, Math.max(6, w * v), 6, 3); c.fillStyle = o.fill || '#7ff3e6'; c.fill();
    c.beginPath(); c.arc(x + w * v, y, o.knob || 10, 0, Math.PI * 2); c.fillStyle = o.knobColor || '#fff'; c.fill();
    p.hit(id, x - 12, y - (o.hitH || 22), w + 24, (o.hitH || 22) * 2, data);
  };
  D.sliderValue = function (h) { return Math.round(Math.max(0, Math.min(1, (h.rx * h.w - 12) / (h.w - 24))) * 20) / 20; };

  /* ---------- Interaction: hover + click from mouse, touch and VR lasers ---------- */
  AFRAME.registerComponent('iv-ui', {
    init: function () {
      this.panels = [];
      this.rays = new Set();
      var self = this;
      this.el.addEventListener('raycaster-intersected', function (e) { self.rays.add(e.detail.el); });
      this.el.addEventListener('raycaster-intersected-cleared', function (e) { self.rays.delete(e.detail.el); });
      this.downAt = null;
      window.addEventListener('pointerdown', function (e) { self.downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; self.downLocked = self.locked(); });
      // VR laser pointers: A-Frame's cursor emits "click" on the panel entity it points at.
      this.el.addEventListener('click', function (e) {
        var p = e.target && e.target.panel, cursorEl = e.detail && e.detail.cursorEl;
        if (!p || !cursorEl || !cursorEl.hasAttribute('laser-controls') || !p.interactive()) return;
        var h = p.find(e.detail.intersection && e.detail.intersection.uv);
        if (h && self.onClick) self.onClick(p, h);
      });
      // Mouse and touch: resolve native canvas clicks ourselves (ignoring drags used to look around).
      var ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
      var attach = function () {
        self.el.canvas.addEventListener('click', function (e) {
          if (self.el.is('vr-mode') && self.el.xrSession) return;
          if (self.downAt) { var dx = e.clientX - self.downAt.x, dy = e.clientY - self.downAt.y; if (dx * dx + dy * dy > 64) return; }
          var r = self.el.canvas.getBoundingClientRect();
          // Desktop works like the original: the mouse turns your head and the ring in the centre selects.
          // While the mouse is captured (after the first click) it turns your head and the ring selects;
          // otherwise the ordinary mouse pointer selects what is under it.
          if (self.gaze && self.downLocked) ndc.set(0, 0);
          else ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
          ray.setFromCamera(ndc, self.el.camera);
          var meshes = self.panels.filter(function (p) { return p.interactive(); }).map(function (p) { return p.mesh; });
          var hits = ray.intersectObjects(meshes, false);
          for (var i = 0; i < hits.length; i++) {
            var p = hits[i].object.parent && hits[i].object.parent.el && hits[i].object.parent.el.panel;
            if (!p) { var pp = self.panels.filter(function (q) { return q.mesh === hits[i].object; })[0]; p = pp; }
            var h = p && p.find(hits[i].uv);
            if (h) { if (self.onClick) self.onClick(p, h); return; }
            if (p && p.name !== 'backdrop') return;
          }
        });
      };
      if (this.el.canvas) attach(); else this.el.addEventListener('render-target-loaded', attach);
      window.addEventListener('pointerup', function (e) { window.__ivUp = { x: e.clientX, y: e.clientY }; }, true);
    },
    locked: function () { return !!document.pointerLockElement && document.pointerLockElement === this.el.canvas; },
    add: function (p) { this.panels.push(p); return p; },
    tick: function (t, dt) {
      dt = Math.min(dt || 16, 100) / 1000;
      var hovered = new Map(), locked = this.locked(), sceneEl = this.el;
      this.rays.forEach(function (rayEl) {
        var rc = rayEl.components.raycaster; if (!rc) return;
        if (rayEl === sceneEl && locked) return;            // mouse ray only when the pointer is free
        if (rayEl.id === 'reticle' && !locked) return;      // gaze ring only while the mouse is captured
        rc.intersectedEls.forEach(function (el) {
          if (!el.panel || !el.panel.interactive() || hovered.has(el.panel)) return;
          var inter = rc.getIntersection(el);
          if (inter) hovered.set(el.panel, el.panel.find(inter.uv));
        });
      });
      var anyHover = false;
      this.panels.forEach(function (p) {
        p.step(dt);
        var h = hovered.get(p) || null;
        if (h) anyHover = true;
        var key = h ? h.id + ':' + h.data : '', old = p.hover ? p.hover.id + ':' + p.hover.data : '';
        if (key !== old) { p.hover = h; p.redraw(); }
        else if (h) p.hover = h;
      });
      if (anyHover !== this.anyHover) {
        this.anyHover = anyHover;
        var ret = document.getElementById('reticle');
        if (ret) ret.setAttribute('material', 'color', anyHover ? '#00ff7f' : '#000000');
      }
      var canvas = this.el.canvas;
      if (canvas && !locked) canvas.style.cursor = anyHover ? 'pointer' : '';
    }
  });

  window.IVUI = { Panel: Panel, D: D };
})();
