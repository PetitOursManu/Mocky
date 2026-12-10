import { CURTAIN_VARIANTS } from './Curtains'

/**
 * Working prototypes: state that survives going from one screen to another,
 * and navigation by the NAME of a page.
 *
 * WHY A STORE IN THE PARENT
 *
 * Every screen is its own sandboxed document (I2), and the demo replaces one
 * document with the next when a link is followed — so a cart filled on the
 * product page was empty again on the cart page, and "signed in" lasted until
 * the next click. A sandbox without `allow-same-origin` has no localStorage
 * either. The only thing that outlives a document is the page that holds it:
 * the store lives in the demo (`DemoPlayer`), the frame keeps a copy, and every
 * write is posted up. A new screen is born with the store in its srcDoc
 * (`window.__mockyFlowInit`) and kept current by `{__mockyCmd:'flow'}`.
 *
 * WHY A ROUTE AND NOT A SCREEN ID
 *
 * The model writes the code before the screen it links to exists — that is the
 * point of the companion screens (`lib/flows.ts`). It names the page ("cart"),
 * and the demo finds the screen that answers to that name. A route nobody
 * answers to is what Mocky reads as "create this screen".
 *
 * Outside the demo — on the canvas — the store is the frame's own and `go` asks
 * nobody: a screen still works by itself, it just goes nowhere.
 *
 * A link may also name a CURTAIN (`<FlowLink transition="iris-click">`). The
 * frame only says which one, from where and in what colour; the demo plays it
 * over the swap of one document for the next, the one place where both screens
 * can be covered at once (snippets/Curtains.ts, DemoPlayer).
 */
export const FlowSource = `var __mockyFlowStore = (function () {
  var state = {};
  try {
    var init = window.__mockyFlowInit;
    if (init && typeof init === 'object' && !Array.isArray(init)) state = init;
  } catch (_) {}
  var subs = [];
  function emit() { for (var i = 0; i < subs.length; i++) { try { subs[i](); } catch (_) {} } }
  window.addEventListener('message', function (e) {
    // Only the page that holds this frame speaks for the store.
    if (e.source !== window.parent) return;
    var d = e.data || {};
    if (d.__mockyCmd === 'flow' && d.state && typeof d.state === 'object' && !Array.isArray(d.state)) {
      state = d.state;
      emit();
    }
  });
  return {
    get: function (k) { return state[k]; },
    set: function (k, v) {
      var next = {};
      for (var key in state) next[key] = state[key];
      // JSON only: what crosses postMessage and is kept in a scenario must
      // come back the same. A function or a Date would not.
      try { next[k] = v === undefined ? undefined : JSON.parse(JSON.stringify(v)); } catch (_) { return; }
      if (next[k] === undefined) delete next[k];
      state = next;
      emit();
      if (window.__mockyPost) window.__mockyPost('flow-set', { key: String(k), value: next[k] === undefined ? null : next[k] });
    },
    subscribe: function (fn) {
      subs.push(fn);
      return function () { subs = subs.filter(function (x) { return x !== fn; }); };
    }
  };
})();

function useFlowState(key, initial) {
  var force = React.useReducer(function (n) { return n + 1; }, 0)[1];
  React.useEffect(function () { return __mockyFlowStore.subscribe(force); }, []);
  var stored = __mockyFlowStore.get(key);
  var value = stored === undefined ? initial : stored;
  var set = React.useCallback(function (next) {
    var cur = __mockyFlowStore.get(key);
    var base = cur === undefined ? initial : cur;
    __mockyFlowStore.set(key, typeof next === 'function' ? next(base) : next);
  }, [key]);
  return [value, set];
}

// Where the visitor last pressed: an iris curtain opens from the click, and
// the click is over by the time the screen's own handler calls MockyFlow.go.
// A declaration and not a bare statement: this scope is shared with the
// screen's code, and everything at its top level is a name or a function.
var __mockyFlowPress = (function () {
  var p = { x: 0, y: 0, t: 0 };
  try {
    window.addEventListener('pointerdown', function (e) { p.x = e.clientX; p.y = e.clientY; p.t = Date.now(); }, true);
  } catch (_) {}
  return p;
})();

// The colour of the thing pressed: a button's own fill when it has one, else
// its ink, else the page's. A curtain in the colour of the button that asked
// for it reads as that button opening the next screen.
function __mockyFlowInk(el) {
  var solid = function (c) {
    var m = /^rgba?\\(([^)]*)\\)$/.exec(c || '');
    if (!m) return false;
    var parts = m[1].split(/[\\s,\\/]+/).filter(Boolean);
    return parts.length < 4 || parseFloat(parts[3]) >= 0.6;
  };
  var cs = el && el.nodeType === 1 ? getComputedStyle(el) : null;
  if (cs && solid(cs.backgroundColor)) return cs.backgroundColor;
  if (cs && cs.color) return cs.color;
  var root = document.getElementById('root');
  return getComputedStyle((root && root.firstElementChild) || document.body).color;
}

// The curtain a link asked for, as the demo will read it: a name, where it
// opens from (fractions of this frame) and a colour. The demo checks all of
// it — this frame runs model-written code — and plays nothing on a name it
// does not know; outside the demo nobody reads it.
function __mockyFlowCurtain(opts, el) {
  var o = typeof opts === 'string' ? { transition: opts } : opts && typeof opts === 'object' ? opts : null;
  var name = o && (o.transition || o.variant);
  if (typeof name !== 'string' || !name) return null;
  var out = { transition: name };
  if (typeof o.direction === 'string') out.direction = o.direction;
  try {
    var w = window.innerWidth || 1, h = window.innerHeight || 1;
    var src = el || document.activeElement;
    var p = __mockyFlowPress;
    if (p.t && Date.now() - p.t < 1500) out.origin = [p.x / w, p.y / h];
    else if (src && src !== document.body && src.getBoundingClientRect) {
      var r = src.getBoundingClientRect();
      out.origin = [(r.left + r.width / 2) / w, (r.top + r.height / 2) / h];
    }
    out.color = typeof o.color === 'string' ? o.color : __mockyFlowInk(src);
  } catch (_) {}
  return out;
}

function __mockyFlowGo(route, opts, el) {
  var r = String(route == null ? '' : route).trim();
  if (!r) return;
  var msg = { route: r };
  var curtain = __mockyFlowCurtain(opts, el);
  if (curtain) for (var k in curtain) msg[k] = curtain[k];
  if (window.__mockyPost) window.__mockyPost('flow-go', msg);
  // An exported project has no Mocky above it: its own App listens for this.
  try { window.dispatchEvent(new CustomEvent('mocky:flow-go', { detail: msg })); } catch (_) {}
}

var MockyFlow = {
  go: function (route, opts) { __mockyFlowGo(route, opts, null); },
  reset: function () {
    if (window.__mockyPost) window.__mockyPost('flow-reset', {});
  }
};

function FlowLink(props) {
  var to = props.to, children = props.children, onClick = props.onClick, transition = props.transition;
  var rest = {};
  for (var k in props) { if (k !== 'to' && k !== 'children' && k !== 'onClick' && k !== 'transition') rest[k] = props[k]; }
  rest.href = '#';
  rest.onClick = function (e) {
    if (e && e.preventDefault) e.preventDefault();
    if (onClick) onClick(e);
    __mockyFlowGo(to, transition, e && e.currentTarget);
  };
  return React.createElement('a', rest, children);
}`

export const FLOW_EXPORTS = ['useFlowState', 'MockyFlow', 'FlowLink'] as const

/**
 * The rules a model is given with the kit. Printed once, after the component
 * list, wherever the pack is in scope — so an EDIT of a working prototype keeps
 * its forms submitting and its cart counting.
 */
export const FLOW_RULES = `PROTOTYPE FLOWS — this screen is part of a clickable prototype, and it must WORK, not only look right:
- Shared data goes through useFlowState(key, initial), never useState, whenever ANOTHER screen should see it. Standard keys, reuse them: "user" (the signed-in user, { name, email } or null), "cart" (array of { id, name, price, qty, image? }), "favorites" (array of ids), "filters" (object), "order" (the last order placed), "form:<name>" (the data a form submitted). Values are plain JSON.
- A sign-in form validates its fields and shows errors inline; it accepts any well-formed email with a password of 4 characters or more, shows that hint under the form in the page's own language (e.g. "Demo: any email, a password of 4+ characters"), then sets "user" and opens the next page with MockyFlow.go(...).
- A form that sends something (contact, sign-up, booking, checkout) validates, stores what was entered under "form:<name>" or "order", then opens its confirmation page with MockyFlow.go("confirmation") — or a more precise route.
- Filters, search, sorting and tabs really change what is listed (filter the array you render). They stay on the page: no navigation.
- "Add to cart" updates "cart" (increment qty when the item is already in it) and every cart badge reads its count from "cart". Opening the cart is MockyFlow.go("cart").
- A screen that SHOWS shared data reads it with useFlowState and handles the empty case: an empty cart says so and links back; a signed-out visitor sees a link to MockyFlow.go("login").
- Routes are short lowercase English words or kebab-case: "home", "login", "signup", "account", "dashboard", "catalog", "product", "cart", "checkout", "confirmation", "contact". Use a route only for a page a visitor would really go to next; Mocky creates the screens the routes name.
- One or two links that open a NEW step of the journey (a product, the checkout, the confirmation) may name the curtain the demo plays while the next screen arrives: <FlowLink to="checkout" transition="iris-click"> or MockyFlow.go("confirmation", { transition: "wipe" }). transition is exactly one of ${CURTAIN_VARIANTS.map((v) => `"${v}"`).join(', ')}; it takes the colour of the button pressed. Never on every link, never on a tab, a filter or a menu that stays on the page.
- Never use localStorage, sessionStorage, cookies, fetch or window.location: none exists in the sandbox.`
