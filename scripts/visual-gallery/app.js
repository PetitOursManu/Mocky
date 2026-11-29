var PALETTE = ['#2647A7', '#F04624', '#28945B', '#E0A800'];
var state = { look: 'flat', variant: 'soft', motion: 'none', iconStyle: 'duotone', star: 'on', comp: '0', decor: 'on' };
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
    var fam = el.getAttribute('data-family');
    // A new key on a motion change: the entrance plays again, on screen.
    roots[i].render(React.createElement(Visual, {
      key: fam + '-' + state.motion, family: fam, doc: sampleFor(fam), colors: PALETTE, ink: ink, ground: ground,
      look: state.look, variant: state.variant, motion: state.motion, iconStyle: state.iconStyle || undefined,
      // The family's n-th composition; a family with fewer keeps its last one.
      decor: state.decor === 'on' ? DECORS[fam] : undefined,
      layout: (function (l) { return l.length ? l[Math.min(l.length - 1, Number(state.comp))] : undefined; })(MOCKY_VISUAL_LAYOUTS[fam] || []),
    }));
  });
}
/* The Charts pack: what a dashboard or an app screen draws with <BarChart>,
   <LineChart>... -- the gallery's own palette, one sample each. */
var CHART_SAMPLES = {
  BarChart: { data: [{ label: 'Jan', value: 42 }, { label: 'Feb', value: 58 }, { label: 'Mar', value: 35 }, { label: 'Apr', value: 71 }, { label: 'May', value: 64 }], height: 220 },
  LineChart: { data: [{ label: 'Mon', value: 12 }, { label: 'Tue', value: 19 }, { label: 'Wed', value: 15 }, { label: 'Thu', value: 27 }, { label: 'Fri', value: 24 }, { label: 'Sat', value: 33 }], height: 220 },
  DonutChart: { data: [{ label: 'Tickets', value: 54 }, { label: 'Bar', value: 26 }, { label: 'Merch', value: 20 }], size: 200 },
  Sparkline: { data: [3, 5, 4, 8, 6, 9, 7, 11, 10, 14], width: 240, height: 60 },
  ProgressRing: { value: 72, size: 160 },
};
var CHARTS = { BarChart: BarChart, LineChart: LineChart, DonutChart: DonutChart, Sparkline: Sparkline, ProgressRing: ProgressRing };
var chartRoots = [];
function renderCharts() {
  document.querySelectorAll('.chart-mount').forEach(function (el, i) {
    if (!chartRoots[i]) chartRoots[i] = ReactDOM.createRoot(el);
    var name = el.getAttribute('data-chart');
    chartRoots[i].render(React.createElement(CHARTS[name], Object.assign({ colors: PALETTE }, CHART_SAMPLES[name])));
  });
}
renderCharts();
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
