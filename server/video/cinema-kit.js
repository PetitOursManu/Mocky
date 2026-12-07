/**
 * CINEMA: a film made of the page's own pictures, in the page's own colours,
 * shot by a real camera. Hand-written — the model only says which picture comes
 * next and how the camera gets there (`cinema.js`).
 *
 * ── Why it exists ────────────────────────────────────────────────────────────
 *
 * The opening film of a cream-and-vermilion pricing page came back as a line
 * chart and then a violet cube. Both came out of the block catalogue, which is
 * made of titles, figures and geometric solids: things a film says when it has
 * something to SAY. The opening of a page says nothing — the page sets its
 * headline over it — and what it has to show is the page's own photographs.
 *
 * ── The grammar ──────────────────────────────────────────────────────────────
 *
 * Every shot starts on one picture filling the frame and ends on another filling
 * the frame. So any move can follow any other with no cut, the first frame is
 * the hero photograph (what stands behind the headline before anybody scrolls),
 * and there is no frame on which the film is about nothing:
 *
 *   travel    the pictures are prints on a table, or hang on a wall: the camera
 *             lifts off one, crosses them in perspective and lands on another
 *   blinds    the picture is the face of turning slats; the other is their back
 *   columns   the picture is cut in columns that slide past each other
 *   turn      the picture is a sheet that turns over the other
 *   aperture  the picture closes into a window on a colour of the page, and the
 *             window opens on the other
 *   focus     the lens loses one picture and finds the other
 *
 * With no picture at all, `paper`: sheets of the page's colours, cut and lit.
 *
 * Every picture is graded toward the page's ink and paper, which is what makes
 * three photographs from three photographers look like one shoot.
 *
 * ── How it runs ──────────────────────────────────────────────────────────────
 *
 * In the free scene's sandbox (`worker/video/freeScene.js`): the page is HTML
 * with a `render(t)`, so the worker needed nothing new. Both functions below are
 * inlined with `.toString()` — self-contained, no import, no closing script tag.
 * `cinemaMath` is the half with no pixel in it, which is the half a test reaches.
 */

/** Where the camera is and what is in front of it, as arithmetic. */
export function cinemaMath() {
  var TAN = Math.tan((16 * Math.PI) / 180) /* half of a 32° lens */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v }
  function lerp(a, b, u) { return a + (b - a) * u }
  function smooth(a, b, v) { var u = clamp((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u) }
  function rand(seed) { var x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }

  /* A print's size: every picture has the same area, so a portrait beside a
     landscape is a print beside a print. */
  function printSize(ratio) { var h = Math.sqrt(144 / ratio); return { w: h * ratio, h: h } }

  /* What of a picture fills the frame: the largest window of the frame's shape,
     around the point the film cares about. `zoom` ≤ 1 tightens it. */
  function windowOf(ratio, focus, frame, zoom) {
    var s = printSize(ratio)
    var h = Math.min(s.h, s.w / frame) * zoom
    var w = h * frame
    return {
      x: clamp((focus[0] - 0.5) * s.w, (w - s.w) / 2, (s.w - w) / 2),
      y: clamp((0.5 - focus[1]) * s.h, (h - s.h) / 2, (s.h - h) / 2),
      w: w,
      h: h,
      dist: h / 2 / TAN,
      size: s,
    }
  }

  /* Where each print lies. A wall hangs them in a row, level; a table has them
     put down by hand. */
  function layout(ratios, place) {
    var out = []
    var x = 0
    for (var i = 0; i < ratios.length; i++) {
      var s = printSize(ratios[i])
      if (place === 'wall') {
        if (i) x += printSize(ratios[i - 1]).w / 2 + s.w / 2 + 5.5
        out.push({ x: x, y: 0, rot: 0, size: s })
      } else {
        var col = i % 3
        var row = Math.floor(i / 3)
        out.push({
          x: col * 17.6 + (row % 2) * 6 + (rand(i + 3) - 0.5) * 1.6,
          y: -row * 13.4 - (col % 2) * 4.4 + (rand(i + 9) - 0.5) * 1.6,
          rot: i === 0 ? -0.03 : (rand(i + 17) - 0.5) * 0.16,
          size: s,
        })
      }
    }
    return out
  }

  /* The breath that keeps a held picture from being a still: at its fastest
     exactly where one shot hands over to the next. */
  function breath(p, shots) { return 0.965 + 0.028 * Math.sin(2 * Math.PI * Math.max(1, shots) * p - 0.5) }

  /* The film at p (0–1): which shot, how far into it, and between which pictures. */
  function shotAt(film, p) {
    var n = film.shots.length
    var k = Math.min(n - 1, Math.floor(clamp(p, 0, 1) * n))
    var from = k === 0 ? film.start : film.shots[k - 1].to
    return { index: k, u: clamp(p * n - k, 0, 1), move: film.shots[k].move, from: from, to: film.shots[k].to }
  }

  /* The camera of a `travel`: over picture a, up, across, and down onto b. */
  function travel(film, places, ratios, frame, shot, zoom) {
    var a = places[shot.from]
    var b = places[shot.to]
    var wa = windowOf(ratios[shot.from], film.focus[shot.from], frame, zoom)
    var wb = windowOf(ratios[shot.to], film.focus[shot.to], frame, zoom)
    var u = shot.u
    var go = smooth(0.12, 0.88, u)
    var up = smooth(0.02, 0.46, u) * (1 - smooth(0.54, 0.98, u))
    var same = shot.from === shot.to
    var wall = film.place === 'wall'
    /* The window's own offset turns with the print it is on. */
    function at(pl, w) {
      var c = Math.cos(pl.rot)
      var s = Math.sin(pl.rot)
      return { x: pl.x + w.x * c - w.y * s, y: pl.y + w.x * s + w.y * c }
    }
    var A = at(a, wa)
    var B = at(b, wb)
    var side = B.x >= A.x ? 1 : -1
    var turn = same ? Math.cos(Math.PI * u) : 1
    return {
      x: lerp(A.x, B.x, go) + (same ? up * 2.5 * Math.sin(2 * Math.PI * u) : 0),
      y: lerp(A.y, B.y, go),
      dist: Math.exp(lerp(Math.log(wa.dist), Math.log(wb.dist), go) + up * Math.log(wall ? 1.75 : 2.15)),
      tilt: up * (wall ? 0.05 : 0.8),
      yaw: -side * turn * up * (wall ? 0.82 : 0.26),
      roll: lerp(a.rot, b.rot, go) + up * side * (wall ? 0 : 0.03),
      up: up,
    }
  }

  return { TAN: TAN, clamp: clamp, lerp: lerp, smooth: smooth, rand: rand, printSize: printSize, windowOf: windowOf, layout: layout, breath: breath, shotAt: shotAt, travel: travel }
}

/** The half that draws: WebGL2, one canvas, `render(t)` from t alone. */
export function cinemaKit(win, M, film) {
  var doc = win.document
  /* Drawn at three quarters and stretched over the frame: the page is shown
     stills 1440 px wide, and a machine with no graphics card draws the difference
     in seconds per film. */
  var W = Math.round(film.width * 0.75)
  var H = Math.round(film.height * 0.75)
  var FRAME = W / H
  var canvas = doc.createElement('canvas')
  canvas.width = W
  canvas.height = H
  canvas.style.cssText = 'position:absolute;left:0;top:0;width:' + film.width + 'px;height:' + film.height + 'px'
  doc.body.appendChild(canvas)
  var gl = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true, alpha: false })
  if (!gl) throw new Error('This renderer has no WebGL2.')

  function rgb(hex) {
    var v = parseInt(hex.slice(1), 16)
    return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255]
  }
  function luma(c) { return c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114 }
  function mix(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u] }
  var C = { paper: rgb(film.colors.paper), ink: rgb(film.colors.ink), accent: rgb(film.colors.accent), surface: rgb(film.colors.surface) }
  var ground = C[film.ground] || C.paper
  var dark = luma(ground) < 0.4
  var DARKEST = luma(C.ink) < luma(C.paper) ? C.ink : C.paper
  var LIGHTEST = luma(C.ink) < luma(C.paper) ? C.paper : C.ink

  /* ── shaders ───────────────────────────────────────────────────────────── */
  var VS = [
    '#version 300 es',
    'precision highp float;',
    'layout(location=0) in vec2 aP;',
    'uniform mat4 uVP; uniform vec3 uO, uX, uY; uniform vec4 uTurn;',
    'out vec2 vUv; out vec3 vW; out float vD; out float vFold;',
    'void main(){',
    '  vUv = aP + .5; vFold = 0.;',
    '  vec3 w = uO + uX * aP.x + uY * aP.y;',
    /* uTurn: the fold's direction (xy), where it is (z) and its radius (w). */
    '  if (uTurn.w > 0.) {',
    '    vec2 n = uTurn.xy; float q = dot(w.xy, n), d = q - uTurn.z, r = uTurn.w;',
    '    if (d > 0.) {',
    '      float a = d / r; vFold = min(a, 3.14159);',
    '      float q2 = a < 3.14159 ? uTurn.z + r * sin(a) : uTurn.z - (d - 3.14159 * r);',
    '      float z = a < 3.14159 ? r * (1. - cos(a)) : 2. * r;',
    '      w.xy += n * (q2 - q); w.z += z;',
    '    }',
    '  }',
    '  vW = w; gl_Position = uVP * vec4(w, 1.); vD = gl_Position.w;',
    '}',
  ].join('\n')

  var HEAD = [
    '#version 300 es',
    'precision highp float;',
    'in vec2 vUv; in vec3 vW; in float vD; in float vFold; out vec4 o;',
    'uniform vec2 uRes; uniform float uSeed, uGrade, uPhase; uniform vec3 uDark, uLight;',
    /* Integers, not fract(): the usual one-liner drew faint vertical stripes over every picture. */
    'float hash(vec2 p){ uvec2 q = uvec2(ivec2(floor(p))); uint n = q.x * 1597334677u ^ q.y * 3812015801u; n = (n ^ (n >> 15)) * 2246822519u; n ^= n >> 13; return float(n & 0xffffffu) / 16777215.; }',
    /* Read off a small tile, not computed: this runs on every pixel of every frame. */
    'uniform sampler2D uNoise;',
    'float noise(vec2 p){ return texture(uNoise, p / 64.).r; }',
    'float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }',
    /* Two soft panes of window light, crossing the set as slowly as a morning. */
    'float lightAt(vec2 p){ vec2 q = mat2(.92, .39, -.39, .92) * p + vec2(3.2 * sin(uPhase), 0.);',
    '  float bay = smoothstep(-9.,-4.,mod(q.x + 13., 26.) - 13.) * smoothstep(9., 4., mod(q.x + 13., 26.) - 13.);',
    '  return bay; }',
    /* The page's ink in the shadows and its paper in the lights. */
    'vec3 grade(vec3 c){ float l = lum(c);',
    '  vec3 s = mix(vec3(l), c, 1. - .34 * uGrade);',
    '  s += (uDark - lum(uDark)) * .8 * uGrade * (1. - l) * (1. - l);',
    '  s += (uLight - lum(uLight)) * 1.25 * uGrade * l;',
    '  return s; }',
    'vec4 finish(vec3 c, float a){ vec2 p = gl_FragCoord.xy / uRes - .5; p.x *= uRes.x / uRes.y * .72;',
    '  c *= 1. - .2 * smoothstep(.32, .86, length(p));',
    '  c += (hash(gl_FragCoord.xy + uSeed * 61.) - .5) * .006;',
    '  return vec4(clamp(c, 0., 1.) * a, a); }',
  ].join('\n')

  var LENS = [
    'uniform sampler2D uA; uniform vec4 uUv; uniform vec2 uTx; uniform float uBlur;',
    /* A lens blur: a disc of samples, each from a mip already that soft. */
    'vec3 lens(sampler2D s, vec2 uv, float px, vec2 tx){',
    '  if (px < .6) return texture(s, uv).rgb;',
    '  float lod = max(0., log2(px) - .9); vec3 c = vec3(0.);',
    '  for (int i = 0; i < 12; i++) { float f = (float(i) + .5) / 12., r = sqrt(f) * px, t = float(i) * 2.39996;',
    '    c += textureLod(s, uv + vec2(cos(t), sin(t)) * r * tx, lod).rgb; }',
    '  return c / 12.; }',
  ].join('\n')

  var FS = {
    /* A picture: in focus or not, with a margin when it is a print, lit, turned. */
    picture: LENS + [
      '', 'uniform vec4 uPrint; uniform vec3 uMargin, uBack; uniform float uShade, uFocus, uBokeh, uLamp;',
      'uniform vec4 uSlat;',
      'void main(){',
      /* uPrint: the print's size (xy) and its margin (zw), in world units. */
      '  vec2 m = uPrint.zw / max(uPrint.xy, vec2(.001));',
      '  vec2 p = (vUv - m) / (1. - 2. * m);',
      '  float inside = uPrint.z <= 0. ? 1. : step(0., p.x) * step(p.x, 1.) * step(0., p.y) * step(p.y, 1.);',
      '  vec2 uv = vec2(uUv.x + p.x * uUv.z, uUv.y + (1. - p.y) * uUv.w);',
      '  float coc = uBlur + uBokeh * abs(vD - uFocus) / max(uFocus, .01);',
      '  vec3 c = mix(uMargin, lens(uA, clamp(uv, .001, .999), coc, uTx), inside);',
      '  c = grade(c);',
      '  float sheen = 1.;',
      '  if (vFold > 1.5708) { c = mix(uBack, c, .05); sheen = .8 + .2 * smoothstep(1.5708, 3.1416, vFold); }',
      '  else if (vFold > 0.) sheen = 1. - .34 * sin(vFold);',
      '  float lamp = mix(1., .9 + .16 * lightAt(vW.xy), uLamp);',
      '  c *= uShade * sheen * lamp;',
      /* A slat catches the light along its middle as it turns. */
      '  c += uSlat.x * pow(1. - abs(vUv.x * 2. - 1.), 3.) * vec3(1., .98, .94);',
      /* What a turning sheet puts in shadow on the sheet under it. */
      '  if (uSlat.w > 0.) { float q = dot(vW.xy, uTurnFree.xy) - uTurnFree.z; c *= 1. - uSlat.w * exp(-max(q, 0.) / 1.7); }',
      '  o = finish(c, 1.);',
      '}',
    ].join('\n').replace('uniform vec4 uSlat;', 'uniform vec4 uSlat; uniform vec4 uTurnFree;'),
    /* A card in one of the page's colours. */
    card: [
      '', 'uniform vec3 uColor; uniform vec4 uBox; uniform float uLamp;',
      'void main(){ vec2 q = abs((vUv - .5) * uBox.xy) - uBox.xy * .5 + uBox.z; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uBox.z;',
      '  float a = 1. - smoothstep(-fwidth(d), fwidth(d), d);',
      '  vec3 c = uColor * (.985 + .03 * noise(vW.xy * 26.)) * mix(1., .9 + .16 * lightAt(vW.xy), uLamp);',
      '  o = finish(c, a); }',
    ].join('\n'),
    /* The shadow of a rectangle, as soft as it is high above the ground. */
    shadow: [
      '', 'uniform vec4 uBox; uniform float uAlpha, uSoft; uniform vec3 uColor;',
      'float edge(float x, float s){ return .5 + .5 * tanh(1.6 * x / s); }',
      'void main(){ vec2 p = (vUv - .5) * uBox.xy; vec2 h = uBox.zw;',
      '  float a = (edge(p.x + h.x, uSoft) - edge(p.x - h.x, uSoft)) * (edge(p.y + h.y, uSoft) - edge(p.y - h.y, uSoft));',
      '  o = vec4(uColor * a * uAlpha, a * uAlpha); }',
    ].join('\n'),
    /* The table or the wall: paper, with its grain, its window and its far end. */
    ground: [
      '', 'uniform vec3 uColor, uFar; uniform vec2 uAt; uniform float uReach;',
      'void main(){ vec2 p = vW.xy;',
      '  float g = noise(p * 1.7) * .5 + noise(p * 6.) * .3 + noise(vec2(p.x * 34., p.y * 9.)) * .2;',
      '  vec3 c = uColor * (.965 + .05 * g) * (.9 + .16 * lightAt(p));',
      '  c = mix(c, uFar, smoothstep(.35, 1., length(p - uAt) / uReach));',
      '  o = finish(c, 1.); }',
    ].join('\n'),
    /* A window closing on one picture and opening on the next. */
    aperture: LENS + [
      '', 'uniform sampler2D uB; uniform vec4 uUvB; uniform vec2 uTxB; uniform vec3 uColor; uniform vec4 uWin; uniform float uSwap;',
      'float box(vec2 p, vec2 h, float r){ vec2 q = abs(p) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }',
      'void main(){ vec2 f = (gl_FragCoord.xy / uRes - .5) * vec2(uRes.x / uRes.y, 1.);',
      '  float d = box(f, uWin.xy, uWin.z);',
      '  float sh = exp(-max(box(f - vec2(.012, -.03), uWin.xy, uWin.z), 0.) / .055) * .34 * uWin.w;',
      '  vec3 bg = uColor * (.975 + .04 * noise(f * 90.)) * (1. - sh);',
      '  vec2 v = vec2(vUv.x, vUv.y);',
      '  vec3 a = lens(uA, vec2(uUv.x + v.x * uUv.z, uUv.y + (1. - v.y) * uUv.w), uBlur, uTx);',
      '  vec3 b = lens(uB, vec2(uUvB.x + v.x * uUvB.z, uUvB.y + (1. - v.y) * uUvB.w), uBlur, uTxB);',
      '  float line = -uWin.y + 2. * uWin.y * uSwap;',
      '  float below = 1. - smoothstep(-.0015, .0015, f.y - line);',
      '  vec3 c = grade(mix(a, b, below));',
      '  c *= 1. - .35 * exp(-max(f.y - line, 0.) / .03) * step(.001, uSwap) * step(uSwap, .999) * (1. - below);',
      '  float in_ = 1. - smoothstep(-.0012, .0012, d);',
      '  o = finish(mix(bg, c, in_), 1.); }',
    ].join('\n'),
    /* The lens loses one picture and finds the other. */
    focus: LENS + [
      '', 'uniform sampler2D uB; uniform vec4 uUvB; uniform vec2 uTxB; uniform float uBlurB, uSwap;',
      'void main(){ vec2 v = vUv;',
      '  vec3 a = vec3(0.), b = vec3(0.);',
      '  if (uSwap < 1.) a = lens(uA, vec2(uUv.x + v.x * uUv.z, uUv.y + (1. - v.y) * uUv.w), uBlur, uTx);',
      '  if (uSwap > 0.) b = lens(uB, vec2(uUvB.x + v.x * uUvB.z, uUvB.y + (1. - v.y) * uUvB.w), uBlurB, uTxB);',
      '  o = finish(grade(mix(a, b, uSwap)), 1.); }',
    ].join('\n'),
    /* No picture: sheets of the page's colours, cut in hills, lit from one side. */
    paper: [
      '', 'uniform vec3 uS[6]; uniform float uP;',
      'float hill(float x, float i){ return .10 * sin(x * (1.1 + .23 * i) + i * 2.1 + uPhase * (mod(i, 2.) < .5 ? 1. : -1.)) + .045 * sin(x * (2.7 + .31 * i) - i * 1.3); }',
      'void main(){ vec2 f = (gl_FragCoord.xy / uRes - .5) * vec2(uRes.x / uRes.y, 1.);',
      '  vec3 c = uS[0] * (1. - .06 * f.y);',
      '  for (int k = 1; k < 6; k++) { float i = float(k);',
      '    float base = .42 - .2 * i + uP * (.09 + .035 * i);',
      '    float y = base + hill(f.x * (1. + .12 * i) + i, i) - f.y;',
      '    float ys = base + hill((f.x + .035) * (1. + .12 * i) + i, i) + .03 - f.y;',
      '    c *= 1. - .30 * exp(-max(-ys, 0.) / .035) * step(y, 0.);',
      '    float a = smoothstep(-.0012, .0012, y);',
      '    vec3 s = uS[k] * (.97 + .05 * noise(f * 70. + i)) * (1.04 - .16 * smoothstep(0., .5, y));',
      '    s += .05 * exp(-max(y, 0.) / .006);',
      '    c = mix(c, s, a); }',
      '  o = finish(c * (.95 + .1 * lightAt(f * 22.)), 1.); }',
    ].join('\n'),
  }

  var programs = {}
  function program(name) {
    if (programs[name]) return programs[name]
    function sh(type, src) {
      var s = gl.createShader(type)
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('cinema ' + name + ': ' + gl.getShaderInfoLog(s))
      return s
    }
    var p = gl.createProgram()
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS))
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, HEAD + FS[name]))
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('cinema ' + name + ': ' + gl.getProgramInfoLog(p))
    var u = {}
    var n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS)
    for (var i = 0; i < n; i++) {
      var nm = gl.getActiveUniform(p, i).name
      u[nm.replace('[0]', '')] = gl.getUniformLocation(p, nm)
    }
    return (programs[name] = { p: p, u: u })
  }

  /* One mesh for everything: a plane fine enough to fold. */
  var GX = 72
  var GY = 40
  var verts = []
  var idx = []
  for (var gy = 0; gy <= GY; gy++) for (var gx = 0; gx <= GX; gx++) verts.push(gx / GX - 0.5, gy / GY - 0.5)
  for (var jy = 0; jy < GY; jy++)
    for (var jx = 0; jx < GX; jx++) {
      var q0 = jy * (GX + 1) + jx
      idx.push(q0, q0 + 1, q0 + GX + 1, q0 + 1, q0 + GX + 2, q0 + GX + 1)
    }
  function buffer(target, data) {
    gl.bindBuffer(target, gl.createBuffer())
    gl.bufferData(target, data, gl.STATIC_DRAW)
  }
  var fine = gl.createVertexArray()
  gl.bindVertexArray(fine)
  buffer(gl.ARRAY_BUFFER, new Float32Array(verts))
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx))
  var flat = gl.createVertexArray()
  gl.bindVertexArray(flat)
  buffer(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]))
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  var grains = new Uint8Array(64 * 64)
  for (var g0 = 0; g0 < grains.length; g0++) grains[g0] = Math.floor(M.rand(g0 + 1) * 256)
  var noise = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, noise)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 64, 64, 0, gl.RED, gl.UNSIGNED_BYTE, grains)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

  /* ── the pictures ──────────────────────────────────────────────────────── */
  var pictures = null
  function load() {
    var list = (win.MOCKY_PICTURES || []).filter(function (im) { return im.naturalWidth > 0 })
    pictures = list.map(function (im) {
      var k = Math.min(1, 2560 / Math.max(im.naturalWidth, im.naturalHeight))
      var c = doc.createElement('canvas')
      c.width = Math.max(1, Math.round(im.naturalWidth * k))
      c.height = Math.max(1, Math.round(im.naturalHeight * k))
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height)
      var tex = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      return { tex: tex, ratio: c.width / c.height, tx: [1 / c.width, 1 / c.height], px: c.width }
    })
  }

  /* ── the camera ────────────────────────────────────────────────────────── */
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l] }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
  /* Orbiting a point of the plane z = 0: tilt looks along it, yaw looks across. */
  function view(cam) {
    var pos = [
      cam.x + cam.dist * Math.sin(cam.yaw) * Math.cos(cam.tilt),
      cam.y - cam.dist * Math.sin(cam.tilt),
      cam.dist * Math.cos(cam.yaw) * Math.cos(cam.tilt),
    ]
    var f = norm([cam.x - pos[0], cam.y - pos[1], -pos[2]])
    var r = norm(cross(f, [-Math.sin(cam.roll), Math.cos(cam.roll), 0]))
    var u = cross(r, f)
    var n = 0.3
    var far = 900
    var sy = 1 / M.TAN
    var sx = sy / FRAME
    var a = (far + n) / (n - far)
    var b = (2 * far * n) / (n - far)
    var z = [-f[0], -f[1], -f[2]]
    var tx = -dot(r, pos)
    var ty = -dot(u, pos)
    var tz = -dot(z, pos)
    return [
      sx * r[0], sy * u[0], a * z[0], -z[0],
      sx * r[1], sy * u[1], a * z[1], -z[1],
      sx * r[2], sy * u[2], a * z[2], -z[2],
      sx * tx, sy * ty, a * tz + b, -tz,
    ]
  }

  /* ── drawing one thing ─────────────────────────────────────────────────── */
  var VP = null
  var clock = { seed: 0, phase: 0 }
  function use(name) {
    var P = program(name)
    gl.useProgram(P.p)
    gl.uniformMatrix4fv(P.u.uVP, false, VP)
    if (P.u.uRes) gl.uniform2f(P.u.uRes, W, H)
    if (P.u.uSeed) gl.uniform1f(P.u.uSeed, clock.seed)
    if (P.u.uPhase) gl.uniform1f(P.u.uPhase, clock.phase)
    if (P.u.uGrade) gl.uniform1f(P.u.uGrade, film.grade)
    if (P.u.uDark) gl.uniform3fv(P.u.uDark, DARKEST)
    if (P.u.uLight) gl.uniform3fv(P.u.uLight, LIGHTEST)
    if (P.u.uTurn) gl.uniform4f(P.u.uTurn, 0, 0, 0, 0)
    if (P.u.uNoise) {
      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_2D, noise)
      gl.uniform1i(P.u.uNoise, 2)
    }
    return P.u
  }
  function plane(u, o, x, y) {
    gl.uniform3fv(u.uO, o)
    gl.uniform3fv(u.uX, x)
    gl.uniform3fv(u.uY, y)
  }
  function go(folds) {
    gl.bindVertexArray(folds ? fine : flat)
    if (folds) gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0)
    else gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  function bind(u, slot, name, pic) {
    gl.activeTexture(gl.TEXTURE0 + slot)
    gl.bindTexture(gl.TEXTURE_2D, pic.tex)
    gl.uniform1i(u[name], slot)
  }
  /* The part of a picture a window shows, as a uv rectangle. */
  function uvOf(i, zoom) {
    var w = M.windowOf(pictures[i].ratio, film.focus[i], FRAME, zoom)
    var dw = w.w / w.size.w
    var dh = w.h / w.size.h
    return [0.5 + w.x / w.size.w - dw / 2, 0.5 - w.y / w.size.h - dh / 2, dw, dh]
  }
  function picture(i, opts) {
    var u = use('picture')
    var pic = pictures[i]
    bind(u, 0, 'uA', pic)
    plane(u, opts.o, opts.x, opts.y)
    gl.uniform4fv(u.uUv, opts.uv)
    gl.uniform2fv(u.uTx, pic.tx)
    gl.uniform1f(u.uBlur, opts.blur || 0)
    gl.uniform4fv(u.uPrint, opts.print || [1, 1, 0, 0])
    gl.uniform3fv(u.uMargin, opts.margin || [1, 1, 1])
    gl.uniform3fv(u.uBack, opts.back || C.paper)
    gl.uniform1f(u.uShade, opts.shade === undefined ? 1 : opts.shade)
    gl.uniform1f(u.uFocus, opts.focus || 1)
    gl.uniform1f(u.uBokeh, opts.bokeh || 0)
    gl.uniform1f(u.uLamp, opts.lamp || 0)
    gl.uniform4f(u.uSlat, opts.sheen || 0, 0, 0, opts.under || 0)
    gl.uniform4fv(u.uTurnFree, opts.turnFree || [0, 0, 0, 0])
    if (opts.turn) gl.uniform4fv(u.uTurn, opts.turn)
    go(!!opts.turn)
  }
  function shadow(x, y, rot, w, h, soft, alpha, dx, dy, z, color) {
    var u = use('shadow')
    var pad = soft * 3
    var c = Math.cos(rot)
    var s = Math.sin(rot)
    var bw = w + pad * 2
    var bh = h + pad * 2
    plane(u, [x + dx, y + dy, z], [c * bw, s * bw, 0], [-s * bh, c * bh, 0])
    gl.uniform4f(u.uBox, bw, bh, w / 2, h / 2)
    gl.uniform1f(u.uAlpha, alpha)
    gl.uniform1f(u.uSoft, soft)
    gl.uniform3fv(u.uColor, color || mix(DARKEST, [0, 0, 0], 0.55))
    go()
  }
  function card(x, y, rot, w, h, color, radius, z) {
    var u = use('card')
    var c = Math.cos(rot)
    var s = Math.sin(rot)
    plane(u, [x, y, z], [c * w, s * w, 0], [-s * h, c * h, 0])
    gl.uniform3fv(u.uColor, color)
    gl.uniform4f(u.uBox, w, h, radius, 0)
    gl.uniform1f(u.uLamp, 1)
    go()
  }
  /* The frame's own plane, filling it exactly: where every move but travel happens. */
  var FH = 9
  var FW = FH * FRAME
  function facing(push) {
    VP = view({ x: 0, y: 0, dist: (FH / 2 / M.TAN) * (push || 1), tilt: 0, yaw: 0, roll: 0 })
  }

  /* ── the moves ─────────────────────────────────────────────────────────── */
  function drawTravel(shot, zoom) {
    var ratios = pictures.map(function (p) { return p.ratio })
    var places = M.layout(ratios, film.place)
    var cam = M.travel(film, places, ratios, FRAME, shot, zoom)
    var wall = film.place === 'wall'
    VP = view(cam)
    gl.disable(gl.DEPTH_TEST)

    var u = use('ground')
    plane(u, [cam.x, cam.y, 0], [700, 0, 0], [0, 700, 0])
    gl.uniform3fv(u.uColor, ground)
    gl.uniform3fv(u.uFar, dark ? mix(ground, [0, 0, 0], 0.5) : mix(ground, LIGHTEST, 0.35))
    gl.uniform2f(u.uAt, cam.x, cam.y)
    gl.uniform1f(u.uReach, 120)
    go()

    /* The page's colours, lying among its pictures. */
    var ink = dark ? 0.5 : 0.3
    var r = Math.min(1.4, film.radius * 0.07)
    if (!wall) {
      var other = film.ground === 'ink' ? C.paper : C.ink
      var tones = [C.accent, C.surface, other]
      /* Off each print's corners, half under it: what a hand leaves on a table. */
      var spots = [[-0.5, 0.5, 9, 6.5], [0.5, 0.52, 6.5, 9], [-0.52, -0.5, 7, 9.5], [0.5, -0.52, 10, 6]]
      for (var k = 0; k < places.length * 2; k++) {
        var pl = places[Math.floor(k / 2)]
        var sp = spots[(k * 3 + (k >> 1)) % 4]
        var rot = pl.rot + (M.rand(k + 41) - 0.5) * 0.34
        var cx = pl.x + sp[0] * (pl.size.w + 1.5)
        var cy = pl.y + sp[1] * (pl.size.h + 1.5)
        shadow(cx, cy, rot, sp[2], sp[3], 0.6, ink * 0.7, 0.25, -0.35, 0)
        card(cx, cy, rot, sp[2], sp[3], tones[k % 3], r, 0)
      }
    }
    if (wall) {
      /* A lamp over each picture. */
      for (var g = 0; g < places.length; g++) {
        shadow(places[g].x, places[g].y, 0, places[g].size.w * 0.9, places[g].size.h * 0.7, 5.5, dark ? 0.2 : 0.4, 0, 3, 0, dark ? mix(ground, LIGHTEST, 0.8) : [1, 1, 1])
      }
    }
    var order = []
    for (var i = 0; i < places.length; i++) if (i !== shot.from && i !== shot.to) order.push(i)
    order.push(shot.u < 0.5 ? shot.to : shot.from)
    if (shot.from !== shot.to) order.push(shot.u < 0.5 ? shot.from : shot.to)
    for (var n = 0; n < order.length; n++) {
      var at = places[order[n]]
      var b = wall ? 0.16 : 0.42
      var w = at.size.w + b * 2
      var h = at.size.h + b * 2
      var lift = wall ? 0.5 : 0.06
      shadow(at.x, at.y, at.rot, w, h, wall ? 2.4 : 1.3, ink * (wall ? 1 : 0.8), wall ? 0.9 : 0.5, wall ? -1.5 : -0.75, 0)
      shadow(at.x, at.y, at.rot, w, h, 0.28, ink, 0.1, -0.14, 0)
      if (wall) {
        /* The thickness of a frame, on the side the camera is not facing. */
        var side = cam.yaw > 0 ? 1 : -1
        var us = use('card')
        plane(us, [at.x + (side * w) / 2, at.y, lift / 2], [0, 0, lift], [0, h, 0])
        gl.uniform3fv(us.uColor, mix(C.ink, [0, 0, 0], 0.25))
        gl.uniform4f(us.uBox, lift, h, 0, 0)
        gl.uniform1f(us.uLamp, 0)
        go()
      }
      var c = Math.cos(at.rot)
      var s = Math.sin(at.rot)
      picture(order[n], {
        o: [at.x, at.y, lift],
        x: [c * w, s * w, 0],
        y: [-s * h, c * h, 0],
        uv: [0, 0, 1, 1],
        print: [w, h, b, b],
        margin: wall ? mix(C.ink, [0, 0, 0], 0.15) : mix([1, 1, 1], LIGHTEST, 0.5),
        lamp: cam.up,
        focus: cam.dist,
        bokeh: 46 * cam.up,
      })
    }
  }

  function drawBlinds(shot, zoom) {
    var N = 10
    var u = shot.u
    facing(1)
    gl.enable(gl.DEPTH_TEST)
    var A = uvOf(shot.from, zoom)
    var B = uvOf(shot.to, zoom)
    var sw = FW / N
    /* Behind the slats, the page: a flash of accent there was louder than both pictures. */
    var room = mix(C.paper, [0, 0, 0], 0.12)
    gl.clearColor(room[0], room[1], room[2], 1)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    for (var i = 0; i < N; i++) {
      var t = M.smooth(0.08 + 0.32 * (i / (N - 1)), 0.6 + 0.32 * (i / (N - 1)), u)
      var a = Math.PI * t
      var c = Math.cos(a)
      var s = Math.sin(a)
      var front = c >= 0
      var src = front ? A : B
      var x = -FW / 2 + sw * (i + 0.5)
      /* The back is read the right way round once it has turned to face us. */
      var dir = front ? 1 : -1
      picture(front ? shot.from : shot.to, {
        o: [x, 0, 0],
        x: [dir * c * sw * 1.002, 0, dir * -s * sw * 1.002],
        y: [0, FH, 0],
        uv: [src[0] + (src[2] * i) / N, src[1], src[2] / N, src[3]],
        shade: 0.42 + 0.58 * Math.pow(Math.abs(c), 0.7),
        sheen: 0.16 * Math.pow(Math.abs(s), 3),
      })
    }
    gl.disable(gl.DEPTH_TEST)
  }

  function drawColumns(shot, zoom) {
    var N = 5
    var u = shot.u
    facing(1)
    gl.disable(gl.DEPTH_TEST)
    var open = M.smooth(0.02, 0.4, u) * (1 - M.smooth(0.6, 0.98, u))
    var A = uvOf(shot.from, zoom)
    var B = uvOf(shot.to, zoom)
    var sw = FW / N
    var gap = 0.2 * open
    for (var i = 0; i < N; i++) {
      var late = [0.12, 0.04, 0.16, 0, 0.1][i]
      var t = M.smooth(0.06 + late, 0.8 + late, u)
      var dir = i % 2 ? -1 : 1
      var y = dir * t * (FH + 0.4)
      for (var f = 0; f < 2; f++) {
        var src = f ? B : A
        var yy = f ? y - dir * (FH + 0.4) : y
        if (Math.abs(yy) > FH + 0.3) continue
        /* The picture moves a little less than the column that carries it. */
        var par = (yy / FH) * 0.12 * src[3]
        picture(f ? shot.to : shot.from, {
          o: [-FW / 2 + sw * (i + 0.5), yy, 0],
          x: [sw - gap + 0.01, 0, 0],
          y: [0, FH, 0],
          uv: [src[0] + (src[2] * i) / N, src[1] + par, src[2] / N, src[3]],
          shade: 1 - 0.12 * open * (i % 2),
        })
      }
    }
  }

  function drawTurn(shot, zoom) {
    var u = M.smooth(0.04, 0.96, shot.u)
    facing(1)
    gl.enable(gl.DEPTH_TEST)
    var nx = 0.957
    var ny = -0.29
    var reach = (FW / 2) * nx + (FH / 2) * -ny
    var r = 1.9
    var at = M.lerp(reach, -reach - Math.PI * r, u)
    picture(shot.to, {
      o: [0, 0, -0.02],
      x: [FW * 1.004, 0, 0],
      y: [0, FH * 1.004, 0],
      uv: uvOf(shot.to, zoom),
      under: u > 0.001 && u < 0.999 ? 0.55 : 0,
      turnFree: [nx, ny, at + r * 0.9, 0],
    })
    if (u < 0.999) {
      picture(shot.from, {
        o: [0, 0, 0],
        x: [FW, 0, 0],
        y: [0, FH, 0],
        uv: uvOf(shot.from, zoom),
        turn: [nx, ny, at, r],
        back: mix(C.paper, C.accent, film.ground === 'accent' ? 1 : 0.06),
      })
    }
    gl.disable(gl.DEPTH_TEST)
  }

  function pair(u, shot, zoomA, zoomB) {
    plane(u, [0, 0, 0], [FW, 0, 0], [0, FH, 0])
    bind(u, 0, 'uA', pictures[shot.from])
    bind(u, 1, 'uB', pictures[shot.to])
    gl.uniform4fv(u.uUv, uvOf(shot.from, zoomA))
    gl.uniform4fv(u.uUvB, uvOf(shot.to, zoomB))
    gl.uniform2fv(u.uTx, pictures[shot.from].tx)
    gl.uniform2fv(u.uTxB, pictures[shot.to].tx)
  }

  function drawAperture(shot, zoom) {
    var u = shot.u
    facing(1)
    var shut = M.smooth(0.03, 0.42, u) * (1 - M.smooth(0.58, 0.97, u))
    var k = Math.pow(shut, 0.9)
    var un = use('aperture')
    pair(un, shot, zoom * (1 - 0.1 * shut), zoom * (1 - 0.1 * shut))
    gl.uniform1f(un.uBlur, 0)
    gl.uniform3fv(un.uColor, C[film.mat] || C.accent)
    gl.uniform4f(un.uWin, M.lerp(FRAME / 2 + 0.02, FRAME * 0.17, k), M.lerp(0.52, 0.37, k), k * Math.min(0.12, 0.004 + film.radius * 0.004), M.smooth(0, 0.15, shut))
    gl.uniform1f(un.uSwap, M.smooth(0.34, 0.66, u))
    go()
  }

  function drawFocus(shot, zoom) {
    var u = shot.u
    facing(1)
    var out = M.smooth(0.12, 0.56, u)
    var back = M.smooth(0.44, 0.88, u)
    var un = use('focus')
    pair(un, shot, zoom * (1 - 0.06 * out), zoom * (1 - 0.06 * (1 - back)))
    gl.uniform1f(un.uBlur, (54 * out * pictures[shot.from].px) / 1920)
    gl.uniform1f(un.uBlurB, (54 * (1 - back) * pictures[shot.to].px) / 1920)
    gl.uniform1f(un.uSwap, M.smooth(0.36, 0.64, u))
    go()
  }

  function drawPaper(p) {
    facing(1)
    var un = use('paper')
    plane(un, [0, 0, 0], [FW, 0, 0], [0, FH, 0])
    var sheets = [].concat(
      C.paper, mix(C.paper, C.surface, 0.8), mix(C.surface, C.accent, 0.18),
      mix(C.accent, C.surface, 0.5), C.accent, C.ink,
    )
    gl.uniform3fv(un.uS, sheets)
    gl.uniform1f(un.uP, film.loop ? 0.35 - 0.35 * Math.cos(2 * Math.PI * p) : M.lerp(-0.5, 1.1, M.smooth(0, 1, p)))
    go()
  }

  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  win.render = function (t) {
    if (!pictures) load()
    var p = M.clamp(t / film.seconds, 0, 1)
    clock.seed = Math.round(t * 30) % 97
    clock.phase = 2 * Math.PI * p
    gl.viewport(0, 0, W, H)
    gl.clearColor(ground[0], ground[1], ground[2], 1)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    var usable = pictures.length > film.start && film.shots.length && film.shots.every(function (s) { return s.to < pictures.length })
    if (!usable) drawPaper(p)
    else {
      var shot = M.shotAt(film, p)
      var zoom = M.breath(p, film.shots.length)
      if (shot.move === 'blinds') drawBlinds(shot, zoom)
      else if (shot.move === 'columns') drawColumns(shot, zoom)
      else if (shot.move === 'turn') drawTurn(shot, zoom)
      else if (shot.move === 'aperture') drawAperture(shot, zoom)
      else if (shot.move === 'focus') drawFocus(shot, zoom)
      else drawTravel(shot, zoom)
    }
    var err = gl.getError()
    if (err) throw new Error('cinema: WebGL error ' + err)
    gl.finish()
  }
}
