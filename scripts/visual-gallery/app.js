var PALETTE = ['#2647A7', '#F04624', '#28945B', '#E0A800'];
var state = { variant: 'soft', motion: 'none', iconStyle: 'duotone', star: 'on', comp: '0', decor: 'on' };
/* The star, its notes, a reference line and a title that concludes (STARS,
   scripts/visual-gallery/stars.json), laid over the samples when "Vedette" is on. */
function sampleFor(fam) {
  var base = SAMPLES[fam], add = STARS[fam];
  if (state.star !== 'on' || !add) return base;
  var doc = Object.assign({}, base, { items: base.items.map(function (it, i) { return add.items && add.items[i] ? Object.assign({}, it, add.items[i]) : it; }) });
  if (add.title) doc.title = add.title;
  if (add.reference) doc.reference = add.reference;
  return doc;
}
var roots = [];
function token(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
function renderAll() {
  var ground = token('--card') || '#ffffff', ink = token('--fg') || '#141416';
  document.querySelectorAll('.mount').forEach(function (el, i) {
    if (!roots[i]) roots[i] = ReactDOM.createRoot(el);
    var fam = el.getAttribute('data-family'), key = el.getAttribute('data-sample') || fam;
    // A new key on a motion change: the entrance plays again, on screen.
    roots[i].render(React.createElement(Visual, {
      key: key + '-' + state.motion, family: fam, doc: key === fam ? sampleFor(fam) : SAMPLES[key], colors: PALETTE, ink: ink, ground: ground,
      variant: state.variant, motion: state.motion, iconStyle: state.iconStyle || undefined,
      // The family's n-th composition; a family with fewer keeps its last one.
      decor: state.decor === 'on' ? DECORS[fam] : undefined,
      // A sample may carry the drawings a model would write for it.
      motifs: SAMPLES[key].motifs, scene: SAMPLES[key].scene,
      layout: SAMPLES[key].layout || (function (l) { return l.length ? l[Math.min(l.length - 1, Number(state.comp))] : undefined; })(MOCKY_VISUAL_LAYOUTS[fam] || []),
    }));
  });
}
document.querySelectorAll('.seg').forEach(function (seg) {
  seg.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    state[seg.getAttribute('data-ctl')] = b.getAttribute('data-v');
    seg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    renderAll();
  });
});
// Follow the viewer's theme: the visuals measure their ink against the card.
try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', renderAll); } catch (e) {}
new MutationObserver(renderAll).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
renderAll();
