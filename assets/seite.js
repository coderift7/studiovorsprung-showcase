const wurzel = document.documentElement, $ = (s, w = document) => w.querySelector(s), $$ = (s, w = document) => [...w.querySelectorAll(s)];
const sprache = wurzel.lang, text = document.body.dataset;

// ---- request by e-mail: the page itself sends nothing
let engpass = '';
const mailto = () => `mailto:michael@hoeger.dev?subject=${encodeURIComponent(text.mailBetreff)}&body=${encodeURIComponent(text.mailText.replaceAll('\\n', '\n').replace('{engpass}', engpass))}`;
const mailSetzen = () => { $('#mailknopf').href = mailto(); };
$$('[data-mail]').forEach((a) => a.addEventListener('click', () => { if (a.dataset.engpass) { engpass = a.dataset.engpass; mailSetzen(); } }));

// ---- 3D model: loaded after the page itself is ready
let modell = null, ebene = 'alles';
const reise = $('.reise'), held = $('.held'), schritte = $$('.schritt'), pins = $$('.pin'), karten = $$('.karten button'), fragen = $$('.frage details');
let punkte = [0], hoehe = 1;
function messen() {
  hoehe = innerHeight; const oben = reise.getBoundingClientRect().top;
  punkte = [Math.max(0, held.getBoundingClientRect().bottom - oben - hoehe * 0.62), ...schritte.map((s) => s.getBoundingClientRect().top - oben)];
}
function rollen() {
  if (!modell) return;
  const y = Math.max(0, -reise.getBoundingClientRect().top);
  let i = 0; while (i < punkte.length - 2 && y >= punkte[i + 1]) i++;
  wurzel.classList.toggle('im-weg', y > punkte[0] + (punkte[1] - punkte[0]) * 0.45);
  modell.station(i + Math.min(1, Math.max(0, (y - punkte[i]) / Math.max(1, punkte[i + 1] - punkte[i]))), y);
}
function zeigeEbene(e, ausFrage) {
  ebene = e; modell?.ebene(e, ausFrage);
  karten.forEach((k) => k.setAttribute('aria-pressed', String(k.dataset.ebene === e)));
  pins.forEach((p) => p.classList.toggle('an', p.dataset.ebene === e));
}
karten.forEach((k) => k.addEventListener('click', () => {
  const e = k.dataset.ebene === ebene ? 'alles' : k.dataset.ebene; zeigeEbene(e);
  if (e !== 'alles') fragen.forEach((d) => { d.open = d.dataset.ebene === e; });
}));
fragen.forEach((d) => d.addEventListener('toggle', () => { if (d.open && modell) { modell.frage(d.dataset.ebene); } }));
async function laden() {
  if (!wurzel.classList.contains('hat3d')) return;
  try {
    // Software rendering would only stutter, so those devices keep the still image.
    const g = document.createElement('canvas').getContext('webgl2'), i = g?.getExtension('WEBGL_debug_renderer_info');
    if (!g || /swiftshader|llvmpipe|software|basic render/i.test(i ? String(g.getParameter(i.UNMASKED_RENDERER_WEBGL)) : '')) { wurzel.classList.remove('hat3d'); return; }
    g.getExtension('WEBGL_lose_context')?.loseContext();
    await import('./three.js'); await new Promise((r) => setTimeout(r));
    const { starten } = await import('./szene.js');
    modell = await starten({ canvas: $('#szene'), anker: $('#feld'), reise, marken: pins, onBereit: () => wurzel.classList.add('bereit') });
    messen(); rollen(); modell.frage(fragen.find((d) => d.open)?.dataset.ebene || 'neukunden');
    if (new URLSearchParams(location.search).has('pruefung')) window.pruefModell = modell;
    addEventListener('scroll', rollen, { passive: true });
    new ResizeObserver(() => { messen(); rollen(); }).observe(reise);
    new IntersectionObserver(([e]) => modell.sichtbar(e.isIntersecting)).observe(reise);
  } catch (f) { wurzel.classList.remove('hat3d', 'bereit'); console.warn('3D model unavailable, showing the still image.', f); }
}
const spaeter = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 900 }) : (f) => setTimeout(f, 120);
if (document.readyState === 'complete') spaeter(laden); else addEventListener('load', () => spaeter(laden), { once: true });

// ---- calculator
const geld = new Intl.NumberFormat(sprache, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }), zahl = new Intl.NumberFormat(sprache);
const r = [$('#r1'), $('#r2'), $('#r3')], o = [$('#o1'), $('#o2'), $('#o3')], leute = $('#leute');
function rechnen() {
  r[1].max = String(Math.min(10, Number(r[0].value)));
  const [g, b, p] = r.map((x) => Number(x.value)), m = b * 12;
  o[0].value = zahl.format(g); o[1].value = zahl.format(b); o[2].value = geld.format(p);
  r.forEach((x) => x.style.setProperty('--voll', `${(x.value - x.min) / Math.max(1, x.max - x.min) * 100}%`));
  $('#summe').textContent = geld.format(m * p); $('#satz').textContent = text.satz.replace('{m}', zahl.format(m));
  [...leute.children].forEach((k, i) => k.classList.toggle('da', i < m));
}
{
  const ns = 'http://www.w3.org/2000/svg';
  for (let i = 0; i < 120; i++) {
    const s = document.createElementNS(ns, 'path'), reihe = i % 5, x = 9 + Math.floor(i / 5) * 16.3, y = 8 + reihe * 38;
    s.setAttribute('d', `M${x} ${y}a4.6 4.6 0 1 0 .01 0M${x - 5.6} ${y + 27}q-.4-15 5.6-15t5.6 15q-5.6 3-11.2 0z`); leute.append(s);
  }
  r.forEach((x) => x.addEventListener('input', rechnen)); $('#rechnung').addEventListener('submit', (e) => e.preventDefault()); rechnen();
}

// ---- report sheet follows the pointer a little
const stapel = $('#stapel');
if (matchMedia('(hover:hover) and (prefers-reduced-motion: no-preference)').matches) {
  stapel.addEventListener('pointermove', (e) => { const b = stapel.getBoundingClientRect(); stapel.style.setProperty('--x', ((e.clientX - b.left) / b.width - 0.5).toFixed(3)); stapel.style.setProperty('--y', ((e.clientY - b.top) / b.height - 0.5).toFixed(3)); });
  stapel.addEventListener('pointerleave', () => { stapel.style.setProperty('--x', 0); stapel.style.setProperty('--y', 0); });
}

// ---- preview only: compare the two headline versions
const wahl = $$('[data-zeige]');
function variante(v) { wurzel.dataset.text = v; wahl.forEach((k) => k.setAttribute('aria-pressed', String(k.dataset.zeige === v))); requestAnimationFrame(() => { messen(); modell?.neuMessen(); rollen(); }); }
if (wahl.length) { wahl.forEach((k) => k.addEventListener('click', () => { variante(k.dataset.zeige); scrollTo({ top: 0 }); })); variante(new URLSearchParams(location.search).get('text') === 'b' ? 'b' : 'a'); }
mailSetzen();
