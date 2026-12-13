/*
 * InnerVRse procedural environments.
 * Every world is built from a handful of small shaders: gradient sky, sine-wave water,
 * noise terrain, mountain silhouettes, instanced trees, aurora ribbons, light rays and particles.
 * No textures or models are loaded, so scenes switch instantly and stay light on mobile/Quest.
 */
(function () {
  var THREE = AFRAME.THREE;

  var NOISE = [
    'float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }',
    'float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);',
    '  return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x), mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x), u.y); }',
    'float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=.5; } return v; }'
  ].join('\n');

  var FOG = [
    'uniform vec3 fogColor; uniform float fogNear; uniform float fogFar;',
    'vec3 applyFog(vec3 c, vec3 wp){ float d = length(wp - cameraPosition); return mix(c, fogColor, smoothstep(fogNear, fogFar, d)); }'
  ].join('\n');

  function color(hex) { return new THREE.Color(hex); }
  function dirFrom(a) {
    var az = a[0] * Math.PI / 180, el = a[1] * Math.PI / 180;
    return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
  }
  function rng(seed) { var s = seed || 1; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  // A grid that is dense near the viewer and sparse at the horizon.
  function radialGrid(size, seg, power) {
    var geo = new THREE.PlaneGeometry(2, 2, seg, seg);
    geo.rotateX(-Math.PI / 2);
    var p = geo.attributes.position;
    for (var i = 0; i < p.count; i++) {
      var x = p.getX(i), z = p.getZ(i);
      p.setX(i, Math.sign(x) * Math.pow(Math.abs(x), power) * size);
      p.setZ(i, Math.sign(z) * Math.pow(Math.abs(z), power) * size);
    }
    geo.computeBoundingSphere();
    return geo;
  }

  function sharedUniforms(U, extra) {
    var u = {
      time: U.time, sunDir: U.sunDir, sunColor: U.sunColor,
      fogColor: U.fogColor, fogNear: U.fogNear, fogFar: U.fogFar,
      skyTop: U.skyTop, skyHorizon: U.skyHorizon
    };
    for (var k in extra) u[k] = extra[k];
    return u;
  }

  /* ---------- Sky ---------- */
  function makeSky(cfg, U) {
    var s = cfg.sky;
    var mat = new THREE.ShaderMaterial({
      uniforms: sharedUniforms(U, {
        bottom: { value: color(s.bottom) }, sunSize: { value: s.sunSize }, sunGlow: { value: s.sunGlow }, glow: { value: s.glow }
      }),
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = p.xyww; }',
      fragmentShader: [
        'uniform vec3 skyTop, skyHorizon, bottom, sunDir, sunColor; uniform float sunSize, sunGlow, glow; varying vec3 vDir;',
        'float rnd(vec2 c){ return fract(sin(dot(c, vec2(12.9898,78.233)))*43758.5453); }',
        'void main(){',
        '  vec3 d = normalize(vDir); float h = d.y; vec3 c;',
        '  if (h > 0.) c = mix(skyHorizon, skyTop, pow(clamp(h,0.,1.), 0.5));',
        '  else c = mix(skyHorizon, bottom, pow(clamp(-h,0.,1.), 0.35));',
        '  float s = max(dot(d, sunDir), 0.);',
        '  c += sunColor * (pow(s, sunGlow) * glow + pow(s, sunGlow*10.) * glow * 0.8);',
        '  c += sunColor * smoothstep(1.-sunSize, 1.-sunSize*0.6, s) * 2.;',
        '  gl_FragColor = vec4(c, 1.);',
        '  #include <colorspace_fragment>',
        '  gl_FragColor.rgb += (rnd(gl_FragCoord.xy) - .5) / 255.;',
        '}'
      ].join('\n'),
      side: THREE.BackSide, depthWrite: false, depthTest: true
    });
    var m = new THREE.Mesh(new THREE.SphereGeometry(1000, 64, 32), mat);
    m.renderOrder = -100; m.frustumCulled = false;
    return m;
  }

  /* ---------- Stars ---------- */
  function makeStars(count, U) {
    var r = rng(42), pos = new Float32Array(count * 3), seed = new Float32Array(count);
    for (var i = 0; i < count; i++) {
      var u = r(), v = r() * 0.95 + 0.03;
      var th = u * Math.PI * 2, y = v, rr = Math.sqrt(1 - y * y);
      pos[i * 3] = Math.cos(th) * rr * 900; pos[i * 3 + 1] = y * 900; pos[i * 3 + 2] = Math.sin(th) * rr * 900;
      seed[i] = r();
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    var mat = new THREE.ShaderMaterial({
      uniforms: { time: U.time },
      vertexShader: [
        'uniform float time; attribute float seed; varying float vA;',
        'void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv;',
        '  float tw = 0.65 + 0.35*sin(time*(0.6+seed*2.) + seed*80.);',
        '  vA = (0.25 + 0.75*pow(seed, 3.)) * tw * smoothstep(0.02, 0.25, normalize(position).y);',
        '  gl_PointSize = 1.2 + pow(seed, 6.)*2.6; gl_Position.z = gl_Position.w * 0.99999; }'
      ].join('\n'),
      fragmentShader: [
        'varying float vA;',
        'void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .0, d);',
        '  gl_FragColor = vec4(vec3(0.9,0.93,1.0)*a*vA, 1.);',
        '  #include <colorspace_fragment>',
        '}'
      ].join('\n'),
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
    var pts = new THREE.Points(geo, mat); pts.renderOrder = -90; pts.frustumCulled = false;
    return pts;
  }

  /* ---------- Water ---------- */
  function makeWater(w, U) {
    var mat = new THREE.ShaderMaterial({
      uniforms: sharedUniforms(U, {
        amp: { value: w.amp }, deep: { value: color(w.deep) }, shallow: { value: color(w.shallow) },
        specPow: { value: w.spec }, specStrength: { value: w.specStrength }
      }),
      vertexShader: [
        'uniform float time, amp; varying vec3 vWorld; varying vec3 vNormal; varying float vH;',
        'float H(vec2 p){',
        '  float h = sin(dot(p, vec2(0.11, 0.05)) + time*0.8) * 0.5',
        '    + sin(dot(p, vec2(-0.06, 0.12)) + time*0.62) * 0.35',
        '    + sin(dot(p, vec2(0.21, -0.16)) + time*1.15) * 0.16',
        '    + sin(dot(p, vec2(-0.33, -0.27)) + time*1.6) * 0.07;',
        '  return h * amp; }',
        'void main(){ vec3 p = (modelMatrix*vec4(position,1.)).xyz; float e = 0.25; float h = H(p.xz);',
        '  vNormal = normalize(vec3(-(H(p.xz+vec2(e,0.))-h)/e, 1., -(H(p.xz+vec2(0.,e))-h)/e));',
        '  p.y += h; vH = h / max(amp, 0.001); vWorld = p; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }'
      ].join('\n'),
      fragmentShader: [
        'uniform float time, specPow, specStrength; uniform vec3 deep, shallow, sunDir, sunColor, skyTop, skyHorizon;',
        'varying vec3 vWorld; varying vec3 vNormal; varying float vH;',
        NOISE, FOG,
        'void main(){ vec3 V = normalize(cameraPosition - vWorld); vec3 N = vNormal;',
        '  vec2 q = vWorld.xz * 0.7;',
        '  N.xz += (vec2(noise(q + time*0.4), noise(q.yx*1.3 - time*0.35)) - .5) * 0.22; N = normalize(N);',
        '  float fres = 0.03 + 0.97 * pow(1. - max(dot(N, V), 0.), 5.);',
        '  vec3 R = reflect(-V, N); R.y = abs(R.y);',
        '  vec3 sky = mix(skyHorizon, skyTop, pow(clamp(R.y, 0., 1.), 0.5));',
        '  vec3 base = mix(deep, shallow, clamp(vH*0.5+0.5, 0., 1.) * 0.7);',
        '  vec3 c = mix(base, sky, clamp(fres, 0., 1.));',
        '  c += sunColor * pow(max(dot(R, sunDir), 0.), specPow) * specStrength;',
        '  c = applyFog(c, vWorld);',
        '  gl_FragColor = vec4(c, 1.);',
        '  #include <colorspace_fragment>',
        '}'
      ].join('\n')
    });
    var m = new THREE.Mesh(radialGrid(900, 220, 2.4), mat);
    m.frustumCulled = false;
    return m;
  }

  /* ---------- Terrain ---------- */
  var TERRAIN_KIND = { snow: 0, moss: 1, seabed: 2, dunes: 3 };
  function makeTerrain(t, U) {
    var mat = new THREE.ShaderMaterial({
      uniforms: sharedUniforms(U, {
        kind: { value: TERRAIN_KIND[t.kind] || 0 }, amp: { value: t.amp }, scale: { value: t.scale }, base: { value: t.base },
        low: { value: color(t.low) }, high: { value: color(t.high) }, lightAmt: { value: t.light }, ambient: { value: t.ambient },
        flatR: { value: t.flat || 0 }, caustic: { value: color(t.caustics || '#000000') }, hasCaustics: { value: t.caustics ? 1 : 0 }
      }),
      vertexShader: [
        'uniform float kind, amp, scale, base, flatR; varying vec3 vWorld; varying float vH;',
        NOISE,
        'float H(vec2 p){ float n;',
        '  if (kind > 2.5) { float r = 1. - abs(sin(p.x*scale*4. + fbm(p*scale*1.5)*5.)); n = r*r*0.65 + fbm(p*scale*2.)*0.6; }',
        '  else if (kind > 1.5) { n = fbm(p*scale) + 0.15*noise(p*0.4); }',
        '  else { n = fbm(p*scale); }',
        '  return n * amp * smoothstep(flatR*0.4, flatR*1.6 + 0.01, length(p)); }',
        'void main(){ vec3 p = (modelMatrix*vec4(position,1.)).xyz; float h = H(p.xz);',
        '  p.y = base + h; vH = h / max(amp, 0.001); vWorld = p; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }'
      ].join('\n'),
      fragmentShader: [
        'uniform float time, lightAmt, ambient, hasCaustics; uniform vec3 low, high, sunDir, sunColor, caustic;',
        'varying vec3 vWorld; varying float vH;',
        NOISE, FOG,
        'void main(){ vec3 N = normalize(cross(dFdx(vWorld), dFdy(vWorld))); if (N.y < 0.) N = -N;',
        '  float diff = max(dot(N, normalize(sunDir + vec3(0., 0.35, 0.))), 0.);',
        '  vec3 c = mix(low, high, clamp(vH * 1.2, 0., 1.));',
        '  c *= ambient + diff * lightAmt;',
        '  c *= 0.94 + 0.12 * noise(vWorld.xz * 3.);',
        '  if (hasCaustics > 0.5) { vec2 q = vWorld.xz * 0.5;',
        '    float k = abs(sin(q.x*3. + time*0.9 + sin(q.y*2.1 + time*0.6)*1.6) * sin(q.y*3.3 - time*0.7 + sin(q.x*1.7 - time*0.5)*1.4));',
        '    c += caustic * pow(1. - k, 10.) * 0.22; }',
        '  c = applyFog(c, vWorld);',
        '  gl_FragColor = vec4(c, 1.);',
        '  #include <colorspace_fragment>',
        '}'
      ].join('\n')
    });
    var m = new THREE.Mesh(radialGrid(800, 240, 2.2), mat);
    m.frustumCulled = false;
    return m;
  }

  /* ---------- Mountain silhouettes ---------- */
  function makeMountains(list, U) {
    var group = new THREE.Group();
    list.forEach(function (mt) {
      var a0 = (mt.arc ? mt.arc[0] : 0) * Math.PI / 180, a1 = (mt.arc ? mt.arc[1] : 360) * Math.PI / 180;
      var N = 420, pos = [], tops = [], idx = [], s = mt.seed;
      for (var i = 0; i <= N; i++) {
        var u = i / N, a = a0 + (a1 - a0) * u;
        var f = 0.5 * Math.sin(a * 3 + s) + 0.25 * Math.sin(a * 7 + s * 2.3) + 0.15 * Math.sin(a * 17 + s * 3.1) + 0.08 * Math.sin(a * 41 + s * 5.7);
        var h = mt.height * Math.pow((f + 1) / 2, 1.6);
        if (mt.arc) h *= Math.sin(Math.PI * u);
        var x = Math.sin(a) * mt.radius, z = -Math.cos(a) * mt.radius;
        pos.push(x, -30, z, x, h, z); tops.push(0, 1);
        if (i < N) { var b = i * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('top', new THREE.Float32BufferAttribute(tops, 1));
      geo.setIndex(idx);
      var mat = new THREE.ShaderMaterial({
        uniforms: { base: { value: color(mt.color) }, fogColor: U.fogColor, haze: { value: mt.haze } },
        vertexShader: 'attribute float top; varying float vT; void main(){ vT = top; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: [
          'uniform vec3 base, fogColor; uniform float haze; varying float vT;',
          'void main(){ vec3 c = mix(base, fogColor, clamp(haze + (1. - vT) * 0.35, 0., 1.));',
          '  gl_FragColor = vec4(c, 1.);',
          '  #include <colorspace_fragment>',
          '}'
        ].join('\n'),
        side: THREE.DoubleSide
      });
      var m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = -50;
      group.add(m);
    });
    return group;
  }

  /* ---------- Pine silhouettes ---------- */
  function makeTrees(t) {
    var geo = new THREE.ConeGeometry(1, 1, 7, 1, true);
    geo.translate(0, 0.5, 0);
    var mat = new THREE.MeshBasicMaterial({ color: color(t.color), fog: true, side: THREE.DoubleSide });
    var mesh = new THREE.InstancedMesh(geo, mat, t.count * 2);
    var r = rng(7), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
    var n = 0;
    for (var i = 0; i < t.count; i++) {
      var a = r() * Math.PI * 2;
      if (t.skipFront && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 1.1) continue;
      var rad = t.rMin + Math.sqrt(r()) * (t.rMax - t.rMin);
      var h = t.hMin + r() * (t.hMax - t.hMin), w = h * (0.18 + r() * 0.08);
      p.set(Math.sin(a) * rad, -0.5, -Math.cos(a) * rad);
      sc.set(w, h, w); m4.compose(p, q, sc); mesh.setMatrixAt(n++, m4);
      p.y += h * 0.45; sc.set(w * 0.75, h * 0.75, w * 0.75); m4.compose(p, q, sc); mesh.setMatrixAt(n++, m4);
    }
    mesh.count = n;
    mesh.frustumCulled = false;
    return mesh;
  }

  /* ---------- Aurora ---------- */
  function makeAurora(a, U) {
    var group = new THREE.Group();
    for (var k = 0; k < 3; k++) {
      var geo = new THREE.PlaneGeometry(1, 1, 160, 1);
      var p = geo.attributes.position, uv = geo.attributes.uv;
      var R = 300 + k * 60, a0 = -1.3 + k * 0.35, a1 = 0.9 + k * 0.4;
      for (var i = 0; i < p.count; i++) {
        var u = uv.getX(i), v = uv.getY(i);
        var ang = a0 + (a1 - a0) * u;
        var rr = R + Math.sin(u * 9 + k * 2) * 40 + Math.sin(u * 23 + k) * 12;
        p.setXYZ(i, Math.sin(ang) * rr, 70 + k * 25 + v * (110 - k * 15) + Math.sin(u * 5 + k) * 15, -Math.cos(ang) * rr);
      }
      var mat = new THREE.ShaderMaterial({
        uniforms: { time: U.time, colA: { value: color(a.colorA) }, colB: { value: color(a.colorB) }, intensity: { value: a.intensity * (1 - k * 0.22) }, seed: { value: k * 13.1 } },
        vertexShader: [
          'uniform float time, seed; varying vec2 vUv;',
          'void main(){ vUv = uv; vec3 p = position; p.y += sin(time*0.11 + uv.x*7. + seed)*6.; p.x += sin(time*0.07 + uv.x*4. + seed)*10.;',
          '  gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }'
        ].join('\n'),
        fragmentShader: [
          'uniform float time, intensity, seed; uniform vec3 colA, colB; varying vec2 vUv;',
          NOISE,
          'void main(){ float x = vUv.x, y = vUv.y;',
          '  float s = noise(vec2(x*28. + time*0.25 + seed, time*0.04));',
          '  float s2 = noise(vec2(x*90. - time*0.4 + seed, 3.));',
          '  float curtain = pow(s, 1.6)*1.3 + pow(s2, 3.)*0.7;',
          '  float fade = smoothstep(0., 0.12, y) * pow(1. - y, 1.6);',
          '  float edge = smoothstep(0., 0.12, x) * smoothstep(1., 0.88, x);',
          '  float pulse = 0.75 + 0.25*sin(time*0.3 + x*6. + seed);',
          '  vec3 c = mix(colA, colB, smoothstep(0.35, 1., y));',
          '  gl_FragColor = vec4(c * curtain * fade * edge * pulse * intensity, 1.);',
          '  #include <colorspace_fragment>',
          '}'
        ].join('\n'),
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
      });
      var m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = -40;
      group.add(m);
    }
    return group;
  }

  /* ---------- Underwater light rays ---------- */
  function makeRays(r, U) {
    var group = new THREE.Group(), rnd = rng(11);
    for (var i = 0; i < r.count; i++) {
      var w = 2 + rnd() * 4;
      var geo = new THREE.PlaneGeometry(w, 70);
      var mat = new THREE.ShaderMaterial({
        uniforms: { time: U.time, col: { value: color(r.color) }, seed: { value: rnd() * 10 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: [
          'uniform float time, seed; uniform vec3 col; varying vec2 vUv;',
          'void main(){ float a = smoothstep(0., .5, vUv.x) * smoothstep(1., .5, vUv.x) * pow(vUv.y, 1.8);',
          '  a *= 0.5 + 0.5*sin(time*0.35 + seed*6.);',
          '  gl_FragColor = vec4(col * a * 0.16, 1.);',
          '  #include <colorspace_fragment>',
          '}'
        ].join('\n'),
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
      });
      var m = new THREE.Mesh(geo, mat);
      var ang = rnd() * Math.PI * 2, rad = 4 + rnd() * 30;
      m.position.set(Math.sin(ang) * rad, 22, -Math.cos(ang) * rad);
      m.rotation.set((rnd() - 0.5) * 0.25, rnd() * Math.PI, (rnd() - 0.5) * 0.25);
      group.add(m);
    }
    return group;
  }

  /* ---------- Particles: fireflies, snow, bubbles ---------- */
  var MODES = { float: 0, rise: 1, fall: 2 };
  function makeParticles(pc, U) {
    var r = rng(99), n = pc.count, pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      var x, z;
      do { x = (r() - 0.5) * pc.area[0]; z = (r() - 0.5) * pc.area[2]; } while (Math.sqrt(x * x + z * z) < (pc.minR || 0));
      pos[i * 3] = pc.center[0] + x; pos[i * 3 + 1] = pc.center[1] + (r() - 0.5) * pc.area[1]; pos[i * 3 + 2] = pc.center[2] + z;
      seed[i] = r();
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    var mat = new THREE.ShaderMaterial({
      uniforms: {
        time: U.time, col: { value: color(pc.color) }, size: { value: pc.size }, speed: { value: pc.speed },
        mode: { value: MODES[pc.mode] }, base: { value: pc.center[1] - pc.area[1] / 2 }, height: { value: pc.area[1] },
        fogColor: U.fogColor, fogNear: U.fogNear, fogFar: U.fogFar
      },
      vertexShader: [
        'uniform float time, size, speed, mode, base, height; attribute float seed; varying float vA;',
        'void main(){ vec3 p = position; float t = time * speed;',
        '  if (mode < 0.5) { p += vec3(sin(t*0.3 + seed*40.), sin(t*0.23 + seed*17.)*0.5, cos(t*0.27 + seed*29.)) * 1.6;',
        '    vA = pow(0.5 + 0.5*sin(t*(0.7 + seed)*1.4 + seed*60.), 4.); }',
        '  else if (mode < 1.5) { p.y = base + mod(position.y - base + t*(0.6 + seed), height); p.x += sin(t + seed*30.)*0.25;',
        '    vA = 0.55 * smoothstep(0., 2., p.y - base) * smoothstep(0., 3., base + height - p.y); }',
        '  else { p.y = base + height - mod(base + height - position.y + t*(0.5 + seed*0.6), height);',
        '    p.x += sin(t*0.5 + seed*30.)*0.7; p.z += cos(t*0.4 + seed*20.)*0.7;',
        '    vA = 0.8 * smoothstep(0., 2., p.y - base) * smoothstep(0., 3., base + height - p.y); }',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.);',
        '  gl_PointSize = clamp(size * (0.6 + seed*0.8) * (28. / max(-mv.z, 0.5)), 1., size * 2.2);',
        '  gl_Position = projectionMatrix * mv; }'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 col; varying float vA;',
        'void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, 0., d); a *= a;',
        '  gl_FragColor = vec4(col * a * vA, 1.);',
        '  #include <colorspace_fragment>',
        '}'
      ].join('\n'),
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
    var pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
    return pts;
  }

  /* ---------- 360 video ---------- */
  function makeVideoSphere(cfg) {
    var video = document.createElement('video');
    video.src = cfg.src; video.crossOrigin = 'anonymous'; video.loop = true; video.muted = true;
    video.playsInline = true; video.setAttribute('playsinline', ''); video.setAttribute('webkit-playsinline', '');
    if (cfg.poster) video.poster = cfg.poster;
    var tex = new THREE.VideoTexture(video);
    tex.colorSpace = THREE.SRGBColorSpace;
    var geo = new THREE.SphereGeometry(500, 96, 48); geo.scale(-1, 1, 1);
    var mat = new THREE.MeshBasicMaterial({ map: tex, fog: false });
    if (cfg.poster) {
      new THREE.TextureLoader().load(cfg.poster, function (pt) {
        pt.colorSpace = THREE.SRGBColorSpace;
        if (video.readyState < 2) { mat.map = pt; mat.needsUpdate = true; }
        video.addEventListener('playing', function () { mat.map = tex; mat.needsUpdate = true; }, { once: true });
      });
    }
    var m = new THREE.Mesh(geo, mat);
    m.rotation.y = -Math.PI / 2;
    m.userData.video = video;
    video.play().catch(function () {});
    return m;
  }

  function makeImageSphere(cfg) {
    var mat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    new THREE.TextureLoader().load(cfg.src, function (t) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; mat.map = t; mat.needsUpdate = true; });
    var geo = new THREE.SphereGeometry(500, 96, 48); geo.scale(-1, 1, 1);
    var m = new THREE.Mesh(geo, mat); m.rotation.y = -Math.PI / 2;
    return m;
  }

  function disposeTree(obj) {
    obj.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        var mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); });
      }
      if (o.userData && o.userData.video) { o.userData.video.pause(); o.userData.video.removeAttribute('src'); o.userData.video.load(); }
    });
  }

  /* ---------- The world component ---------- */
  AFRAME.registerComponent('iv-world', {
    schema: { scene: { default: '' } },

    init: function () {
      this.U = {
        time: { value: 0 }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunColor: { value: new THREE.Color() },
        fogColor: { value: new THREE.Color() }, fogNear: { value: 50 }, fogFar: { value: 500 },
        skyTop: { value: new THREE.Color() }, skyHorizon: { value: new THREE.Color() }
      };
      this.root = null;
      this.fadeValue = 0; this.fadeTarget = 0; this.fadeSpeed = 1; this.fadeResolve = null;
      this.el.addEventListener('loaded', this.attachFader.bind(this));
    },

    attachFader: function () {
      var cam = this.el.querySelector('[camera]');
      var mat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false });
      this.fader = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 8), mat);
      this.fader.renderOrder = 9999; this.fader.visible = false;
      (cam ? cam.object3D : this.el.object3D).add(this.fader);
    },

    fadeTo: function (target, ms) {
      var self = this;
      this.fadeTarget = target; this.fadeSpeed = 1000 / Math.max(ms, 1);
      return new Promise(function (res) { self.fadeResolve = res; });
    },

    update: function (old) {
      var self = this, id = this.data.scene;
      if (!id || id === old.scene) return;
      if (!old.scene || !this.fader) { this.build(id); return; }
      var token = (this.switchToken = (this.switchToken || 0) + 1);
      this.fadeTo(1, 450).then(function () {
        if (token !== self.switchToken) return;
        self.build(id);
        setTimeout(function () { self.fadeTo(0, 1100); }, 60);
      });
    },

    build: function (id) {
      var cfg = (window.IV_SCENES || []).concat(window.IV_SPLASH_SKY ? [window.IV_SPLASH_SKY] : []).filter(function (s) { return s.id === id; })[0];
      if (!cfg) return;
      if (this.root) { this.el.removeObject3D('world'); disposeTree(this.root); }
      var U = this.U, g = new THREE.Group(), sceneObj = this.el.object3D;

      if (cfg.type === 'video' || cfg.type === 'image') {
        g.add(cfg.type === 'video' ? makeVideoSphere(cfg) : makeImageSphere(cfg));
        sceneObj.fog = null;
      } else {
        U.sunDir.value.copy(dirFrom(cfg.sky.sunDir));
        U.sunColor.value.set(cfg.sky.sun);
        U.skyTop.value.set(cfg.sky.top); U.skyHorizon.value.set(cfg.sky.horizon);
        U.fogColor.value.set(cfg.fog.color); U.fogNear.value = cfg.fog.near; U.fogFar.value = cfg.fog.far;
        sceneObj.fog = new THREE.Fog(new THREE.Color(cfg.fog.color), cfg.fog.near, cfg.fog.far);

        g.add(makeSky(cfg, U));
        if (cfg.stars) g.add(makeStars(cfg.stars, U));
        if (cfg.aurora) g.add(makeAurora(cfg.aurora, U));
        if (cfg.mountains) g.add(makeMountains(cfg.mountains, U));
        if (cfg.water) g.add(makeWater(cfg.water, U));
        if (cfg.terrain) g.add(makeTerrain(cfg.terrain, U));
        if (cfg.trees) g.add(makeTrees(cfg.trees));
        if (cfg.rays) g.add(makeRays(cfg.rays, U));
        if (cfg.particles) g.add(makeParticles(cfg.particles, U));
      }
      this.root = g;
      this.current = cfg;
      this.el.setObject3D('world', g);
      this.el.emit('world-built', { id: id });
    },

    currentVideo: function () {
      var v = null;
      if (this.root) this.root.traverse(function (o) { if (o.userData && o.userData.video) v = o.userData.video; });
      return v;
    },

    tick: function (t, dt) {
      this.U.time.value = t / 1000;
      // 360 videos turn slowly, like the original home screen (one turn every cfg.spin seconds).
      if (this.root && this.current && this.current.spin) this.root.rotation.y += (dt / 1000) * Math.PI * 2 / this.current.spin;
      if (this.fader && this.fadeValue !== this.fadeTarget) {
        var step = (dt / 1000) * this.fadeSpeed;
        this.fadeValue = this.fadeTarget > this.fadeValue ? Math.min(this.fadeTarget, this.fadeValue + step) : Math.max(this.fadeTarget, this.fadeValue - step);
        this.fader.material.opacity = this.fadeValue;
        this.fader.visible = this.fadeValue > 0.001;
        if (this.fadeValue === this.fadeTarget && this.fadeResolve) { var r = this.fadeResolve; this.fadeResolve = null; r(); }
      }
    }
  });

  /* ---------- Breathing orb ---------- */
  function glowTexture() {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  AFRAME.registerComponent('breath-orb', {
    schema: { color: { type: 'color', default: '#bfe9ff' } },
    init: function () {
      this.col = { value: new THREE.Color(this.data.color) };
      var mat = new THREE.ShaderMaterial({
        uniforms: { col: this.col, level: { value: 0 } },
        vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
        fragmentShader: [
          'uniform vec3 col; uniform float level; varying vec3 vN; varying vec3 vV;',
          'void main(){ float f = 1. - max(dot(normalize(vN), normalize(vV)), 0.);',
          '  vec3 c = col * (0.25 + 0.35*level) + col * pow(f, 2.2) * 1.4;',
          '  gl_FragColor = vec4(c, 0.55 + 0.45*pow(f, 1.5));',
          '  #include <colorspace_fragment>',
          '}'
        ].join('\n'),
        transparent: true, depthWrite: false, fog: false
      });
      this.mat = mat;
      this.sphere = new THREE.Mesh(new THREE.SphereGeometry(0.22, 48, 24), mat);
      this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: this.col.value, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0.5 }));
      this.glow.scale.set(1.3, 1.3, 1);
      this.el.object3D.add(this.glow); this.el.object3D.add(this.sphere);

      // Cue label (canvas texture, no font download needed)
      this.labelCanvas = document.createElement('canvas'); this.labelCanvas.width = 1024; this.labelCanvas.height = 160;
      this.labelTex = new THREE.CanvasTexture(this.labelCanvas); this.labelTex.colorSpace = THREE.SRGBColorSpace;
      this.label = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.25), new THREE.MeshBasicMaterial({ map: this.labelTex, transparent: true, depthWrite: false, fog: false }));
      this.label.position.set(0, -0.5, 0); this.label.visible = false;
      this.el.object3D.add(this.label);
      this.setLevel(0);
    },
    update: function () { this.col.value.set(this.data.color); },
    setLevel: function (v) {
      var s = 0.75 + v * 0.65;
      this.sphere.scale.setScalar(s);
      this.glow.scale.setScalar(1.1 + v * 1.4);
      this.glow.material.opacity = 0.16 + v * 0.22;
      this.mat.uniforms.level.value = v;
    },
    setLabel: function (text, show) {
      this.label.visible = !!show;
      if (text === this.lastText) return;
      this.lastText = text;
      var x = this.labelCanvas.getContext('2d');
      x.clearRect(0, 0, 1024, 160);
      x.font = '400 76px Fraunces, Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      var tw = Math.min(1000, x.measureText(text).width + 120);
      x.beginPath(); if (x.roundRect) x.roundRect(512 - tw / 2, 18, tw, 124, 62); else x.rect(512 - tw / 2, 18, tw, 124);
      x.fillStyle = 'rgba(6, 30, 40, 0.38)'; x.fill();
      x.shadowColor = 'rgba(0,0,0,0.5)'; x.shadowBlur = 12; x.fillStyle = 'rgba(255,255,255,0.96)';
      x.fillText(text, 512, 82);
      this.labelTex.needsUpdate = true;
    }
  });

  /* Lets the app run its loop inside A-Frame's render loop (keeps working inside an XR session). */
  AFRAME.registerComponent('iv-loop', {
    tick: function (t, dt) { if (window.InnerVRse && window.InnerVRse.tick) window.InnerVRse.tick(t, dt); }
  });
})();
