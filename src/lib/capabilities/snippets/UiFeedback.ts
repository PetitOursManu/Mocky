import type { CapabilityComponent } from '../types'

/**
 * ui-feedback: the small things a page does back to a click — a button that
 * reports what happened to it, a press you have to hold, a label that rolls, a
 * product that flies into the basket, a menu that opens out of a button, a
 * shower of confetti, and the eight ways of saying "wait".
 *
 * WHY A PACK AND NOT A PROMPT
 *
 * Every one of these is writable by hand, and each is written wrong in the same
 * way each time: a button whose width jumps when its label changes, a "hold"
 * that fires on a quick click or keeps filling after the pointer left the
 * window, a menu you cannot leave with Escape, a clipboard call the sandbox
 * refuses and the screen never says so. The arithmetic and the failure paths
 * live here once; the model only picks a name and writes the words.
 *
 * NO MOTION LIBRARY, ON PURPOSE
 *
 * Nothing here needs `window.Motion`, so the pack declares no `requires`: it
 * works in the capture shell that never loads it, and one moving part fewer is
 * one failure fewer. Everything is CSS (transitions, keyframes), a small rAF
 * loop that only runs while something moves, or one canvas for the confetti.
 * Only `transform` and `opacity` move — except the width of AnimatedStatusButton,
 * which IS the feature (the pill growing around its next label) on one element.
 *
 * THE STILL CONTRACT
 *
 * "Sans animation", `prefers-reduced-motion`, a hidden document and a capture
 * frame (`__mockyStill`) all take ONE decision, at mount, frozen in a ref (the
 * hooks trap of Animate.ts: every hook runs on every render, unconditionally).
 * What it changes is the MOVEMENT, never the behaviour: a button still copies,
 * a hold still has to be held (the press IS the safeguard, so it is not skipped
 * for the people who asked for less motion), a menu still opens — instantly.
 * What it never leaves is a hole: every resting state is complete and readable
 * (a loader is a static glyph, a hold button shows its label, a closed menu
 * shows its button), and a burst of confetti draws nothing at all.
 *
 * STYLE HOOKS
 *
 * The stylesheet is injected once per document and every default sits at class
 * specificity (never an element or an id), so a Tailwind utility on the same
 * element wins — and pseudo-classes go through `:where()` so a hover style does
 * not outrank the page's own `bg-*`. Defaults are neutral (translucent grey,
 * currentColor): no brand colour, and legible on a dark page and a light one.
 * A state is on `data-state` for `data-[state=success]:…` variants.
 *
 * Nothing in the CSS uses color-mix() or oklch(): html2canvas throws on a
 * computed colour it cannot parse, and that is the engine of every thumbnail.
 */

export const UI_FEEDBACK_EXPORTS = [
  'AnimatedStatusButton',
  'AnimatedHoldButton',
  'AnimatedRollingLabel',
  'AnimatedCartButton',
  'AnimatedFab',
  'AnimatedRadialMenu',
  'AnimatedConfetti',
  'animatedConfetti',
  'AnimatedLoader',
] as const

/** The states of AnimatedStatusButton, in the order the reel stacks them — the snippet's `mockyUfButtonStates`. */
export const BUTTON_STATES = ['idle', 'loading', 'success', 'error'] as const
/** The eight loaders — the snippet's `mockyUfLoaderVariants`, restated for the card and the tests. */
export const LOADER_VARIANTS = ['spinner', 'dots', 'jump', 'bar', 'ripple', 'line', 'fill-text', 'path'] as const
/** The directions a radial menu opens towards — the snippet's `mockyUfRadialArcs`. */
export const RADIAL_DIRECTIONS = ['up', 'down', 'left', 'right', 'up-left', 'up-right', 'down-left', 'down-right', 'around'] as const
/** The three ways a column of actions can open and sit — the snippet's `mockyUfFabDirections` / `mockyUfFabAligns`. */
export const FAB_DIRECTIONS = ['up', 'down'] as const
export const FAB_ALIGNS = ['end', 'start'] as const
/** Confetti: where it comes from and what it is made of. */
export const CONFETTI_STYLES = ['burst', 'cannons', 'rain'] as const
export const CONFETTI_SHAPES = ['mixed', 'square', 'circle', 'ribbon'] as const
/** The ways a rolling label is cut and where its hover is listened to. */
export const ROLLING_BY = ['letter', 'word'] as const
export const ROLLING_SCOPES = ['parent', 'self'] as const

export const UiFeedbackSource = `var mockyUfH = React.createElement;
var mockyUfNum = function (v, lo, hi, d) {
  var n = typeof v === 'number' ? v : parseFloat(v);
  return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d;
};
var mockyUfPick = function (list, v, d) { return list.indexOf(v) >= 0 ? v : d; };
var mockyUfCx = function () {
  var out = [];
  for (var i = 0; i < arguments.length; i++) if (arguments[i]) out.push(arguments[i]);
  return out.join(' ');
};
var mockyUfRest = function (props, own) {
  var out = {};
  for (var k in props) if (Object.prototype.hasOwnProperty.call(props, k) && own.indexOf(k) < 0) out[k] = props[k];
  return out;
};
/* An icon is an ELEMENT, but a model writes icon: Icon.Edit (the component) as
   often as icon: <Icon.Edit />, and React renders a bare function as nothing. */
var mockyUfNode = function (v) {
  if (v === undefined || v === null || v === false) return null;
  if (typeof v === 'function') return mockyUfH(v, null);
  if (typeof v === 'object' && !React.isValidElement(v) && !Array.isArray(v) && v.$$typeof) return mockyUfH(v, null);
  return v;
};
var mockyUfSeq = 0;
var mockyUfUnset = {};
var mockyUfButtonStates = ['idle', 'loading', 'success', 'error'];
var mockyUfLoaderVariants = ['spinner', 'dots', 'jump', 'bar', 'ripple', 'line', 'fill-text', 'path'];
var mockyUfFabDirections = ['up', 'down'];
var mockyUfFabAligns = ['end', 'start'];
var mockyUfConfettiStyles = ['burst', 'cannons', 'rain'];
var mockyUfConfettiShapes = ['mixed', 'square', 'circle', 'ribbon'];
var mockyUfRollingBy = ['letter', 'word'];
var mockyUfRollingScopes = ['parent', 'self'];
/* 0 degrees is to the right and 90 is up; an arc runs from its first angle to its second. */
var mockyUfRadialArcs = {
  'up': [150, 30], 'down': [210, 330], 'left': [120, 240], 'right': [-60, 60],
  'up-left': [180, 90], 'up-right': [90, 0], 'down-left': [180, 270], 'down-right': [0, -90],
  'around': [90, -270]
};
var mockyUfConfettiColors = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff924c'];

/* One decision, at mount, for every way a screen stops moving. An error means
   no window at all (a server render), and that is a still frame too. */
var mockyUfStill = function () {
  try {
    if (window.__mockyAnimations === false || window.__mockyStill || document.hidden) return true;
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (_) { return true; }
};
var mockyUfUseStill = function () {
  var r = React.useRef(null);
  if (r.current === null) r.current = mockyUfStill();
  return r.current;
};
/* A layout effect where there is a layout to read before the first paint, and
   a plain effect where there is not (a server render warns on the first). */
var mockyUfIso = (typeof window !== 'undefined' && window.document) ? React.useLayoutEffect : React.useEffect;

/* "None of these classes on the element" as ONE :not(), so the guard weighs a
   single class however long the list is. The responsive prefixes are in it
   because "sm:px-8" alone used to lose to the default: our padding is set at the
   page's own weight and comes later in the cascade. */
var mockyUfPrefixes = ['', 'sm:', 'md:', 'lg:', 'xl:', '2xl:'];
var mockyUfNot = function (names) {
  var out = [];
  names.forEach(function (n) { mockyUfPrefixes.forEach(function (p) { out.push('[class*=" ' + p + n + '"]'); }); });
  return ':not(' + out.join(',') + ')';
};
/* A text COLOUR is not "any class that starts text-": text-sm and text-center are not colours, and a guard on the bare prefix would have left a dark-on-dark button the moment a page sized its label. So the colour default yields only to a name that is one, and only unprefixed ones, since a hover: colour never replaces the resting one. */
/* The hash of a hex value goes in as a CSS escape (backslash, 23, a space), built from a character code: a literal one would read as an id to the stylesheet test, and a backslash in this template would be eaten. */
var mockyUfTextColors = ['text-white', 'text-black', 'text-transparent', 'text-current', 'text-inherit', 'text-[' + String.fromCharCode(92) + '23 ', 'text-[rgb', 'text-[hsl', 'text-[var', 'text-[color'];
['slate', 'gray', 'zinc', 'neutral', 'stone', 'red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose'].forEach(function (c) { mockyUfTextColors.push('text-' + c + '-'); });
var mockyUfNotColor = ':not(' + mockyUfTextColors.map(function (n) { return '[class*=" ' + n + '"]'; }).join(',') + ')';
var mockyUfWeights = ['font-thin', 'font-extralight', 'font-light', 'font-normal', 'font-medium', 'font-semibold', 'font-bold', 'font-extrabold', 'font-black'];
var mockyUfPlaced = ':not([class*=" fixed"]):not([class*=" absolute"]):not([class*=" sticky"])';

var mockyUfCss = [
  /* buttons */
  /* The look is a DEFAULT: each property is only set while the page has not set
     it with a class of its own. A page's utilities and these rules have the same
     weight, and the page's stylesheet is written first, so letting both apply
     meant "bg-lime-300" never won. The class attribute always starts with ours,
     so " bg-" (with its space) is exactly "a class of the page's that starts bg-". */
  /* clip, not hidden (hidden stays as the fallback): the reel needs its box clipped, but overflow:hidden makes the button a scroll container, and a flex item that is one has a minimum width of 0 — squeezed in a phone's row, the pill shrank under its label and cut it at both ends ("aintenir pour supprimer le compt"). With clip it keeps a plain button's minimum, its longest word, and the label wraps (.mockyuf-bs). html2canvas clips on clip as on hidden. */
  '.mockyuf-btn{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;overflow:hidden;overflow:clip;cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;text-decoration:none}',
  '.mockyuf-btn' + mockyUfPlaced + '{position:relative}',
  '.mockyuf-btn' + mockyUfNot(['bg-']) + '{background:rgba(127,127,127,.15)}',
  '.mockyuf-btn' + mockyUfNot(['border']) + '{border:1px solid rgba(127,127,127,.38)}',
  '.mockyuf-btn' + mockyUfNot(['rounded']) + '{border-radius:9999px}',
  '.mockyuf-btn' + mockyUfNot(['px-', 'p-', 'pl-', 'pr-', 'ps-', 'pe-']) + '{padding-left:1.15em;padding-right:1.15em}',
  '.mockyuf-btn' + mockyUfNot(['py-', 'p-', 'pt-', 'pb-', 'h-']) + '{padding-top:.62em;padding-bottom:.62em}',
  /* Only a WEIGHT turns the default off: font-sans is a family, and used to cancel it. */
  '.mockyuf-btn' + mockyUfNot(mockyUfWeights) + '{font-weight:500}',
  '.mockyuf-btn' + mockyUfNot(['leading-']) + '{line-height:1.2}',
  /* The transition is a default too: written inline it replaced the page's own
     transition-* and duration-* classes. The width is animated by the Web
     Animations API instead (see AnimatedStatusButton), which touches no property. */
  '.mockyuf-btn[data-run]' + mockyUfNot(['transition']) + '{transition:transform .18s ease,background-color .2s,color .2s,border-color .2s,box-shadow .2s,filter .2s}',
  '.mockyuf-btn:where(:hover){filter:brightness(1.1)}',
  '.mockyuf-btn:where(:focus-visible){outline:2px solid currentColor;outline-offset:3px}',
  '.mockyuf-btn:where([aria-busy=true]){cursor:progress}',
  '.mockyuf-btn:where(:disabled){cursor:not-allowed;opacity:.55}',
  '[data-run].mockyuf-btn:where(:active:not(:disabled)){transform:scale(.965)}',
  '.mockyuf-bg{display:grid;justify-content:center;justify-items:center}',
  /* Only the label SHOWN sizes the pill, and only it wraps, like a plain button's, when the row is too narrow (the pill's width is measured on one line, mockyUfUseFit, so at rest it never does). The others take no width — a zero-wide flex box centred in the cell, its nowrap text overflowing both sides equally, so they look exactly where they were — and stay on one line: wrapping inside the shown label's width, a hidden "Copy failed" made a "Copied" pill two lines tall. */
  '.mockyuf-bs{grid-area:1/1;display:inline-flex;align-items:center;justify-content:center;gap:.5em;text-align:center;white-space:nowrap;visibility:hidden;opacity:0}',
  '.mockyuf-bs:not([data-pos=on]){width:0}',
  '.mockyuf-btn:not([data-sizing]) .mockyuf-bs[data-pos=on]{white-space:normal}',
  '.mockyuf-btn[data-sizing]' + mockyUfNot(['min-w-']) + '{min-width:0}',
  '.mockyuf-bs[data-pos=on]{visibility:visible;opacity:1}',
  '[data-run] .mockyuf-bs{transition:opacity .2s ease,transform .4s cubic-bezier(.22,1,.36,1),visibility 0s linear .4s}',
  '[data-run] .mockyuf-bs[data-pos=on]{transition:opacity .26s ease .06s,transform .4s cubic-bezier(.22,1,.36,1) .04s,visibility 0s}',
  '[data-run] .mockyuf-bs[data-pos=up]{transform:translateY(-130%) scale(.8)}',
  '[data-run] .mockyuf-bs[data-pos=down]{transform:translateY(130%) scale(.8)}',
  '.mockyuf-ic{flex:none;width:1.15em;height:1.15em;overflow:visible}',
  '.mockyuf-draw{stroke-dasharray:1;stroke-dashoffset:0}',
  '[data-run] [data-pos=on] .mockyuf-draw{animation:mockyuf-draw .46s cubic-bezier(.65,0,.35,1) .14s backwards}',
  '[data-run] [data-pos=on] .mockyuf-ic-spinner{animation:mockyuf-rot .75s linear infinite}',
  '.mockyuf-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}',
  /* hold */
  '.mockyuf-hold{touch-action:none;-webkit-touch-callout:none}',
  '.mockyuf-hf{position:absolute;left:0;top:0;right:0;bottom:0;opacity:.22;transform-origin:left center;transform:scaleX(0);pointer-events:none}',
  '.mockyuf-hf' + mockyUfNot(['bg-']) + '{background:currentColor}',
  '.mockyuf-hf[data-custom]{opacity:1}',
  '.mockyuf-hold .mockyuf-bg{position:relative}',
  '[data-run].mockyuf-hold[data-held]{transform:scale(.965)}',
  /* rolling label */
  /* text-decoration does not cross an inline-block, so each piece inherits it by hand:
     an underlined link lost its underline under the rolling part. */
  '.mockyuf-roll,.mockyuf-rv,.mockyuf-rw,.mockyuf-rl,.mockyuf-r1,.mockyuf-r2{text-decoration:inherit}',
  '.mockyuf-rw{display:inline-block;white-space:nowrap;vertical-align:top}',
  /* Each letter is its own clip box, and a glyph overflows its line box: display
     type lost its descenders and leading-none cut the tops. The box gets .15em of
     room above and below (the first try took .3em, and the leaving letters then rose visibly above the cap height before they were cut), handed back by the negative margin, so the layout is
     the plain text's. */
  '.mockyuf-rl{position:relative;display:inline-block;overflow:hidden;vertical-align:top;padding:.15em .05em;margin:-.15em -.05em}',
  '.mockyuf-r1{display:block;transform:translateY(0)}',
  /* The copy waits .2em BELOW the clip box, past any ascender, or its tops show as dots under the word. */
  '.mockyuf-r2{display:block;position:absolute;left:.05em;top:calc(100% + .2em);transform:translateY(0)}',
  /* The original leaves by the clip box's whole height; the copy arrives on the line the original left. */
  '.mockyuf-roll[data-on] .mockyuf-r1{transform:translateY(calc(-100% - .35em))}',
  '.mockyuf-roll[data-on] .mockyuf-r2{transform:translateY(calc(-100% - .35em))}',
  '.mockyuf-roll .mockyuf-r1,.mockyuf-roll .mockyuf-r2{transition:transform var(--mockyuf-d,520ms) cubic-bezier(.62,.02,.18,1) calc(var(--i,0) * var(--mockyuf-s,22ms))}',
  /* menus */
  /* placed by the page (fixed, absolute, sticky) or, failing that, a box of its own */
  '.mockyuf-fab,.mockyuf-rad{display:inline-block}',
  '.mockyuf-fab' + mockyUfPlaced + ',.mockyuf-rad' + mockyUfPlaced + '{position:relative}',
  /* A closed menu has to be above the page too: a later section with z-10 painted over it until it opened. */
  '.mockyuf-fab' + mockyUfNot(['z-']) + ',.mockyuf-rad' + mockyUfNot(['z-']) + '{z-index:30}',
  /* The round buttons are centred on the main one, as in a speed dial (a round item is 2.75rem: half of it is 1.375rem). */
  /* The list keeps its layout size while closed (its items are only hidden), so it takes no pointer events itself: a closed FAB in a phone's corner left a 185x153 box over the card's buttons that swallowed every tap. The items take them back when open. */
  '.mockyuf-fab-list{position:absolute;right:calc(50% - 1.375rem);bottom:calc(100% + .8rem);display:flex;flex-direction:column-reverse;align-items:flex-end;gap:.65rem;pointer-events:none}',
  '.mockyuf-fab[data-dir=down] .mockyuf-fab-list{bottom:auto;top:calc(100% + .8rem);flex-direction:column}',
  '.mockyuf-fab[data-align=start] .mockyuf-fab-list{right:auto;left:calc(50% - 1.375rem);align-items:flex-start}',
  '.mockyuf-fi{display:inline-flex;align-items:center;gap:.65rem;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer;white-space:nowrap;text-decoration:none;visibility:hidden;opacity:0;pointer-events:none}',
  '.mockyuf-fab[data-align=start] .mockyuf-fi{flex-direction:row-reverse}',
  '.mockyuf-fab[data-open] .mockyuf-fi{visibility:visible;opacity:1;pointer-events:auto}',
  '.mockyuf-fl{padding:.38em .85em;font-size:.875em;font-weight:500}',
  /* A floating menu sits OVER the page, so its defaults are opaque (a translucent grey let the text underneath through the labels): white surfaces with dark ink, a dark main button with a light hairline so it holds on a dark page too, and a shadow to lift them. */
  '.mockyuf-fl' + mockyUfNot(['bg-']) + '{background:#fff}',
  '.mockyuf-fl' + mockyUfNot(['bg-']) + mockyUfNotColor + '{color:#18181b}',
  '.mockyuf-fl' + mockyUfNot(['border']) + '{border:1px solid rgba(0,0,0,.1)}',
  '.mockyuf-fl' + mockyUfNot(['rounded']) + '{border-radius:9999px}',
  '.mockyuf-fl' + mockyUfNot(['shadow']) + '{box-shadow:0 4px 14px rgba(0,0,0,.16)}',
  '.mockyuf-fo,.mockyuf-fb,.mockyuf-ri{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}',
  '.mockyuf-fo' + mockyUfNot(['bg-']) + ',.mockyuf-ri' + mockyUfNot(['bg-']) + '{background:#fff}',
  '.mockyuf-fo' + mockyUfNot(['bg-']) + mockyUfNotColor + ',.mockyuf-ri' + mockyUfNot(['bg-']) + mockyUfNotColor + '{color:#18181b}',
  /* Positioned on purpose: html2canvas paints an SVG icon inside a non-positioned inline-flex button as nothing (the capture of a FAB was a blank disc, the radial menu's identical button, which was positioned, was fine). */
  '.mockyuf-fb{position:relative}',
  '.mockyuf-fb' + mockyUfNot(['bg-']) + '{background:#18181b}',
  '.mockyuf-fb' + mockyUfNot(['bg-']) + mockyUfNotColor + '{color:#fff}',
  '.mockyuf-fo' + mockyUfNot(['border']) + ',.mockyuf-ri' + mockyUfNot(['border']) + '{border:1px solid rgba(0,0,0,.1)}',
  '.mockyuf-fb' + mockyUfNot(['border']) + '{border:1px solid rgba(255,255,255,.28)}',
  '.mockyuf-fo' + mockyUfNot(['rounded']) + ',.mockyuf-fb' + mockyUfNot(['rounded']) + ',.mockyuf-ri' + mockyUfNot(['rounded']) + '{border-radius:9999px}',
  '.mockyuf-fo' + mockyUfNot(['shadow']) + ',.mockyuf-fb' + mockyUfNot(['shadow']) + ',.mockyuf-ri' + mockyUfNot(['shadow']) + '{box-shadow:0 6px 18px rgba(0,0,0,.2)}',
  '.mockyuf-fo{width:2.75rem;height:2.75rem;flex:none}',
  '.mockyuf-fb' + mockyUfNot(['w-', 'size-']) + '{width:3.5rem}',
  '.mockyuf-fb' + mockyUfNot(['h-', 'size-']) + '{height:3.5rem}',
  '.mockyuf-fi:where(:hover) .mockyuf-fo,.mockyuf-fi:where(:focus-visible) .mockyuf-fo,.mockyuf-ri:where(:hover),.mockyuf-fb:where(:hover){filter:brightness(1.15)}',
  '.mockyuf-fi:where(:focus-visible),.mockyuf-fb:where(:focus-visible),.mockyuf-ri:where(:focus-visible){outline:2px solid currentColor;outline-offset:3px}',
  '.mockyuf-fb :where(svg),.mockyuf-ri :where(svg),.mockyuf-fo :where(svg){width:1.35rem;height:1.35rem}',
  '[data-run] .mockyuf-fb .mockyuf-ic{transition:transform .4s cubic-bezier(.34,1.45,.64,1)}',
  '[data-open] .mockyuf-fb .mockyuf-ic[data-plus]{transform:rotate(45deg)}',
    '.mockyuf-ri{position:absolute;left:50%;top:50%;visibility:hidden;opacity:0;pointer-events:none}',
  '.mockyuf-rad[data-open] .mockyuf-ri{visibility:visible;opacity:1;pointer-events:auto}',
  '.mockyuf-rad .mockyuf-fb{position:relative;display:flex;width:100%;height:100%}',
  /* loaders */
  '.mockyuf-l{display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;--mockyuf-sz:40px}',
  /* Positioned unless the page placed it (an absolute loader over a card kept being pulled back into the flow), and sized by a w-*, h-* or size-* class when the page wrote one: the component reads those classes too (mockyUfClassSize), so the dots and the bar follow the same number. */
  '.mockyuf-l' + mockyUfPlaced + '{position:relative}',
  '.mockyuf-l[data-v=spinner]' + mockyUfNot(['w-', 'size-']) + ',.mockyuf-l[data-v=ripple]' + mockyUfNot(['w-', 'size-']) + ',.mockyuf-l[data-v=path]' + mockyUfNot(['w-', 'size-']) + '{width:var(--mockyuf-sz)}',
  '.mockyuf-l[data-v=spinner]' + mockyUfNot(['h-', 'size-']) + ',.mockyuf-l[data-v=ripple]' + mockyUfNot(['h-', 'size-']) + ',.mockyuf-l[data-v=path]' + mockyUfNot(['h-', 'size-']) + '{height:var(--mockyuf-sz)}',
  '.mockyuf-l svg{display:block;width:100%;height:100%;overflow:visible}',
  '.mockyuf-sp-arc{stroke-dasharray:72 28}',
  '[data-run] .mockyuf-sp{animation:mockyuf-rot 1.5s linear infinite}',
  '[data-run] .mockyuf-sp-arc{animation:mockyuf-dash 1.5s ease-in-out infinite}',
  '.mockyuf-l[data-v=dots],.mockyuf-l[data-v=jump]{gap:calc(var(--mockyuf-sz) * .14);height:calc(var(--mockyuf-sz) * .6)}',
  '.mockyuf-dot{display:block;width:calc(var(--mockyuf-sz) * .22);height:calc(var(--mockyuf-sz) * .22);border-radius:50%;background:currentColor}',
  '.mockyuf-l[data-run][data-v=dots] .mockyuf-dot{animation:mockyuf-pulse 1.2s ease-in-out infinite both}',
  '.mockyuf-l[data-run][data-v=jump] .mockyuf-dot{animation:mockyuf-jump .95s cubic-bezier(.3,0,.4,1) infinite}',
  '.mockyuf-bar{position:relative;display:block;width:calc(var(--mockyuf-sz) * 4);height:max(3px,calc(var(--mockyuf-sz) * .1));border-radius:9999px;overflow:hidden}',
  '.mockyuf-bar-t,.mockyuf-bar-f{position:absolute;left:0;top:0;bottom:0;border-radius:9999px;background:currentColor}',
  '.mockyuf-bar-t{right:0;opacity:.16}',
  '.mockyuf-bar-f{width:40%}',
  '.mockyuf-bar-f[data-det]{transition:width .45s cubic-bezier(.22,1,.36,1)}',
  '[data-run] .mockyuf-bar-f:not([data-det]){animation:mockyuf-slide 1.5s cubic-bezier(.65,.05,.36,1) infinite}',
  '.mockyuf-rp{position:absolute;left:0;top:0;right:0;bottom:0;border:2px solid currentColor;border-radius:50%;box-sizing:border-box}',
  '.mockyuf-rp:nth-child(1){transform:scale(.9);opacity:.35}',
  '.mockyuf-rp:nth-child(2){transform:scale(.62);opacity:.6}',
  '.mockyuf-rp:nth-child(3){transform:scale(.3);opacity:1;background:currentColor}',
  '[data-run] .mockyuf-rp{animation:mockyuf-ring 1.8s cubic-bezier(.2,.6,.3,1) infinite both}',
  '[data-run] .mockyuf-rp:nth-child(1){animation-delay:0s}',
  '[data-run] .mockyuf-rp:nth-child(2){animation-delay:.6s}',
  '[data-run] .mockyuf-rp:nth-child(3){animation:none;transform:scale(.3);opacity:1}',
  '.mockyuf-ln{display:block;width:calc(var(--mockyuf-sz) * 3);height:max(2px,calc(var(--mockyuf-sz) * .06));border-radius:9999px;background:currentColor;transform-origin:left center}',
  '[data-run] .mockyuf-ln{animation:mockyuf-line 1.6s cubic-bezier(.65,0,.35,1) infinite}',
  '.mockyuf-ft{position:relative;display:inline-block;font-weight:700;letter-spacing:.04em;white-space:nowrap}',
  '.mockyuf-ft0{opacity:.2}',
  '.mockyuf-ft1{position:absolute;left:0;top:0;clip-path:inset(0 0 0 0)}',
  '[data-run] .mockyuf-ft1{animation:mockyuf-wipe 2.2s cubic-bezier(.65,0,.35,1) infinite}',
  '.mockyuf-pt-t{opacity:.18}',
  '.mockyuf-pt-d{stroke-dasharray:100 100;stroke-dashoffset:0}',
  '[data-run] .mockyuf-pt-d{animation:mockyuf-trace 2.4s cubic-bezier(.65,0,.35,1) infinite}',
  /* keyframes */
  '@keyframes mockyuf-draw{0%{stroke-dashoffset:1;opacity:0}6%{opacity:1}100%{stroke-dashoffset:0;opacity:1}}',
  '@keyframes mockyuf-rot{to{transform:rotate(360deg)}}',
  '@keyframes mockyuf-dash{0%{stroke-dasharray:4 96;stroke-dashoffset:0}50%{stroke-dasharray:62 38;stroke-dashoffset:-18}100%{stroke-dasharray:4 96;stroke-dashoffset:-96}}',
  '@keyframes mockyuf-pulse{0%,80%,100%{transform:scale(.55);opacity:.3}40%{transform:scale(1);opacity:1}}',
  '@keyframes mockyuf-jump{0%,62%,100%{transform:translateY(0) scale(1.12,.88)}12%{transform:translateY(0) scale(.9,1.1)}34%{transform:translateY(calc(var(--mockyuf-sz) * -.3)) scale(1,1)}}',
  '@keyframes mockyuf-slide{0%{transform:translateX(-100%)}100%{transform:translateX(250%)}}',
  '@keyframes mockyuf-ring{0%{transform:scale(.12);opacity:.95}100%{transform:scale(1);opacity:0}}',
  '@keyframes mockyuf-line{0%{transform:scaleX(0);transform-origin:left center}46%{transform:scaleX(1);transform-origin:left center}54%{transform:scaleX(1);transform-origin:right center}100%{transform:scaleX(0);transform-origin:right center}}',
  '@keyframes mockyuf-wipe{0%{clip-path:inset(0 100% 0 0)}55%,72%{clip-path:inset(0 0 0 0)}100%{clip-path:inset(0 0 0 100%)}}',
  '@keyframes mockyuf-trace{0%{stroke-dashoffset:100}46%,54%{stroke-dashoffset:0}100%{stroke-dashoffset:-100}}'
].join('');
/* Once per document, at load: one stylesheet for every component of the pack. */
(function () {
  try {
    if (document.getElementById('mockyuf-css')) return;
    var st = document.createElement('style');
    st.id = 'mockyuf-css';
    st.textContent = mockyUfCss;
    document.head.appendChild(st);
  } catch (e) {}
})();

/* ---------- Icons ---------- */

var mockyUfSvg = function (kind) {
  var a = { className: 'mockyuf-ic mockyuf-ic-' + kind, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', focusable: 'false' };
  var h = mockyUfH;
  if (kind === 'spinner') return h('svg', a, h('circle', { cx: 12, cy: 12, r: 9, opacity: 0.25 }), h('path', { d: 'M21 12a9 9 0 0 0-9-9' }));
  if (kind === 'check') return h('svg', a, h('path', { d: 'M5 12.5l4.5 4.5L19 7.5', pathLength: 1, className: 'mockyuf-draw' }));
  if (kind === 'cross') return h('svg', a, h('path', { d: 'M6 6l12 12M18 6L6 18', pathLength: 1, className: 'mockyuf-draw' }));
  if (kind === 'copy') return h('svg', a, h('rect', { x: 9, y: 9, width: 11, height: 11, rx: 2.5 }), h('path', { d: 'M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15' }));
  if (kind === 'cart') return h('svg', a, h('path', { d: 'M3 4h2.2l2 10a1 1 0 0 0 1 .8h8.6a1 1 0 0 0 1-.78L19.6 8H6.1' }), h('circle', { cx: 9, cy: 19, r: 1.3 }), h('circle', { cx: 16.5, cy: 19, r: 1.3 }));
  if (kind === 'plus') { a['data-plus'] = ''; return h('svg', a, h('path', { d: 'M12 5v14M5 12h14' })); }
  return null;
};

/* The reel: every state is mounted in one grid cell, the current one in view,
   the ones before it above and the ones after it below — so a change slides the
   old content out one way and the new in from the other, by two transitions and
   no timer, and a change BACK reverses it. Hidden ones are visibility:hidden,
   which also takes them out of the accessibility tree. */
var mockyUfReel = function (keys, active, render, nodes) {
  var ai = keys.indexOf(active);
  return keys.map(function (k, i) {
    return mockyUfH('span', {
      key: k,
      ref: nodes ? function (n) { nodes[k] = n; } : undefined,
      className: 'mockyuf-bs',
      'data-s': k,
      'data-pos': i === ai ? 'on' : (i < ai ? 'up' : 'down')
    }, render(k));
  });
};

/* ---------- AnimatedStatusButton ---------- */

var mockyUfThenable = function (r) { return !!r && typeof r.then === 'function'; };

/* The clipboard API first, then the old way: a sandboxed preview refuses the
   first outright, and a refusal nobody reports is a button that says "Copied"
   over an empty clipboard. Both refused → a rejection, which is the error state. */
var mockyUfCopyText = function (text) {
  var legacy = function () {
    try {
      /* The textarea takes focus to be selected; without handing it back a keyboard user's next Tab started again from the top of the page (the sandbox always lands here). */
      var was = document.activeElement;
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
      document.body.appendChild(ta);
      ta.select();
      var ok = !!(document.execCommand && document.execCommand('copy'));
      document.body.removeChild(ta);
      try { if (was && was !== document.body && was.focus) was.focus({ preventScroll: true }); } catch (e2) {}
      return ok ? Promise.resolve() : Promise.reject(new Error('copy refused'));
    } catch (e) { return Promise.reject(e); }
  };
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(String(text)).catch(legacy);
  } catch (e) {}
  return legacy();
};

var mockyUfLabelText = function (node) {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  return '';
};

/* A promise drives the states: loading now, then success or error when it settles. */
var mockyUfDrive = function (promise, onLoading, onDone) {
  onLoading();
  promise.then(function () { onDone('success'); }, function () { onDone('error'); });
};

/* The width of a pill whose label changes: its ACTIVE label's, read on one line,
   and animated from where the pill stands by the Web Animations API (an inline
   transition would have replaced the page's own transition classes). Shared by
   the status and the hold button: the hold was as wide as its widest label, so
   it could not wrap either.

   The label is read with white-space forced to nowrap because it may wrap
   (.mockyuf-bs[data-pos=on]): read as laid out, it gives the width the button
   has NOW, so a longer next label came out wrapped inside the old width and a
   squeezed one never grew back. While the width moves towards a width the label
   fits in, the button carries data-sizing, which keeps the label on one line (it
   would reflow line by line as the pill grows) and lets the pill be narrower
   than it for those 450 ms. */
var mockyUfUseFit = function (btnRef, nodes, key, fixed, still) {
  var width = React.useState(null);
  var anim = React.useRef(null);
  var alive = React.useRef(true);
  var measureRef = React.useRef(null);
  var lastKey = React.useRef(null);
  var measure = function () {
    var b = btnRef.current, n = nodes[key];
    if (!b || !n || fixed || typeof window === 'undefined') return;
    var cs = window.getComputedStyle(b);
    var extra = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) + (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.borderRightWidth) || 0);
    var ws = n.style.whiteSpace;
    n.style.whiteSpace = 'nowrap';
    var natural = n.offsetWidth;
    n.style.whiteSpace = ws;
    /* offsetWidth is ROUNDED: a label 99.4 px wide reads 99, and once labels could
       wrap, "Payer 249 €" given 99 px broke onto two lines at rest. Half a pixel
       covers the rounding (a bounding rect would not: the pill is scaled while pressed). */
    var w = Math.ceil(natural + 0.5 + extra);
    /* Only a change of LABEL is animated. A re-measure of the same one (the
       webfont, Tailwind's classes, both after the first measure) set the width
       anew at once: animated, a pill squeezed by its row by then stood still while
       its label was unwrapped and cut at both ends for 450 ms on every load. */
    var relabelled = lastKey.current !== null && lastKey.current !== key;
    lastKey.current = key;
    if (w > 0 && w !== width[0]) {
      /* From where the pill is NOW: a change mid-flight starts from the width it has reached. */
      var from = b.offsetWidth;
      if (relabelled && width[0] != null && !still && b.animate && from > 0) {
        try {
          if (anim.current) { var was = anim.current; anim.current = null; was.cancel(); }
          /* Where the pill can really go: its row may squeeze it under its label
             (the label then wraps, like a plain button's), and animated towards w
             a squeezed pill would stand still with its label cut for 450 ms.
             Probed with the width set for one synchronous layout, nothing painted. */
          b.removeAttribute('data-sizing');
          var was0 = b.style.width;
          b.style.width = w + 'px';
          var reach = b.offsetWidth;
          b.style.width = was0;
          if (Math.abs(reach - from) > 1) {
            /* One line while it moves only if it ends on one: a label that ends
               wrapped (squeezed) wraps on the way too, rather than being cut. */
            if (reach >= w - 1) b.setAttribute('data-sizing', '');
            var an = b.animate([{ width: from + 'px' }, { width: reach + 'px' }], { duration: 450, easing: 'cubic-bezier(.22,1,.36,1)' });
            anim.current = an;
            an.onfinish = an.oncancel = function () { if (anim.current === an) { anim.current = null; b.removeAttribute('data-sizing'); } };
          } else b.removeAttribute('data-sizing');
        } catch (e) { b.removeAttribute('data-sizing'); }
      }
      width[1](w);
    }
  };
  measureRef.current = measure;
  mockyUfIso(function () { measure(); });
  React.useEffect(function () {
    alive.current = true;
    /* A webfont arriving later changes every label's width. */
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (alive.current && measureRef.current) measureRef.current(); }); } catch (e) {}
    return function () { alive.current = false; if (anim.current) { try { anim.current.cancel(); } catch (e) {} } };
  }, []);
  return fixed ? null : width[0];
};

var AnimatedStatusButton = function (props) {
  props = props || {};
  var still = mockyUfUseStill();
  var inner = React.useState('idle');
  var btnRef = React.useRef(null);
  var nodes = React.useRef({});
  var alive = React.useRef(true);
  var timer = React.useRef(0);
  /* "loading={busy}" is the prop a model reaches for first, and a boolean that did nothing and leaked to the DOM was the result. */
  var flagged = props.state === undefined || props.state === null ? (props.error ? 'error' : (props.success ? 'success' : ((props.loading !== undefined && props.loading !== null) ? (props.loading ? 'loading' : 'idle') : null))) : null;
  var controlled = (props.state !== undefined && props.state !== null) || flagged !== null;
  var state = mockyUfPick(mockyUfButtonStates, flagged !== null ? flagged : (controlled ? props.state : inner[0]), 'idle');
  /* copy="text", or a bare "copy" that means "copy my own label". */
  var copyText = typeof props.copy === 'string' ? props.copy : (props.copy === true ? mockyUfLabelText(props.children) : '');
  var copyMode = copyText !== '';
  var labels = props.labels || {};
  var dflt = copyMode
    ? { idle: 'Copy', loading: 'Copying', success: 'Copied', error: 'Copy failed' }
    : { idle: null, loading: 'Loading', success: 'Done', error: 'Failed' };
  var labelOf = function (s) {
    if (s === 'idle') return props.children != null ? props.children : (labels.idle != null ? labels.idle : dflt.idle);
    return labels[s] != null ? labels[s] : dflt[s];
  };
  var iconOf = function (s) {
    if (s === 'loading') return mockyUfSvg('spinner');
    if (s === 'success') return mockyUfSvg('check');
    if (s === 'error') return mockyUfSvg('cross');
    if (props.icon) return mockyUfNode(props.icon);
    return copyMode ? mockyUfSvg('copy') : null;
  };
  var className = typeof props.className === 'string' ? props.className : '';
  var fixed = props.fit === false || (' ' + className).indexOf(' w-') >= 0 || (' ' + className).indexOf(' size-') >= 0 || !!(props.style && props.style.width);

  var width = mockyUfUseFit(btnRef, nodes.current, state, fixed, still);
  React.useEffect(function () {
    alive.current = true;
    return function () { alive.current = false; clearTimeout(timer.current); };
  }, []);

  var setState = function (s) { if (alive.current) inner[1](s); };
  var settle = function (s) {
    setState(s);
    clearTimeout(timer.current);
    var ms = mockyUfNum(props.resetAfter, 0, 60000, 2000);
    if (ms > 0) timer.current = setTimeout(function () { setState('idle'); }, ms);
  };
  var onClick = function (e) {
    if (state === 'loading') { e.preventDefault(); return; }
    if (copyMode) {
      if (props.onClick) props.onClick(e);
      mockyUfCopyText(copyText).then(function () {
        if (!controlled) settle('success');
        if (props.onCopy) props.onCopy(true);
      }, function () {
        if (!controlled) settle('error');
        if (props.onCopy) props.onCopy(false);
      });
      return;
    }
    var r = props.onClick ? props.onClick(e) : undefined;
    if (!controlled && mockyUfThenable(r)) {
      clearTimeout(timer.current);
      mockyUfDrive(r, function () { setState('loading'); }, settle);
    }
  };

  var style = Object.assign({}, props.style);
  if (width != null) style.width = width;
  var own = ['state', 'loading', 'success', 'error', 'copy', 'labels', 'icon', 'children', 'className', 'style', 'onClick', 'onCopy', 'resetAfter', 'fit', 'type', 'disabled'];
  var spoken = mockyUfLabelText(labelOf(state));
  var button = mockyUfH('button', Object.assign(mockyUfRest(props, own), {
    ref: btnRef,
    type: props.type || 'button',
    className: mockyUfCx('mockyuf-btn', className),
    style: style,
    disabled: !!props.disabled,
    'data-state': state,
    'data-run': still ? undefined : 'true',
    'aria-busy': state === 'loading' ? 'true' : undefined,
    onClick: onClick
  }), mockyUfH('span', { className: 'mockyuf-bg' }, mockyUfReel(mockyUfButtonStates, state, function (s) {
    var label = labelOf(s);
    return [
      mockyUfH(React.Fragment, { key: 'i' }, iconOf(s)),
      label != null && label !== '' ? mockyUfH('span', { key: 'l', className: 'mockyuf-bl' }, label) : null
    ];
  }, nodes.current)));
  /* The announcement is OUTSIDE the button: inside, it would join its name. */
  return mockyUfH(React.Fragment, null, button, mockyUfH('span', { className: 'mockyuf-sr', role: 'status', 'aria-live': 'polite' }, state === 'idle' ? '' : spoken));
};

/* ---------- AnimatedHoldButton ---------- */

/* The fill's arithmetic, pure: filling takes the whole duration, and letting go
   gives it back three times as fast. */
var mockyUfHoldNext = function (p, holding, dt, duration) {
  var n = holding ? p + dt / duration : p - dt / (duration * 0.3);
  return Math.max(0, Math.min(1, n));
};

var AnimatedHoldButton = function (props) {
  props = props || {};
  var still = mockyUfUseStill();
  var ui = React.useState({ held: false, done: false });
  var btnRef = React.useRef(null);
  var fillRef = React.useRef(null);
  var run = React.useRef({ p: 0, holding: false, done: false, raf: 0, last: 0, timer: 0, alive: true });
  var latest = React.useRef(props);
  latest.current = props;
  var duration = mockyUfNum(props.duration, 250, 8000, 1200);

  var paint = function (p) {
    if (fillRef.current) fillRef.current.style.transform = 'scaleX(' + p + ')';
    if (latest.current.onProgress) latest.current.onProgress(p);
  };
  var tick = function (ts) {
    var r = run.current;
    r.raf = 0;
    if (!r.alive) return;
    var dt = r.last ? Math.min(64, ts - r.last) : 16;
    r.last = ts;
    r.p = mockyUfHoldNext(r.p, r.holding, dt, duration);
    if (r.p >= 1) { paint(1); confirm(); return; }
    if (r.p <= 0) { paint(0); r.last = 0; return; }
    paint(r.p);
    r.raf = window.requestAnimationFrame(tick);
  };
  var kick = function () {
    var r = run.current;
    if (!r.raf) { r.last = 0; r.raf = window.requestAnimationFrame(tick); }
  };
  var confirm = function () {
    var r = run.current;
    r.holding = false;
    r.done = true;
    ui[1]({ held: false, done: true });
    if (latest.current.onConfirm) latest.current.onConfirm();
    var ms = mockyUfNum(latest.current.resetAfter, 0, 60000, 1800);
    if (ms > 0) {
      r.timer = setTimeout(function () {
        if (!r.alive) return;
        r.done = false;
        ui[1]({ held: false, done: false });
        /* The fill drains from where it stands; setting it to 0 first made it snap empty. */
        if (still) { r.p = 0; paint(0); } else kick();
      }, ms);
    }
  };
  var press = function () {
    var r = run.current;
    if (r.done || latest.current.disabled || r.holding) return;
    r.holding = true;
    ui[1]({ held: true, done: false });
    kick();
  };
  var release = function () {
    var r = run.current;
    if (!r.holding) return;
    r.holding = false;
    if (!r.done) ui[1]({ held: false, done: false });
    kick();
  };
  React.useEffect(function () {
    var r = run.current;
    r.alive = true;
    return function () { r.alive = false; r.holding = false; clearTimeout(r.timer); if (r.raf && typeof window !== 'undefined') window.cancelAnimationFrame(r.raf); r.raf = 0; };
  }, []);

  var isKey = function (e) { return e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar'; };
  var own = ['children', 'className', 'style', 'onConfirm', 'onProgress', 'duration', 'confirmedLabel', 'resetAfter', 'fillClassName', 'disabled', 'type', 'hint'];
  var label = props.children != null ? props.children : 'Hold to confirm';
  var confirmed = props.confirmedLabel != null ? props.confirmedLabel : 'Confirmed';
  var s = ui[0];
  var nodes = React.useRef({});
  var holdClass = typeof props.className === 'string' ? props.className : '';
  var holdFixed = (' ' + holdClass).indexOf(' w-') >= 0 || (' ' + holdClass).indexOf(' size-') >= 0 || !!(props.style && props.style.width);
  var holdWidth = mockyUfUseFit(btnRef, nodes.current, s.done ? 'done' : 'rest', holdFixed, still);
  var style = Object.assign({}, props.style);
  if (holdWidth != null) style.width = holdWidth;
  var hintId = React.useRef(null);
  if (hintId.current === null) hintId.current = 'mockyuf-hint-' + (++mockyUfSeq);
  var hint = props.hint != null ? String(props.hint) : 'Press and hold to confirm. With a screen reader, just activate it.';
  var button = mockyUfH('button', Object.assign(mockyUfRest(props, own), {
    ref: btnRef,
    type: props.type || 'button',
    className: mockyUfCx('mockyuf-btn mockyuf-hold', props.className),
    style: style,
    disabled: !!props.disabled,
    'aria-describedby': hintId.current,
    'data-state': s.done ? 'confirmed' : (s.held ? 'holding' : 'idle'),
    'data-held': s.held ? '' : undefined,
    'data-run': still ? undefined : 'true',
    onPointerDown: function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
      press();
    },
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: release,
    onContextMenu: function (e) { e.preventDefault(); },
    /* A screen reader's browse mode "presses" Enter as a bare click, with no key held and no pointer: that is how its user activates anything, and a button that can only be held would be closed to them. The hold is the safeguard against an accident, and a click with no pointer and no key is not one. */
    onClick: function (e) {
      var r = run.current;
      if (e.detail !== 0 || r.done || latest.current.disabled || r.holding) return;
      r.p = 1; paint(1); confirm();
    },
    onKeyDown: function (e) { if (isKey(e)) { e.preventDefault(); if (!e.repeat) press(); } },
    onKeyUp: function (e) { if (isKey(e)) { e.preventDefault(); release(); } },
    onBlur: release
  }),
  mockyUfH('span', { ref: fillRef, className: 'mockyuf-hf ' + (props.fillClassName || ''), 'data-custom': props.fillClassName ? '' : undefined, 'aria-hidden': 'true' }),
  mockyUfH('span', { className: 'mockyuf-bg' }, mockyUfReel(['rest', 'done'], s.done ? 'done' : 'rest', function (k) {
    return k === 'done'
      ? [mockyUfH(React.Fragment, { key: 'i' }, mockyUfSvg('check')), mockyUfH('span', { key: 'l' }, confirmed)]
      : mockyUfH('span', null, label);
  }, nodes.current)));
  return mockyUfH(React.Fragment, null, button,
    mockyUfH('span', { id: hintId.current, className: 'mockyuf-sr' }, hint),
    mockyUfH('span', { className: 'mockyuf-sr', role: 'status', 'aria-live': 'polite' }, s.done ? mockyUfLabelText(confirmed) : ''));
};

/* ---------- AnimatedRollingLabel ---------- */

/* The word-boundary cut: the pieces of a text, letters or whole words. Words
   are the unit that never breaks across a line. */
var mockyUfSplit = function (text, by) {
  var words = String(text).split(' ');
  return words.filter(function (w) { return w.length > 0; }).map(function (w) { return by === 'word' ? [w] : Array.from(w); });
};

/* Only text can be cut into pieces: anything else is left whole. */
var mockyUfPlain = function (c) {
  if (Array.isArray(c)) {
    var parts = [];
    for (var i = 0; i < c.length; i++) {
      if (typeof c[i] !== 'string' && typeof c[i] !== 'number') return '';
      parts.push(String(c[i]));
    }
    return parts.join('');
  }
  return mockyUfLabelText(c);
};

var AnimatedRollingLabel = function (props) {
  props = props || {};
  var still = mockyUfUseStill();
  var ref = React.useRef(null);
  var on = React.useState(false);
  var text = props.text != null ? String(props.text) : mockyUfPlain(props.children);
  var by = mockyUfPick(mockyUfRollingBy, props.by, 'letter');
  var scope = mockyUfPick(mockyUfRollingScopes, props.scope, 'parent');
  var scoped = (!still && text) ? true : false;
  React.useEffect(function () {
    if (!scoped) return;
    var el = ref.current;
    if (!el) return;
    var host = scope === 'self' ? el : ((el.closest && el.closest('a,button,[role=button],[role=link],label,[data-roll-host]')) || el.parentElement || el);
    var enter = function (e) { if (e.pointerType === 'touch') return; on[1](true); };
    var leave = function () { on[1](false); };
    var focusIn = function () { on[1](true); };
    var focusOut = function () { on[1](false); };
    host.addEventListener('pointerenter', enter);
    host.addEventListener('pointerleave', leave);
    host.addEventListener('focusin', focusIn);
    host.addEventListener('focusout', focusOut);
    return function () {
      host.removeEventListener('pointerenter', enter);
      host.removeEventListener('pointerleave', leave);
      host.removeEventListener('focusin', focusIn);
      host.removeEventListener('focusout', focusOut);
    };
  }, [scoped, scope]);
  /* Not text, or nothing may move: the words, as they are. */
  /* The words sit one element down on purpose. html2canvas paints no text that is a DIRECT child of a flex item, and an inline-flex button is the commonest host there is: the thumbnail (always taken in this state) was an empty pill. Plain markup shows it too, <button class="inline-flex"><span>Go</span></button>; one nested element is what it reads. */
  if (!text || still) return mockyUfH('span', { ref: ref, className: props.className, style: props.style }, mockyUfH('span', null, props.text != null ? props.text : props.children));
  var words = mockyUfSplit(text, by);
  var index = 0;
  var visual = [];
  words.forEach(function (units, w) {
    if (w > 0) visual.push(' ');
    visual.push(mockyUfH('span', { key: 'w' + w, className: 'mockyuf-rw' }, units.map(function (u, i) {
      var n = index++;
      return mockyUfH('span', { key: i, className: 'mockyuf-rl', style: { '--i': n } },
        mockyUfH('span', { className: 'mockyuf-r1' }, u),
        mockyUfH('span', { className: 'mockyuf-r2', 'aria-hidden': 'true' }, u));
    })));
  });
  var style = Object.assign({}, props.style);
  style['--mockyuf-d'] = mockyUfNum(props.duration, 120, 2000, 520) + 'ms';
  style['--mockyuf-s'] = mockyUfNum(props.stagger, 0, 150, by === 'word' ? 60 : 22) + 'ms';
  return mockyUfH('span', { ref: ref, className: mockyUfCx('mockyuf-roll', props.className), style: style, 'data-on': on[0] ? '' : undefined },
    mockyUfH('span', { className: 'mockyuf-sr' }, text),
    mockyUfH('span', { className: 'mockyuf-rv', 'aria-hidden': 'true' }, visual));
};

/* ---------- Confetti ---------- */

var mockyUfEl = function (t) {
  try {
    if (!t) return null;
    if (typeof t === 'string') {
      var found = null;
      try { found = document.querySelector(t); } catch (e) {}
      /* target="cart" is an id written without its hash as often as not. */
      return found || document.getElementById(t.charAt(0) === '#' ? t.slice(1) : t);
    }
    if (typeof t === 'function') return t();
    if (t.nodeType === 1) return t;
    if (t.current && t.current.nodeType === 1) return t.current;
  } catch (e) {}
  return null;
};

/* Where a burst starts, in viewport pixels. */
var mockyUfOrigin = function (o, W, H) {
  var t = o;
  if (t === undefined || t === null || t === 'center') return { x: W / 2, y: H * 0.55 };
  if (t === 'top') return { x: W / 2, y: H * 0.08 };
  if (t === 'bottom') return { x: W / 2, y: H * 0.95 };
  if (typeof t === 'object' && typeof t.clientX === 'number' && (t.clientX || t.clientY)) return { x: t.clientX, y: t.clientY };
  if (typeof t === 'object' && typeof t.x === 'number' && typeof t.y === 'number' && !t.nodeType) return { x: t.x, y: t.y };
  var el = mockyUfEl(t && t.currentTarget ? t.currentTarget : t);
  if (el && el.getBoundingClientRect) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  return { x: W / 2, y: H * 0.55 };
};

var mockyUfConfettiSpawn = function (o, rnd) {
  rnd = rnd || Math.random;
  var style = mockyUfPick(mockyUfConfettiStyles, o.style, 'burst');
  var shapeOpt = mockyUfPick(mockyUfConfettiShapes, o.shape, 'mixed');
  var colors = (o.colors && o.colors.length) ? o.colors : mockyUfConfettiColors;
  var n = Math.round(mockyUfNum(o.count, 1, 400, style === 'rain' ? 160 : 130));
  var scale = mockyUfNum(o.scale, 0.4, 3, 1);
  var W = o.width, H = o.height;
  var org = mockyUfOrigin(o.origin, W, H);
  var angle = mockyUfNum(o.angle, -360, 360, 90);
  var spread = mockyUfNum(o.spread, 5, 360, 80);
  var out = [];
  for (var i = 0; i < n; i++) {
    var shape = shapeOpt === 'mixed' ? ['square', 'square', 'circle', 'ribbon'][Math.floor(rnd() * 4)] : shapeOpt;
    var p = { color: colors[Math.floor(rnd() * colors.length)], shape: shape, age: 0, delay: 0, rot: rnd() * 6.283, vr: (rnd() - 0.5) * 14, flip: rnd() * 6.283, fv: 6 + rnd() * 10, ph: rnd() * 6.283, sway: 3 + rnd() * 4, swayAmp: 18 + rnd() * 26, drag: 2.6 + rnd() * 0.9, g: 640 };
    if (shape === 'ribbon') { p.w = 3.2 * scale; p.h = (11 + rnd() * 9) * scale; }
    else if (shape === 'circle') { p.w = p.h = (5 + rnd() * 5) * scale; }
    else { p.w = (6 + rnd() * 6) * scale; p.h = p.w * (0.55 + rnd() * 0.6); }
    p.life = 2.6 + rnd() * 1.2;
    var a, sp;
    if (style === 'rain') {
      p.x = rnd() * W; p.y = -20 - rnd() * 40; p.vx = (rnd() - 0.5) * 90; p.vy = 80 + rnd() * 160;
      p.delay = rnd() * 1.4; p.life += 1.2; p.drag = 2.4; p.g = 420;
    } else if (style === 'cannons') {
      var left = i % 2 === 0;
      a = ((left ? 62 : 118) + (rnd() - 0.5) * 36) * Math.PI / 180;
      sp = (1250 + rnd() * 900) * scale;
      p.x = left ? 0 : W; p.y = H; p.vx = Math.cos(a) * sp; p.vy = -Math.sin(a) * sp;
      p.delay = rnd() * 0.12;
    } else {
      a = (angle + (rnd() - 0.5) * spread) * Math.PI / 180;
      sp = (560 + rnd() * 980) * scale;
      p.x = org.x; p.y = org.y; p.vx = Math.cos(a) * sp; p.vy = -Math.sin(a) * sp;
    }
    out.push(p);
  }
  return out;
};
var mockyUfConfettiStep = function (p, dt) {
  if (p.delay > 0) { p.delay -= dt; return; }
  p.age += dt;
  var k = Math.exp(-p.drag * dt);
  p.vx *= k;
  p.vy = (p.vy + p.g * dt) * k;
  p.x += p.vx * dt + Math.sin(p.age * p.sway + p.ph) * p.swayAmp * dt;
  p.y += p.vy * dt;
  p.rot += p.vr * dt;
  p.flip += p.fv * dt;
};

var mockyUfField = null;
var mockyUfFieldLoop = function (ts) {
  var f = mockyUfField;
  if (!f) return;
  f.raf = 0;
  var dt = f.last ? Math.min(0.034, (ts - f.last) / 1000) : 0.016;
  f.last = ts;
  var W = window.innerWidth, H = window.innerHeight, dpr = f.dpr;
  if (f.canvas.width !== Math.round(W * dpr) || f.canvas.height !== Math.round(H * dpr)) { f.canvas.width = Math.round(W * dpr); f.canvas.height = Math.round(H * dpr); }
  var ctx = f.ctx;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  var keep = [];
  for (var i = 0; i < f.parts.length; i++) {
    var p = f.parts[i];
    mockyUfConfettiStep(p, dt);
    if (p.age > p.life || p.y > H + 60 || p.x < -80 || p.x > W + 80) continue;
    keep.push(p);
    if (p.delay > 0) continue;
    ctx.globalAlpha = Math.max(0, Math.min(1, (p.life - p.age) / 0.7));
    ctx.fillStyle = p.color;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    /* The flip is a paper turning over: its height shrinks through zero. */
    ctx.scale(1, Math.cos(p.flip));
    if (p.shape === 'circle') { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, 6.2832); ctx.fill(); }
    else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore();
  }
  f.parts = keep;
  if (!keep.length) {
    if (f.canvas.parentNode) f.canvas.parentNode.removeChild(f.canvas);
    mockyUfField = null;
    return;
  }
  f.raf = window.requestAnimationFrame(mockyUfFieldLoop);
};
/* One canvas for every burst on the page, removed when the last piece lands. */
var mockyUfConfettiLaunch = function (parts) {
  if (!mockyUfField) {
    var canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2147483000';
    document.body.appendChild(canvas);
    mockyUfField = { canvas: canvas, ctx: canvas.getContext('2d'), parts: [], raf: 0, last: 0, dpr: Math.min(window.devicePixelRatio || 1, 2) };
  }
  var f = mockyUfField;
  f.parts = f.parts.concat(parts).slice(-900);
  if (!f.raf) { f.last = 0; f.raf = window.requestAnimationFrame(mockyUfFieldLoop); }
  return {
    stop: function () {
      for (var i = 0; i < parts.length; i++) parts[i].age = parts[i].life + 1;
    }
  };
};
/* A burst from code. Nothing is drawn in a capture frame, under reduced motion
   or with animations off: a celebration is the one thing a still can do without. */
var animatedConfetti = function (options) {
  if (mockyUfStill()) return null;
  try {
    var o = Object.assign({}, options);
    o.width = window.innerWidth;
    o.height = window.innerHeight;
    return mockyUfConfettiLaunch(mockyUfConfettiSpawn(o));
  } catch (e) { return null; }
};

/* Whether a trigger that went from prev to next is a burst: a truthy value
   that is not the one already seen. */
var mockyUfTriggered = function (prev, next) { return prev !== next && !!next; };

var AnimatedConfetti = function (props) {
  props = props || {};
  var still = mockyUfUseStill();
  var seen = React.useRef(mockyUfUnset);
  var latest = React.useRef(props);
  latest.current = props;
  var fire = function (origin) {
    if (still) return;
    var p = latest.current;
    animatedConfetti({ origin: origin !== undefined ? origin : p.origin, colors: p.colors, count: p.count, style: p.style, shape: p.shape, angle: p.angle, spread: p.spread, scale: p.scale });
  };
  /* Fires when it MOUNTS with a truthy trigger as well (an order-confirmed screen
     is rendered once, already true), and on every change after; not twice for the
     same value, which a development double-run of the effect would do. */
  React.useEffect(function () {
    var t = latest.current.trigger;
    var go = mockyUfTriggered(seen.current, t);
    seen.current = t;
    if (go) fire(undefined);
  }, [props.trigger]);
  if (props.children == null) return null;
  var click = props.on === 'click';
  return mockyUfH('span', {
    style: { display: 'contents' },
    onClick: click ? function (e) {
      var t = e.target && e.target.closest ? (e.target.closest('button,a,[role=button]') || e.target) : e.target;
      fire((e.clientX || e.clientY) ? { clientX: e.clientX, clientY: e.clientY } : t);
    } : undefined
  }, props.children);
};

/* ---------- AnimatedCartButton ---------- */

/* The colour a flying dot takes from its button: the background when it is a
   colour you can SEE. A default translucent grey (alpha .15) is not one, and
   the dot came out as a smudge that was mostly its shadow. */
var mockyUfSolidBg = function (bg, ink) {
  var s = String(bg || '').trim();
  if (!s || s === 'transparent') return ink;
  var open = s.indexOf('('), close = s.lastIndexOf(')');
  if (open < 0 || close < open) return s;
  var parts = s.slice(open + 1, close).split(',');
  if (parts.length === 4 && !(parseFloat(parts[3]) >= 0.6)) return ink;
  return s;
};

/* The control point of the flight's arc. Wanted: a lift above the higher end, growing with the distance. But a cart icon in the header and a product below it made the apex land above the viewport and the picture flew out of sight for half the flight. The curve's highest point is (y0*y1 - cy^2) / (y0 + y1 - 2cy), solved for the control point that puts it exactly on the limit. */
var mockyUfArcApex = function (y0, y1, dx, limit) {
  var wanted = Math.min(y0, y1) - Math.max(70, dx * 0.22 + 60);
  if (y0 <= limit || y1 <= limit) return Math.max(wanted, Math.min(y0, y1));
  return Math.max(wanted, limit - Math.sqrt((y0 - limit) * (y1 - limit)));
};
var mockyUfFly = function (o) {
  var b = o.from.getBoundingClientRect();
  var src = o.source;
  var img = o.image || null;
  var sr = b;
  if (src && src.getBoundingClientRect) {
    var pic = src.tagName === 'IMG' ? src : (src.querySelector ? src.querySelector('img') : null);
    if (pic && !img) img = pic.currentSrc || pic.src || null;
    sr = (pic || src).getBoundingClientRect();
  }
  /* A source with no <img> in it (an emoji, a gradient tile) flies as a copy of itself. */
  var clone = (!img && src && src.cloneNode) ? src : null;
  var size = o.size || (img || clone ? 56 : 18);
  var node = document.createElement('div');
  node.setAttribute('aria-hidden', 'true');
  node.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:2147483000;will-change:transform;width:' + size + 'px;height:' + size + 'px;border-radius:' + (img || clone ? '14px' : '50%') + ';box-shadow:0 8px 22px rgba(0,0,0,.28)';
  if (clone) {
    var copy = clone.cloneNode(true);
    copy.removeAttribute('id');
    copy.style.cssText += ';width:100%;height:100%;margin:0;box-sizing:border-box;pointer-events:none';
    node.style.overflow = 'hidden';
    node.appendChild(copy);
  } else if (img) {
    node.style.background = 'center / cover no-repeat url("' + String(img).replace(/"/g, '%22') + '")';
  } else {
    var cs = window.getComputedStyle(o.from);
    node.style.background = mockyUfSolidBg(cs.backgroundColor, cs.color);
  }
  document.body.appendChild(node);
  var x0 = sr.left + sr.width / 2, y0 = sr.top + sr.height / 2;
  var dur = mockyUfNum(o.duration, 250, 3000, 780);
  var t0 = performance.now();
  var finished = false;
  var end = function () {
    if (finished) return;
    finished = true;
    if (node.parentNode) node.parentNode.removeChild(node);
    if (o.onLand) o.onLand();
  };
  var frame = function (now) {
    if (finished) return;
    var u = Math.min(1, (now - t0) / dur);
    var e = u * u * (3 - 2 * u);
    e = e * 0.6 + u * u * 0.4;
    var t = o.to.getBoundingClientRect();
    var x1 = t.left + t.width / 2, y1 = t.top + t.height / 2;
    var cx = (x0 + x1) / 2, cy = mockyUfArcApex(y0, y1, Math.abs(x1 - x0), 6 + size * 0.4);
    var m = 1 - e;
    var x = m * m * x0 + 2 * m * e * cx + e * e * x1;
    var y = m * m * y0 + 2 * m * e * cy + e * e * y1;
    var s = 1 - 0.68 * e;
    node.style.transform = 'translate(' + (x - size / 2) + 'px,' + (y - size / 2) + 'px) scale(' + s + ') rotate(' + (e * 16 - 4) + 'deg)';
    node.style.opacity = u > 0.88 ? String((1 - u) / 0.12) : '1';
    if (u < 1) window.requestAnimationFrame(frame); else end();
  };
  frame(t0);
  /* A document that stops painting never calls back: land anyway. */
  setTimeout(end, dur + 500);
};
/* The individual "scale" property, not "transform": a target centred with -translate-x-1/2 has its own transform, which a transform animation replaces for the whole bump (the badge jumped half its size sideways and snapped back). */
var mockyUfBump = function (el) {
  try {
    if (el && el.animate) el.animate([{ scale: '1' }, { scale: '1.32', offset: 0.35 }, { scale: '0.92', offset: 0.7 }, { scale: '1' }], { duration: 480, easing: 'cubic-bezier(.34,1.3,.64,1)' });
  } catch (e) {}
};

var AnimatedCartButton = function (props) {
  props = props || {};
  var still = mockyUfUseStill();
  var st = React.useState('idle');
  var timer = React.useRef(0);
  var alive = React.useRef(true);
  React.useEffect(function () {
    alive.current = true;
    return function () { alive.current = false; clearTimeout(timer.current); };
  }, []);
  var onClick = function (e) {
    var btn = e.currentTarget;
    if (props.onClick) props.onClick(e);
    clearTimeout(timer.current);
    st[1]('success');
    var ms = mockyUfNum(props.resetAfter, 0, 60000, 1800);
    if (ms > 0) timer.current = setTimeout(function () { if (alive.current) st[1]('idle'); }, ms);
    var land = function () { if (props.onAdd) props.onAdd(); };
    var target = mockyUfEl(props.target);
    if (still || !target || !btn || !btn.getBoundingClientRect) { land(); return; }
    try {
      mockyUfFly({
        from: btn, to: target, source: mockyUfEl(props.source), image: props.image, size: props.size, duration: props.duration,
        onLand: function () { mockyUfBump(target); land(); }
      });
    } catch (err) { land(); }
  };
  var own = ['target', 'source', 'image', 'size', 'duration', 'onAdd', 'onClick', 'addedLabel', 'resetAfter', 'children', 'icon', 'labels', 'state', 'copy'];
  return mockyUfH(AnimatedStatusButton, Object.assign(mockyUfRest(props, own), {
    state: st[0],
    icon: props.icon !== undefined ? props.icon : mockyUfSvg('cart'),
    labels: Object.assign({}, props.labels, { success: props.addedLabel != null ? props.addedLabel : (props.labels && props.labels.success != null ? props.labels.success : 'Added') }),
    onClick: onClick
  }), props.children != null ? props.children : 'Add to cart');
};

/* ---------- Menus ---------- */

/* Which item an arrow, Home or End lands on: wraps at both ends, and from no
   item at all an arrow goes to the first (forward) or the last (backward). */
var mockyUfNextItem = function (i, d, n, key) {
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  if (i < 0) return d > 0 ? 0 : n - 1;
  return (i + d + n) % n;
};

/* Open state, and the four ways out: Escape, a press outside, focus leaving,
   and picking an item. Controlled when "open" is given. */
var mockyUfUseDisclosure = function (props, stepOf) {
  var s = React.useState(!!props.defaultOpen);
  var controlled = props.open !== undefined && props.open !== null;
  var open = controlled ? !!props.open : s[0];
  var rootRef = React.useRef(null);
  var btnRef = React.useRef(null);
  var focusFirst = React.useRef(false);
  var tabbed = React.useRef(false);
  var latest = React.useRef(null);
  var idRef = React.useRef(null);
  if (idRef.current === null) idRef.current = 'mockyuf-menu-' + (++mockyUfSeq);
  var set = function (v) {
    if (!controlled) s[1](v);
    if (props.onOpenChange) props.onOpenChange(v);
  };
  latest.current = { set: set, open: open };
  var items = function () { return rootRef.current ? Array.prototype.slice.call(rootRef.current.querySelectorAll('[role=menuitem]')) : []; };
  React.useEffect(function () {
    if (open && focusFirst.current) {
      focusFirst.current = false;
      var list = items();
      if (list[0]) list[0].focus();
    }
  }, [open]);
  React.useEffect(function () {
    if (!open) return;
    var down = function (e) { if (rootRef.current && !rootRef.current.contains(e.target)) latest.current.set(false); };
    var key = function (e) {
      if (e.key !== 'Escape') return;
      latest.current.set(false);
      if (rootRef.current && rootRef.current.contains(document.activeElement) && btnRef.current) btnRef.current.focus();
    };
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    return function () { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key); };
  }, [open]);
  return {
    open: open, rootRef: rootRef, btnRef: btnRef, menuId: idRef.current,
    toggle: function (e) { focusFirst.current = e.detail === 0 && !open; set(!open); },
    close: function (refocus) { set(false); if (refocus && btnRef.current) btnRef.current.focus(); },
    /* Tabbing past the end of the document blurs with NO relatedTarget, and a fixed menu is usually the last thing in the DOM: the menu stayed open with its items in the tab order. A null target only counts when the last key was a Tab, since a click on a label (nothing focusable) blurs the button the same way. */
    onBlur: function (e) {
      var out = e.relatedTarget ? !(rootRef.current && rootRef.current.contains(e.relatedTarget)) : tabbed.current;
      tabbed.current = false;
      if (open && rootRef.current && out) set(false);
    },
    onKeyDown: function (e) {
      tabbed.current = e.key === 'Tab';
      var d = stepOf(e.key);
      if (!d && e.key !== 'Home' && e.key !== 'End') return;
      if (!open) { if (d) { e.preventDefault(); focusFirst.current = true; set(true); } return; }
      var list = items();
      if (!list.length) return;
      e.preventDefault();
      list[mockyUfNextItem(list.indexOf(document.activeElement), d, list.length, e.key)].focus();
    }
  };
};

/* An item written with a label and no icon is a blank disc (a fan of them, for the radial menu, whose only name is a tooltip): the label's initial stands in. */
var mockyUfItemNode = function (it) {
  var n = mockyUfNode(it.icon);
  if (n !== null && n !== undefined && n !== '') return n;
  var l = mockyUfLabelText(it.label).trim();
  return mockyUfH('span', { style: { fontWeight: 600, fontSize: '1rem', lineHeight: 1 } }, l ? Array.from(l)[0].toUpperCase() : '•');
};

var AnimatedFab = function (props) {
  props = props || {};
  var still = mockyUfUseStill();
  var dir = mockyUfPick(mockyUfFabDirections, props.direction, 'up');
  var align = mockyUfPick(mockyUfFabAligns, props.align, 'end');
  var items = Array.isArray(props.items) ? props.items : [];
  var dsc = mockyUfUseDisclosure(props, function (k) {
    if (k === 'ArrowUp') return dir === 'up' ? 1 : -1;
    if (k === 'ArrowDown') return dir === 'up' ? -1 : 1;
    return 0;
  });
  var n = items.length;
  var rows = items.map(function (it, i) {
    var openDelay = i * 45, closeDelay = (n - 1 - i) * 28;
    var off = (dir === 'up' ? 16 : -16);
    var style = still ? {} : {
      transform: dsc.open ? 'none' : 'translateY(' + off + 'px) scale(.7)',
      transformOrigin: (align === 'end' ? 'right ' : 'left ') + (dir === 'up' ? 'bottom' : 'top'),
      transition: dsc.open
        ? 'opacity .22s ease ' + openDelay + 'ms,transform .46s cubic-bezier(.34,1.45,.64,1) ' + openDelay + 'ms,visibility 0s linear ' + openDelay + 'ms'
        : 'opacity .16s ease ' + closeDelay + 'ms,transform .22s ease ' + closeDelay + 'ms,visibility 0s linear ' + (closeDelay + 160) + 'ms'
    };
    var common = {
      key: i, role: 'menuitem', className: 'mockyuf-fi', style: style, 'data-index': i,
      tabIndex: dsc.open && i === 0 ? 0 : -1,
      onClick: function (e) { if (it.disabled) { e.preventDefault(); return; } if (it.onClick) it.onClick(e); dsc.close(true); }
    };
    var kids = [mockyUfH('span', { key: 'l', className: mockyUfCx('mockyuf-fl', props.labelClassName) }, it.label), mockyUfH('span', { key: 'o', className: mockyUfCx('mockyuf-fo', props.itemClassName), 'aria-hidden': 'true' }, mockyUfItemNode(it))];
    if (it.href) return mockyUfH('a', Object.assign(common, { href: it.href }), kids);
    return mockyUfH('button', Object.assign(common, { type: 'button', disabled: !!it.disabled }), kids);
  });
  var own = ['items', 'icon', 'label', 'direction', 'align', 'open', 'defaultOpen', 'onOpenChange', 'className', 'buttonClassName', 'itemClassName', 'labelClassName', 'style'];
  return mockyUfH('div', Object.assign(mockyUfRest(props, own), {
    ref: dsc.rootRef, className: mockyUfCx('mockyuf-fab', props.className), style: props.style,
    'data-open': dsc.open ? '' : undefined, 'data-dir': dir, 'data-align': align, 'data-run': still ? undefined : 'true',
    onKeyDown: dsc.onKeyDown, onBlur: dsc.onBlur
  }),
  mockyUfH('div', { id: dsc.menuId, role: 'menu', className: 'mockyuf-fab-list', 'aria-label': props.label || 'Actions' }, rows),
  mockyUfH('button', {
    ref: dsc.btnRef, type: 'button', className: mockyUfCx('mockyuf-fb', props.buttonClassName), 'aria-haspopup': 'menu', 'aria-controls': dsc.menuId, 'aria-expanded': dsc.open ? 'true' : 'false',
    'aria-label': props.label || 'Actions', onClick: dsc.toggle
  }, props.icon != null ? mockyUfNode(props.icon) : mockyUfSvg('plus')));
};

/* The points of a fan, from the centre of the button: pure, so a test can
   hold it. The radius grows until neighbours are a gap apart — a model that
   puts eight items on a 60 px arc gets a fan that does not overlap. */
var mockyUfRadialPoints = function (n, radius, itemSize, arc, around) {
  var out = [];
  if (n < 1) return out;
  var from = arc[0], to = arc[1];
  var step = around ? 360 / n : (n > 1 ? Math.abs((to - from) / (n - 1)) * (to >= from ? 1 : -1) : 0);
  var absStep = Math.max(1, Math.min(180, Math.abs(step)));
  var minR = n > 1 ? (itemSize * 1.18) / (2 * Math.sin(absStep * Math.PI / 360)) : 0;
  var R = Math.max(radius, minR);
  for (var i = 0; i < n; i++) {
    var a = around ? from - i * step : (n === 1 ? (from + to) / 2 : from + i * step);
    var rad = a * Math.PI / 180;
    out.push({ x: Math.round(Math.cos(rad) * R * 100) / 100 + 0, y: Math.round(-Math.sin(rad) * R * 100) / 100 + 0, angle: a, r: R });
  }
  return out;
};

var AnimatedRadialMenu = function (props) {
  props = props || {};
  var still = mockyUfUseStill();
  var dirName = mockyUfPick(Object.keys(mockyUfRadialArcs), props.direction, 'up');
  var arc = (Array.isArray(props.arc) && props.arc.length === 2 && isFinite(props.arc[0]) && isFinite(props.arc[1])) ? props.arc : mockyUfRadialArcs[dirName];
  var around = !Array.isArray(props.arc) && dirName === 'around';
  var items = Array.isArray(props.items) ? props.items : [];
  var size = mockyUfNum(props.size, 36, 120, 56);
  var itemSize = mockyUfNum(props.itemSize, 32, 80, 44);
  var dsc = mockyUfUseDisclosure(props, function (k) {
    if (k === 'ArrowRight' || k === 'ArrowDown') return 1;
    if (k === 'ArrowLeft' || k === 'ArrowUp') return -1;
    return 0;
  });
  var pts = mockyUfRadialPoints(items.length, mockyUfNum(props.radius, 40, 400, 96), itemSize, arc, around);
  var rows = items.map(function (it, i) {
    var p = pts[i];
    var openDelay = i * 40, closeDelay = (items.length - 1 - i) * 24;
    var style = { width: itemSize, height: itemSize, marginLeft: -itemSize / 2, marginTop: -itemSize / 2 };
    if (!still) {
      style.transform = dsc.open ? 'translate(' + p.x + 'px,' + p.y + 'px)' : 'translate(0px,0px) scale(.3)';
      style.transition = dsc.open
        ? 'opacity .2s ease ' + openDelay + 'ms,transform .5s cubic-bezier(.34,1.5,.64,1) ' + openDelay + 'ms,visibility 0s linear ' + openDelay + 'ms'
        : 'opacity .16s ease ' + closeDelay + 'ms,transform .24s ease ' + closeDelay + 'ms,visibility 0s linear ' + (closeDelay + 160) + 'ms';
    } else if (dsc.open) style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
    var common = {
      key: i, role: 'menuitem', className: mockyUfCx('mockyuf-ri', props.itemClassName), style: style, 'aria-label': it.label, title: it.label,
      tabIndex: dsc.open && i === 0 ? 0 : -1,
      onClick: function (e) { if (it.disabled) { e.preventDefault(); return; } if (it.onClick) it.onClick(e); dsc.close(true); }
    };
    if (it.href) return mockyUfH('a', Object.assign(common, { href: it.href }), mockyUfItemNode(it));
    return mockyUfH('button', Object.assign(common, { type: 'button', disabled: !!it.disabled }), mockyUfItemNode(it));
  });
  var own = ['items', 'icon', 'label', 'direction', 'arc', 'radius', 'size', 'itemSize', 'open', 'defaultOpen', 'onOpenChange', 'className', 'buttonClassName', 'itemClassName', 'style'];
  var rootStyle = Object.assign({ width: size, height: size }, props.style);
  return mockyUfH('div', Object.assign(mockyUfRest(props, own), {
    ref: dsc.rootRef, className: mockyUfCx('mockyuf-rad', props.className), style: rootStyle,
    'data-open': dsc.open ? '' : undefined, 'data-run': still ? undefined : 'true',
    onKeyDown: dsc.onKeyDown, onBlur: dsc.onBlur
  }),
  mockyUfH('div', { id: dsc.menuId, role: 'menu', 'aria-label': props.label || 'Actions' }, rows),
  mockyUfH('button', {
    ref: dsc.btnRef, type: 'button', className: mockyUfCx('mockyuf-fb', props.buttonClassName), 'aria-haspopup': 'menu', 'aria-controls': dsc.menuId, 'aria-expanded': dsc.open ? 'true' : 'false',
    'aria-label': props.label || 'Actions', onClick: dsc.toggle
  }, props.icon != null ? mockyUfNode(props.icon) : mockyUfSvg('plus')));
};

/* ---------- AnimatedLoader ---------- */

/* Tailwind's spacing scale (n x 4px) or an arbitrary px, from the page's own classes: the one number every variant is drawn from. A bar and a line are several sizes wide, so their width class divides. */
var mockyUfClassSize = function (cls, variant) {
  var tokens = String(cls || '').split(' ');
  var find = function (prefix) {
    for (var i = 0; i < tokens.length; i++) {
      var t = tokens[i];
      if (t.indexOf(prefix + '-') !== 0) continue;
      var rest = t.slice(prefix.length + 1);
      var n = rest.charAt(0) === '[' && rest.slice(-3) === 'px]' ? parseFloat(rest.slice(1, -3)) : parseFloat(rest) * 4;
      if (isFinite(n) && n > 0 && (rest.charAt(0) === '[' || String(parseFloat(rest)) === rest)) return n;
    }
    return 0;
  };
  var wide = variant === 'bar' ? 4 : (variant === 'line' ? 3 : 0);
  return find('size') || (wide ? (find('w') / wide || find('h')) : (find('h') || find('w')));
};

var AnimatedLoader = function (props) {
  props = props || {};
  var still = mockyUfUseStill();
  var v = mockyUfPick(mockyUfLoaderVariants, props.variant, 'spinner');
  var h = mockyUfH;
  var size = mockyUfNum(props.size != null ? props.size : (mockyUfClassSize(props.className, v) || 40), 4, 400, 40);
  var label = props.label === false ? null : (props.label != null ? String(props.label) : 'Loading');
  var text = props.text != null ? String(props.text) : (label || 'Loading');
  var det = v === 'bar' && props.progress != null && isFinite(Number(props.progress));
  var pct = det ? Math.max(0, Math.min(100, Number(props.progress))) : 0;
  var body;
  if (v === 'spinner') {
    body = h('svg', { className: 'mockyuf-sp', viewBox: '0 0 50 50', fill: 'none', stroke: 'currentColor', strokeWidth: 4, strokeLinecap: 'round', 'aria-hidden': 'true', focusable: 'false' },
      h('circle', { cx: 25, cy: 25, r: 20, opacity: 0.18 }),
      h('circle', { className: 'mockyuf-sp-arc', cx: 25, cy: 25, r: 20, pathLength: 100 }));
  } else if (v === 'dots' || v === 'jump') {
    body = [0, 1, 2].map(function (i) { return h('span', { key: i, className: 'mockyuf-dot', style: still ? undefined : { animationDelay: (i * (v === 'jump' ? 0.12 : 0.16)) + 's' } }); });
  } else if (v === 'bar') {
    body = h('span', { className: 'mockyuf-bar', 'aria-hidden': 'true' },
      h('span', { className: 'mockyuf-bar-t' }),
      h('span', { className: 'mockyuf-bar-f', 'data-det': det ? '' : undefined, style: det ? { width: pct + '%' } : undefined }));
  } else if (v === 'ripple') {
    body = [0, 1, 2].map(function (i) { return h('span', { key: i, className: 'mockyuf-rp' }); });
  } else if (v === 'line') {
    body = h('span', { className: 'mockyuf-ln', 'aria-hidden': 'true' });
  } else if (v === 'fill-text') {
    body = h('span', { className: 'mockyuf-ft', 'aria-hidden': 'true' }, h('span', { className: 'mockyuf-ft0' }, text), h('span', { className: 'mockyuf-ft1' }, text));
  } else {
    var d = props.d || 'M25 50c0-13 8-22 17-22 15 0 16 44 31 44 9 0 17-9 17-22s-8-22-17-22c-15 0-16 44-31 44-9 0-17-9-17-22z';
    body = h('svg', { viewBox: props.viewBox || '0 0 100 100', fill: 'none', stroke: 'currentColor', strokeWidth: props.strokeWidth || 4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', focusable: 'false' },
      h('path', { className: 'mockyuf-pt-t', d: d, pathLength: 100 }),
      h('path', { className: 'mockyuf-pt-d', d: d, pathLength: 100 }));
  }
  var style = Object.assign({ '--mockyuf-sz': size + 'px' }, props.style);
  var attrs = Object.assign(mockyUfRest(props, ['variant', 'size', 'label', 'text', 'progress', 'd', 'viewBox', 'strokeWidth', 'className', 'style']), {
    className: mockyUfCx('mockyuf-l', props.className), style: style, 'data-v': v, 'data-run': still ? undefined : 'true',
    role: det ? 'progressbar' : 'status'
  });
  /* A status is announced from its TEXT: an aria-label on it is read by nobody, and the drawing is hidden. */
  if (det) { attrs['aria-label'] = label || undefined; attrs['aria-valuemin'] = 0; attrs['aria-valuemax'] = 100; attrs['aria-valuenow'] = Math.round(pct); }
  return h('span', attrs, body, (!det && label) ? h('span', { className: 'mockyuf-sr' }, label) : null);
};
`

const quoted = (names: readonly string[]) => names.map((n) => `"${n}"`).join(', ')

export const UI_FEEDBACK_COMPONENTS: CapabilityComponent[] = [
  {
    name: 'AnimatedStatusButton',
    signature: '<AnimatedStatusButton onClick={async () => { await save() }}>Save</AnimatedStatusButton>  |  <AnimatedStatusButton state={s} labels={{ success: "Saved" }} />  |  <AnimatedStatusButton copy="npm i x">Copy</AnimatedStatusButton>',
    description:
      'A real <button> that reports what happened to it: it resizes around its next label, with a drawn spinner, check or cross. ' +
      `\`state\` is ${quoted(['idle', 'loading', 'success', 'error'])} when YOU drive it (\`loading={busy}\` works too). Without \`state\`, an \`onClick\` that returns a promise drives it (loading, then success or error, back to idle after \`resetAfter\` ms, 2000; 0 = stay). ` +
      '`copy="text"` makes a copy button: clipboard, then "Copied" with a check; if the browser refuses it shows the error state, never a false success; `onCopy(ok)`. ' +
      'Children are the idle label; `labels={{ idle, loading, success, error }}` set the others (defaults Loading, Done, Failed), "" = icon only; `icon` is the idle icon (an element). Style it with className (bg-*, text-*, rounded-*, px-*); default is a neutral translucent pill; `data-[state=success]:bg-emerald-600` works. `fit={false}` or a w-* class fixes the width; squeezed, the label wraps. Not for links or toggles.',
    tags: ['button', 'loading', 'success', 'error', 'copy', 'clipboard', 'state', 'submit', 'morph', 'spinner'],
  },
  {
    name: 'AnimatedHoldButton',
    signature: '<AnimatedHoldButton onConfirm={() => remove()} duration={1200} confirmedLabel="Deleted">Hold to delete</AnimatedHoldButton>',
    description:
      'Hold to confirm, for what must not happen by accident (delete, pay, send): a fill grows while it is pressed (pointer, or Space/Enter held), drains back if let go early, and `onConfirm()` fires once when full; the label then reads `confirmedLabel` ("Confirmed") for `resetAfter` ms (1800). `duration` ms, 250-8000 (1200). Children are the label: say to hold ("Hold to delete"). `hint` is the spoken instruction (English: translate it). `onProgress(0..1)`; `fillClassName` paints the fill (bg-red-500). Fits the label shown; w-* fixes it. A plain click does nothing: never where one click should do.',
    tags: ['button', 'hold', 'confirm', 'press', 'delete', 'destructive', 'long-press', 'fill'],
  },
  {
    name: 'AnimatedRollingLabel',
    signature: '<button className="…"><AnimatedRollingLabel by="letter" stagger={22}>Shop now</AnimatedRollingLabel></button>',
    description:
      `Text that rolls up into a copy of itself, piece by piece, when the pointer or focus reaches its button or link (the nearest a, button or [role=button]; \`scope="self"\` listens on the label alone). Put it INSIDE the button as its text. \`by\` is ${quoted(['letter', 'word'])} (default "letter"); \`stagger\` ms between pieces (22; 60 for words), \`duration\` ms (520). Plain text only. Hover only, ignored on touch; without motion it is the plain words. One short call to action per button, never a paragraph.`,
    tags: ['text', 'hover', 'roll', 'button', 'label', 'stagger', 'cta', 'letters'],
  },
  {
    name: 'AnimatedCartButton',
    signature: '<AnimatedCartButton target="#cart" source="#product-photo" onAdd={() => setCount((c) => c + 1)}>Add to cart</AnimatedCartButton>',
    description:
      'An add-to-cart button: on click a picture (or a dot in the button\'s colour) flies in an arc to the cart icon, which bumps, and the button says "Added" (`addedLabel`). `target` is REQUIRED: a selector, an id ("#cart" or "cart"; put it on the icon), a ref or an element; none found, no flight. `source` is the product photo\'s selector/ref where the flight starts, or `image` (a URL); `size` px (56 for a picture, 18 for the dot), `duration` ms (780). `onAdd()` fires when it LANDS: increment your count state there (the target only bumps). `onClick`, `resetAfter` (1800), `labels` and the style props of AnimatedStatusButton apply. With motion off there is no flight and `onAdd` fires at once.',
    tags: ['cart', 'basket', 'shop', 'ecommerce', 'add to cart', 'fly', 'product', 'button'],
  },
  {
    name: 'AnimatedFab',
    signature: '<AnimatedFab className="fixed bottom-6 right-6" items={[{ label: "New post", icon: <Icon.Edit />, onClick }, { label: "Upload", icon: <Icon.Upload />, href: "#" }]} />',
    description:
      `A floating action button that opens a column of labelled actions with a stagger. \`items\`: { label (required), icon (an element like <Icon.Edit />; without one the label's initial), onClick or href, disabled }. Place it with className on the root (fixed bottom-6 right-6, or inside a card). \`direction\` ${quoted(['up', 'down'])} is where the column opens ("up"); \`align\` ${quoted(['end', 'start'])}: labels left of the icons (button on the right) or right of them. \`icon\` replaces the "+"; \`label\` is the toggle's aria-label; \`open\`/\`onOpenChange\`/\`defaultOpen\` as usual. Escape, an outside click, Tab away or an item close it; arrows move between items. Opaque by default; restyle with \`buttonClassName\`, \`itemClassName\`, \`labelClassName\` (bg-*, text-*). For a fan use AnimatedRadialMenu.`,
    tags: ['fab', 'floating', 'action', 'menu', 'speed dial', 'button', 'actions', 'mobile'],
  },
  {
    name: 'AnimatedRadialMenu',
    signature: '<AnimatedRadialMenu direction="up-left" radius={96} items={[{ label: "Home", icon: <Icon.Home />, onClick }, …]} />',
    description:
      `A button whose actions fan out in an arc around it, each with a spring. \`items\`: { label (required; aria-label and tooltip), icon (an element; without one the label's initial), onClick or href, disabled }, 2-8 best. \`direction\` is where the fan opens: ${quoted(['up', 'down', 'left', 'right', 'up-left', 'up-right', 'down-left', 'down-right', 'around'])} (default "up"; a button in the bottom-right corner wants "up-left", one in the middle "around"). \`arc={[from, to]}\` degrees (0 = right, 90 = up) overrides it; \`radius\` px (96), grown so items never overlap; \`itemSize\` (44), \`size\` (56). Items overflow the button's box: leave room. \`icon\`, \`label\`, \`open\` props and class props as AnimatedFab. Icons only; for text labels use AnimatedFab.`,
    tags: ['radial', 'menu', 'fan', 'circular', 'arc', 'actions', 'floating', 'button'],
  },
  {
    name: 'AnimatedConfetti',
    signature: '<AnimatedConfetti on="click" colors={["#…"]}><button>Celebrate</button></AnimatedConfetti>  |  <AnimatedConfetti trigger={done} />  |  animatedConfetti({ origin: e, style: "cannons" })',
    description:
      `A full celebration on a canvas over the page (a purchase, a signup): paper that flutters and falls. A small tick on a button is <Animated preset="burst">. THREE WAYS: wrap a child with \`on="click"\` (bursts from the pointer); \`trigger={value}\` (bursts when it mounts truthy, and on each change to truthy); or \`animatedConfetti(options)\` from a handler. Options: \`style\` ${quoted(['burst', 'cannons', 'rain'])} (a cone; two corner cannons; a fall from the top), \`origin\` ("center", "top", "bottom", an element, selector, ref, event, or { x, y } viewport px), \`colors\` (CSS colours: the brand's), \`count\` (1-400), \`shape\` ${quoted(['mixed', 'square', 'circle', 'ribbon'])}, \`angle\` (90 = up) and \`spread\` degrees for a burst, \`scale\` (size and force, 0.4-3). With motion off nothing is drawn: never put information in it.`,
    tags: ['confetti', 'celebration', 'party', 'success', 'burst', 'canvas', 'congrats'],
  },
  {
    name: 'animatedConfetti',
    signature: 'animatedConfetti({ origin, style, colors, count })',
    description: 'The same burst as a function, for a handler or an effect: returns { stop() }, or null when nothing may move. Options as AnimatedConfetti.',
    tags: ['confetti', 'function', 'handler'],
  },
  {
    name: 'AnimatedLoader',
    signature: '<AnimatedLoader variant="dots" size={40} label="Loading" className="text-indigo-500" />',
    description:
      `A loading indicator in currentColor (colour it with text-*). \`variant\` is EXACTLY one of ${quoted(['spinner', 'dots', 'jump', 'bar', 'ripple', 'line', 'fill-text', 'path'])}: "spinner" (a ring), "dots" (three pulse), "jump" (three bounce), "bar" (indeterminate; \`progress={0-100}\` makes it determinate), "ripple" (rings spreading), "line" (draws then wipes), "fill-text" (a word filling with colour: \`text\`, sized by className), "path" (an SVG path tracing in a loop: \`d\`, \`viewBox\`, \`strokeWidth\` for your own shape; infinity by default). \`size\` px (40, or from an h-*/size-* class; the bar is 4x wide, the line 3x). \`label\` is the spoken name ("Loading"; false = none). Without motion each is a still glyph. A loading button is AnimatedStatusButton.`,
    tags: ['loader', 'spinner', 'loading', 'progress', 'dots', 'skeleton', 'wait', 'ripple', 'path'],
  },
]
