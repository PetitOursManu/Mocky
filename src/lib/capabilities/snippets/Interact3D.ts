/**
 * Depth without WebGL: volumes, a camera, and the tweens that move them.
 *
 * WHY CSS AND NOT three.js
 *
 * The reference frames (plans/sites-interactifs.md, "Révisé le 22/11") show
 * three kinds of depth: boxes on a shelf whose spine and cover are both seen
 * while they turn, a product seen from the front and from the back, and flat
 * prints on the walls of a passage the camera walks along. All three are planes
 * in space — what CSS `preserve-3d` draws natively. Drawn there, a print the
 * visitor clicks IS the element under the pointer (no ray casting, both walls),
 * the rectangle a detail page grows out of IS its getBoundingClientRect (no
 * projection), a picture from another site needs no CORS (it is a background,
 * not a texture), and not one WebGL context is spent (the budget in Canvas.tsx
 * stays the scenes'). What CSS cannot draw — a curved, lit volume seen edge-on —
 * stays `<Scene3D>`'s.
 *
 * Coordinates: inside a `<Space3D>`, units are WORLD units (metres, say) with
 * y UP, converted once by `scale` px per unit — the convention of a 3D scene
 * description, so a brief written for three.js reads unchanged. A `<Box3D>` on
 * its own is in pixels, like the page around it.
 *
 * This file is the second source of the `interact` pack: it reuses
 * `mockyIxStill` and `mockyIxNum` from the first.
 */
export const Interact3DSource = `var MOCKY_EASE = {
  linear: function (t) { return t; },
  quadOut: function (t) { return 1 - (1 - t) * (1 - t); },
  cubicOut: function (t) { return 1 - Math.pow(1 - t, 3); },
  quartOut: function (t) { return 1 - Math.pow(1 - t, 4); },
  expoOut: function (t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); },
  sineInOut: function (t) { return -(Math.cos(Math.PI * t) - 1) / 2; },
  cubicInOut: function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
};
// cubic-bezier(x1, y1, x2, y2) as a function of time: x(s) solved for s by
// Newton then bisection, the way a browser does, so a curve copied from a
// brief's CSS moves a camera exactly as it moves an element.
var mockyBezier = function (x1, y1, x2, y2) {
  var bx = function (s) { return 3 * x1 * s * (1 - s) * (1 - s) + 3 * x2 * s * s * (1 - s) + s * s * s; };
  var by = function (s) { return 3 * y1 * s * (1 - s) * (1 - s) + 3 * y2 * s * s * (1 - s) + s * s * s; };
  var dx = function (s) { return 3 * x1 * (1 - s) * (1 - s) + 6 * (x2 - x1) * s * (1 - s) + 3 * (1 - x2) * s * s; };
  return function (t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    var s = t;
    for (var i = 0; i < 8; i++) {
      var e = bx(s) - t, d = dx(s);
      if (Math.abs(e) < 1e-6) return by(s);
      if (Math.abs(d) < 1e-6) break;
      s -= e / d;
    }
    var lo = 0, hi = 1; s = t;
    for (var j = 0; j < 30; j++) { var v = bx(s); if (Math.abs(v - t) < 1e-6) break; if (v < t) lo = s; else hi = s; s = (lo + hi) / 2; }
    return by(s);
  };
};
var mockyEaseOf = function (e) {
  if (typeof e === 'function') return e;
  if (Array.isArray(e) && e.length === 4) return mockyBezier(e[0], e[1], e[2], e[3]);
  return MOCKY_EASE[e] || MOCKY_EASE.cubicOut;
};

/* ---------- A value that travels to its target over a duration ---------- */

var useTweened = function (target, options) {
  var o = options || {};
  var isObj = target !== null && typeof target === 'object';
  var key = JSON.stringify(target);
  var st = React.useRef(null);
  if (!st.current) st.current = { value: target, from: target, to: target, t0: 0, raf: 0 };
  var s = st.current;
  var tick = React.useReducer(function (x) { return x + 1; }, 0)[1];
  var optsRef = React.useRef(o);
  optsRef.current = o;
  React.useLayoutEffect(function () {
    if (key === JSON.stringify(s.to)) return;
    s.from = s.value; s.to = target; s.t0 = performance.now();
    var dur = mockyIxNum(optsRef.current.duration, 0, 20000, 600);
    if (mockyIxStill() || dur === 0) { s.value = target; tick(); return; }
    var ease = optsRef.current.easing;
    var step = function (now) {
      var t = Math.min(1, (now - s.t0) / dur);
      if (isObj) {
        var out = {};
        for (var k in s.to) {
          var a = s.from && typeof s.from[k] === 'number' ? s.from[k] : s.to[k];
          var f = mockyEaseOf(ease && typeof ease === 'object' && !Array.isArray(ease) ? ease[k] : ease);
          out[k] = a + (s.to[k] - a) * f(t);
        }
        s.value = out;
      } else {
        var a0 = typeof s.from === 'number' ? s.from : s.to;
        s.value = a0 + (s.to - a0) * mockyEaseOf(ease)(t);
      }
      tick();
      if (t < 1) s.raf = requestAnimationFrame(step);
      else { s.raf = 0; if (typeof optsRef.current.onDone === 'function') optsRef.current.onDone(s.value); }
    };
    cancelAnimationFrame(s.raf);
    s.raf = requestAnimationFrame(step);
  }, [key]);
  React.useEffect(function () { return function () { cancelAnimationFrame(s.raf); }; }, []);
  return s.value;
};

/* ---------- The viewport, as numbers ---------- */

var useViewportSize = function () {
  var read = function () { return { w: window.innerWidth || 0, h: window.innerHeight || 0 }; };
  var st = React.useState(read);
  React.useEffect(function () {
    var on = function () { st[1](read()); };
    window.addEventListener('resize', on);
    return function () { window.removeEventListener('resize', on); };
  }, []);
  return st[0];
};

/* ---------- Lines that rise out of their own masks ---------- */

var MaskRise = function (props) {
  var play = props.play !== false;
  var refs = React.useRef([]);
  var items = React.Children.toArray(props.children);
  var from = mockyIxNum(props.from, 0, 300, 110);
  React.useLayoutEffect(function () {
    var nodes = refs.current;
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el) continue;
      if (el.getAnimations) el.getAnimations().forEach(function (a) { a.cancel(); });
      if (!play) { el.style.transform = 'translateY(' + from + '%)'; continue; }
      el.style.transform = '';
      if (mockyIxStill() || !el.animate) continue;
      el.animate([{ transform: 'translateY(' + from + '%)' }, { transform: 'translateY(0)' }], {
        duration: mockyIxNum(props.duration, 0, 4000, 900),
        delay: mockyIxNum(props.delay, 0, 6000, 0) + i * mockyIxNum(props.stagger, 0, 1000, 75),
        easing: props.easing || 'cubic-bezier(.2,.8,.2,1)',
        fill: 'backwards',
      });
    }
  }, [play, items.length]);
  return React.createElement(props.as || 'div', { className: props.className, style: props.style },
    items.map(function (child, i) {
      return React.createElement('div', { key: i, style: { overflow: 'hidden' } },
        React.createElement('div', { ref: function (n) { refs.current[i] = n; }, style: { transform: play ? undefined : 'translateY(' + from + '%)' } }, child));
    }));
};

// A ref the page passes AND one the component needs, on one element.
var mockyMergeRefs = function (a, b) {
  return function (node) {
    [a, b].forEach(function (r) { if (typeof r === 'function') r(node); else if (r) r.current = node; });
  };
};

// A clickable volume is a button for the keyboard too. A tape on a shelf or
// a print on a wall is a div in 3D, and a div with only onClick is out of the
// Tab order: a headless run reached the shelf with the arrows and could not
// open a single film without a mouse. Given here so no page has to remember.
var mockyPressable = function (props, rest) {
  if (typeof props.onClick !== 'function' || props.tabIndex != null) return rest;
  rest.tabIndex = 0;
  if (!rest.role) rest.role = 'button';
  var own = props.onKeyDown;
  rest.onKeyDown = function (e) {
    if (typeof own === 'function') own(e);
    if (e.defaultPrevented || e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); props.onClick(e); }
  };
  return rest;
};

/* ---------- A box with six faces, lit ---------- */

// The rotation the box gets, as CSS composes it: rotateZ · rotateX · rotateY.
// Used for one thing only — to know where each face points, so its shade
// follows the turn the way light falls on a real box.
var mockyRot = function (rx, ry, rz) {
  var a = rx * Math.PI / 180, b = ry * Math.PI / 180, c = rz * Math.PI / 180;
  var ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  var X = [[1, 0, 0], [0, ca, -sa], [0, sa, ca]];
  var Y = [[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]];
  var Z = [[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]];
  var mul = function (p, q) {
    var r = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) for (var k = 0; k < 3; k++) r[i][j] += p[i][k] * q[k][j];
    return r;
  };
  return mul(mul(Z, X), Y);
};
var mockyApply = function (m, v) {
  return [m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2], m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2], m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2]];
};
// CSS axes: x right, y DOWN, z towards the viewer. Normals of the six faces.
var MOCKY_BOX_FACES = {
  front: { n: [0, 0, 1] }, back: { n: [0, 0, -1] }, right: { n: [1, 0, 0] },
  left: { n: [-1, 0, 0] }, top: { n: [0, -1, 0] }, bottom: { n: [0, 1, 0] },
};
var mockyBoxShade = function (rx, ry, rz, face, light) {
  var n = mockyApply(mockyRot(rx, ry, rz), MOCKY_BOX_FACES[face].n);
  var L = light || [-0.35, -0.45, 1];
  var len = Math.hypot(L[0], L[1], L[2]) || 1;
  return { lambert: Math.max(0, (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / len), normal: n };
};
var Box3D = React.forwardRef(function (props, ref) {
  var w = mockyIxNum(props.w, 0, 10000, 100), h = mockyIxNum(props.h, 0, 10000, 100), d = mockyIxNum(props.d, 0, 10000, 20);
  var rx = mockyIxNum(props.rotateX, -100000, 100000, 0), ry = mockyIxNum(props.rotateY, -100000, 100000, 0), rz = mockyIxNum(props.rotateZ, -100000, 100000, 0);
  var x = mockyIxNum(props.x, -1e6, 1e6, 0), y = mockyIxNum(props.y, -1e6, 1e6, 0), z = mockyIxNum(props.z, -1e6, 1e6, 0);
  var shade = mockyIxNum(props.shade, 0, 1, 0.55);
  var gloss = mockyIxNum(props.gloss, 0, 1, 0);
  var className = typeof props.className === 'string' ? props.className : '';
  var placed = /(^|\\s)(?:[\\w-]+:)*(absolute|fixed|sticky|relative)(\\s|$)/.test(className);
  var geo = {
    front: [w, h, 'translateZ(' + d / 2 + 'px)'],
    back: [w, h, 'rotateY(180deg) translateZ(' + d / 2 + 'px)'],
    right: [d, h, 'rotateY(90deg) translateZ(' + w / 2 + 'px)'],
    left: [d, h, 'rotateY(-90deg) translateZ(' + w / 2 + 'px)'],
    top: [w, d, 'rotateX(90deg) translateZ(' + h / 2 + 'px)'],
    bottom: [w, d, 'rotateX(-90deg) translateZ(' + h / 2 + 'px)'],
  };
  var faces = Object.keys(geo).filter(function (k) { return props[k] != null; }).map(function (k) {
    var g = geo[k];
    var lit = mockyBoxShade(rx, ry, rz, k, props.light);
    var dark = shade * (1 - lit.lambert);
    var sheenAt = 50 + lit.normal[0] * 70;
    // Shade and sheen are rectangles; a face whose picture has a transparent
    // outline (a wrapper's crimped ends) would show them around it. overlayMask
    // (sheetCropMask of the same crop) cuts them to the picture.
    var cut = props.overlayMask || null;
    if (cut && k === 'back' && props.overlayMaskFlip !== false) cut = Object.assign({}, cut, { transform: 'scaleX(-1)' });
    return React.createElement('div', {
      key: k, 'data-face': k, className: props.faceClassName,
      style: Object.assign({
        position: 'absolute', left: (w - g[0]) / 2, top: (h - g[1]) / 2, width: g[0], height: g[1],
        transform: g[2], backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', overflow: 'hidden',
      }, props.faceStyle || null),
    },
      props[k],
      dark > 0.002 ? React.createElement('div', { 'aria-hidden': true, style: Object.assign({ position: 'absolute', inset: 0, background: '#000', opacity: dark, pointerEvents: 'none' }, cut) }) : null,
      gloss > 0 && (k === 'front' || k === 'back') ? React.createElement('div', { 'aria-hidden': true, style: Object.assign({ position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'screen', background: 'linear-gradient(105deg, transparent ' + (sheenAt - 22) + '%, rgba(255,255,255,' + 0.55 * gloss + ') ' + sheenAt + '%, transparent ' + (sheenAt + 22) + '%)' }, cut) }) : null
    );
  });
  var rest = {};
  for (var p in props) if (/^(on[A-Z]|data-|aria-|role$|tabIndex$|id$|title$)/.test(p)) rest[p] = props[p];
  mockyPressable(props, rest);
  return React.createElement('div', Object.assign(rest, {
    ref: ref, className: className,
    style: Object.assign(
      placed ? {} : { position: 'relative' },
      { width: w, height: h, transformStyle: 'preserve-3d', transform: 'translate3d(' + x + 'px,' + y + 'px,' + z + 'px) rotateZ(' + rz + 'deg) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)' },
      props.style || null
    ),
  }), faces, props.children);
});

/* ---------- A world, a camera, and things placed in it ---------- */

var MockySpaceContext = React.createContext(null);
// Where a world point stands for the camera: how far ahead, and how far.
var mockyView = function (cam, p) {
  var vx = p[0] - (cam.x || 0), vy = p[1] - (cam.y || 0), vz = p[2] - (cam.z || 0);
  var yaw = cam.yaw || 0, pitch = cam.pitch || 0;
  var fx = -Math.sin(yaw) * Math.cos(pitch), fy = Math.sin(pitch), fz = -Math.cos(yaw) * Math.cos(pitch);
  return { ahead: vx * fx + vy * fy + vz * fz, dist: Math.hypot(vx, vy, vz) };
};
// The page's ref (useGlideTrack's bind.ref reads the wheel on it) is merged
// with the one that measures the height: a function component drops a ref it
// is not forwarded, and the walk ignored the wheel.
var Space3D = React.forwardRef(function (props, outerRef) {
  var cam = props.camera || {};
  var box = React.useRef(null);
  // Stable across renders: a new callback each frame would detach and
  // re-attach the wheel listener sixty times a second.
  var merged = React.useMemo(function () { return mockyMergeRefs(box, outerRef); }, [outerRef]);
  var hs = React.useState(0), h = hs[0], setH = hs[1];
  React.useLayoutEffect(function () {
    var el = box.current;
    if (!el) return;
    var read = function () { setH(el.clientHeight || window.innerHeight || 0); };
    read();
    if (typeof ResizeObserver === 'function') { var ro = new ResizeObserver(read); ro.observe(el); return function () { ro.disconnect(); }; }
    window.addEventListener('resize', read);
    return function () { window.removeEventListener('resize', read); };
  }, []);
  var fov = mockyIxNum(props.fov, 10, 150, 56);
  var s = mockyIxNum(props.scale, 0.01, 10000, 100);
  var P = (h || 600) / 2 / Math.tan(fov * Math.PI / 360);
  var ctx = { cam: cam, scale: s, fog: props.fog || null, near: mockyIxNum(props.near, 0, 1000, 0.1) };
  var className = typeof props.className === 'string' ? props.className : '';
  var placed = /(^|\\s)(?:[\\w-]+:)*(absolute|fixed|sticky|relative)(\\s|$)/.test(className);
  var rest = {};
  for (var p in props) if (/^(on[A-Z]|data-|aria-|role$|tabIndex$|id$)/.test(p)) rest[p] = props[p];
  return React.createElement('div', Object.assign(rest, {
    ref: merged, className: className,
    style: Object.assign(placed ? {} : { position: 'relative' }, { overflow: 'hidden', perspective: P + 'px', perspectiveOrigin: '50% 50%' }, props.style || null),
  }),
    React.createElement('div', {
      'data-mocky-world': '',
      style: {
        position: 'absolute', left: '50%', top: '50%', width: 0, height: 0, transformStyle: 'preserve-3d',
        transform: 'translateZ(' + P + 'px) rotateX(' + (cam.pitch || 0) + 'rad) rotateY(' + -(cam.yaw || 0) + 'rad) translate3d(' + -(cam.x || 0) * s + 'px,' + (cam.y || 0) * s + 'px,' + -(cam.z || 0) * s + 'px)',
      },
    }, React.createElement(MockySpaceContext.Provider, { value: ctx }, props.children)),
    props.overlay || null
  );
});
var Place3D = React.forwardRef(function (props, ref) {
  var ctx = React.useContext(MockySpaceContext);
  var at = props.at || [0, 0, 0];
  var s = ctx ? ctx.scale : 1;
  var hidden = false, opacity = 1;
  if (ctx) {
    var v = mockyView(ctx.cam, at);
    var radius = mockyIxNum(props.radius, 0, 1e6, 1);
    // Behind the eye a CSS plane is not clipped but turned inside out; a thing
    // wholly behind the camera is not drawn at all.
    if (props.cull !== false && v.ahead + radius < ctx.near) hidden = true;
    if (ctx.fog && props.fog !== false) {
      var f0 = ctx.fog[0], f1 = ctx.fog[1];
      opacity = 1 - Math.max(0, Math.min(1, (v.dist - f0) / Math.max(1e-6, f1 - f0)));
      if (opacity < 0.01) hidden = true;
    }
  }
  var rest = {};
  for (var p in props) if (/^(on[A-Z]|data-|aria-|role$|tabIndex$|id$|title$)/.test(p)) rest[p] = props[p];
  mockyPressable(props, rest);
  return React.createElement('div', {
    style: {
      position: 'absolute', left: 0, top: 0, width: 0, height: 0, transformStyle: 'preserve-3d',
      display: hidden ? 'none' : undefined,
      transform: 'translate3d(' + at[0] * s + 'px,' + -at[1] * s + 'px,' + at[2] * s + 'px) rotateY(' + (props.yaw || 0) + 'rad) rotateX(' + (props.pitch || 0) + 'rad) rotateZ(' + (props.roll || 0) + 'rad)',
    },
  }, React.createElement('div', Object.assign(rest, {
    ref: ref, className: props.className,
    style: Object.assign({ position: 'absolute', left: 0, top: 0, transform: 'translate(-50%,-50%)', transformStyle: 'preserve-3d', opacity: opacity < 1 ? opacity : undefined }, props.style || null),
  }), props.children));
});
// Helpers for the arithmetic every walk-through needs. Angles in radians,
// world axes with y up; a ring lies in the x–z plane around the origin.
var MockySpace = {
  // The yaw that makes an object at \`from\` face the point \`to\`.
  facing: function (from, to) { return Math.atan2(to[0] - from[0], to[2] - from[2]); },
  // The camera yaw that looks from \`from\` towards \`to\`.
  look: function (from, to) { return Math.atan2(-(to[0] - from[0]), -(to[2] - from[2])); },
  // A point on a ring of radius r at angle a, at height y.
  ring: function (a, r, y) { return [r * Math.cos(a), y || 0, r * Math.sin(a)]; },
  // The pixel rectangle of an element, wherever it is in space.
  rect: function (el) { return el && el.getBoundingClientRect ? el.getBoundingClientRect() : null; },
};
// The walls of a round room or a curved passage: a ring of panels, each
// facing the axis (inside) or away from it.
var Ring3D = function (props) {
  var r = mockyIxNum(props.radius, 0.01, 1e5, 10);
  var n = Math.round(mockyIxNum(props.segments, 3, 360, 48));
  var hgt = mockyIxNum(props.height, 0.01, 1e5, 3);
  var y = props.y != null ? props.y : hgt / 2;
  var ctx = React.useContext(MockySpaceContext);
  var s = ctx ? ctx.scale : 1;
  var width = 2 * r * Math.tan(Math.PI / n) * 1.02;
  var panels = [];
  for (var i = 0; i < n; i++) {
    var a = (i + 0.5) * 2 * Math.PI / n;
    var at = MockySpace.ring(a, r, y);
    var yaw = props.inside === false ? MockySpace.facing([0, y, 0], at) : MockySpace.facing(at, [0, y, 0]);
    panels.push(React.createElement(Place3D, { key: i, at: at, yaw: yaw, radius: width, fog: props.fog },
      React.createElement('div', { 'aria-hidden': true, style: { width: width * s, height: hgt * s, background: props.background || '#f5ebd8', backfaceVisibility: 'hidden' } })));
  }
  return panels;
};

/* ---------- One object that travels from place to place down the page ---------- */

// An element's box as a centre and a size, in viewport pixels — or null when
// it is not laid out (display:none, not mounted yet).
var mockyRectNow = function (r) {
  var el = r && r.current !== undefined ? r.current : r;
  if (!el || !el.getBoundingClientRect) return null;
  var b = el.getBoundingClientRect();
  if (!b.width && !b.height) return null;
  return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height };
};
// How far an element has come up the viewport: 0 while its top is at \`start\`
// viewport-heights from the top (1 = the bottom edge), 1 once it reaches \`end\`.
var mockyScrollP = function (r, start, end) {
  var el = r && r.current !== undefined ? r.current : r;
  if (!el || !el.getBoundingClientRect) return 0;
  var vh = window.innerHeight || 1;
  var top = el.getBoundingClientRect().top / vh;
  var s = start == null ? 1 : start, e = end == null ? 0 : end;
  if (s === e) return top <= e ? 1 : 0;
  return Math.max(0, Math.min(1, (s - top) / (s - e)));
};
var useScrollProgress = function (ref, options) {
  var o = options || {};
  var st = React.useState(0), p = st[0], setP = st[1];
  React.useEffect(function () {
    var raf = 0;
    var read = function () { raf = 0; setP(mockyScrollP(ref, o.start, o.end)); };
    var on = function () { if (!raf) raf = requestAnimationFrame(read); };
    read();
    window.addEventListener('scroll', on, { passive: true, capture: true });
    window.addEventListener('resize', on);
    return function () { cancelAnimationFrame(raf); window.removeEventListener('scroll', on, { capture: true }); window.removeEventListener('resize', on); };
  }, [ref, o.start, o.end]);
  return p;
};
var MOCKY_POSE_KEYS = ['x', 'y', 'w', 'h', 'rotateX', 'rotateY', 'rotateZ', 'z', 'opacity'];
// The object is ONE element, fixed over the page, re-measured every frame
// against the places it stands in — so it follows a card's hover tilt, a
// resize, a horizontal strip scrolled on a phone, and the way back up. Two
// copies (one per section) is what this exists to avoid: they were never in
// the same place at the hand-over, and the eye sees the jump.
var AnchorTravel = function (props) {
  var stopsRef = React.useRef(props.stops || []);
  stopsRef.current = props.stops || [];
  var st = React.useState(null), pose = st[0], setPose = st[1];
  var last = React.useRef('');
  React.useEffect(function () {
    var raf = 0, alive = true;
    var poseOf = function (s) {
      var r = mockyRectNow(s.anchor);
      if (!r) return null;
      return { x: r.x, y: r.y, w: r.w, h: r.h, rotateX: s.rotateX || 0, rotateY: s.rotateY || 0, rotateZ: s.rotateZ || 0, z: s.z || 0, opacity: s.opacity == null ? 1 : s.opacity, stop: 0, t: 0 };
    };
    var frame = function () {
      if (!alive) return;
      var stops = stopsRef.current;
      var cur = null;
      for (var i = 0; i < stops.length; i++) {
        var s = stops[i];
        var p = poseOf(s);
        if (!p) continue;
        if (!cur) { cur = p; cur.stop = i; continue; }
        var t = mockyScrollP(s.when || s.anchor, s.start, s.end);
        if (t <= 0) continue;
        var e = mockyEaseOf(s.easing || 'sineInOut')(t);
        var next = {};
        for (var k = 0; k < MOCKY_POSE_KEYS.length; k++) { var key = MOCKY_POSE_KEYS[k]; next[key] = cur[key] + (p[key] - cur[key]) * e; }
        next.stop = t >= 1 ? i : i - 1 + t;
        next.t = t;
        cur = next;
      }
      var sig = cur ? MOCKY_POSE_KEYS.map(function (k) { return Math.round(cur[k] * 10); }).join(',') : '';
      if (sig !== last.current) { last.current = sig; setPose(cur); }
      if (!mockyIxStill() || !cur) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return function () { alive = false; cancelAnimationFrame(raf); };
  }, []);
  if (!pose) return null;
  var body = typeof props.children === 'function' ? props.children(pose) : props.children;
  return React.createElement('div', {
    'data-mocky-travel': '', 'aria-hidden': props['aria-hidden'],
    className: props.className,
    style: Object.assign({
      position: 'fixed', left: pose.x - pose.w / 2, top: pose.y - pose.h / 2, width: pose.w, height: pose.h,
      zIndex: props.zIndex != null ? props.zIndex : 30, pointerEvents: props.interactive ? 'auto' : 'none',
      opacity: pose.opacity, perspective: props.perspective || 1200,
      display: pose.opacity <= 0.01 ? 'none' : undefined,
    }, props.style || null),
  }, body);
};

/* ---------- A card whose picture stands up off it ---------- */

/*
 * A pop-up card: CLOSED it is a flat picture, its layers lying on the card one
 * over the other like the plates of an illustration; OPEN the card lies back
 * and every layer stands on it where its foot is, the backdrop far, the subject
 * near — a paper theatre. The whole of it is one angle: the card turns back by
 * it about its bottom edge, and each layer turns FORWARD by the same about its
 * own foot, so a layer that has stood up faces the visitor exactly as it did
 * lying down. That is what lets the closed card be designed as a picture: the
 * layers are the same boxes in both states, only the floor between them opens.
 *
 * It fits its box by construction, with no measuring: a layer is never taller
 * than what is left of the card above its foot (\`h <= 1 - at\`), and a standing
 * layer's foot is no higher on screen than it was lying down, so nothing an
 * open card draws can rise past the top of the closed one.
 *
 * Planes in CSS \`preserve-3d\`, like everything in this file (S3): no WebGL
 * context, a link on a layer is the element under the pointer. Which also
 * means the CARD may not clip — \`overflow: hidden\` flattens a 3D context, and
 * a card given it shows its layers painted flat on a tilted sheet. The printed
 * \`base\` is clipped by a box of its own instead.
 *
 * Three ways it stops moving, and they are not the same. "Sans animation" and
 * reduced motion arrive at the end state at once, as the rest of the pack does.
 * A CAPTURE draws the closed card: html2canvas draws CSS 3D flat, so a
 * thumbnail of the open card would be its layers thrown one on the other at
 * the wrong places — and the closed card is a picture this component was
 * given, drawn with no transform at all.
 */
var MockyPopContext = React.createContext(null);
// How far back a foot may stand, as a share of the card: past it a layer has
// no card left to lie on.
var MOCKY_POP_BACK = 0.8;
// The backdrop stands first and the subject last, this share of the opening
// apart: all at once, a pop-up reads as a picture being tilted.
var MOCKY_POP_LAG = 0.35;
/**
 * Where the card and one layer are, \`p\` of the way open. Pure. \`card\` is the
 * card's angle back, \`layer\` the layer's angle forward FROM THE CARD (both in
 * degrees), \`rise\` how far that layer has stood (0 lying, 1 upright).
 */
var mockyPopPose = function (p, tilt, at) {
  var t = Math.max(0, Math.min(1, p));
  var back = Math.max(0, Math.min(MOCKY_POP_BACK, at)) / MOCKY_POP_BACK;
  var rise = Math.max(0, Math.min(1, t * (1 + MOCKY_POP_LAG) - MOCKY_POP_LAG * (1 - back)));
  return { card: tilt * t, layer: -tilt * rise, rise: rise };
};
/** A layer's box on the card, as shares: its foot, its height, its span. */
var mockyPopBox = function (props) {
  var at = mockyIxNum(props.at, 0, MOCKY_POP_BACK, 0);
  var h = Math.min(1 - at, mockyIxNum(props.h, 0.02, 1, 1 - at));
  var x = mockyIxNum(props.x, 0, 99, 0);
  var w = Math.min(100 - x, mockyIxNum(props.w, 1, 100, 100 - x));
  return { at: at, h: h, x: x, w: w };
};
var PopUp3D = React.forwardRef(function (props, outerRef) {
  var e = React.createElement;
  var box = React.useRef(null);
  var merged = React.useMemo(function () { return mockyMergeRefs(box, outerRef); }, [outerRef]);
  var held = props.open === true || props.open === false;
  var mode = held ? 'held' : props.open === 'click' || props.open === 'hover' ? props.open : 'view';
  var own = React.useState(false), mine = own[0], setMine = own[1];
  var flat = false;
  try { flat = typeof window !== 'undefined' && !!window.__mockyStill; } catch (_) { flat = false; }
  var isOpen = !flat && (held ? props.open : mine);
  // Opened by coming into view, closed by leaving it — two thresholds, or a
  // card resting on the edge of the screen opens and closes at every pixel.
  React.useEffect(function () {
    if (mode !== 'view') return undefined;
    var el = box.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setMine(true); return undefined; }
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        var r = entries[i].intersectionRatio;
        if (r >= 0.55) setMine(true);
        else if (r <= 0.15) setMine(false);
      }
    }, { threshold: [0, 0.15, 0.55, 1] });
    io.observe(el);
    return function () { io.disconnect(); };
  }, [mode]);
  var told = React.useRef(isOpen);
  React.useEffect(function () {
    if (told.current === isOpen) return;
    told.current = isOpen;
    if (typeof props.onOpenChange === 'function') props.onOpenChange(isOpen);
  }, [isOpen]);
  var tilt = mockyIxNum(props.tilt, 15, 80, 58);
  var p = useTweened(isOpen ? 1 : 0, { duration: mockyIxNum(props.duration, 0, 6000, 1100), easing: props.easing || [0.2, 0.8, 0.2, 1] });
  /* The open card answers the pointer by a few degrees: two planes a
     hand's width apart only read as apart once they move against each other.
     One value chased frame by frame, and the loop stops when it has arrived. */
  var swayMax = mockyIxNum(props.sway, 0, 1, 1);
  var sw = React.useState([0, 0]), sway = sw[0], setSway = sw[1];
  var aim = React.useRef({ to: [0, 0], at: [0, 0], raf: 0 });
  var chase = function () {
    var a = aim.current;
    if (a.raf) return;
    var step = function () {
      a.raf = 0;
      var nx = a.at[0] + (a.to[0] - a.at[0]) * 0.14, ny = a.at[1] + (a.to[1] - a.at[1]) * 0.14;
      var there = Math.abs(a.to[0] - nx) < 0.02 && Math.abs(a.to[1] - ny) < 0.02;
      a.at = there ? [a.to[0], a.to[1]] : [nx, ny];
      setSway(a.at);
      if (!there) a.raf = requestAnimationFrame(step);
    };
    a.raf = requestAnimationFrame(step);
  };
  React.useEffect(function () { return function () { cancelAnimationFrame(aim.current.raf); }; }, []);
  React.useEffect(function () {
    if (isOpen) return;
    aim.current.to = [0, 0];
    if (aim.current.at[0] || aim.current.at[1]) chase();
  }, [isOpen]);
  var rest = {};
  for (var k in props) if (/^(on[A-Z]|data-|aria-|role$|tabIndex$|id$|title$)/.test(k) && k !== 'onOpenChange') rest[k] = props[k];
  var call = function (name, ev) { if (typeof props[name] === 'function') props[name](ev); };
  rest.onPointerMove = function (ev) {
    call('onPointerMove', ev);
    if (!(swayMax > 0) || !isOpen || mockyIxStill() || !box.current) return;
    var r = box.current.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var nx = Math.max(-1, Math.min(1, ((ev.clientX - r.left) / r.width - 0.5) * 2));
    var ny = Math.max(-1, Math.min(1, ((ev.clientY - r.top) / r.height - 0.5) * 2));
    aim.current.to = [nx * 7 * swayMax, ny * -4 * swayMax];
    chase();
  };
  rest.onPointerLeave = function (ev) {
    call('onPointerLeave', ev);
    if (mode === 'hover') setMine(false);
    aim.current.to = [0, 0];
    chase();
  };
  if (mode === 'click') {
    // A card somebody opens is a button, for the keyboard too (S3).
    if (rest.tabIndex == null) rest.tabIndex = 0;
    if (!rest.role) rest.role = 'button';
    rest['aria-pressed'] = isOpen;
    rest.onClick = function (ev) { call('onClick', ev); if (!ev.defaultPrevented) setMine(function (v) { return !v; }); };
    rest.onKeyDown = function (ev) {
      call('onKeyDown', ev);
      if (ev.defaultPrevented || ev.target !== ev.currentTarget) return;
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); setMine(function (v) { return !v; }); }
    };
  } else if (mode === 'hover') {
    // Hover has no keyboard: focus opens it, as it would a menu.
    if (rest.tabIndex == null) rest.tabIndex = 0;
    rest.onPointerEnter = function (ev) { call('onPointerEnter', ev); setMine(true); };
    rest.onFocus = function (ev) { call('onFocus', ev); setMine(true); };
    rest.onBlur = function (ev) { call('onBlur', ev); setMine(false); };
  }
  var className = typeof props.className === 'string' ? props.className : '';
  var placed = /(^|\\s)(?:[\\w-]+:)*(absolute|fixed|sticky|relative)(\\s|$)/.test(className);
  var card = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 };
  if (!flat) {
    /* An open card is SHORTER than a closed one — its floor is seen at an
       angle — and, hinged on its bottom edge, the first bench left the scene
       sitting in the lower half of its box under a band of empty page. It is
       lifted by half of what it gave up: read off the layers when they are
       direct children, off a usual backdrop otherwise. */
    var cos = Math.cos(tilt * Math.PI / 180), reach = 0;
    React.Children.forEach(props.children, function (c) {
      if (!c || !c.props || c.type !== PopLayer) return;
      var lb = mockyPopBox(c.props);
      reach = Math.max(reach, lb.at * cos + lb.h);
    });
    reach = Math.min(1, Math.max(reach || 0.5 * cos + 0.5, cos));
    card.transformStyle = 'preserve-3d';
    card.transformOrigin = '50% 100%';
    card.transform = 'translateY(' + (-(1 - reach) * 50 * p).toFixed(2) + '%) rotateY(' + sway[0].toFixed(2) + 'deg) rotateX(' + (tilt * p + sway[1] * p).toFixed(2) + 'deg)';
  }
  return e('div', Object.assign(rest, {
    ref: merged, className: className, 'data-mocky-popup': isOpen ? 'open' : 'closed',
    style: Object.assign(placed ? {} : { position: 'relative' }, flat ? null : { perspective: mockyIxNum(props.perspective, 200, 10000, 1600) + 'px', perspectiveOrigin: '50% 30%' }, mode === 'click' ? { cursor: 'pointer' } : null, props.style || null),
  }),
    e('div', { 'data-mocky-popup-card': '', className: props.cardClassName, style: Object.assign(card, props.cardStyle || null) },
      props.base != null ? e('div', { 'data-mocky-popup-base': '', style: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 'inherit', overflow: 'hidden' } }, props.base) : null,
      e(MockyPopContext.Provider, { value: { p: flat ? 0 : p, tilt: tilt, flat: flat } }, props.children)));
});
var PopLayer = function (props) {
  var e = React.createElement;
  var ctx = React.useContext(MockyPopContext);
  var b = mockyPopBox(props);
  var pose = ctx && !ctx.flat ? mockyPopPose(ctx.p, ctx.tilt, b.at) : null;
  var rest = {};
  for (var k in props) if (/^(on[A-Z]|data-|aria-|role$|tabIndex$|id$|title$)/.test(k)) rest[k] = props[k];
  mockyPressable(props, rest);
  var style = { position: 'absolute', left: b.x + '%', width: b.w + '%', bottom: (b.at * 100).toFixed(2) + '%', height: (b.h * 100).toFixed(2) + '%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center' };
  if (pose) {
    // Lifted off the card by a hair, the nearer layer the higher: lying down,
    // coplanar planes are drawn in an order the browser picks per frame.
    style.transformOrigin = '50% 100%';
    style.transform = 'translateZ(' + ((1 - b.at) * 4).toFixed(1) + 'px) rotateX(' + pose.layer.toFixed(2) + 'deg)';
    style.backfaceVisibility = 'hidden';
    style.WebkitBackfaceVisibility = 'hidden';
  }
  var layer = e('div', Object.assign(rest, { 'data-mocky-pop-layer': '', className: props.className, style: Object.assign(style, props.style || null) }), props.children);
  var cast = mockyIxNum(props.shadow, 0, 1, 0.3);
  if (!pose || !(cast > 0)) return layer;
  // What a standing layer no longer covers is bare card: the shadow it throws
  // behind its foot is what says it stands ON the card and not above it.
  return e(React.Fragment, null,
    e('div', { 'aria-hidden': true, 'data-mocky-pop-shadow': '', style: {
      position: 'absolute', left: b.x + '%', width: b.w + '%', bottom: (b.at * 100).toFixed(2) + '%', height: (b.h * 42).toFixed(2) + '%',
      background: 'radial-gradient(ellipse 50% 100% at 50% 100%, rgba(0,0,0,' + cast + '), rgba(0,0,0,0) 72%)',
      opacity: pose.rise.toFixed(3), transform: 'translateZ(0.5px)', pointerEvents: 'none',
    } }),
    layer);
};`

export const INTERACT3D_EXPORTS = ['useTweened', 'useViewportSize', 'MaskRise', 'Box3D', 'Space3D', 'Place3D', 'Ring3D', 'MockySpace', 'useScrollProgress', 'AnchorTravel', 'PopUp3D', 'PopLayer'] as const
