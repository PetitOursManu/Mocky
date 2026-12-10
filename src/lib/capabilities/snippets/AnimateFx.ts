/**
 * The second engine behind `<Animated>`: every preset is DATA, every trigger is
 * a separate axis, so seventy entrances times six triggers is one table and one
 * function rather than four hundred components.
 *
 * WHY THE WEB ANIMATIONS API AND NOT MOTION
 *
 * Three things the first engine could not do, each found by reading it:
 *
 * - Its entrances are `animate: 'visible'`, so with Motion loaded they play at
 *   MOUNT: a section below the fold had finished arriving before anybody
 *   scrolled to it. A paused animation held at its first frame and released by
 *   an observer is what "on scroll" means.
 * - `staggerChildren` only reaches children that are themselves Motion
 *   components, and a generated list's children are plain `<li>`s: the preset
 *   did nothing at all. Here the children are the targets.
 * - It writes `transform`, which replaces the one Tailwind's `-translate-x-1/2`
 *   centres an element with. The individual `translate` / `scale` / `rotate`
 *   properties COMPOSE with it, and a keyframe list that stops at `{}` ends on
 *   the element's own style, so an `opacity-80` block does not jump at the end.
 *   The presets that need a perspective are the exception, and the card says so.
 *
 * WHY THE OLD ENGINE IS STILL THERE
 *
 * A screen that was generated with `<Animated preset="fade-up">` and no trigger
 * keeps exactly the behaviour it was reviewed with. `mockyFxWanted` is the whole
 * of that decision.
 *
 * THE CONTRACT, THE SAME AS THE REST OF THE PACK
 *
 * Nothing is ever hidden unless something is going to reveal it. No hold is
 * placed when the engine may not run (reduced motion, "Sans animation", a hidden
 * document, a capture frame), and the server render of this file is the final
 * state. An element that starts above the fold is released at once rather than
 * waiting on an observer: a preset that moves its box out of the viewport
 * (`drop-in` at the top of a page) would otherwise wait for an intersection that
 * can never happen, with the content hidden.
 *
 * Names: everything a screen can reach starts with `Animated`, everything else
 * with `mocky`. The pack is one scope with the generated code, and a model that
 * writes its own `const FlipCard` beside a pack's `var FlipCard` gets a syntax
 * error instead of a screen; `ShapeFrame` was renamed from `Frame` for that.
 *
 * ASCII only below: `sanitizeSource` runs over this string.
 */

/** What the model may name, by family. The card is printed from these lists. */
export const FX_ENTRANCES = {
  soft: ['fade-in', 'fade-up', 'fade-down', 'slide-left', 'slide-right', 'slide-up', 'slide-down', 'rise', 'float-in', 'drift-up', 'drift-left', 'drift-right'],
  depth: ['scale-in', 'zoom-in', 'zoom-out', 'zoom-blur', 'push-in', 'ghost-in', 'blur-in', 'blur-up', 'blur-left', 'blur-right', 'focus-in'],
  turn: ['flip-up', 'flip-down', 'flip-left', 'flip-right', 'fold-down', 'fold-up', 'door-left', 'door-right', 'swing-in', 'tilt-in', 'rotate-in', 'roll-in', 'spiral-in', 'tumble-in', 'curl-in'],
  curtain: ['reveal-up', 'reveal-down', 'wipe-right', 'wipe-left', 'split-x', 'split-y', 'iris-in', 'corner-in', 'diamond-in', 'diagonal-in', 'round-reveal'],
  spring: ['bounce-in', 'pop-in', 'spring-up', 'spring-down', 'spring-left', 'spring-right', 'drop-in', 'jelly-in', 'rubber-in', 'squash-in'],
  blur: ['motion-blur-left', 'motion-blur-right', 'motion-blur-up', 'spin-blur', 'rack-focus'],
  styled: ['skew-in', 'shear-up', 'swoop-left', 'swoop-right', 'shutter-in', 'unroll', 'stretch-in', 'glitch-in', 'flicker-in', 'neon-in', 'ink-in'],
} as const

export const FX_ATTENTION = ['shake', 'shake-y', 'nod', 'wiggle', 'jelly', 'rubber-band', 'tada', 'heartbeat', 'ping', 'squish', 'boing', 'spin-once', 'flip-once', 'swing', 'flash', 'pop', 'recoil'] as const

export const FX_HOVER = ['hover-lift', 'hover-glow', 'hover-scale', 'hover-rotate', 'hover-sink', 'hover-float', 'hover-tilt-left', 'hover-tilt-right', 'hover-skew', 'hover-stretch', 'hover-dim', 'hover-bright', 'hover-nudge-right', 'hover-nudge-left', 'hover-nudge-up', 'hover-spin', 'hover-pop', 'hover-shadow'] as const

export const FX_LOOPS = ['float', 'pulse', 'spin-slow', 'wobble', 'bob', 'sway', 'drift', 'breathe', 'orbit', 'rock-3d', 'glow-pulse', 'blink', 'spin', 'spin-reverse', 'morph', 'hue-shift', 'tremble', 'levitate'] as const

export const FX_SCROLL = ['parallax', 'parallax-slow', 'parallax-fast', 'parallax-reverse', 'scroll-zoom-in', 'scroll-zoom-out', 'scroll-rotate', 'scroll-spin', 'scroll-fade-out', 'scroll-fade-through', 'scroll-blur-out', 'scroll-slide-left', 'scroll-slide-right', 'scroll-tilt', 'scroll-skew', 'scroll-wipe', 'scroll-grow-x', 'scroll-flare'] as const

/** Presets drawn by a function rather than by keyframes. */
export const FX_POINTER = ['magnetic', 'spotlight', 'tilt-glare', 'cursor-parallax', 'hover-shine', 'hover-zoom', 'flare', 'tilt-shift'] as const
export const FX_CLICK = ['ripple', 'burst'] as const

/** The list a generic entrance is shown with; `stagger-list` is the one with no sibling family. */
export const FX_PRESETS = [
  ...Object.values(FX_ENTRANCES).flat(),
  'stagger-list',
  ...FX_ATTENTION,
  ...FX_HOVER,
  ...FX_LOOPS,
  ...FX_SCROLL,
  ...FX_POINTER,
  ...FX_CLICK,
] as readonly string[]

export const FX_TRIGGERS = ['view', 'load', 'scroll', 'hover', 'click', 'change'] as const

export const FX_EXPORTS = ['AnimatedProgress', 'AnimatedCollapse', 'AnimatedFlip', 'AnimatedWord', 'AnimatedScrollText', 'AnimatedCursorGlow', 'AnimatedOdometer'] as const

export const AnimateFxSource = `
var mockySpringCurve = function (zeta, turns) {
  var pts = [], w = turns * 2 * Math.PI, d = Math.sqrt(1 - zeta * zeta);
  for (var i = 0; i <= 48; i++) {
    var t = i / 48;
    var v = 1 - Math.exp(-zeta * w * t) * (Math.cos(w * d * t) + (zeta / d) * Math.sin(w * d * t));
    pts.push(i === 48 ? '1' : v.toFixed(3));
  }
  return 'linear(' + pts.join(',') + ')';
};
var mockyBounceCurve = function () {
  var pts = [];
  for (var i = 0; i <= 48; i++) {
    var t = i / 48, v, n = 7.5625, d = 2.75;
    if (t < 1 / d) v = n * t * t;
    else if (t < 2 / d) { t -= 1.5 / d; v = n * t * t + 0.75; }
    else if (t < 2.5 / d) { t -= 2.25 / d; v = n * t * t + 0.9375; }
    else { t -= 2.625 / d; v = n * t * t + 0.984375; }
    pts.push(v.toFixed(3));
  }
  return 'linear(' + pts.join(',') + ')';
};
/* linear() is what a spring is made of here, and a browser without it gets the
   overshooting bezier: a slightly plainer arrival, never a refused animation. */
var mockyEase = (function () {
  var has = false;
  try { has = !!(window.CSS && window.CSS.supports && window.CSS.supports('animation-timing-function', 'linear(0, 1)')); } catch (e) {}
  var over = 'cubic-bezier(0.34,1.56,0.64,1)';
  return {
    soft: 'cubic-bezier(0.22,1,0.36,1)',
    expo: 'cubic-bezier(0.16,1,0.3,1)',
    io: 'cubic-bezier(0.65,0,0.35,1)',
    /* Something let go at speed and left to slow down by itself: no ease-in, and
       a long, even fade of speed rather than expo's sudden stop. */
    glide: 'cubic-bezier(0.2,0.65,0.25,1)',
    sine: 'ease-in-out',
    linear: 'linear',
    hold: 'linear',
    spring: has ? mockySpringCurve(0.45, 2.2) : over,
    bouncy: has ? mockySpringCurve(0.28, 2.6) : over,
    /* A spring that overshoots once, a little: an arrival with weight, not a bounce. */
    swing: has ? mockySpringCurve(0.62, 1.5) : 'cubic-bezier(0.25,1.25,0.5,1)',
    drop: has ? mockyBounceCurve() : over
  };
})();

var mockyP = 'perspective(900px) ';
var mockyC = function (a, b) { return [{ opacity: 0, clipPath: a }, { clipPath: b }]; };
var MOCKY_FX = {
  /* ---- entrances: a list that stops at its first frame ends on the element's own style ---- */
  'fade-in': { f: 'in', k: [{ opacity: 0 }], ms: 500 },
  'fade-up': { f: 'in', k: [{ opacity: 0, translate: '0 16px' }], ms: 550 },
  'fade-down': { f: 'in', k: [{ opacity: 0, translate: '0 -16px' }], ms: 550 },
  'slide-left': { f: 'in', k: [{ opacity: 0, translate: '-32px 0' }], ms: 600 },
  'slide-right': { f: 'in', k: [{ opacity: 0, translate: '32px 0' }], ms: 600 },
  'slide-up': { f: 'in', k: [{ opacity: 0, translate: '0 40px' }], ms: 650 },
  'slide-down': { f: 'in', k: [{ opacity: 0, translate: '0 -24px' }], ms: 600 },
  'rise': { f: 'in', k: [{ opacity: 0, translate: '0 48px' }], ms: 850, e: 'expo' },
  'float-in': { f: 'in', k: [{ opacity: 0, translate: '0 80px' }], ms: 1300, e: 'expo' },
  'drift-up': { f: 'in', k: [{ opacity: 0, translate: '0 10px' }], ms: 1400 },
  'drift-left': { f: 'in', k: [{ opacity: 0, translate: '-14px 0' }], ms: 1400 },
  'drift-right': { f: 'in', k: [{ opacity: 0, translate: '14px 0' }], ms: 1400 },

  'scale-in': { f: 'in', k: [{ opacity: 0, scale: 0.92 }], ms: 650, e: 'spring' },
  'zoom-in': { f: 'in', k: [{ opacity: 0, scale: 0.7 }], ms: 750, e: 'expo' },
  'zoom-out': { f: 'in', k: [{ opacity: 0, scale: 1.12 }], ms: 950, e: 'expo' },
  'zoom-blur': { f: 'in', k: [{ opacity: 0, scale: 1.25, filter: 'blur(18px)' }], ms: 950, e: 'expo' },
  'push-in': { f: 'in', k: [{ opacity: 0, scale: 0.86, translate: '0 40px' }], ms: 850, e: 'expo' },
  'ghost-in': { f: 'in', k: [{ opacity: 0, scale: 1.05, filter: 'blur(6px)' }], ms: 1050 },
  'blur-in': { f: 'in', k: [{ opacity: 0, filter: 'blur(12px)' }], ms: 650 },
  'blur-up': { f: 'in', k: [{ opacity: 0, filter: 'blur(10px)', translate: '0 24px' }], ms: 750 },
  'blur-left': { f: 'in', k: [{ opacity: 0, filter: 'blur(10px)', translate: '-36px 0' }], ms: 750 },
  'blur-right': { f: 'in', k: [{ opacity: 0, filter: 'blur(10px)', translate: '36px 0' }], ms: 750 },
  'focus-in': { f: 'in', k: [{ opacity: 0, filter: 'blur(28px)', scale: 0.97 }], ms: 1100 },

  /* A perspective has to live in \`transform\`: these replace it for their length. */
  'flip-up': { f: 'in', k: [{ opacity: 0, transform: mockyP + 'rotateX(60deg)' }, { transform: mockyP + 'rotateX(0deg)' }], ms: 700, o: '50% 100%' },
  'flip-down': { f: 'in', k: [{ opacity: 0, transform: mockyP + 'rotateX(-60deg)' }, { transform: mockyP + 'rotateX(0deg)' }], ms: 700, o: '50% 0%' },
  'flip-left': { f: 'in', k: [{ opacity: 0, transform: mockyP + 'rotateY(-70deg)' }, { transform: mockyP + 'rotateY(0deg)' }], ms: 750 },
  'flip-right': { f: 'in', k: [{ opacity: 0, transform: mockyP + 'rotateY(70deg)' }, { transform: mockyP + 'rotateY(0deg)' }], ms: 750 },
  'fold-down': { f: 'in', k: [{ opacity: 0, transform: mockyP + 'rotateX(-90deg)' }, { transform: mockyP + 'rotateX(0deg)' }], ms: 800, o: '50% 0%', e: 'expo' },
  'fold-up': { f: 'in', k: [{ opacity: 0, transform: mockyP + 'rotateX(90deg)' }, { transform: mockyP + 'rotateX(0deg)' }], ms: 800, o: '50% 100%', e: 'expo' },
  'door-left': { f: 'in', k: [{ opacity: 0, transform: mockyP + 'rotateY(90deg)' }, { transform: mockyP + 'rotateY(0deg)' }], ms: 850, o: '0% 50%', e: 'expo' },
  'door-right': { f: 'in', k: [{ opacity: 0, transform: mockyP + 'rotateY(-90deg)' }, { transform: mockyP + 'rotateY(0deg)' }], ms: 850, o: '100% 50%', e: 'expo' },
  'swing-in': { f: 'in', k: [{ opacity: 0, transform: mockyP + 'rotateX(-80deg)' }, { opacity: 1, transform: mockyP + 'rotateX(16deg)', offset: 0.55 }, { transform: mockyP + 'rotateX(-8deg)', offset: 0.8 }, { transform: mockyP + 'rotateX(0deg)' }], ms: 950, o: '50% 0%', e: 'sine' },
  'tilt-in': { f: 'in', k: [{ opacity: 0, transform: 'perspective(1200px) translateY(70px) rotateX(24deg)' }, { transform: 'perspective(1200px) translateY(0px) rotateX(0deg)' }], ms: 1000, o: '50% 100%', e: 'expo' },
  'rotate-in': { f: 'in', k: [{ opacity: 0, rotate: '-8deg', scale: 0.92 }], ms: 700, e: 'spring' },
  'roll-in': { f: 'in', k: [{ opacity: 0, translate: '-120px 0', rotate: '-40deg' }], ms: 850, e: 'expo' },
  'spiral-in': { f: 'in', k: [{ opacity: 0, rotate: '-180deg', scale: 0.3 }], ms: 950, e: 'expo' },
  'tumble-in': { f: 'in', k: [{ opacity: 0, transform: mockyP + 'rotate3d(1,1,0,70deg) scale(0.8)' }, { transform: mockyP + 'rotate3d(1,1,0,0deg) scale(1)' }], ms: 900, e: 'expo' },
  'curl-in': { f: 'in', k: [{ opacity: 0, transform: 'perspective(1000px) translateY(30px) rotate3d(1,-1,0,50deg)' }, { transform: 'perspective(1000px) translateY(0px) rotate3d(1,-1,0,0deg)' }], ms: 950, o: '0% 0%', e: 'expo' },

  /* Curtains: the block is uncovered, so nothing beside it moves. */
  'reveal-up': { f: 'in', k: mockyC('inset(100% 0% 0% 0%)', 'inset(0% 0% 0% 0%)'), ms: 900, e: 'expo' },
  'reveal-down': { f: 'in', k: mockyC('inset(0% 0% 100% 0%)', 'inset(0% 0% 0% 0%)'), ms: 900, e: 'expo' },
  'wipe-right': { f: 'in', k: mockyC('inset(0% 100% 0% 0%)', 'inset(0% 0% 0% 0%)'), ms: 900, e: 'expo' },
  'wipe-left': { f: 'in', k: mockyC('inset(0% 0% 0% 100%)', 'inset(0% 0% 0% 0%)'), ms: 900, e: 'expo' },
  'split-x': { f: 'in', k: mockyC('inset(0% 50% 0% 50%)', 'inset(0% 0% 0% 0%)'), ms: 900, e: 'expo' },
  'split-y': { f: 'in', k: mockyC('inset(50% 0% 50% 0%)', 'inset(0% 0% 0% 0%)'), ms: 900, e: 'expo' },
  'iris-in': { f: 'in', k: mockyC('circle(0% at 50% 50%)', 'circle(150% at 50% 50%)'), ms: 1000, e: 'io' },
  'corner-in': { f: 'in', k: mockyC('circle(0% at 0% 0%)', 'circle(150% at 0% 0%)'), ms: 1000, e: 'io' },
  'diamond-in': { f: 'in', k: mockyC('polygon(50% 50%,50% 50%,50% 50%,50% 50%)', 'polygon(50% -50%,150% 50%,50% 150%,-50% 50%)'), ms: 1000, e: 'io' },
  'diagonal-in': { f: 'in', k: mockyC('polygon(0% 0%,0% 0%,0% 0%)', 'polygon(0% 0%,200% 0%,0% 200%)'), ms: 1000, e: 'io' },
  'round-reveal': { f: 'in', k: [{ opacity: 0, scale: 1.06, clipPath: 'inset(18% 18% round 48px)' }, { clipPath: 'inset(0% 0% round 0px)' }], ms: 1100, e: 'expo' },

  'bounce-in': { f: 'in', k: [{ opacity: 0, scale: 0.6 }], ms: 850, e: 'bouncy' },
  'pop-in': { f: 'in', k: [{ opacity: 0, scale: 0.4 }], ms: 650, e: 'spring' },
  'spring-up': { f: 'in', k: [{ opacity: 0, translate: '0 60px' }], ms: 850, e: 'spring' },
  'spring-down': { f: 'in', k: [{ opacity: 0, translate: '0 -60px' }], ms: 850, e: 'spring' },
  'spring-left': { f: 'in', k: [{ opacity: 0, translate: '-60px 0' }], ms: 850, e: 'spring' },
  'spring-right': { f: 'in', k: [{ opacity: 0, translate: '60px 0' }], ms: 850, e: 'spring' },
  'drop-in': { f: 'in', k: [{ opacity: 0, translate: '0 -120px' }], ms: 1000, e: 'drop' },
  'jelly-in': { f: 'in', k: [{ opacity: 0, scale: '0.3 0.3' }, { opacity: 1, scale: '1.2 0.8', offset: 0.4 }, { scale: '0.85 1.15', offset: 0.6 }, { scale: '1.06 0.95', offset: 0.8 }, {}], ms: 850, e: 'sine' },
  'rubber-in': { f: 'in', k: [{ opacity: 0, scale: '1.6 0.4' }, { opacity: 1, scale: '0.8 1.2', offset: 0.5 }, { scale: '1.1 0.92', offset: 0.75 }, {}], ms: 800, e: 'sine' },
  'squash-in': { f: 'in', k: [{ opacity: 0, translate: '0 -60px', scale: '0.8 1.2' }, { opacity: 1, translate: '0 0', scale: '1.2 0.8', offset: 0.55 }, { scale: '0.95 1.05', offset: 0.8 }, {}], ms: 800, e: 'sine' },

  'skew-in': { f: 'in', k: [{ opacity: 0, translate: '-40px 0', transform: 'skewX(-12deg)' }, { transform: 'skewX(0deg)' }], ms: 750, e: 'expo' },
  'shear-up': { f: 'in', k: [{ opacity: 0, translate: '0 50px', transform: 'skewY(6deg)' }, { transform: 'skewY(0deg)' }], ms: 850, e: 'expo' },
  'swoop-left': { f: 'in', k: [{ opacity: 0, translate: '-120px 60px', rotate: '-6deg' }, { opacity: 1, translate: '-20px -10px', rotate: '1deg', offset: 0.6 }, {}], ms: 950, e: 'sine' },
  'swoop-right': { f: 'in', k: [{ opacity: 0, translate: '120px 60px', rotate: '6deg' }, { opacity: 1, translate: '20px -10px', rotate: '-1deg', offset: 0.6 }, {}], ms: 950, e: 'sine' },
  'shutter-in': { f: 'in', k: [{ opacity: 0, scale: '1 0' }], ms: 700, e: 'expo' },
  'unroll': { f: 'in', k: [{ scale: '1 0' }], ms: 850, o: '50% 0%', e: 'expo' },
  'stretch-in': { f: 'in', k: [{ scale: '0 1' }], ms: 850, o: '0% 50%', e: 'expo' },
  'glitch-in': { f: 'in', k: [{ opacity: 0, translate: '-12px 0', clipPath: 'inset(40% 0% 30% 0%)' }, { opacity: 1, translate: '10px 0', clipPath: 'inset(10% 0% 60% 0%)', offset: 0.2 }, { translate: '-6px 0', clipPath: 'inset(70% 0% 5% 0%)', offset: 0.4 }, { translate: '4px 0', clipPath: 'inset(0% 0% 0% 0%)', offset: 0.6 }, { translate: '-2px 0', clipPath: 'inset(0% 0% 0% 0%)', offset: 0.8 }, { translate: '0 0', clipPath: 'inset(0% 0% 0% 0%)' }], ms: 500, e: 'hold' },
  'flicker-in': { f: 'in', k: [{ opacity: 0 }, { opacity: 0.7, offset: 0.1 }, { opacity: 0.1, offset: 0.2 }, { opacity: 0.9, offset: 0.35 }, { opacity: 0.3, offset: 0.45 }, { opacity: 1, offset: 0.6 }, { opacity: 0.6, offset: 0.7 }, {}], ms: 900, e: 'hold' },
  'neon-in': { f: 'in', k: [{ opacity: 0, filter: 'brightness(3) blur(6px)' }, { opacity: 1, filter: 'brightness(1.8) blur(1px)', offset: 0.4 }, { opacity: 0.6, filter: 'brightness(1.2) blur(0px)', offset: 0.55 }, { opacity: 1, filter: 'brightness(1.4) blur(0px)', offset: 0.75 }, { filter: 'brightness(1) blur(0px)' }], ms: 1100, e: 'linear' },
  'ink-in': { f: 'in', k: [{ opacity: 0, filter: 'contrast(3) blur(10px)' }], ms: 1100 },

  /* Blur that belongs to the MOVEMENT, not to the frame: \`mb\` hands the filter to
     mockyFxMbDrive, which smears each target by the distance it covered while a
     shutter was open, so the streak is longest where it is fastest and follows a
     spring back through its overshoot. A blur written as keyframes is a blur
     against time, and it was still there on the slow last third where nothing
     moves. \`d\` is the travel (px, or degrees for a spin) the smear is measured on.
     The opacity is reached early on purpose: a streak at opacity 0.1 is not seen. */
  'motion-blur-left': { f: 'in', k: [{ opacity: 0, translate: '-180px 0' }, { opacity: 1, offset: 0.3 }, {}], ms: 1100, e: 'swing', mb: 'x', d: 180 },
  'motion-blur-right': { f: 'in', k: [{ opacity: 0, translate: '180px 0' }, { opacity: 1, offset: 0.3 }, {}], ms: 1100, e: 'swing', mb: 'x', d: 180 },
  'motion-blur-up': { f: 'in', k: [{ opacity: 0, translate: '0 140px' }, { opacity: 1, offset: 0.3 }, {}], ms: 1100, e: 'swing', mb: 'y', d: 140 },
  'spin-blur': { f: 'in', k: [{ opacity: 0, rotate: '-540deg', scale: 0.8 }, { opacity: 1, offset: 0.16 }, {}], ms: 1800, e: 'glide', mb: 'spin', d: 540 },
  /* A lens pulling focus rather than a fade: the frame is there but soft, the
     picture breathes (a focus pull changes the magnification a little), the
     focus goes one step too far and comes back. focus-in only clears. */
  'rack-focus': { f: 'in', k: [
    { opacity: 0, filter: 'blur(16px)', scale: 1.06 },
    { opacity: 1, filter: 'blur(10px)', scale: 1.045, offset: 0.18, easing: 'cubic-bezier(0.4,0,0.2,1)' },
    { filter: 'blur(0px)', scale: 1, offset: 0.58, easing: 'cubic-bezier(0.3,0,0.4,1)' },
    { filter: 'blur(2.4px)', scale: 1.006, offset: 0.74, easing: 'cubic-bezier(0.4,0,0.3,1)' },
    { filter: 'blur(0px)', scale: 1 }
  ], ms: 1700, e: 'linear' },

  /* On the LIST: the children are the targets, each with its own delay. */
  'stagger-list': { f: 'in', k: [{ opacity: 0, translate: '0 12px' }], ms: 500, st: 0.07 },

  /* ---- one-shots that start and end at rest ---- */
  'shake': { f: 'hit', k: [{}, { translate: '-8px 0', offset: 0.15 }, { translate: '8px 0', offset: 0.3 }, { translate: '-6px 0', offset: 0.45 }, { translate: '6px 0', offset: 0.6 }, { translate: '-3px 0', offset: 0.75 }, { translate: '3px 0', offset: 0.9 }, {}], ms: 500, e: 'linear' },
  'shake-y': { f: 'hit', k: [{}, { translate: '0 -6px', offset: 0.2 }, { translate: '0 6px', offset: 0.4 }, { translate: '0 -4px', offset: 0.6 }, { translate: '0 4px', offset: 0.8 }, {}], ms: 450, e: 'linear' },
  'nod': { f: 'hit', k: [{}, { translate: '0 5px', scale: 0.98, offset: 0.35 }, { translate: '0 -2px', offset: 0.7 }, {}], ms: 500, e: 'sine' },
  'wiggle': { f: 'hit', k: [{}, { rotate: '-6deg', offset: 0.2 }, { rotate: '6deg', offset: 0.45 }, { rotate: '-4deg', offset: 0.7 }, { rotate: '2deg', offset: 0.88 }, {}], ms: 600, e: 'sine' },
  'jelly': { f: 'hit', k: [{}, { scale: '1.2 0.82', offset: 0.3 }, { scale: '0.86 1.14', offset: 0.5 }, { scale: '1.08 0.94', offset: 0.7 }, { scale: '0.98 1.02', offset: 0.87 }, {}], ms: 700, e: 'sine' },
  'rubber-band': { f: 'hit', k: [{}, { scale: '1.25 0.75', offset: 0.3 }, { scale: '0.75 1.25', offset: 0.4 }, { scale: '1.15 0.85', offset: 0.5 }, { scale: '0.95 1.05', offset: 0.65 }, { scale: '1.05 0.95', offset: 0.75 }, {}], ms: 800, e: 'sine' },
  'tada': { f: 'hit', k: [{}, { scale: 0.92, rotate: '-3deg', offset: 0.15 }, { scale: 1.08, rotate: '3deg', offset: 0.35 }, { scale: 1.08, rotate: '-3deg', offset: 0.55 }, { scale: 1.08, rotate: '3deg', offset: 0.75 }, {}], ms: 850, e: 'sine' },
  'heartbeat': { f: 'hit', k: [{}, { scale: 1.14, offset: 0.14 }, { scale: 1, offset: 0.28 }, { scale: 1.14, offset: 0.42 }, { scale: 1, offset: 0.7 }, {}], ms: 1000, e: 'sine' },
  'ping': { f: 'hit', k: [{}, { scale: 1.14, filter: 'brightness(1.2)', offset: 0.4 }, {}], ms: 420, e: 'sine' },
  'squish': { f: 'hit', k: [{}, { scale: 0.92, offset: 0.35 }, { scale: 1.04, offset: 0.7 }, {}], ms: 340, e: 'sine' },
  'boing': { f: 'hit', k: [{}, { translate: '0 -18px', offset: 0.35 }, { translate: '0 0', offset: 0.6 }, { translate: '0 -7px', offset: 0.78 }, {}], ms: 700, e: 'sine' },
  'spin-once': { f: 'hit', k: [{ rotate: '0deg' }, { rotate: '360deg' }], ms: 800, e: 'expo' },
  'flip-once': { f: 'hit', k: [{ transform: mockyP + 'rotateY(0deg)' }, { transform: mockyP + 'rotateY(360deg)' }], ms: 900, e: 'expo' },
  'swing': { f: 'hit', k: [{}, { rotate: '12deg', offset: 0.2 }, { rotate: '-9deg', offset: 0.4 }, { rotate: '5deg', offset: 0.6 }, { rotate: '-3deg', offset: 0.8 }, {}], ms: 900, o: '50% 0%', e: 'sine' },
  'flash': { f: 'hit', k: [{}, { opacity: 0.2, offset: 0.25 }, { offset: 0.5 }, { opacity: 0.2, offset: 0.75 }, {}], ms: 700, e: 'linear' },
  'pop': { f: 'hit', k: [{ scale: 1.18 }, {}], ms: 500, e: 'bouncy' },
  'recoil': { f: 'hit', k: [{}, { translate: '0 4px', scale: 0.97, offset: 0.3 }, {}], ms: 300, e: 'sine' },

  /* ---- states: forward under the pointer, backward when it leaves, from wherever they were ---- */
  'hover-lift': { f: 'hover', k: [{}, { translate: '0 -4px', boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }], ms: 240 },
  'hover-glow': { f: 'hover', k: [{}, { scale: 1.02, filter: 'brightness(1.08) saturate(1.08)' }], ms: 240 },
  'hover-scale': { f: 'hover', k: [{}, { scale: 1.04 }], ms: 240 },
  'hover-rotate': { f: 'hover', k: [{}, { rotate: '-2deg', scale: 1.03 }], ms: 260 },
  'hover-sink': { f: 'hover', k: [{}, { translate: '0 3px', scale: 0.985 }], ms: 200 },
  'hover-float': { f: 'hover', k: [{}, { translate: '0 -10px', boxShadow: '0 18px 40px rgba(0,0,0,0.18)' }], ms: 340, e: 'expo' },
  'hover-tilt-left': { f: 'hover', k: [{}, { rotate: '-3deg' }], ms: 280 },
  'hover-tilt-right': { f: 'hover', k: [{}, { rotate: '3deg' }], ms: 280 },
  'hover-skew': { f: 'hover', k: [{}, { transform: 'skewX(-4deg)' }], ms: 240 },
  'hover-stretch': { f: 'hover', k: [{}, { scale: '1.04 1' }], ms: 240 },
  'hover-dim': { f: 'hover', k: [{}, { opacity: 0.68 }], ms: 200 },
  'hover-bright': { f: 'hover', k: [{}, { filter: 'brightness(1.15)' }], ms: 200 },
  'hover-nudge-right': { f: 'hover', k: [{}, { translate: '6px 0' }], ms: 280, e: 'spring' },
  'hover-nudge-left': { f: 'hover', k: [{}, { translate: '-6px 0' }], ms: 280, e: 'spring' },
  'hover-nudge-up': { f: 'hover', k: [{}, { translate: '0 -6px' }], ms: 280, e: 'spring' },
  'hover-spin': { f: 'hover', k: [{}, { rotate: '15deg' }], ms: 420, e: 'spring' },
  'hover-pop': { f: 'hover', k: [{}, { scale: 1.08 }], ms: 420, e: 'spring' },
  'hover-shadow': { f: 'hover', k: [{}, { boxShadow: '0 22px 50px rgba(0,0,0,0.22)' }], ms: 300 },

  /* ---- loops ---- */
  'float': { f: 'loop', k: [{ translate: '0 0' }, { translate: '0 -8px' }], ms: 2500, dir: 'alternate' },
  'pulse': { f: 'loop', k: [{ scale: 1 }, { scale: 1.04 }], ms: 1200, dir: 'alternate' },
  'spin-slow': { f: 'loop', k: [{ rotate: '0deg' }, { rotate: '360deg' }], ms: 24000, e: 'linear' },
  'wobble': { f: 'loop', k: [{ rotate: '-3deg' }, { rotate: '3deg' }], ms: 1500, dir: 'alternate' },
  'bob': { f: 'loop', k: [{ translate: '0 0' }, { translate: '0 -4px' }], ms: 900, dir: 'alternate' },
  'sway': { f: 'loop', k: [{ rotate: '-2deg' }, { rotate: '2deg' }], ms: 2000, dir: 'alternate', o: '50% 100%' },
  'drift': { f: 'loop', k: [{ translate: '0 0' }, { translate: '6px -5px' }], ms: 4000, dir: 'alternate' },
  'breathe': { f: 'loop', k: [{ scale: 1, opacity: 1 }, { scale: 1.02, opacity: 0.85 }], ms: 3000, dir: 'alternate' },
  'orbit': { f: 'loop', k: [{ translate: '6px 0' }, { translate: '0 6px' }, { translate: '-6px 0' }, { translate: '0 -6px' }, { translate: '6px 0' }], ms: 6000, e: 'linear' },
  'rock-3d': { f: 'loop', k: [{ transform: mockyP + 'rotateY(-12deg)' }, { transform: mockyP + 'rotateY(12deg)' }], ms: 3000, dir: 'alternate' },
  'glow-pulse': { f: 'loop', k: [{ filter: 'brightness(1)' }, { filter: 'brightness(1.25)' }], ms: 1500, dir: 'alternate' },
  'blink': { f: 'loop', k: [{ opacity: 1 }, { opacity: 0.35 }], ms: 1000, dir: 'alternate' },
  'spin': { f: 'loop', k: [{ rotate: '0deg' }, { rotate: '360deg' }], ms: 3000, e: 'linear' },
  'spin-reverse': { f: 'loop', k: [{ rotate: '0deg' }, { rotate: '-360deg' }], ms: 18000, e: 'linear' },
  'morph': { f: 'loop', k: [{ borderRadius: '42% 58% 63% 37% / 41% 44% 56% 59%' }, { borderRadius: '58% 42% 38% 62% / 60% 52% 48% 40%' }, { borderRadius: '42% 58% 63% 37% / 41% 44% 56% 59%' }], ms: 8000 },
  'hue-shift': { f: 'loop', k: [{ filter: 'hue-rotate(0deg)' }, { filter: 'hue-rotate(360deg)' }], ms: 12000, e: 'linear' },
  'tremble': { f: 'loop', k: [{ translate: '-1px 0' }, { translate: '1px 1px' }], ms: 120, dir: 'alternate', e: 'linear' },
  'levitate': { f: 'loop', k: [{ translate: '0 0', boxShadow: '0 10px 20px rgba(0,0,0,0.18)' }, { translate: '0 -12px', boxShadow: '0 26px 40px rgba(0,0,0,0.12)' }], ms: 3000, dir: 'alternate' },

  /* ---- the element's whole passage across the viewport drives these ---- */
  'parallax': { f: 'scrub', k: [{ translate: '0 60px' }, { translate: '0 -60px' }] },
  'parallax-slow': { f: 'scrub', k: [{ translate: '0 30px' }, { translate: '0 -30px' }] },
  'parallax-fast': { f: 'scrub', k: [{ translate: '0 120px' }, { translate: '0 -120px' }] },
  'parallax-reverse': { f: 'scrub', k: [{ translate: '0 -60px' }, { translate: '0 60px' }] },
  'scroll-zoom-in': { f: 'scrub', k: [{ scale: 0.85 }, { scale: 1.12 }] },
  'scroll-zoom-out': { f: 'scrub', k: [{ scale: 1.15 }, { scale: 0.92 }] },
  'scroll-rotate': { f: 'scrub', k: [{ rotate: '-6deg' }, { rotate: '6deg' }] },
  'scroll-spin': { f: 'scrub', k: [{ rotate: '0deg' }, { rotate: '360deg' }] },
  'scroll-fade-out': { f: 'scrub', k: [{ opacity: 1 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }] },
  'scroll-fade-through': { f: 'scrub', k: [{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }] },
  'scroll-blur-out': { f: 'scrub', k: [{ filter: 'blur(0px)' }, { filter: 'blur(0px)', offset: 0.55 }, { filter: 'blur(14px)' }] },
  'scroll-slide-left': { f: 'scrub', k: [{ translate: '120px 0' }, { translate: '-120px 0' }] },
  'scroll-slide-right': { f: 'scrub', k: [{ translate: '-120px 0' }, { translate: '120px 0' }] },
  'scroll-tilt': { f: 'scrub', k: [{ transform: 'perspective(1200px) rotateX(18deg)' }, { transform: 'perspective(1200px) rotateX(-18deg)' }] },
  'scroll-skew': { f: 'scrub', k: [{ transform: 'skewY(4deg)' }, { transform: 'skewY(-4deg)' }] },
  'scroll-wipe': { f: 'scrub', k: [{ clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', offset: 0.5 }, { clipPath: 'inset(0% 0% 0% 0%)' }] },
  'scroll-grow-x': { f: 'scrub', k: [{ scale: '0 1' }, { scale: '1 1', offset: 0.5 }, { scale: '1 1' }], o: '0% 50%' },
  /* Flat in the middle of the screen, bent only where it crosses an edge: the
     part nearest the edge comes towards the reader. scroll-tilt bends the whole
     way across and reads as a turning card; this reads as a page under a lens.
     It turns about its NEAR edge, the one coming towards the reader, which
     therefore stays at its own width while the rest recedes. Turned about its
     centre and scaled 1.04, the near edge was projected some 7% wider than the
     box, and a full-bleed band made the page scroll sideways from the moment it
     reached the top for the rest of the page (fill: both). The origin moves only
     across the flat middle, where a turn of 0 makes it invisible. */
  'scroll-flare': { f: 'scrub', k: [
    { transform: 'perspective(900px) rotateX(-30deg)', transformOrigin: '50% 0%' },
    { transform: 'perspective(900px) rotateX(0deg)', transformOrigin: '50% 0%', offset: 0.3 },
    { transform: 'perspective(900px) rotateX(0deg)', transformOrigin: '50% 100%', offset: 0.7 },
    { transform: 'perspective(900px) rotateX(30deg)', transformOrigin: '50% 100%' }
  ] },

  /* ---- drawn by a function ---- */
  'magnetic': { f: 'fn', fn: 'magnetic' },
  'spotlight': { f: 'fn', fn: 'spotlight' },
  'tilt-glare': { f: 'fn', fn: 'tiltGlare' },
  'cursor-parallax': { f: 'fn', fn: 'cursorParallax' },
  'hover-shine': { f: 'fn', fn: 'shine' },
  'hover-zoom': { f: 'fn', fn: 'zoom' },
  'flare': { f: 'fn', fn: 'flare' },
  'tilt-shift': { f: 'fn', fn: 'tiltShift' },
  'ripple': { f: 'fn', fn: 'ripple' },
  'burst': { f: 'fn', fn: 'burst' }
};

var MOCKY_FX_TRIGGERS = {
  'in': ['view', 'load', 'scroll', 'hover', 'click', 'change'],
  hit: ['click', 'hover', 'view', 'load', 'change'],
  hover: ['hover', 'click'],
  loop: ['load', 'hover'],
  scrub: ['scroll']
};
/* A trigger a family has no use for is its default, never an element that waits
   for something that cannot happen. */
var mockyFxTrigger = function (cfg, asked) {
  var list = MOCKY_FX_TRIGGERS[cfg.f];
  return list && list.indexOf(asked) >= 0 ? asked : list ? list[0] : asked;
};
var mockyFxMay = function () {
  try {
    return mockyMayAnimate() && !window.__mockyStill && typeof document.documentElement.animate === 'function';
  } catch (e) { return false; }
};
var mockyFxFrames = function (cfg) {
  var out = cfg.k.map(function (f) { return Object.assign({}, f); });
  if (cfg.f === 'in' && out.length === 1) out.push({});
  for (var i = 0; i < out.length; i++) {
    if (cfg.o) out[i].transformOrigin = cfg.o;
    if (cfg.e === 'hold') out[i].easing = 'steps(1,end)';
  }
  return out;
};
var mockyFxEaseOf = function (cfg) { return mockyEase[cfg.e || (cfg.f === 'loop' ? 'sine' : 'soft')]; };

/* One passive listener and one frame, however many things on the page follow the
   scroll. The observer is for Tailwind's runtime, which writes the classes a
   task AFTER mount and moves every offset measured before it. */
var mockyBus = { subs: [], raf: 0, on: false };
var mockyBusKick = function () {
  if (mockyBus.raf) return;
  mockyBus.raf = window.requestAnimationFrame(function () {
    mockyBus.raf = 0;
    mockyBus.subs.slice().forEach(function (fn) { try { fn(); } catch (e) {} });
  });
};
var mockyBusJoin = function (fn) {
  mockyBus.subs.push(fn);
  if (!mockyBus.on) {
    mockyBus.on = true;
    window.addEventListener('scroll', mockyBusKick, { passive: true });
    window.addEventListener('resize', mockyBusKick);
    try { new ResizeObserver(mockyBusKick).observe(document.documentElement); } catch (e) {}
  }
  mockyBusKick();
  return function () {
    var i = mockyBus.subs.indexOf(fn);
    if (i >= 0) mockyBus.subs.splice(i, 1);
  };
};
/* Off the LAYOUT, never getBoundingClientRect: a rect includes the translate
   this very animation wrote, and a parallax that measures its own displacement
   feeds back into itself and shakes. */
var mockyLayoutTop = function (node) {
  var y = 0, n = node;
  while (n && typeof n.offsetTop === 'number') { y += n.offsetTop; n = n.offsetParent; }
  return y;
};
var mockyDocMax = function () {
  var d = document.documentElement;
  return Math.max(d.scrollHeight, document.body ? document.body.scrollHeight : 0) - (window.innerHeight || 0);
};
/* 0 to 1 along a stretch of the page. When the page ends before the stretch does
   the stretch is cut to fit: the last block of a page has to be able to finish.
   A page that does not scroll (a frame sized to its content, an inner scroller)
   is simply at the end, so nothing is left half-drawn. */
var mockyProgress = function (node, mode) {
  var top = mockyLayoutTop(node), h = node.offsetHeight || 0, vh = window.innerHeight || 1, max = mockyDocMax();
  if (max <= 1 && mode !== 'pass') return 1;
  var s, e;
  if (mode === 'pass') { s = top - vh; e = top + h; }
  else if (mode === 'fill') { s = top - vh * 0.85; e = top + h - vh * 0.45; }
  else { s = top - vh * 0.95; e = top + h * 0.5 - vh * 0.5; }
  if (mode !== 'pass') {
    if (e > max) e = max;
    if (s > e - vh * 0.4) s = e - vh * 0.4;
  }
  if (e <= s) return 1;
  return Math.max(0, Math.min(1, ((window.pageYOffset || 0) - s) / (e - s)));
};
/* Thresholds rather than a negative margin: a margin leaves the last few pixels
   of a page out of reach for good, and a footer that is never "in view" is a
   footer that is never shown. */
var mockyFxSeen = function (node, cb) {
  if (typeof IntersectionObserver === 'undefined') { cb(true); return function () {}; }
  var io = new IntersectionObserver(function (entries) {
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      if (!e.isIntersecting) cb(false);
      else if (e.intersectionRatio >= 0.15 || e.intersectionRect.height >= 90) cb(true);
    }
  }, { threshold: [0, 0.02, 0.05, 0.1, 0.15, 0.25] });
  io.observe(node);
  return function () { io.disconnect(); };
};
/* Once Tailwind's runtime has written the classes the commit brought (two frames:
   it answers the commit's mutations, then the page is laid out with them). A
   timer stands in for the frames in a document that is not painting, where they
   never come; the layout is still right when it is asked for. */
var mockyAfterClasses = function (fn) {
  var done = false, r1 = 0, r2 = 0, t = 0;
  var go = function () {
    if (done) return;
    done = true;
    try { window.cancelAnimationFrame(r1); window.cancelAnimationFrame(r2); window.clearTimeout(t); } catch (e) {}
    fn();
  };
  if (typeof window.requestAnimationFrame === 'function') r1 = window.requestAnimationFrame(function () { r2 = window.requestAnimationFrame(go); });
  t = window.setTimeout(go, 300);
  return function () {
    done = true;
    try { window.cancelAnimationFrame(r1); window.cancelAnimationFrame(r2); window.clearTimeout(t); } catch (e) {}
  };
};
var mockyFxPointerOk = function (e) { return !e || e.pointerType !== 'touch'; };

/* An overlay that clips itself, so the element keeps its own overflow. */
var mockyFxLayer = function (node, css) {
  var prev = null;
  if (window.getComputedStyle(node).position === 'static') { prev = node.style.position; node.style.position = 'relative'; }
  var l = document.createElement('span');
  l.setAttribute('aria-hidden', 'true');
  l.style.cssText = 'position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none;' + (css || '');
  node.appendChild(l);
  return { el: l, remove: function () {
    if (l.parentNode) l.parentNode.removeChild(l);
    if (prev !== null) node.style.position = prev;
  } };
};
var mockyFxListen = function (node, name, fn, opts) {
  node.addEventListener(name, fn, opts);
  return function () { node.removeEventListener(name, fn, opts); };
};
var mockyFxHoverOn = function (node, enter, leave) {
  var offs = [
    mockyFxListen(node, 'pointerenter', function (e) { if (mockyFxPointerOk(e)) enter(e); }),
    mockyFxListen(node, 'pointerleave', function (e) { if (mockyFxPointerOk(e)) leave(e); }),
    mockyFxListen(node, 'focusin', function () { enter(); }),
    mockyFxListen(node, 'focusout', function () { leave(); })
  ];
  return function () { offs.forEach(function (off) { off(); }); };
};

/* The presets a keyframe list cannot say. Each returns its own cleanup, and each
   paints with the element's currentColor or plain light: the screen has its own
   palette and none of this may guess at it. */
var MOCKY_FX_FN = {
  ripple: function (node) {
    var layers = [];
    var off = mockyFxListen(node, 'click', function (e) {
      var r = node.getBoundingClientRect();
      var size = Math.max(r.width, r.height) * 2.2;
      var layer = mockyFxLayer(node);
      layers.push(layer);
      var dot = document.createElement('span');
      var x = (e.clientX || r.left + r.width / 2) - r.left - size / 2;
      var y = (e.clientY || r.top + r.height / 2) - r.top - size / 2;
      dot.style.cssText = 'position:absolute;border-radius:50%;background:currentColor;left:' + x + 'px;top:' + y + 'px;width:' + size + 'px;height:' + size + 'px';
      layer.el.appendChild(dot);
      var a = dot.animate([{ scale: 0, opacity: 0.28 }, { scale: 1, opacity: 0 }], { duration: 650, easing: mockyEase.soft });
      a.onfinish = function () { layer.remove(); };
    });
    return function () { off(); layers.forEach(function (l) { l.remove(); }); };
  },
  burst: function (node, o) {
    var bits = [];
    var off = mockyFxListen(node, 'click', function (e) {
      var r = node.getBoundingClientRect();
      var x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
      var ink = (o.colors && o.colors.length) ? o.colors : [window.getComputedStyle(node).color];
      for (var i = 0; i < 16; i++) {
        var b = document.createElement('span');
        var w = 5 + Math.random() * 5;
        b.style.cssText = 'position:fixed;z-index:9999;pointer-events:none;left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + (w * 0.6) + 'px;border-radius:1px;background:' + ink[i % ink.length];
        document.body.appendChild(b);
        bits.push(b);
        var ang = (i / 16) * Math.PI * 2 + Math.random() * 0.5, dist = 50 + Math.random() * 70;
        var dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist;
        var a = b.animate([
          { translate: '-50% -50%', rotate: '0deg', opacity: 1 },
          { translate: dx + 'px ' + dy + 'px', rotate: (Math.random() * 360) + 'deg', opacity: 1, offset: 0.6, easing: 'ease-in' },
          { translate: dx * 1.1 + 'px ' + (dy + 60) + 'px', rotate: (Math.random() * 720) + 'deg', opacity: 0 }
        ], { duration: 800 + Math.random() * 300, easing: mockyEase.expo, fill: 'both' });
        a.onfinish = (function (el) { return function () { if (el.parentNode) el.parentNode.removeChild(el); }; })(b);
      }
    });
    return function () { off(); bits.forEach(function (b) { if (b.parentNode) b.parentNode.removeChild(b); }); };
  },
  magnetic: function (node) {
    var dx = 0, dy = 0;
    var prevT = node.style.transition, prevM = node.style.translate;
    var off1 = mockyFxListen(node, 'pointermove', function (e) {
      if (!mockyFxPointerOk(e)) return;
      var r = node.getBoundingClientRect();
      dx = (e.clientX - (r.left - dx + r.width / 2)) * 0.3;
      dy = (e.clientY - (r.top - dy + r.height / 2)) * 0.3;
      node.style.transition = 'translate 140ms ease-out';
      node.style.translate = dx.toFixed(1) + 'px ' + dy.toFixed(1) + 'px';
    });
    var off2 = mockyFxListen(node, 'pointerleave', function () {
      dx = 0; dy = 0;
      node.style.transition = 'translate 650ms ' + mockyEase.spring;
      node.style.translate = '0px 0px';
    });
    return function () { off1(); off2(); node.style.transition = prevT; node.style.translate = prevM; };
  },
  spotlight: function (node, o) {
    var layer = null;
    var ink = (o.colors && o.colors[0]) || 'currentColor';
    var at = function (e) {
      if (!layer) return;
      var r = node.getBoundingClientRect();
      layer.el.style.background = 'radial-gradient(circle 240px at ' + (e.clientX - r.left).toFixed(0) + 'px ' + (e.clientY - r.top).toFixed(0) + 'px,' + ink + ',transparent 70%)';
    };
    var offH = mockyFxHoverOn(node, function (e) {
      if (!e) return;
      if (!layer) { layer = mockyFxLayer(node, 'opacity:0;transition:opacity 260ms ease;'); layer.el.getBoundingClientRect(); layer.el.style.opacity = '0.16'; }
      at(e);
    }, function () {
      var l = layer; layer = null;
      if (!l) return;
      l.el.style.opacity = '0';
      window.setTimeout(function () { l.remove(); }, 280);
    });
    var offM = mockyFxListen(node, 'pointermove', at);
    return function () { offH(); offM(); if (layer) layer.remove(); };
  },
  tiltGlare: function (node) {
    var prevT = node.style.transform, prevTr = node.style.transition, layer = null;
    var offH = mockyFxHoverOn(node, function () {
      if (!layer) layer = mockyFxLayer(node, 'opacity:0.22;mix-blend-mode:overlay;');
      node.style.transition = 'transform 70ms linear';
    }, function () {
      node.style.transition = 'transform 520ms ' + mockyEase.spring;
      node.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
      if (layer) { layer.remove(); layer = null; }
    });
    var offM = mockyFxListen(node, 'pointermove', function (e) {
      if (!mockyFxPointerOk(e)) return;
      var r = node.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      node.style.transform = 'perspective(900px) rotateX(' + (-py * 12).toFixed(2) + 'deg) rotateY(' + (px * 12).toFixed(2) + 'deg)';
      if (layer) layer.el.style.background = 'radial-gradient(circle at ' + ((px + 0.5) * 100).toFixed(0) + '% ' + ((py + 0.5) * 100).toFixed(0) + '%,#fff,transparent 62%)';
    });
    return function () { offH(); offM(); if (layer) layer.remove(); node.style.transform = prevT; node.style.transition = prevTr; };
  },
  cursorParallax: function (node) {
    var prevT = node.style.transition, prevM = node.style.translate;
    node.style.transition = 'translate 420ms cubic-bezier(0.22,1,0.36,1)';
    var off = mockyFxListen(window, 'pointermove', function (e) {
      if (!mockyFxPointerOk(e)) return;
      var w = window.innerWidth || 1, h = window.innerHeight || 1;
      node.style.translate = (-(e.clientX / w - 0.5) * 22).toFixed(1) + 'px ' + (-(e.clientY / h - 0.5) * 22).toFixed(1) + 'px';
    }, { passive: true });
    return function () { off(); node.style.transition = prevT; node.style.translate = prevM; };
  },
  shine: function (node) {
    var layers = [];
    var off = mockyFxHoverOn(node, function () {
      var layer = mockyFxLayer(node);
      layers.push(layer);
      var band = document.createElement('span');
      band.style.cssText = 'position:absolute;top:-20%;bottom:-20%;left:0;width:45%;rotate:18deg;background:linear-gradient(90deg,transparent,rgba(255,255,255,0.38),transparent)';
      layer.el.appendChild(band);
      var a = band.animate([{ translate: '-160% 0' }, { translate: '320% 0' }], { duration: 760, easing: mockyEase.io });
      a.onfinish = function () { layer.remove(); };
    }, function () {});
    return function () { off(); layers.forEach(function (l) { l.remove(); }); };
  },
  /* A lens flare crossing the frame once: a hot core with its anamorphic streak,
     a wide halo, and the ghosts a real lens throws on the line through the
     centre, travelling the other way. Light ADDED to the picture, so it shows on
     a photograph or a dark card and almost not at all on white, which is also
     what a flare does. */
  flare: function (node, o) {
    var runs = [], offs = [], timer = 0;
    var blend = 'screen';
    try { if (window.CSS && window.CSS.supports('mix-blend-mode', 'plus-lighter')) blend = 'plus-lighter'; } catch (e) {}
    var sweep = function () {
      if (runs.length) return;
      var r = node.getBoundingClientRect(), w = r.width, h = r.height;
      if (!w || !h) return;
      var layer = mockyFxLayer(node, 'mix-blend-mode:' + blend + ';');
      var run = { layer: layer, anims: [] };
      runs.push(run);
      var m = Math.min(w, h), ink = (o.colors && o.colors[0]) || 'rgb(255,236,214)';
      var cx = w / 2, cy = h / 2, sx0 = -0.22 * w, sy0 = 0.2 * h, sx1 = 1.22 * w, sy1 = 0.42 * h;
      /* k = 1 is the light itself; a ghost sits at k times its distance from the
         centre, a negative k on the far side, so the ghosts swing through the
         middle as the light crosses. Both ends are mapped the same way, and a
         straight line stays a straight line. */
      var piece = function (pw, ph, bg, alpha, k) {
        var el = document.createElement('span');
        el.style.cssText = 'position:absolute;left:0;top:0;border-radius:50%;width:' + pw.toFixed(1) + 'px;height:' + ph.toFixed(1) + 'px;background:' + bg;
        layer.el.appendChild(el);
        var at = function (sx, sy) { return (cx + (sx - cx) * k - pw / 2).toFixed(1) + 'px ' + (cy + (sy - cy) * k - ph / 2).toFixed(1) + 'px'; };
        run.anims.push(el.animate([
          { translate: at(sx0, sy0), opacity: 0 },
          { opacity: alpha, offset: 0.24 },
          { opacity: alpha, offset: 0.68 },
          { translate: at(sx1, sy1), opacity: 0 }
        ], { duration: 1600, easing: 'cubic-bezier(0.45,0.05,0.3,1)', fill: 'both' }));
      };
      piece(m * 1.2, m * 1.2, 'radial-gradient(closest-side,' + ink + ',transparent)', 0.2, 1);
      piece(w * 1.7, Math.max(5, m * 0.05), 'radial-gradient(closest-side,' + ink + ',transparent)', 0.9, 1);
      piece(w * 1.1, Math.max(12, m * 0.16), 'radial-gradient(closest-side,' + ink + ',transparent)', 0.18, 1);
      piece(m * 0.3, m * 0.3, 'radial-gradient(closest-side,#fff,#fff 16%,' + ink + ' 38%,transparent)', 1, 1);
      piece(m * 0.07, m * 0.07, 'radial-gradient(closest-side,' + ink + ',transparent)', 0.55, 0.45);
      piece(m * 0.16, m * 0.16, 'radial-gradient(closest-side,transparent 55%,' + ink + ' 82%,transparent)', 0.4, -0.35);
      piece(m * 0.09, m * 0.09, 'radial-gradient(closest-side,' + ink + ',transparent)', 0.45, -0.7);
      piece(m * 0.36, m * 0.36, 'radial-gradient(closest-side,transparent 72%,' + ink + ' 90%,transparent)', 0.22, -1.05);
      run.anims[0].onfinish = function () {
        run.anims.forEach(function (a) { try { a.cancel(); } catch (e) {} });
        layer.remove();
        var i = runs.indexOf(run);
        if (i >= 0) runs.splice(i, 1);
      };
    };
    var later = function () { window.clearTimeout(timer); timer = window.setTimeout(sweep, (o.delay || 0) * 1000); };
    var trig = o.trigger === 'hover' || o.trigger === 'click' || o.trigger === 'load' ? o.trigger : 'view';
    if (trig === 'load') later();
    else if (trig === 'click') offs.push(mockyFxListen(node, 'click', sweep));
    else if (trig === 'hover') offs.push(mockyFxHoverOn(node, function (e) { if (e) sweep(); }, function () {}));
    else {
      var played = false;
      offs.push(mockyFxSeen(node, function (seen) {
        if (seen && !played) { played = true; later(); }
        else if (!seen && o.repeat) played = false;
      }));
    }
    return function () {
      offs.forEach(function (off) { off(); });
      window.clearTimeout(timer);
      runs.forEach(function (run) { run.anims.forEach(function (a) { try { a.cancel(); } catch (e) {} }); run.layer.remove(); });
      runs = [];
    };
  },
  /* A miniature: one band stays sharp and the rest softens by distance, two
     layers deep so the blur is graded rather than a hard step. The band follows
     the pointer (or the middle of the screen with trigger="scroll") and goes back
     to the middle when the pointer leaves. backdrop-filter blurs what the element
     painted under it, so its own markup is never touched. */
  tiltShift: function (node, o) {
    var ease = '700ms cubic-bezier(0.22,1,0.36,1)';
    var mk = function (blur, half, soft) {
      var f = 'blur(' + blur + 'px) saturate(1.1)';
      var l = mockyFxLayer(node, 'backdrop-filter:' + f + ';-webkit-backdrop-filter:' + f + ';');
      /* The mask is three boxes tall, so the band can be slid anywhere in the
         box by a position alone, which transitions. Percentages are of the mask. */
      var a = 50 - half, b = 50 + half;
      var g = 'linear-gradient(to bottom,#000 ' + (a - soft) + '%,transparent ' + a + '%,transparent ' + b + '%,#000 ' + (b + soft) + '%)';
      var s = l.el.style;
      s.webkitMaskImage = s.maskImage = g;
      s.webkitMaskSize = s.maskSize = '100% 300%';
      s.webkitMaskRepeat = s.maskRepeat = 'no-repeat';
      return l;
    };
    var layers = [mk(1.8, 3.4, 3), mk(5.5, 8, 6)];
    var place = function (y, h) {
      var v = '0 ' + (y - 1.5 * h).toFixed(1) + 'px';
      layers.forEach(function (l) { l.el.style.webkitMaskPosition = v; l.el.style.maskPosition = v; });
    };
    var mid = function () { var h = node.offsetHeight || 0; place(h / 2, h); };
    mid();
    var raf = window.requestAnimationFrame(function () {
      layers.forEach(function (l) { l.el.style.transition = 'mask-position ' + ease + ',-webkit-mask-position ' + ease; });
    });
    var offs = [];
    if (o.trigger === 'scroll') {
      offs.push(mockyBusJoin(function () {
        var r = node.getBoundingClientRect();
        place(Math.max(0, Math.min(r.height, (window.innerHeight || 0) / 2 - r.top)), r.height);
      }));
    } else {
      offs.push(mockyFxListen(node, 'pointermove', function (e) {
        if (!mockyFxPointerOk(e)) return;
        var r = node.getBoundingClientRect();
        place(Math.max(0, Math.min(r.height, e.clientY - r.top)), r.height);
      }));
      offs.push(mockyFxListen(node, 'pointerleave', mid));
      try { var ro = new ResizeObserver(mid); ro.observe(node); offs.push(function () { ro.disconnect(); }); } catch (e) {}
    }
    return function () {
      window.cancelAnimationFrame(raf);
      offs.forEach(function (off) { off(); });
      layers.forEach(function (l) { l.remove(); });
    };
  },
  zoom: function (node) {
    var target = node.querySelector('img') || node.firstElementChild;
    if (!target) return function () {};
    var prev = node.style.overflow, a = null;
    node.style.overflow = 'hidden';
    var off = mockyFxHoverOn(node, function () {
      if (a) { a.playbackRate = 1; a.play(); return; }
      a = target.animate([{}, { scale: 1.08 }], { duration: 900, easing: mockyEase.expo, fill: 'both' });
      a.onfinish = function () { if (a && a.playbackRate < 0) { a.cancel(); a = null; } };
    }, function () {
      if (a) { a.playbackRate = -1; a.play(); }
    });
    return function () { off(); if (a) a.cancel(); node.style.overflow = prev; };
  }
};

/* ---- motion blur: the smear is measured, not keyframed ---- */
/* How long the shutter stays open, in ms. A real 180-degree shutter at 60 fps is
   8 ms and its streak is too short to be seen on a screen that is itself sharp;
   this is the longest one that still reads as speed rather than as a smudge. */
var MOCKY_FX_SHUTTER = 30;
var mockyFxMbSvg = null, mockyFxMbSeq = 0;
/* A directional blur has to be an SVG filter: CSS blur() has one radius for both
   axes, and a smear ACROSS the direction of travel reads as out of focus rather
   than as fast. One filter per element and per run, its region in pixels around
   the element's own box: the default region (10% around the box) cut a long
   streak off with a hard vertical edge. */
var mockyFxMbFilter = function (el, axis) {
  var NS = 'http://www.w3.org/2000/svg';
  if (!mockyFxMbSvg || !mockyFxMbSvg.parentNode) {
    mockyFxMbSvg = document.createElementNS(NS, 'svg');
    mockyFxMbSvg.setAttribute('aria-hidden', 'true');
    mockyFxMbSvg.setAttribute('focusable', 'false');
    mockyFxMbSvg.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;overflow:hidden;pointer-events:none';
    document.body.appendChild(mockyFxMbSvg);
  }
  var id = 'mocky-mb-' + (++mockyFxMbSeq);
  /* In fractions of the element's own box, worked out from pixels: Chrome does
     not place a userSpaceOnUse region on an HTML box where the spec says, and a
     heading came out with its top third cut off. */
  var w = Math.max(1, el.offsetWidth || 0), h = Math.max(1, el.offsetHeight || 0);
  var mx = (axis === 'x' ? 120 : 30) / w, my = (axis === 'y' ? 120 : 30) / h;
  var f = document.createElementNS(NS, 'filter');
  f.setAttribute('id', id);
  f.setAttribute('x', (-mx).toFixed(4));
  f.setAttribute('y', (-my).toFixed(4));
  f.setAttribute('width', (1 + 2 * mx).toFixed(4));
  f.setAttribute('height', (1 + 2 * my).toFixed(4));
  f.setAttribute('color-interpolation-filters', 'sRGB');
  var g = document.createElementNS(NS, 'feGaussianBlur');
  g.setAttribute('stdDeviation', '0 0');
  f.appendChild(g);
  mockyFxMbSvg.appendChild(f);
  var prev = el.style.filter, on = false;
  return {
    set: function (px) {
      /* Below a third of a pixel the filter is a cost with nothing to show, and a
         filtered element is a hair softer than the same element unfiltered. */
      if (!(px > 0.35)) { if (on) { el.style.filter = prev; on = false; } return; }
      var sd = Math.min(36, px / 2).toFixed(2);
      g.setAttribute('stdDeviation', axis === 'x' ? sd + ' 0' : '0 ' + sd);
      if (!on) { el.style.filter = 'url(#' + id + ')'; on = true; }
    },
    remove: function () {
      if (on) el.style.filter = prev;
      on = false;
      if (f.parentNode) f.parentNode.removeChild(f);
    }
  };
};
/* A turning body has no single direction to smear along, so a spin softens as a
   whole, by how fast its rim travels. */
var mockyFxSpinFilter = function (el) {
  var prev = el.style.filter, on = false;
  return {
    set: function (px) {
      if (!(px > 0.35)) { if (on) { el.style.filter = prev; on = false; } return; }
      el.style.filter = 'blur(' + Math.min(9, px / 3).toFixed(2) + 'px)';
      on = true;
    },
    remove: function () { if (on) el.style.filter = prev; on = false; }
  };
};
/* Reads each animation's EASED progress every frame and turns its rate into a
   smear: what a camera would have recorded. Runs only while one of them plays,
   and gives the element its own filter back at the end. */
var mockyFxMbDrive = function (anims, els, cfg) {
  var spin = cfg.mb === 'spin';
  var fx = els.map(function (el) { return spin ? mockyFxSpinFilter(el) : mockyFxMbFilter(el, cfg.mb); });
  var reach = els.map(function (el) {
    return spin ? (cfg.d * Math.PI / 180) * Math.min(el.offsetWidth || 0, el.offsetHeight || 0) / 2 : cfg.d;
  });
  /* A card arriving from 140 px below crosses the row under it, and in a grid
     that row (a picture with its own layer) was painted OVER it: the bottom of
     the card vanished behind the photo for half the entrance. It is lifted while
     it moves, where a z-index needs nothing else to apply (a flex or grid item, a
     positioned box); a static block in plain flow is not given a position, which
     would move every absolute thing inside it. Asked over the first frames, not
     once: at mount Tailwind's runtime has not yet written \`grid\`, and the one
     look there saw a block and lifted nothing. */
  var lifted = els.map(function () { return false; }), looks = 0;
  var lift = function () {
    looks++;
    els.forEach(function (el, i) {
      if (lifted[i]) return;
      try {
        if (el.style.zIndex || window.getComputedStyle(el).zIndex !== 'auto') return;
        var pd = el.parentElement ? window.getComputedStyle(el.parentElement).display : '';
        if (window.getComputedStyle(el).position === 'static' && !/flex|grid/.test(pd)) return;
        el.style.zIndex = '1';
        lifted[i] = true;
      } catch (e) {}
    });
  };
  lift();
  var last = [], smooth = [], t0 = 0, raf = 0, dead = false;
  var finish = function () {
    if (dead) return;
    dead = true;
    if (raf) window.cancelAnimationFrame(raf);
    fx.forEach(function (f) { f.remove(); });
    els.forEach(function (el, i) { if (lifted[i]) el.style.zIndex = ''; });
  };
  var frame = function (now) {
    raf = 0;
    var live = false, dt = t0 ? Math.max(1, now - t0) : 0;
    t0 = now;
    if (looks < 12) lift();
    for (var i = 0; i < anims.length; i++) {
      var a = anims[i], st = a.playState;
      if (st === 'idle' || st === 'finished') { fx[i].set(0); continue; }
      live = true;
      var p = null;
      try { p = a.effect.getComputedTiming().progress; } catch (e) {}
      if (p === null || p === undefined) p = 0;
      if (dt && last[i] !== undefined) {
        var travel = Math.abs(p - last[i]) / dt * MOCKY_FX_SHUTTER * reach[i];
        /* A frame that came late carries the same travel over a longer dt, and a
           smear that jumps with the frame rate flickers. */
        smooth[i] = (smooth[i] || 0) * 0.35 + travel * 0.65;
        fx[i].set(smooth[i]);
      }
      last[i] = p;
    }
    if (live) raf = window.requestAnimationFrame(frame);
    else finish();
  };
  raf = window.requestAnimationFrame(frame);
  return finish;
};

/* An entrance from the right starts past the right edge, and a translate is
   scrollable overflow: a full-width headline arriving with motion-blur-right put
   a horizontal scrollbar on the page for half a second, and one waiting below the
   fold kept it until it was reached. Two halves. WAITING, every entrance from the
   right holds its first frame without the translate (it is invisible there,
   opacity 0), so it overhangs nothing and nothing has to be clipped: a clip held
   for as long as a section sat below the fold hid the page's real overflow from
   the size comparison, and a held slide-right of 32 px made a phone page scroll
   sideways with nothing visible past its edge. PLAYING, the page's sideways
   scroll is clipped on <body>, which the browser hands to the viewport as
   "hidden": nothing visible moves, nothing sticky breaks (clip makes no scroll
   container), and the vertical scroll is untouched. Counted, because several entrances overlap; left alone on a page
   that already scrolls sideways or sets its own overflow, where clipping would
   hide something it meant. Only the motion-blur entrance from the right clips:
   its 180 px is a quarter of a phone, and the short slides that were here before
   it (slide-right, swoop-right…) keep, while they play, the behaviour screens
   were made with. */
var mockyFxClipN = 0, mockyFxClipWas = '';
var mockyFxDx = function (cfg) {
  var t = cfg.k && cfg.k[0] && cfg.k[0].translate;
  var x = t ? parseFloat(String(t)) : 0;
  return isFinite(x) ? x : 0;
};
var mockyFxHoldX = function (els, dx) {
  if (!(dx > 0)) return null;
  try {
    var de = document.documentElement, b = document.body, cw = de.clientWidth, over = false;
    if (!b || !cw) return null;
    for (var i = 0; i < els.length; i++) if (els[i].getBoundingClientRect().right + dx > cw + 0.5) over = true;
    if (!over) return null;
    if (!mockyFxClipN) {
      if (window.getComputedStyle(b).overflowX !== 'visible' || window.getComputedStyle(de).overflowX !== 'visible' || de.scrollWidth > cw + 1) return null;
      mockyFxClipWas = b.style.overflowX;
      b.style.overflowX = 'clip';
    }
    mockyFxClipN++;
  } catch (e) { return null; }
  var done = false, timers = [];
  var release = function () {
    if (done) return;
    done = true;
    timers.forEach(function (t) { try { window.clearTimeout(t); } catch (e) {} });
    if (--mockyFxClipN === 0) { try { document.body.style.overflowX = mockyFxClipWas; } catch (e) {} }
  };
  /* The guard above runs at mount for an entrance on the first screen, before
     Tailwind's runtime has written the classes: a w-[640px] block on a phone was
     not there yet, and the clip hid it from the size comparison for the length of
     the entrance. The viewport still REPORTS what it clips, so once the classes
     are in, a page wider than this entrance's own overhang lets go at once. */
  var recheck = function () {
    if (done) return;
    try {
      var ours = 0, sx = window.pageXOffset || 0, dd = document.documentElement;
      for (var k = 0; k < els.length; k++) ours = Math.max(ours, els[k].getBoundingClientRect().right + sx);
      if (dd.scrollWidth > Math.max(dd.clientWidth, Math.ceil(ours)) + 1) release();
    } catch (e) {}
  };
  if (typeof window.setTimeout === 'function') [60, 250].forEach(function (ms) { timers.push(window.setTimeout(recheck, ms)); });
  return release;
};

var mockyFxMount = function (node, cfg, o) {
  if (cfg.f === 'fn') return MOCKY_FX_FN[cfg.fn](node, o);
  var trigger = mockyFxTrigger(cfg, o.trigger);
  var frames = mockyFxFrames(cfg);
  var scrubbed = trigger === 'scroll';
  var speed = o.speed === 'fast' ? 0.6 : o.speed === 'slow' ? 1.6 : 1;
  var step = Math.max(0, Math.min(0.5, Number(o.stagger) || cfg.st || 0));
  var anims = [], offs = [], els = [], blurOff = null, clipOff = null;
  var posable = cfg.f === 'in' && mockyFxDx(cfg) > 0 && cfg.k[0].opacity === 0, posed = false;
  var wide = posable && !!cfg.mb;
  var heldFrames = posable ? frames.map(function (f) { var c = Object.assign({}, f); delete c.translate; return c; }) : frames;
  var targets = function () {
    return step && node.children.length ? Array.prototype.slice.call(node.children, 0, 60) : [node];
  };
  var unclip = function () { if (clipOff) { clipOff(); clipOff = null; } };
  var stop = function () {
    if (blurOff) { blurOff(); blurOff = null; }
    unclip();
    anims.forEach(function (a) { try { a.cancel(); } catch (e) {} });
    anims = [];
  };
  var make = function (held) {
    stop();
    els = targets();
    posed = held && posable && !scrubbed;
    /* Scroll-linked, frame 0 is wherever the scroll leaves it, for as long as it
       likes: there is no "waiting" pose to take the translate out of. */
    if (wide && (!held || scrubbed)) clipOff = mockyFxHoldX(els, mockyFxDx(cfg));
    anims = els.map(function (el, i) {
      var t = cfg.f === 'loop'
        ? { duration: cfg.ms * speed, delay: o.delay * 1000, easing: mockyFxEaseOf(cfg), iterations: Infinity, direction: cfg.dir || 'normal' }
        : scrubbed
          ? { duration: 1000, easing: 'linear', fill: 'both' }
          : { duration: cfg.ms * speed, delay: (o.delay + i * step) * 1000, easing: mockyFxEaseOf(cfg), fill: 'both' };
      var a = el.animate(posed ? heldFrames : frames, t);
      if (held) a.pause();
      return a;
    });
  };
  /* Cancelled at the end, not kept: a finished fill holds a stacking context and
     a compositor layer for as long as the page lives. */
  var released = function () {
    if (posed) make(false);
    var left = anims.length;
    anims.forEach(function (a) { a.onfinish = function () { try { a.cancel(); } catch (e) {} if (--left <= 0) unclip(); }; a.play(); });
    if (cfg.mb && !scrubbed) { if (blurOff) blurOff(); blurOff = mockyFxMbDrive(anims, els, cfg); }
  };
  var once = function () { make(true); released(); };

  if (cfg.f === 'hover') {
    var a = null, on = false;
    var set = function (next) {
      if (next === on) return;
      on = next;
      if (!a) {
        if (!next) return;
        a = node.animate(frames, { duration: cfg.ms * speed, easing: mockyFxEaseOf(cfg), fill: 'both' });
        a.onfinish = function () { if (a && a.playbackRate < 0) { a.cancel(); a = null; } };
        return;
      }
      a.playbackRate = next ? 1 : -1;
      a.play();
    };
    var offState = trigger === 'click'
      ? mockyFxListen(node, 'click', function () { set(!on); })
      : mockyFxHoverOn(node, function () { set(true); }, function () { set(false); });
    return function () { offState(); if (a) a.cancel(); };
  }

  if (scrubbed) {
    make(true);
    var mode = cfg.f === 'scrub' ? 'pass' : 'enter';
    var leave = mockyBusJoin(function () {
      var at = mockyProgress(node, mode) * 1000;
      anims.forEach(function (a) { a.currentTime = at; });
    });
    return function () { leave(); stop(); };
  }

  if (cfg.f === 'loop') {
    if (trigger === 'hover') {
      var offLoop = mockyFxHoverOn(node, function () { if (!anims.length) make(false); }, stop);
      return function () { offLoop(); stop(); };
    }
    make(true);
    var offSeen = mockyFxSeen(node, function (seen) {
      anims.forEach(function (a) { if (seen) a.play(); else a.pause(); });
    });
    return function () { offSeen(); stop(); };
  }

  if (trigger === 'load') {
    make(true);
    released();
    return stop;
  }
  if (trigger === 'change') {
    if (o.bind) { o.bind(once); offs.push(function () { o.bind(null); }); }
  } else if (trigger === 'click') {
    offs.push(mockyFxListen(node, 'click', once));
  } else if (trigger === 'hover') {
    offs.push(mockyFxHoverOn(node, function (e) { if (e) once(); }, function () {}));
  } else if (trigger === 'view') {
    var entering = cfg.f === 'in';
    if (entering) make(true);
    var played = false, gone = false;
    var play = function () { played = true; if (entering) released(); else once(); };
    /* Above the fold: released at once, whatever the observer would say. But not
       measured AT mount: Tailwind's runtime writes the classes after the commit,
       so a min-h-screen hero was still a line tall, every section below it counted
       as the first screen, and each entrance down the page had finished before
       anybody scrolled to it. Two frames later the classes are in; the entrance is
       held (from-state) meanwhile, which is how it starts anyway. */
    var decide = function () {
      if (gone) return;
      var inFirstScreen = mockyLayoutTop(node) - (window.pageYOffset || 0) < (window.innerHeight || 0) * 0.85;
      if (inFirstScreen) play();
      if (!inFirstScreen || o.repeat) {
        var offIo = null;
        offIo = mockyFxSeen(node, function (seen) {
          if (seen && !played) {
            play();
            if (!o.repeat && offIo) offIo();
          } else if (!seen && played && o.repeat) {
            played = false;
            if (entering) make(true);
          }
        });
        offs.push(function () { if (offIo) offIo(); });
      }
    };
    offs.push(mockyAfterClasses(decide));
    offs.push(function () { gone = true; });
  }
  return function () { offs.forEach(function (off) { off(); }); stop(); };
};

var mockyLayoutEffect = (typeof window !== 'undefined' && window.document && React.useLayoutEffect) || React.useEffect;
var MOCKY_FX_OWN = { preset: 1, trigger: 1, delay: 1, stagger: 1, speed: 1, repeat: 1, on: 1, as: 1, children: 1, colors: 1 };

var MockyFx = function (props) {
  var cfg = MOCKY_FX[props.preset];
  var Tag = props.as || 'div';
  var ref = React.useRef(null);
  var delay = Math.min(2, Math.max(0, Number(props.delay) || 0));
  var colors = props.colors ? props.colors.join(',') : '';
  var replay = React.useRef(null);
  mockyLayoutEffect(function () {
    var node = ref.current;
    if (!node || !mockyFxMay()) return;
    /* "change" is a click nobody made: the effect below calls what is bound. */
    var opts = { trigger: props.trigger, delay: delay, stagger: props.stagger, speed: props.speed, repeat: !!props.repeat, colors: props.colors, bind: function (fn) { replay.current = fn; } };
    var off;
    try {
      off = mockyFxMount(node, cfg, opts);
    } catch (e) {
      /* A browser that refuses one keyframe gets the element, whole and still. */
      try { (node.getAnimations ? node.getAnimations() : []).forEach(function (a) { a.cancel(); }); } catch (e2) {}
      return;
    }
    return off;
  }, [props.preset, props.trigger, delay, props.stagger, props.speed, !!props.repeat, colors]);
  var first = React.useRef(true);
  React.useEffect(function () {
    if (first.current) { first.current = false; return; }
    if (replay.current) replay.current();
  }, [props.on]);
  var rest = { ref: ref };
  for (var k in props) if (!MOCKY_FX_OWN[k]) rest[k] = props[k];
  return React.createElement(Tag, rest, props.children);
};

/* The whole of "which engine". A screen with no trigger on an old preset name is
   a screen somebody already approved, and it keeps the engine it was made with. */
var mockyFxWanted = function (props) {
  if (!props || !MOCKY_FX[props.preset]) return false;
  return !!(props.trigger || props.stagger || !MOCKY_PRESETS[props.preset] || props.preset === 'stagger-list');
};
var Animated = function (props) {
  return React.createElement(mockyFxWanted(props) ? MockyFx : MockyMotionAnimated, props);
};

/** AnimatedProgress: how far through the page the reader is. */
var AnimatedProgress = function (props) {
  var p = props || {};
  var ref = React.useRef(null);
  var may = React.useRef(null);
  if (may.current === null) may.current = mockyFxMay();
  React.useEffect(function () {
    if (!may.current) return;
    return mockyBusJoin(function () {
      var node = ref.current;
      if (!node) return;
      var max = mockyDocMax();
      node.style.transform = 'scaleX(' + (max > 1 ? Math.min(1, (window.pageYOffset || 0) / max) : 0) + ')';
    });
  }, []);
  if (!may.current) return null;
  var style = { position: 'fixed', left: 0, right: 0, height: Math.max(1, Math.min(12, Number(p.height) || 3)), transformOrigin: '0 50%', transform: 'scaleX(0)', pointerEvents: 'none', zIndex: 60 };
  style[p.position === 'bottom' ? 'bottom' : 'top'] = 0;
  style.background = p.color || 'currentColor';
  return React.createElement('div', { ref: ref, 'aria-hidden': true, className: p.className, style: style });
};

/** AnimatedCollapse: a block that opens to its own height, whatever that height is. */
var AnimatedCollapse = function (props) {
  var p = props || {};
  var open = !!p.open;
  var ease = 'cubic-bezier(0.22,1,0.36,1)';
  return React.createElement('div', {
    className: p.className,
    style: { display: 'grid', gridTemplateRows: open ? '1fr' : '0fr', transition: 'grid-template-rows 420ms ' + ease }
  }, React.createElement('div', {
    'aria-hidden': open ? undefined : true,
    style: { overflow: 'hidden', minHeight: 0, opacity: open ? 1 : 0, visibility: open ? 'visible' : 'hidden', transition: 'opacity 300ms ease, visibility 420ms' }
  }, p.children));
};

/** AnimatedFlip: a card with two faces, in one grid cell so it is as tall as the taller one. */
var AnimatedFlip = function (props) {
  var p = props || {};
  var st = React.useState(false);
  var flipped = st[0], setFlipped = st[1];
  var click = p.trigger === 'click';
  var face = { gridArea: '1 / 1', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' };
  var toggle = function () { setFlipped(function (v) { return !v; }); };
  var outer = { className: p.className, style: { perspective: '1200px', cursor: click ? 'pointer' : undefined } };
  if (click) {
    outer.role = 'button';
    outer.tabIndex = 0;
    outer['aria-pressed'] = flipped;
    outer.onClick = toggle;
    outer.onKeyDown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } };
  } else {
    outer.onPointerEnter = function (e) { if (mockyFxPointerOk(e)) setFlipped(true); };
    outer.onPointerLeave = function (e) { if (mockyFxPointerOk(e)) setFlipped(false); };
    outer.onClick = toggle;
  }
  return React.createElement('div', outer,
    React.createElement('div', { style: { display: 'grid', height: '100%', transformStyle: 'preserve-3d', transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)', transition: 'transform 700ms cubic-bezier(0.22,1,0.36,1)' } },
      React.createElement('div', { style: face, 'aria-hidden': flipped ? true : undefined }, p.front),
      React.createElement('div', { style: Object.assign({}, face, { transform: 'rotateY(180deg)' }), 'aria-hidden': flipped ? undefined : true }, p.back)
    )
  );
};

/** AnimatedWord: one word of a headline that keeps changing, in a box sized for the longest. */
var AnimatedWord = function (props) {
  var p = props || {};
  var words = Array.isArray(p.words) && p.words.length ? p.words : [''];
  var may = React.useRef(null);
  if (may.current === null) may.current = mockyFxMay();
  var st = React.useState(0);
  var at = st[0], setAt = st[1];
  var every = Math.max(1000, Math.min(10000, (Number(p.interval) || 2.4) * 1000));
  /* A typed word needs the time to be typed, read and deleted: on a short interval
     the next word arrived mid-typing and the line never once read whole. */
  if (p.preset === 'type') every = Math.max(every, 1400 + 90 * words.reduce(function (m, w) { return Math.max(m, Array.from(String(w)).length); }, 0));
  React.useEffect(function () {
    if (!may.current || words.length < 2) return;
    var id = window.setInterval(function () { setAt(function (i) { return (i + 1) % words.length; }); }, every);
    return function () { window.clearInterval(id); };
  }, [every, words.length]);
  if (!may.current) return React.createElement('span', { className: p.className }, words[0]);
  /* Typed: the word is deleted back and the next one typed in, in a box sized
     for the longest word like the other presets, so the sentence holds still. */
  if (p.preset === 'type') {
    /* Every word laid out unseen in the one cell, as the other presets do: the
       widest is not the longest in letters (mmm against iiii). */
    return React.createElement('span', { className: p.className, style: { display: 'inline-grid', verticalAlign: 'baseline' } },
      words.map(function (w, i) { return React.createElement('span', { key: i, 'aria-hidden': true, style: { gridArea: '1 / 1', visibility: 'hidden', whiteSpace: 'nowrap' } }, w); }),
      React.createElement(MockyTextType, { style: { gridArea: '1 / 1', whiteSpace: 'nowrap' } }, String(words[at])));
  }
  var kind = p.preset === 'fade' || p.preset === 'blur' || p.preset === 'flip' ? p.preset : 'up';
  var out = function (i) {
    if (kind === 'fade') return { opacity: 0 };
    if (kind === 'blur') return { opacity: 0, filter: 'blur(8px)' };
    if (kind === 'flip') return { opacity: 0, transform: 'perspective(600px) rotateX(' + (i < at ? '80deg' : '-80deg') + ')' };
    return { opacity: 0, transform: 'translateY(' + (i < at ? '-60%' : '60%') + ')' };
  };
  return React.createElement('span', { className: p.className, style: { display: 'inline-grid', verticalAlign: 'baseline' } },
    words.map(function (w, i) {
      var live = i === at;
      var s = Object.assign({ gridArea: '1 / 1', whiteSpace: 'nowrap', transition: 'opacity 500ms ease, transform 600ms cubic-bezier(0.22,1,0.36,1), filter 500ms ease', opacity: 1, transform: 'none', filter: 'none' }, live ? {} : out(i));
      return React.createElement('span', { key: i, style: s, 'aria-hidden': live ? undefined : true }, w);
    })
  );
};

/** AnimatedScrollText: a giant line that slides sideways as the page scrolls. */
var AnimatedScrollText = function (props) {
  var p = props || {};
  var text = mockyTextOf(p.children);
  var may = React.useRef(null);
  if (may.current === null) may.current = mockyFxMay() && text !== null;
  var track = React.useRef(null);
  var speed = Math.max(0.1, Math.min(3, Number(p.speed) || 0.6)) * (p.reverse ? -1 : 1);
  React.useEffect(function () {
    if (!may.current) return;
    return mockyBusJoin(function () {
      var node = track.current;
      if (!node || !node.firstElementChild) return;
      var w = node.firstElementChild.offsetWidth || 1;
      var x = ((window.pageYOffset || 0) * speed) % w;
      node.style.transform = 'translate3d(' + (-(x < 0 ? x + w : x)).toFixed(1) + 'px,0,0)';
    });
  }, [speed]);
  var Tag = p.as || 'div';
  if (!may.current) return React.createElement(Tag, { className: p.className, style: { overflow: 'hidden', whiteSpace: 'nowrap' } }, p.children);
  var items = [];
  for (var i = 0; i < 6; i++) items.push(React.createElement('span', { key: i, style: { paddingRight: '0.6em', flexShrink: 0 } }, text));
  return mockyTxtSaid(Tag, { className: p.className, style: { overflow: 'hidden', whiteSpace: 'nowrap' } }, text,
    React.createElement('span', { ref: track, 'aria-hidden': true, style: { display: 'inline-flex', willChange: 'transform' } }, items)
  );
};

/** AnimatedCursorGlow: a soft light that trails the pointer across the whole page. */
var AnimatedCursorGlow = function (props) {
  var p = props || {};
  var size = Math.max(120, Math.min(1000, Number(p.size) || 420));
  var ref = React.useRef(null);
  var may = React.useRef(null);
  if (may.current === null) {
    var fine = false;
    try { fine = window.matchMedia('(hover: hover)').matches; } catch (e) {}
    may.current = mockyFxMay() && fine;
  }
  React.useEffect(function () {
    if (!may.current) return;
    return mockyFxListen(window, 'pointermove', function (e) {
      var node = ref.current;
      if (!node || !mockyFxPointerOk(e)) return;
      node.style.opacity = String(Math.max(0, Math.min(1, Number(p.opacity) || 0.28)));
      node.style.translate = (e.clientX - size / 2) + 'px ' + (e.clientY - size / 2) + 'px';
    }, { passive: true });
  }, [size, p.opacity]);
  if (!may.current) return null;
  return React.createElement('div', {
    ref: ref,
    'aria-hidden': true,
    style: { position: 'fixed', left: 0, top: 0, width: size, height: size, borderRadius: '50%', opacity: 0, pointerEvents: 'none', zIndex: 0, background: 'radial-gradient(circle,' + (p.color || 'currentColor') + ',transparent 68%)', transition: 'translate 500ms cubic-bezier(0.22,1,0.36,1), opacity 400ms ease' }
  });
};

/* ---- gradient ink ---- */
/* A bg-clip-text gradient paints the text of its OWN stacking context only. A
   piece that moves (a transform, a filter, a mask, an opacity under 1) is lifted
   into one of its own and comes out in the inherited \`color: transparent\`: a
   gradient headline was invisible for its whole entrance, then appeared at once,
   and the rolling digits of a gradient price never showed at all. So a moving
   piece carries its own copy of the gradient, sized like the parent's and placed
   so that, at rest, it is exactly the part of the parent's it covers. */
var mockyInkClear = function (c) {
  if (!c || c === 'transparent') return true;
  var m = /rgba?\\(([^)]*)\\)/.exec(c);
  if (!m) return false;
  var v = m[1].split(/[\\s,\\/]+/).filter(Boolean);
  return v.length > 3 && parseFloat(v[3]) === 0;
};
/* The element whose clipped background IS this text's colour, or null when the
   text has a colour of its own (then nothing needs doing). */
var mockyInkOf = function (node) {
  try {
    if (!node || !window.getComputedStyle) return null;
    var own = window.getComputedStyle(node);
    if (!mockyInkClear(own.webkitTextFillColor || own.color)) return null;
    for (var n = node, i = 0; n && n.nodeType === 1 && i < 12; n = n.parentElement, i++) {
      var cs = n === node ? own : window.getComputedStyle(n);
      var clip = String(cs.webkitBackgroundClip || '') + ' ' + String(cs.backgroundClip || '');
      if (clip.indexOf('text') >= 0 && cs.backgroundImage && cs.backgroundImage !== 'none') return n;
    }
  } catch (e) {}
  return null;
};
/* \`at\` is where each piece's box is AT REST, in the viewport, read for all of
   them before any is written: one layout, not one per letter. \`dy\` moves the
   gradient inside a piece whose box is not where its text is (a digit strip). */
var mockyInkPaint = function (src, els, at, text) {
  if (!src || !els.length) return;
  var a = src.getBoundingClientRect(), img = window.getComputedStyle(src).backgroundImage;
  for (var i = 0; i < els.length; i++) {
    var s = els[i].style, r = at[i];
    if (!r) continue;
    s.backgroundImage = img;
    s.backgroundSize = a.width.toFixed(1) + 'px ' + a.height.toFixed(1) + 'px';
    s.backgroundPosition = (a.left - r.left).toFixed(1) + 'px ' + (a.top - r.top + (r.dy || 0)).toFixed(1) + 'px';
    s.backgroundRepeat = 'repeat';
    if (text) { s.webkitBackgroundClip = 'text'; s.backgroundClip = 'text'; s.webkitTextFillColor = 'transparent'; }
  }
};
/* Asked again a few times after mount: Tailwind's runtime writes a class's CSS a
   task AFTER the first commit, so at mount a gradient heading is still black, and
   a single look there found nothing on every screen. */
var mockyInkWatch = function (node, found) {
  var done = false, timers = [];
  var look = function () {
    if (done) return;
    var src = mockyInkOf(node);
    if (src) { done = true; found(src); }
  };
  look();
  [50, 200, 600, 1500, 3000].forEach(function (ms) { timers.push(window.setTimeout(look, ms)); });
  return function () { done = true; timers.forEach(function (t) { window.clearTimeout(t); }); };
};
var mockyInkWipe = function (el) {
  var s = el.style;
  s.backgroundImage = s.backgroundSize = s.backgroundPosition = s.backgroundRepeat = s.webkitBackgroundClip = s.backgroundClip = s.webkitTextFillColor = '';
};
var mockyInkRects = function (els) { return els.map(function (el) { return el.getBoundingClientRect(); }); };

/* ---- the three text presets that are not a from-state ---- */
/* A name on a generic tag (a span, a p) is not read by screen readers, so the
   sentence is said by a clipped copy there; a heading may carry its own name. */
var MOCKY_SR = { position: 'absolute', width: '1px', height: '1px', padding: 0, margin: '-1px', overflow: 'hidden', clip: 'rect(0,0,0,0)', whiteSpace: 'nowrap', border: 0 };
var mockyTxtSaid = function (Tag, attrs, text, visual) {
  if (/^h[1-6]$/.test(String(Tag))) { attrs['aria-label'] = text; return React.createElement(Tag, attrs, visual); }
  return React.createElement(Tag, attrs, React.createElement('span', { style: MOCKY_SR }, text), visual);
};
var mockyTextTrigger = function (ref, trigger, go) {
  var node = ref.current;
  if (!node) return function () {};
  if (trigger === 'load') { go(); return function () {}; }
  var off = null;
  off = mockyFxSeen(node, function (seen) { if (seen) { if (off) off(); go(); } });
  return function () { if (off) off(); };
};
var MOCKY_SCRAMBLE = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&@';
var MockyTextScramble = function (props) {
  var Tag = props.as || 'span';
  var text = mockyTextOf(props.children);
  var ref = React.useRef(null);
  var live = React.useRef(null);
  var delay = Math.min(2, Math.max(0, Number(props.delay) || 0));
  React.useEffect(function () {
    var raf = 0, timer = 0, chars = Array.from(text);
    var noise = function () { return chars.map(function (c) { return /\\s/.test(c) ? c : MOCKY_SCRAMBLE[Math.floor(Math.random() * MOCKY_SCRAMBLE.length)]; }).join(''); };
    if (live.current) live.current.textContent = noise();
    var off = mockyTextTrigger(ref, props.trigger, function () {
      timer = window.setTimeout(function () {
        var t0 = 0, total = Math.min(2200, 500 + chars.length * 34), last = 0;
        var step = function (now) {
          if (!t0) t0 = now;
          var p = Math.min(1, (now - t0) / total);
          if (now - last > 45 || p === 1) {
            last = now;
            var n = Math.floor(p * chars.length);
            var out = chars.slice(0, n).join('') + chars.slice(n).map(function (c) { return /\\s/.test(c) ? c : MOCKY_SCRAMBLE[Math.floor(Math.random() * MOCKY_SCRAMBLE.length)]; }).join('');
            if (live.current) live.current.textContent = out;
          }
          if (p < 1) raf = window.requestAnimationFrame(step);
        };
        raf = window.requestAnimationFrame(step);
      }, delay * 1000);
    });
    return function () {
      off();
      window.clearTimeout(timer);
      window.cancelAnimationFrame(raf);
      if (live.current) live.current.textContent = text;
    };
  }, [text, delay, props.trigger]);
  return mockyTxtSaid(Tag, { ref: ref, id: props.id, className: props.className, style: props.style }, text,
    React.createElement('span', { 'aria-hidden': true, style: { display: 'inline-grid' } },
      React.createElement('span', { style: { gridArea: '1 / 1', visibility: 'hidden' } }, text),
      React.createElement('span', { ref: live, style: { gridArea: '1 / 1' } }, text)
    )
  );
};
var MockyTextTypewriter = function (props) {
  var Tag = props.as || 'span';
  var text = mockyTextOf(props.children);
  var chars = Array.from(text);
  var ref = React.useRef(null);
  var st = React.useState(0);
  var n = st[0], setN = st[1];
  var delay = Math.min(2, Math.max(0, Number(props.delay) || 0));
  var each = Math.max(12, Math.min(200, (Number(props.stagger) || 0.035) * 1000));
  React.useEffect(function () {
    var id = 0, timer = 0;
    var off = mockyTextTrigger(ref, props.trigger, function () {
      timer = window.setTimeout(function () {
        id = window.setInterval(function () {
          setN(function (v) {
            if (v + 1 >= chars.length) window.clearInterval(id);
            return Math.min(chars.length, v + 1);
          });
        }, each);
      }, delay * 1000);
    });
    return function () { off(); window.clearTimeout(timer); window.clearInterval(id); };
  }, [text, delay, each, props.trigger]);
  var done = n >= chars.length;
  return mockyTxtSaid(Tag, { ref: ref, id: props.id, className: props.className, style: props.style }, text,
    React.createElement('span', { 'aria-hidden': true },
      chars.slice(0, n).join(''),
      done ? null : React.createElement('span', { style: { borderLeft: '0.08em solid currentColor', marginRight: '-0.08em' } }),
      React.createElement('span', { style: { visibility: 'hidden' } }, chars.slice(n).join(''))
    )
  );
};
var MockyTextScrollFill = function (props) {
  var Tag = props.as || 'span';
  var text = mockyTextOf(props.children);
  var ref = React.useRef(null);
  var words = text.split(/(\\s+)/);
  React.useEffect(function () {
    var node = ref.current;
    if (!node) return;
    var spans = node.querySelectorAll('[data-w]');
    return mockyBusJoin(function () {
      var p = mockyProgress(node, 'fill') * spans.length;
      for (var i = 0; i < spans.length; i++) spans[i].style.opacity = String(0.18 + 0.82 * Math.max(0, Math.min(1, p - i)));
    });
  }, [text]);
  return mockyTxtSaid(Tag, { ref: ref, id: props.id, className: props.className, style: props.style }, text,
    React.createElement('span', { 'aria-hidden': true }, words.map(function (w, i) {
      return /^\\s+$/.test(w) || !w ? w : React.createElement('span', { key: i, 'data-w': 1, style: { opacity: 0.18 } }, w);
    }))
  );
};
/* ---- "type": a person at a keyboard, and a person who changes their mind ---- */
/* Seeded, so a line is typed with the same rhythm on every reload: a screenshot
   taken twice at the same instant shows the same letters, and a review is not
   chasing a different pause each time. */
var mockyTxtRand = function (seed) {
  var s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    var t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
var mockyTxtHash = function (str) {
  var h = 2166136261;
  for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};
/* Pairs the fingers know, in English and French: they roll out faster than the
   letters around them, which is most of what makes typing sound human. */
var MOCKY_TXT_PAIRS = ' th he in er an re on en at es ed nd ou ea ti te or st ar nt is it le de qu ai la ur ll ss ne se nc ch ';
/* The wait before each character, in ms. An even interval is what made the old
   typewriter read as a machine: people slow down at the start of a word (the
   longer the word, the longer they look for it), stop after punctuation, hunt for
   capitals and symbols, rattle through pairs they type every day, and now and
   then hesitate for no reason at all. */
var mockyTxtCadence = function (chars, base) {
  var rnd = mockyTxtRand(mockyTxtHash(chars.join(''))), out = [], inWord = 0;
  for (var i = 0; i < chars.length; i++) {
    var c = chars[i], prev = i ? chars[i - 1] : ' ';
    if (!i) { out.push(Math.round(base * 0.6)); continue; }
    var d = base * (0.55 + rnd() * 0.9);
    if (/\\s/.test(prev) && !/\\s/.test(c)) {
      var len = 0;
      while (i + len < chars.length && !/\\s/.test(chars[i + len])) len++;
      d += base * (0.6 + rnd() * 1.1) + Math.min(10, len) * base * 0.1;
      inWord = 0;
    } else inWord++;
    if (/[,;:]/.test(prev)) d += base * (4 + rnd() * 2.5);
    else if (/[.!?\\u2026]/.test(prev) && /\\s/.test(c)) d += base * (7 + rnd() * 4);
    if (c !== c.toLowerCase()) d += base * 0.5;
    if (/[0-9]/.test(c)) d += base * 0.35;
    else if (!/[\\w\\s\\u00c0-\\u024f.,;:!?'\\u2019-]/.test(c)) d += base * 0.9;
    if (inWord >= 1) {
      var pair = (prev + c).toLowerCase();
      if (MOCKY_TXT_PAIRS.indexOf(' ' + pair + ' ') >= 0) d *= 0.55;
      else if (prev === c) d *= 0.8;
      if (inWord >= 3) d *= 0.88;
    }
    if (i > 2 && rnd() < 0.045) d += base * (2.5 + rnd() * 3.5);
    out.push(Math.round(Math.max(base * 0.25, d)));
  }
  return out;
};
/* Backspace: a beat to decide, then the key held down and repeating, a little
   faster as it goes. */
var mockyTxtErase = function (count, base, seed) {
  var rnd = mockyTxtRand(seed || 7), out = [];
  for (var i = 0; i < count; i++) {
    out.push(Math.round(i === 0 ? base * 3.2 : Math.max(base * 0.22, base * 0.45 * Math.pow(0.96, i) * (0.85 + rnd() * 0.3))));
  }
  return out;
};
/* The bar is drawn OUT of the flow, from a point on the baseline: an inline bar
   taller than a tight line-height (text-6xl is leading 1) grew the line box, and
   the heading and everything under it jumped 3 px when the caret went. */
var MOCKY_TXT_CARET = { display: 'inline-block', position: 'relative', width: 0, height: 0 };
var MOCKY_TXT_BAR = { position: 'absolute', left: '0.03em', bottom: '-0.16em', width: '0.06em', height: '1.05em', background: 'currentColor', borderRadius: '0.03em' };
var MockyTextType = function (props) {
  var Tag = props.as || 'span';
  var text = mockyTextOf(props.children);
  var ref = React.useRef(null), caretRef = React.useRef(null);
  var base = Math.max(15, Math.min(250, (Number(props.stagger) || 0.05) * 1000));
  var delay = Math.min(2, Math.max(0, Number(props.delay) || 0));
  /* box: the string whose size the element reserves; n: how much of it is ink.
     The rest is laid out, invisible, so the line never reflows as it is typed:
     while deleting it is the OLD string, while typing the NEW one, so the size
     changes once, at the turn. */
  var st = React.useState(function () { return { box: text, n: 0, phase: 'wait' }; });
  var s = st[0], setS = st[1];
  var now = React.useRef(s);
  now.current = s;
  var go = React.useState(false);
  var started = go[0], setStarted = go[1];
  React.useEffect(function () {
    var timer = 0;
    var off = mockyTextTrigger(ref, props.trigger, function () {
      timer = window.setTimeout(function () { setStarted(true); }, delay * 1000);
    });
    return function () { off(); window.clearTimeout(timer); };
  }, []);
  React.useEffect(function () {
    if (!started) {
      if (now.current.box !== text) setS({ box: text, n: 0, phase: 'wait' });
      return;
    }
    /* From wherever the line is now, even halfway through the last change: back
       to what the old and new text share, then forward. */
    var c = now.current, from = Array.from(c.box), to = Array.from(text);
    var p = 0;
    while (p < c.n && p < to.length && from[p] === to[p]) p++;
    var steps = [], erase = mockyTxtErase(c.n - p, base, mockyTxtHash(c.box));
    for (var k = c.n - 1, j = 0; k >= p; k--, j++) steps.push({ box: c.box, n: k, ms: erase[j] });
    var cad = mockyTxtCadence(to, base);
    for (var m = p; m < to.length; m++) steps.push({ box: text, n: m + 1, ms: m === p && steps.length ? base * 2.8 : cad[m] });
    if (!steps.length || steps[steps.length - 1].box !== text) steps.push({ box: text, n: p, ms: 0 });
    var i = 0, timer = 0;
    var next = function () {
      if (i >= steps.length) {
        setS(function (v) { return { box: v.box, n: v.n, phase: 'idle' }; });
        return;
      }
      var stp = steps[i++];
      timer = window.setTimeout(function () { setS({ box: stp.box, n: stp.n, phase: 'typing' }); next(); }, stp.ms);
    };
    next();
    return function () { window.clearTimeout(timer); };
  }, [text, started]);
  /* The caret is solid under the keys and blinks between them; once the line is
     done it blinks a few times and goes, because a caret blinking for the life of
     the page is a loop nobody asked for. It has no box of its own, so it can
     come and go without moving a letter. Before the paint, or a caret-* colour
     arrives a frame after the bar. */
  mockyLayoutEffect(function () {
    var el = caretRef.current;
    /* A caret-* class on the text colours the bar, as it would a real caret; the
       resolved caret-color of a line without one IS its text colour. */
    try { var cc = window.getComputedStyle(ref.current).caretColor; if (el && cc && cc !== 'auto') el.firstChild.style.background = cc; } catch (e) {}
    if (!el || !el.animate || s.phase === 'typing') return;
    var idle = s.phase === 'idle';
    var a = el.animate([{ opacity: 1 }, { opacity: 1, offset: 0.45 }, { opacity: 0, offset: 0.55 }, { opacity: 0, offset: 0.95 }, { opacity: 1 }], { duration: 1060, iterations: idle ? 2.6 : Infinity, fill: 'forwards' });
    if (idle) a.onfinish = function () { setS(function (v) { return v.phase === 'idle' ? { box: v.box, n: v.n, phase: 'gone' } : v; }); };
    return function () { a.cancel(); };
  }, [s.phase]);
  /* On gradient text the bar's currentColor is transparent and the caret was
     never seen: it takes the gradient's colour at the point it stands on. */
  var ink = React.useRef(null);
  mockyLayoutEffect(function () {
    var el = caretRef.current;
    if (!el) return;
    if (!ink.current) ink.current = mockyInkOf(ref.current);
    if (!ink.current) return;
    mockyInkPaint(ink.current, [el.firstChild], mockyInkRects([el.firstChild]), false);
  }, [s.n, s.box, s.phase]);
  var chars = Array.from(s.box);
  return mockyTxtSaid(Tag, { ref: ref, id: props.id, className: props.className, style: props.style }, text,
    React.createElement('span', { 'aria-hidden': true },
      chars.slice(0, s.n).join(''),
      s.phase === 'gone' ? null : React.createElement('span', { ref: caretRef, style: MOCKY_TXT_CARET }, React.createElement('span', { style: MOCKY_TXT_BAR })),
      React.createElement('span', { style: { visibility: 'hidden' } }, chars.slice(s.n).join(''))
    )
  );
};

/* ---- "explode": letters that gather, and burst when the text changes ---- */
var mockyTxtPieces = function (text) {
  var words = text.split(/(\\s+)/), out = [], n = 0;
  for (var w = 0; w < words.length; w++) {
    var word = words[w];
    if (!word) continue;
    if (/^\\s+$/.test(word)) { out.push(' '); continue; }
    out.push(React.createElement('span', { key: 'w' + w, style: { display: 'inline-block', whiteSpace: 'nowrap' } },
      Array.from(word).map(function (ch, c) { n++; return React.createElement('span', { key: c, 'data-l': 1, style: { display: 'inline-block', whiteSpace: 'pre' } }, ch); })));
  }
  return out;
};
/* Where the letters on screen ARE, read during the render that is about to
   replace them: after the commit they are gone, and their ghosts must start from
   the exact pixel the reader last saw. */
var mockyTxtSnap = function (box) {
  var ls = box.querySelectorAll('[data-l]'), out = [];
  for (var i = 0; i < ls.length; i++) {
    var r = ls[i].getBoundingClientRect();
    out.push({ ch: ls[i].textContent, x: r.left, y: r.top, cx: r.left + r.width / 2, cy: r.top + r.height / 2 });
  }
  var fs = 16;
  try { if (ls.length) fs = parseFloat(window.getComputedStyle(ls[0]).fontSize) || 16; } catch (e) {}
  return { letters: out, fs: fs };
};
/* The surface the text is printed on: the nearest box that paints something
   behind it. A burst is cut at its edge, or the letters of a word on a dark card
   flew out over a white page as faint coloured smudges. None (the page itself)
   means nothing to cut. */
var mockyTxtSurface = function (node, ink) {
  try {
    for (var n = node.parentElement; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
      if (n === ink) continue;
      var cs = window.getComputedStyle(n);
      if (!mockyInkClear(cs.backgroundColor) || (cs.backgroundImage && cs.backgroundImage !== 'none')) return n.getBoundingClientRect();
    }
  } catch (e) {}
  return null;
};
var mockyTxtBurst = function (box, old, seed) {
  if (!old.letters.length || !box.animate) return;
  /* An absolute child of a relatively positioned INLINE box is placed from the
     top-left of its first fragment, so that is the origin, not the union rect. */
  var origin = box.getClientRects()[0] || box.getBoundingClientRect();
  var ink = mockyInkOf(box), cut = mockyTxtSurface(box, ink);
  var layer = document.createElement('span');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;pointer-events:none';
  if (cut) {
    var x0 = (cut.left - origin.left).toFixed(1) + 'px', x1 = (cut.right - origin.left).toFixed(1) + 'px';
    var y0 = (cut.top - origin.top).toFixed(1) + 'px', y1 = (cut.bottom - origin.top).toFixed(1) + 'px';
    layer.style.clipPath = 'polygon(' + x0 + ' ' + y0 + ',' + x1 + ' ' + y0 + ',' + x1 + ' ' + y1 + ',' + x0 + ' ' + y1 + ')';
  }
  box.appendChild(layer);
  var ls = old.letters, fs = old.fs, cx = 0, cy = 0, left = ls.length, ghosts = [];
  for (var i = 0; i < ls.length; i++) { cx += ls[i].cx / ls.length; cy += ls[i].cy / ls.length; }
  var rnd = mockyTxtRand(mockyTxtHash(seed) ^ 0x51ed27);
  ls.forEach(function (l) {
    var g = document.createElement('span');
    g.textContent = l.ch;
    g.style.cssText = 'position:absolute;display:inline-block;white-space:pre;left:' + (l.x - origin.left).toFixed(1) + 'px;top:' + (l.y - origin.top).toFixed(1) + 'px';
    layer.appendChild(g);
    ghosts.push(g);
  });
  /* Each ghost leaves with the piece of gradient it was showing. Its box is the
     letter's, read before the change, so nothing is measured again. */
  if (ink) mockyInkPaint(ink, ghosts, ls.map(function (l) { return { left: l.x, top: l.y }; }), true);
  ls.forEach(function (l, gi) {
    var g = ghosts[gi];
    /* Away from the middle of the word, each a little off its line, the far
       ones furthest: a burst has a centre. */
    var vx = l.cx - cx, vy = l.cy - cy, len = Math.sqrt(vx * vx + vy * vy);
    if (len < fs * 0.15) { var a0 = rnd() * Math.PI * 2; vx = Math.cos(a0); vy = Math.sin(a0); len = 1; }
    var turn = (rnd() - 0.5) * 1.3, ux = vx / len, uy = vy / len;
    var dx = ux * Math.cos(turn) - uy * Math.sin(turn), dy = ux * Math.sin(turn) + uy * Math.cos(turn) - 0.35;
    var dist = fs * (1.1 + rnd() * 1.6) * (0.8 + Math.min(1, len / (fs * 3)) * 0.5);
    var a = g.animate([
      { opacity: 1, translate: '0px 0px', rotate: '0deg', scale: 1, filter: 'blur(0px)' },
      { opacity: 0.9, offset: 0.25 },
      { opacity: 0, translate: (dx * dist).toFixed(1) + 'px ' + (dy * dist + fs * 0.6).toFixed(1) + 'px', rotate: ((rnd() - 0.5) * 420).toFixed(0) + 'deg', scale: (0.4 + rnd() * 0.9).toFixed(2), filter: 'blur(' + (fs * 0.08).toFixed(1) + 'px)' }
    ], { duration: 720 + rnd() * 380, easing: 'cubic-bezier(0.12,0.62,0.3,1)', fill: 'forwards' });
    a.onfinish = function () {
      if (g.parentNode) g.parentNode.removeChild(g);
      if (--left <= 0 && layer.parentNode) layer.parentNode.removeChild(layer);
    };
  });
};
var mockyTxtGather = function (box, text, o) {
  var ls = box.querySelectorAll('[data-l]'), n = ls.length, out = [];
  if (!n || !ls[0].animate) return out;
  var fs = 16;
  try { fs = parseFloat(window.getComputedStyle(ls[0]).fontSize) || 16; } catch (e) {}
  var arr = Array.prototype.slice.call(ls), ink = o.ink;
  if (ink) mockyInkPaint(ink, arr, mockyInkRects(arr), true);
  var rnd = mockyTxtRand(mockyTxtHash(text) ^ 0x9e3779), mid = (n - 1) / 2;
  for (var i = 0; i < n; i++) {
    var ang = rnd() * Math.PI * 2, dist = fs * (0.9 + rnd() * 1.7);
    var from = {
      opacity: 0,
      translate: (Math.cos(ang) * dist).toFixed(1) + 'px ' + (Math.sin(ang) * dist * 0.75).toFixed(1) + 'px',
      rotate: ((rnd() - 0.5) * 220).toFixed(0) + 'deg',
      scale: (0.35 + rnd() * 1.1).toFixed(2),
      filter: 'blur(' + (fs * 0.1).toFixed(1) + 'px)'
    };
    /* From the middle outwards, each with a touch of its own timing, so the word
       closes in on itself rather than filling from the left. */
    var a = ls[i].animate([from, { opacity: 1, filter: 'blur(0px)', offset: 0.4 }, {}], {
      duration: 900 + rnd() * 300,
      delay: (o.delay + Math.abs(i - mid) * o.stagger + rnd() * 0.06) * 1000,
      easing: mockyEase.swing,
      fill: 'both'
    });
    if (o.paused) a.pause();
    /* At rest the parent's own gradient shows the letter again, and a copy left
       on it would stop matching the first time the line wraps differently. */
    a.onfinish = (function (an, el) { return function () { try { an.cancel(); } catch (e) {} mockyInkWipe(el); }; })(a, ls[i]);
    out.push(a);
  }
  return out;
};
var MockyTextExplode = function (props) {
  var Tag = props.as || 'span';
  var text = mockyTextOf(props.children);
  var ref = React.useRef(null), inner = React.useRef(null);
  var onScreen = React.useRef(null), snap = React.useRef(null), seen = React.useRef(false), anims = React.useRef([]), ink = React.useRef(null);
  var delay = Math.min(2, Math.max(0, Number(props.delay) || 0));
  var stagger = Math.min(0.2, Math.max(0.005, Number(props.stagger) || 0.03));
  /* Only letters somebody has seen can burst: before the line was revealed they
     wait at opacity 0, and their ghosts would flash a word that never appeared. */
  if (seen.current && inner.current && onScreen.current !== null && onScreen.current !== text) snap.current = mockyTxtSnap(inner.current);
  mockyLayoutEffect(function () {
    var box = inner.current;
    if (!box) return;
    var first = onScreen.current === null;
    onScreen.current = text;
    var old = snap.current;
    snap.current = null;
    if (old) mockyTxtBurst(box, old, text);
    anims.current.forEach(function (a) { try { a.cancel(); } catch (e) {} });
    /* Before the line has been seen, the letters wait scattered and unseen; after,
       a change plays at once, a beat behind the burst so the burst reads first. */
    anims.current = mockyTxtGather(box, text, { delay: first ? delay : 0.14, stagger: stagger, paused: !seen.current, ink: ink.current });
  }, [text]);
  React.useEffect(function () {
    var off = mockyTextTrigger(ref, props.trigger, function () {
      seen.current = true;
      anims.current.forEach(function (a) { try { a.play(); } catch (e) {} });
    });
    /* Found late (see mockyInkWatch): the letters still on their way get their
       part of the gradient then; one already home is shown by the parent. */
    var unwatch = mockyInkWatch(inner.current, function (src) {
      ink.current = src;
      var box = inner.current;
      if (!box) return;
      var ls = Array.prototype.slice.call(box.querySelectorAll('[data-l]')), live = [];
      ls.forEach(function (el, i) { var a = anims.current[i]; if (a && a.playState !== 'finished' && a.playState !== 'idle') live.push(el); });
      /* At rest, not where a running entrance has carried them. */
      var held = anims.current.map(function (a) { try { var t = a.currentTime; a.cancel(); return t; } catch (e) { return null; } });
      mockyInkPaint(src, live, mockyInkRects(live), true);
      anims.current.forEach(function (a, i) { try { if (held[i] !== null) { a.currentTime = held[i]; if (!seen.current) a.pause(); else a.play(); } } catch (e) {} });
    });
    return function () {
      unwatch();
      off();
      anims.current.forEach(function (a) { try { a.cancel(); } catch (e) {} });
    };
  }, []);
  return mockyTxtSaid(Tag, { ref: ref, id: props.id, className: props.className, style: props.style }, text,
    React.createElement('span', { ref: inner, 'aria-hidden': true, style: { position: 'relative' } }, mockyTxtPieces(text))
  );
};

/* ---- AnimatedOdometer ---- */
/* Not "AnimatedNumber": that is what a model calls its OWN counter, and a screen
   declaring one loaded this pack by the name and died on the duplicate. */
var MOCKY_NUM_TRENDS = ['auto', 'up', 'down'];
var MOCKY_NUM_FORMATS = ['currency', 'percent', 'compact', 'decimal'];
/* Three turns of 0-9 stacked: any roll of up to a full turn, either way, fits
   inside the strip once both ends are moved by whole turns (mockyNumFit). */
var MOCKY_NUM_CELLS = 30;
/* The window is the line and a hair above and below it, the hair faded: with a
   third of an em the neighbouring digits showed at full ink mid-roll, over the
   toggle under a price. The fade reaches just inside the line, where a digit on
   a leading-none line still has room above its top and under its baseline.
   The window exists only while a column MOVES (mockyNumLive). Kept at rest, the
   fade greyed the foot of every digit of a text-8xl price (Tailwind's display
   sizes are leading-none), took the descender of an old-style 9 and cut a
   text-shadow glow into rectangles, while the $ and the /mo beside it stayed
   whole: at rest a column is the plain digit, and nothing clips it. */
var MOCKY_NUM_PAD = '0.12em';
/* And wider than the digit on both sides, given back the same way: mid-roll, a
   text-shadow glow stopped on the column's straight edges, a row of lit
   rectangles beside a $ that glowed freely, and an italic 7 lost its top right.
   Both exist only while the column rolls, like the mask, and the sides only when
   something draws past the glyph (mockyNumWide). The negative margin keeps the
   LINE as wide, not the box: at rest the box stuck out 0.3em past the last glyph,
   and a right-aligned "$129" in text-7xl made a phone page scroll sideways by
   6 px, which the size comparison then reported as an overflow to correct. */
var MOCKY_NUM_SIDE = '0.3em';
var MOCKY_NUM_MASK = 'linear-gradient(to bottom,transparent 0,#000 0.24em,#000 calc(100% - 0.24em),transparent 100%)';
var mockyNumWide = function (cs) { return !!((cs.textShadow && cs.textShadow !== 'none') || (cs.fontStyle && cs.fontStyle !== 'normal')); };
var mockyNumLive = function (col, on) {
  if (!col || !col.firstChild || !col.lastChild) return;
  var s = col.style, side = '0';
  /* The sides only for what draws past the glyph (a glow, a slant): a plain digit
     at the edge of a phone page would otherwise widen it for the length of the roll. */
  if (on) {
    try { if (mockyNumWide(window.getComputedStyle(col))) side = MOCKY_NUM_SIDE; } catch (e) { side = MOCKY_NUM_SIDE; }
  }
  s.padding = on ? MOCKY_NUM_PAD + ' ' + side : '';
  s.margin = on ? '-' + MOCKY_NUM_PAD + ' -' + side : '';
  s.overflow = on ? 'clip' : '';
  s.contain = on ? 'paint' : '';
  try {
    s.setProperty('-webkit-mask-image', on ? MOCKY_NUM_MASK : '');
    s.setProperty('mask-image', on ? MOCKY_NUM_MASK : '');
  } catch (e) {}
  col.firstChild.style.visibility = on ? 'hidden' : '';
  col.lastChild.style.display = on ? 'block' : 'none';
};
var MOCKY_NUM_SR = MOCKY_SR;
/* A model writes the price it knows how to write: \`to\` (CountUp's prop on the
   same card), the number as children, "1 284" or "19,90". Each showed 0, a wrong
   price with no error. A string keeps its last separator as the decimal point
   unless it is a lone comma before exactly three digits (1,284). */
var mockyNumRead = function (p) {
  var v = p.value;
  if (v === undefined || v === null || v === '') v = p.to;
  if (v === undefined || v === null || v === '') v = mockyTextOf(p.children);
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  if (typeof v !== 'string') { var n0 = Number(v); return isFinite(n0) ? n0 : 0; }
  var t = v.replace(/[\\s\\u00a0\\u202f'\\u2019_]/g, '').replace(/[\\u2212\\u2012\\u2013]/g, '-');
  var m = /-?[\\d.,]*\\d/.exec(t);
  if (!m) return 0;
  t = m[0];
  var c = t.lastIndexOf(','), d = t.lastIndexOf('.');
  if (c >= 0 && d >= 0) t = c > d ? t.replace(/\\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (c >= 0) t = t.split(',').length === 2 && t.length - c - 1 !== 3 ? t.replace(',', '.') : t.replace(/,/g, '');
  else if (d >= 0 && t.split('.').length > 2) t = t.replace(/\\./g, '');
  var n = parseFloat(t);
  return isFinite(n) ? n : 0;
};
/* \`format\` is Intl's options; the word a model guesses for it ("currency", with
   currency="EUR" beside) was ignored and printed a bare 42. */
var mockyNumFormat = function (p) {
  var f = p.format, o = {};
  if (f && typeof f === 'object') for (var k in f) o[k] = f[k];
  else if (f === 'compact') o.notation = 'compact';
  else if (MOCKY_NUM_FORMATS.indexOf(f) >= 0) o.style = f;
  if (p.currency && !o.currency) { o.currency = String(p.currency); if (!o.style) o.style = 'currency'; }
  return o;
};
var mockyNumDigitCache = {};
/* The digits as THIS locale writes them: an Arabic or Devanagari price rolls its
   own figures, never Latin ones. */
var mockyNumDigits = function (locale, ns) {
  var key = locale + '|' + ns;
  if (mockyNumDigitCache[key]) return mockyNumDigitCache[key];
  var d = [];
  try {
    var f = new Intl.NumberFormat(locale, { useGrouping: false, numberingSystem: ns });
    for (var i = 0; i < 10; i++) d.push(f.format(i));
  } catch (e) { d = '0123456789'.split(''); }
  mockyNumDigitCache[key] = d;
  return d;
};
var mockyNumLocale = function (asked) {
  if (asked) return String(asked);
  try { var l = document.documentElement.lang; if (l) return l; } catch (e) {}
  return 'en-US';
};
/* Intl's own pieces, each with a KEY that survives a change of value: a digit is
   named by its place (i0 the units, i1 the tens, f0 the tenths), so 99 -> 100
   keeps the units and tens columns and adds a hundreds one on the left, which is
   what a reader's eye follows. Symbols are named by kind and side. */
var mockyNumParts = function (value, locale, format, decimals) {
  var opts = {};
  if (format && typeof format === 'object') for (var k in format) opts[k] = format[k];
  var dec = Number(decimals);
  if (decimals !== undefined && decimals !== null && decimals !== '' && isFinite(dec)) {
    dec = Math.max(0, Math.min(6, Math.round(dec)));
    opts.minimumFractionDigits = dec;
    opts.maximumFractionDigits = dec;
  }
  var nf;
  try { nf = new Intl.NumberFormat(locale, opts); } catch (e) {
    try { nf = new Intl.NumberFormat('en-US', opts); } catch (e2) { nf = new Intl.NumberFormat('en-US'); }
  }
  var ro = nf.resolvedOptions();
  var digits = mockyNumDigits(ro.locale, ro.numberingSystem);
  var parts = nf.formatToParts ? nf.formatToParts(value) : [{ type: 'literal', value: nf.format(value) }];
  var ints = 0;
  parts.forEach(function (p) { if (p.type === 'integer') ints += Array.from(p.value).length; });
  var place = ints, frac = 0, before = true, seen = {}, out = [];
  parts.forEach(function (p) {
    if (p.type === 'integer' || p.type === 'fraction') {
      before = false;
      Array.from(p.value).forEach(function (ch) {
        var key = p.type === 'integer' ? 'i' + (--place) : 'f' + (frac++);
        var d = digits.indexOf(ch);
        out.push(d >= 0 ? { k: key, d: d, t: ch } : { k: key, t: ch });
      });
      return;
    }
    var key = p.type === 'group' ? 'g' + place : p.type === 'decimal' ? 'd' : p.type + (before ? '<' : '>');
    seen[key] = (seen[key] || 0) + 1;
    if (seen[key] > 1) key += seen[key];
    out.push({ k: key, t: p.value });
  });
  return { parts: out, text: nf.format(value), digits: digits };
};
/* The strip position that shows \`digit\`, reached from \`pos\` going the way the
   number went: up rolls 9 -> 0 -> 1 like a counter, down the other way. */
var mockyNumTarget = function (pos, digit, dir) {
  var t;
  if (dir < 0) { t = Math.floor(pos + 0.001); while (((t % 10) + 10) % 10 !== digit) t--; }
  else { t = Math.ceil(pos - 0.001); while (((t % 10) + 10) % 10 !== digit) t++; }
  return t;
};
var mockyNumFit = function (c) {
  var shift = 10 * Math.round(((c.pos + c.target) / 2 - 15) / 10);
  c.pos -= shift;
  c.target -= shift;
};
/* A spring, integrated in 4 ms steps so a late frame cannot make it explode. A
   change in the middle of a roll keeps the column's speed and only moves its
   goal, which is what makes a quickly repeated toggle look continuous. */
var MOCKY_NUM_K = 180, MOCKY_NUM_Z = 0.72;
var mockyNumSpring = function (c, dt) {
  var n = Math.max(1, Math.ceil(dt / 4)), h = dt / n / 1000, damp = 2 * Math.sqrt(MOCKY_NUM_K) * MOCKY_NUM_Z;
  for (var i = 0; i < n; i++) {
    c.vel += (-MOCKY_NUM_K * (c.pos - c.target) - damp * c.vel) * h;
    c.pos += c.vel * h;
  }
  if (Math.abs(c.pos - c.target) < 0.002 && Math.abs(c.vel) < 0.02) { c.pos = c.target; c.vel = 0; return false; }
  return true;
};
var mockyNumY = function (pos) { return '0 ' + (-pos * 100 / MOCKY_NUM_CELLS).toFixed(4) + '%'; };
var mockyNumRun = function (map, rafRef) {
  if (rafRef.current) return;
  var lastT = 0;
  var tick = function (now) {
    var dt = lastT ? Math.min(48, now - lastT) : 16, any = false;
    lastT = now;
    for (var k in map) {
      var c = map[k];
      if (!c.moving) continue;
      c.moving = mockyNumSpring(c, dt);
      /* At rest, the same cell React renders: the strip and the markup agree. */
      if (!c.moving) { c.pos = c.target = 10 + c.d; }
      if (c.el) c.el.style.translate = mockyNumY(c.pos);
      if (!c.moving) mockyNumLive(c.col, false);
      if (c.moving) any = true;
    }
    rafRef.current = any ? window.requestAnimationFrame(tick) : 0;
  };
  rafRef.current = window.requestAnimationFrame(tick);
};
/* Gradient text: every piece carries its part of the gradient (see mockyInkOf).
   A digit strip is placed by its CELL at rest, not by its box, which is thirty
   digits tall and moving; between two digits the colour is the next line's,
   which on a left-to-right gradient is the same colour. */
/* A column's geometry whether it is rolling or not: the digit's own line (x, y,
   which neither state moves) and the window the strip rolls in (left, top, and
   the height of one cell). At rest the column carries no padding, so the window
   is worked out from the font size; read off the box, it was the bare digit, and
   a gradient's strip was laid a quarter of an em off every cell. */
var mockyNumBox = function (el) {
  var r = el.getBoundingClientRect(), fs = 16, pl = 0, pt = 0, pb = 0, wide = true;
  try {
    var cs = window.getComputedStyle(el);
    fs = parseFloat(cs.fontSize) || 16;
    pl = parseFloat(cs.paddingLeft) || 0; pt = parseFloat(cs.paddingTop) || 0; pb = parseFloat(cs.paddingBottom) || 0;
    wide = mockyNumWide(cs);
  } catch (e) {}
  var pad = parseFloat(MOCKY_NUM_PAD) * fs, side = wide ? parseFloat(MOCKY_NUM_SIDE) * fs : 0;
  var x = r.left + pl, y = r.top + pt, line = (el.offsetHeight || r.height) - pt - pb;
  return { x: x, y: y, left: x - side, top: y - pad, cell: line + 2 * pad };
};
var mockyNumInk = function (src, row) {
  var els = [], at = [];
  for (var i = 0; i < row.children.length; i++) {
    var el = row.children[i], strip = el.lastChild;
    if (el.hasAttribute('data-d') && strip) {
      /* The strip is not measured, since at rest it is not displayed. The digit in
         the flow is what shows then. */
      var b = mockyNumBox(el);
      els.push(strip);
      at.push({ left: b.left, top: b.top, dy: (10 + Number(el.getAttribute('data-d'))) * b.cell });
      els.push(el.firstChild);
      at.push(el.firstChild.getBoundingClientRect());
    } else {
      els.push(el);
      at.push(el.getBoundingClientRect());
    }
  }
  mockyInkPaint(src, els, at, true);
};
var mockyNumSnap = function (vis) {
  var out = {};
  for (var i = 0; i < vis.children.length; i++) {
    var el = vis.children[i], r = el.getBoundingClientRect();
    /* A part caught halfway through fading in leaves from where it was, not from full ink. */
    var op = 1;
    try { op = Number(window.getComputedStyle(el).opacity); } catch (e) {}
    out[el.getAttribute('data-k')] = { x: r.left, y: r.top, rx: el.hasAttribute('data-d') ? mockyNumBox(el).x : r.left, op: isFinite(op) ? op : 1, t: el.getAttribute('data-t'), digit: el.hasAttribute('data-d'), el: el.cloneNode(true) };
  }
  return out;
};
/* prefix="$" beside format="currency" is CountUp's habit on a card that also
   offers Intl, and it printed "$$19". An affix that only repeats the symbol Intl
   already wrote (or its code, or the % of a percent) is the same word twice.
   Equality was not enough: a dollar is written "US$" in en-CA, "$US" in fr-FR and
   "USD" in en-AU, and each kept the "$" in front of it ("$US$19.00"). So an affix
   is also the symbol when Intl's symbol contains it, when the two differ only by
   the country letters, or when it is the currency's own narrow symbol. Only a
   short affix with no figure can be a symbol: "/mo" or "USD/mo" stay. */
var mockyNumAffix = function (raw, parts, code) {
  var s = raw === undefined || raw === null ? '' : String(raw), bare = s.replace(/\\s+/g, '');
  if (!bare) return s;
  var up = bare.toUpperCase(), cur = code ? String(code).toUpperCase() : '';
  if (cur && up === cur) return '';
  var syms = [];
  for (var i = 0; i < parts.length; i++) {
    var pt = parts[i];
    if (/^percentSign/.test(pt.k)) { if (pt.t.replace(/\\s+/g, '') === bare) return ''; }
    else if (/^currency/.test(pt.k)) syms.push(pt.t.replace(/\\s+/g, ''));
  }
  if (cur) {
    try {
      new Intl.NumberFormat('en', { style: 'currency', currency: cur, currencyDisplay: 'narrowSymbol' }).formatToParts(1)
        .forEach(function (q) { if (q.type === 'currency') syms.push(q.value); });
    } catch (e) {}
  }
  if (!syms.length || bare.length > 4 || /\\d/.test(bare)) return s;
  var mark = bare.replace(/[A-Za-z]/g, ''), letters = up.replace(/[^A-Z]/g, '');
  for (var j = 0; j < syms.length; j++) {
    var sym = syms[j];
    if (!sym) continue;
    if (sym.toUpperCase() === up || (mark && sym.indexOf(bare) >= 0)) return '';
    if (mark && sym.replace(/[A-Za-z]/g, '') === mark) {
      /* The letters beside the symbol are its COUNTRY only when they belong to the
         currency (US in USD, CA in CAD): "US$" is the dollar written twice. Any
         other word is the person's: " € HT" is a price "hors taxes", and dropping
         it whole printed "19,00 €" with the tax mention gone. Then only the
         repeated symbol goes and the word stays. */
      if (!letters || cur.indexOf(letters) >= 0 || sym.toUpperCase().indexOf(letters) >= 0) return '';
      return s.indexOf(mark) >= 0 ? s.replace(mark, '').replace(/\\s{2,}/g, ' ') : s;
    }
  }
  return s;
};
var AnimatedOdometer = function (props) {
  var p = props || {};
  var value = mockyNumRead(p);
  var opts = mockyNumFormat(p);
  var fmt = mockyNumParts(value, mockyNumLocale(p.locale), opts, p.decimals);
  var prefix = mockyNumAffix(p.prefix, fmt.parts, opts.currency);
  var suffix = mockyNumAffix(p.suffix, fmt.parts, opts.currency);
  var label = prefix + fmt.text + suffix;
  var may = React.useRef(null);
  if (may.current === null) may.current = mockyFxMay();
  var box = React.useRef(null), vis = React.useRef(null), cols = React.useRef({}), raf = React.useRef(0);
  var last = React.useRef(null), snap = React.useRef(null), moves = React.useRef([]), ink = React.useRef(null);
  if (may.current && vis.current && last.current && last.current.label !== label) snap.current = mockyNumSnap(vis.current);
  mockyLayoutEffect(function () {
    var prev = last.current;
    last.current = { label: label, value: value };
    var node = box.current, row = vis.current;
    if (!may.current || !node || !row) return;
    var dir = p.trend === 'up' ? 1 : p.trend === 'down' ? -1 : prev && value < prev.value ? -1 : 1;
    var old = snap.current;
    snap.current = null;
    /* The last change's slides are dropped BEFORE measuring, or the new layout
       would be read with them still applied. Where they had got to is in \`old\`. */
    moves.current.forEach(function (a) { try { a.cancel(); } catch (e) {} });
    moves.current = [];
    if (ink.current) mockyNumInk(ink.current, row);
    var map = cols.current, here = {}, host = node.getBoundingClientRect();
    for (var i = 0; i < row.children.length; i++) {
      var el = row.children[i], k = el.getAttribute('data-k'), t = el.getAttribute('data-t');
      var dAttr = el.getAttribute('data-d'), was = old && old[k];
      here[k] = t;
      if (dAttr !== null) {
        var d = Number(dAttr), c = map[k];
        if (!c) {
          /* A new column rolls in from three digits away, the way the number went. */
          c = map[k] = { pos: 10 + d - (prev ? dir * 3 : 0), vel: 0, target: 10 + d, d: d };
        }
        c.el = el.lastChild;
        c.col = el;
        c.d = d;
        c.target = mockyNumTarget(c.pos, d, dir);
        mockyNumFit(c);
        c.moving = c.pos !== c.target || c.vel !== 0;
        c.el.style.translate = mockyNumY(c.pos);
        mockyNumLive(el, c.moving);
      }
      if (!prev || !old) continue;
      if (was && (was.digit ? dAttr !== null : was.t === t)) {
        /* Compared on the digit's own line: a column caught rolling carries its window
           and one at rest does not, and their boxes are 0.3em apart for nothing. */
        var dx = was.rx - (dAttr !== null ? mockyNumBox(el).x : el.getBoundingClientRect().left);
        if (Math.abs(dx) > 0.5) moves.current.push(el.animate([{ translate: dx.toFixed(1) + 'px 0' }, { translate: '0 0' }], { duration: 650, easing: mockyEase.soft }));
      } else {
        moves.current.push(el.animate([{ opacity: 0, translate: dAttr !== null ? '0 0' : '0 ' + (dir * 0.2) + 'em' }, { opacity: 1, translate: '0 0' }], { duration: 420, easing: mockyEase.soft }));
      }
    }
    for (var key in map) if (!(key in here)) delete map[key];
    /* What left is drawn once more where it was, and fades out the way the
       number went, so a "/mo" that becomes "/yr" crosses over rather than blinks. */
    if (old) for (var ok in old) {
      var o = old[ok];
      if (ok in here && (o.digit ? true : here[ok] === o.t)) continue;
      var g = o.el;
      g.setAttribute('aria-hidden', 'true');
      g.style.position = 'absolute';
      g.style.margin = '0';
      g.style.pointerEvents = 'none';
      g.style.left = (o.x - host.left - node.clientLeft).toFixed(1) + 'px';
      g.style.top = (o.y - host.top - node.clientTop).toFixed(1) + 'px';
      node.appendChild(g);
      var ga = g.animate([{ opacity: o.op, translate: '0 0' }, { opacity: 0, translate: '0 ' + (-dir * 0.2) + 'em' }], { duration: 300, easing: mockyEase.soft, fill: 'forwards' });
      ga.onfinish = (function (gh) { return function () { if (gh.parentNode) gh.parentNode.removeChild(gh); }; })(g);
    }
    mockyNumRun(map, raf);
  }, [label]);
  React.useEffect(function () {
    var ro = null;
    var unwatch = may.current ? mockyInkWatch(box.current, function (src) {
      ink.current = src;
      var paint = function () { if (vis.current) mockyNumInk(src, vis.current); };
      paint();
      /* A gradient laid on in pixels is wrong the moment its parent changes size. */
      if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(paint); ro.observe(src); }
    }) : function () {};
    return function () { unwatch(); if (ro) ro.disconnect(); if (raf.current) window.cancelAnimationFrame(raf.current); raf.current = 0; };
  }, []);
  /* Tabular figures in both renders: a 1 as wide as an 8 is what keeps a rolling
     price, and the words after it, from twitching. */
  var outer = Object.assign({ position: 'relative', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }, p.style);
  if (!may.current) return React.createElement('span', { id: p.id, className: p.className, style: outer }, label);
  var pieces = [];
  if (prefix) pieces.push({ k: 'pre', t: prefix });
  pieces = pieces.concat(fmt.parts);
  if (suffix) pieces.push({ k: 'suf', t: suffix });
  return React.createElement('span', { ref: box, id: p.id, className: p.className, style: outer },
    React.createElement('span', { style: MOCKY_NUM_SR }, label),
    /* Not selectable: a price copied off the page came back as thirty digits per
       column. The copy takes the label beside it instead. */
    React.createElement('span', { ref: vis, 'aria-hidden': true, style: { userSelect: 'none', WebkitUserSelect: 'none' } }, pieces.map(function (pc) {
      if (pc.d === undefined) return React.createElement('span', { key: pc.k, 'data-k': pc.k, 'data-t': pc.t, style: { display: 'inline-block', whiteSpace: 'pre' } }, pc.t);
      var cells = [];
      for (var c = 0; c < MOCKY_NUM_CELLS; c++) cells.push(React.createElement('span', { key: c, style: { display: 'block', padding: MOCKY_NUM_PAD + ' 0' } }, fmt.digits[c % 10]));
      /* At rest (this markup) the column is exactly the digit in the flow, and the
         strip is not drawn. While it rolls (mockyNumLive) the column grows a window
         of a fade above and below and a margin either side, given back by a
         negative margin so the line keeps its height and width; the digit then only
         sets the width and the baseline, and the strip rolls over it, clipped and
         faded by the mask.
         A mask only hides: the twenty digits hanging under the line were still
         scrollable overflow, and a short page grew a blank band (the canvas sizes a
         screen by its scrollHeight) while an overflow-auto card scrolled nine times
         its height. \`clip\` cuts them where the mask already did, makes no scroll
         container and, unlike \`hidden\`, keeps the inline-block on the digit's
         baseline; paint containment is the same cut for a browser without \`clip\`.
         At rest the strip is \`display: none\`, which is no overflow at all. */
      return React.createElement('span', {
        key: pc.k, 'data-k': pc.k, 'data-t': pc.t, 'data-d': pc.d,
        style: { display: 'inline-block', position: 'relative' }
      },
        React.createElement('span', null, pc.t),
        React.createElement('span', { style: { display: 'none', position: 'absolute', left: 0, top: 0, width: '100%', textAlign: 'center', translate: mockyNumY(10 + pc.d) } }, cells)
      );
    }))
  );
};

var MOCKY_TEXT_DYNAMIC = { scramble: MockyTextScramble, typewriter: MockyTextTypewriter, 'scroll-fill': MockyTextScrollFill, explode: MockyTextExplode, type: MockyTextType };
var AnimatedText = function (props) {
  var Dyn = props && MOCKY_TEXT_DYNAMIC[props.preset];
  var text = props ? mockyTextOf(props.children) : null;
  var go = React.useRef(null);
  if (go.current === null) go.current = !!Dyn && text !== null && mockyFxMay();
  /* Children that STOP being plain text (a <b> added later) cannot be typed or
     scattered; the plain path renders them as they are rather than throwing. */
  return React.createElement(go.current && text !== null ? Dyn : MockyAnimatedTextPlain, props);
};
`
