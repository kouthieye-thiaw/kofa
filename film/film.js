// Film KOFA, « du plat au relief ». Contrat : renderAt(t) pose tout à partir de t seul ; READY quand tout est chargé.
import { mix, part, ressort, vibre, clamp, douce, sortie } from './motion.js';
const T = await (await fetch('timing.json')).json(), S = await (await fetch('images/site.json')).json();
const B = Object.fromEntries(T.beats.map(b => [b.id, b.t]));
const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
const expo = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - 2 ** (-10 * x), carre = x => x * x, doux = x => x * x * (3 - 2 * x);
const seg = (t, a, b, e = douce) => e(part(t, a, b));
const voir = (el, v) => { const d = v ? '' : 'none'; if (el.style.display !== d) el.style.display = d; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const teinte = (a, b, k) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(mix(v, y[i], k))).join()})`; };
const TAU = Math.PI * 2;

// ---------- caméra : même transformation pour le décor (CSS) et pour la boule (projection) ----------
const cam = o => `translate3d(${o.x || 0}px,${o.y || 0}px,${o.z || 0}px) rotateX(${o.rx || 0}deg) rotateZ(${o.rz || 0}deg) scale3d(${o.s || 1},${o.s || 1},${o.s || 1})`;
function proj(o, P, x, y, z = 0) {                       // x, y mesurés depuis le centre de rotation
  const q = new DOMMatrix(cam(o)).transformPoint(new DOMPoint(x, y, z)), k = P / (P - q.z);
  return { x: 960 + q.x * k, y: 540 + q.y * k, k: k * (o.s || 1) };
}

// ---------- la boule ----------
const elB = $('#balle'), elO = $('#ombreb'), lab = $('#b-lab'), peaux = { plat: $('.plat', elB), corail: $('.corail', elB) };
function balle(p) {                                      // { x, y, r, corail, plat, sx, sy, rot, a, lab, labA }
  voir(elB, !!p && p.a !== 0); if (!p) return;
  const { x, y, r, corail = 0, plat = 0, sx = 1, sy = 1, rot = 0, a = 1 } = p;
  elB.style.opacity = a; elB.style.transform = `translate(${x}px,${y}px) rotate(${rot}deg) scale(${r / 200 * sx},${r / 200 * sy})`;
  peaux.corail.style.opacity = corail; peaux.plat.style.opacity = plat;
  lab.textContent = p.lab || ''; lab.style.opacity = p.labA ?? 1;
}
const ombre = p => { voir(elO, !!p); if (p) { elO.style.opacity = p.a; elO.style.transform = `translate(${p.x}px,${p.y}px) scale(${p.r / 150},${p.r / 150 * (p.e ?? .9)})`; } };
const ecrase = (s, f = .3) => { const e = s < 0 ? 0 : f * part(s, 0, .03) * Math.exp(-s * 13) * Math.cos(s * 24); return { sy: 1 - e, sx: 1 / Math.sqrt(1 - e) }; };
// saut à l'écran : montée freinée puis chute accélérée, étirement selon la vitesse
function saut(t, t0, t1, a, b, haut, part_ = .5) {
  const tm = mix(t0, t1, part_), p = part(t, t0, t1), m = t < tm, q = m ? part(t, t0, tm) : part(t, tm, t1);
  const y = m ? mix(a.y, haut, 1 - (1 - q) ** 2) : mix(haut, b.y, q * q), v = (m ? 1 - q : q);
  return { x: mix(a.x, b.x, p), y, r: mix(a.r, b.r, doux(p)), sy: 1 + .2 * v * part(p, 0, .08) * part(1 - p, 0, .03), sx: 1 - .1 * v * part(p, 0, .08) * part(1 - p, 0, .03) };
}

// ---------- texte en volume ----------
function volume(parent, txt, n) {
  const m = document.createElement('span'); m.className = 'mot'; m.innerHTML = `<b>${txt}</b>` + '<i></i>'.repeat(n); parent.append(m);
  const c = $$('i', m); c.forEach((e, i) => { e.textContent = txt; e.style.color = i === n - 1 ? '#222326' : teinte('#c9bcff', '#3a55e0', (i / (n - 2)) ** .8); });
  return { m, c, pose(h, a = 1, z = 0) { m.style.opacity = a; const plein = h > .5; c.forEach((e, i) => { voir(e, plein || i === n - 1); e.style.transform = `translateZ(${z + (plein ? i / (n - 1) * h : 0)}px)`; }); } };
}

// ================= A : plat, puis relief =================
const l1 = $('#a-plan .l1'), l2 = $('#a-l2'), Pa = 1900, HA = 74;
const motsA = ['Des ', 'sites ', 'web'].map(w => volume(l1, w, 26));
const pil = document.createElement('span'); pil.id = 'a-pil'; pil.innerHTML = '<i></i>'.repeat(16) + '<i class="on"></i>'; l1.append(pil);
const pilC = $$('i', pil);
const plats = volume($('#a-plats'), 'plats.', 1);
const motsA2 = ['qui ', 'ont ', 'du ', 'relief.'].map(w => volume(l2, w, 26));
const camA = t => { const k = seg(t, B.relief - .14, B.relief + .8, expo), d = part(t, B.relief, 4.6);
  return { rx: 47 * k - 5 * d * k, rz: (-21 + 9 * d) * k, s: mix(1 + .03 * part(t, 0, 2), .9 + .05 * d, k), y: 34 * k + 10 * vibre(t - B.relief, 5, 7) }; };
let pr;
function boutonA(t) {
  const o = camA(t), k = seg(t, B.relief - .14, B.relief + .5, expo), h = HA * ressort(t - B.relief + .04, 2.6, .55), g = ressort(t - B.clic - .05, 3.2, .7);
  const p = proj(o, Pa, pr.x + mix(80, 226, g) - 850, pr.y + 80 - 240, h + 40 * k);
  return { x: p.x, y: p.y, r: 62 * p.k, plat: 1 - part(t, B.clic + .05, B.clic + .3) };
}
function sceneA(t) {
  voir($('#A'), t < 4.7); if (t >= 4.7) return;
  const o = camA(t), k = seg(t, B.relief - .14, B.relief + .6, expo);
  $('#A').style.perspective = Pa + 'px'; $('#a-plan').style.transform = cam(o);
  $('#A').style.transform = `translateY(${1500 * seg(t, B.saut1 + .1, 4.6, doux)}px)`;
  $('#a-sol').style.opacity = k * .9;
  motsA.forEach((w, i) => w.pose(HA * ressort(t - B.relief + .04 - i * .05, 2.6, .55)));
  motsA2.forEach((w, i) => { const s = t - B.relief + .02 - i * .06; w.pose(HA * ressort(s, 2.6, .55), part(s, 0, .06)); });
  const f = seg(t, B.relief - .16, B.relief + .05, carre);
  voir($('#a-plats'), f < 1); $('#a-plats').style.transform = `rotateX(${-100 * f}deg)`; $('#a-plats').style.transformOrigin = '50% 80%'; $('#a-plats').style.opacity = 1 - f ** 3;
  const on = part(t, B.clic + .06, B.clic + .34), h = HA * ressort(t - B.relief + .04, 2.6, .55);
  pilC.forEach((e, i) => { const der = i === 16, ip = i / 15;
    voir(e, der || i === 15 || h > .5); e.style.transform = `translateZ(${Math.min(ip, 1) * h}px)`;
    if (der) { e.style.background = `linear-gradient(110deg,#415eee ${-10 + 10 * on}%,#b9a6ff 52%,#ffab94 96%)`; e.style.opacity = on; } else e.style.background = i === 15 ? '#d5dce9' : teinte('#c9bcff', '#2c41b8', ip); });
}

// ================= B : cinq couches =================
const tb = [1, 2, 3, 4, 5].map(i => B['couche' + i]), Pb = 2600, GAP = 172, pls = $$('.pl').map(e => ({ e, v: $('.v', e), c: $('.c', e), n: $('.n', e) })), motsB = $$('#b-mots span');
const PT = [[330, 300], [800, 610], [905, 310], [440, 338], [1135, 310]];                       // points touchés, en px de la page
const ouvre = t => t < B.ferme ? 1 : Math.max(0, 1 - seg(t, B.ferme, B.ferme + .2, x => x ** 1.6)) + .05 * Math.max(0, vibre(t - B.ferme - .2, 4, 8));
function camB(t) {
  const kf = seg(t, B.ferme + .22, B.face, douce), n = tb.slice(1).reduce((a, x) => a + seg(t, x - .55, x + .3), 0), k = ouvre(t);
  const rx = 57 * (1 - kf), zc = (-2 + n / 2) * GAP * k, s = mix(mix(1.02, .71, n / 4), 1.02, kf);
  const choc = tb.concat(B.ferme).reduce((a, x) => a + vibre(t - x, 5, 9), 0);
  return { x: 300 * (1 - kf), y: zc * s * Math.sin(rx * Math.PI / 180) + 26 * (1 - kf) + 9 * choc, rx, rz: mix(-48, -29, part(t, 4.4, 11.6)) * (1 - kf), s };
}
const zB = (i, t) => (i - 2) * GAP * ouvre(t) - (t >= tb[i] ? 24 * Math.max(0, vibre(t - tb[i], 3, 9)) : 0);
function bouleB(t) {                                       // position sur la page + hauteur
  const i = tb.findLastIndex(x => x <= t), W2 = 620, H2 = 397, r = 46; let x, y, z, q = {};
  if (i < 0) { [x, y] = PT[0]; z = zB(0, t); }
  else if (i < 4) { const p = part(t, tb[i], tb[i + 1]); x = mix(PT[i][0], PT[i + 1][0], p); y = mix(PT[i][1], PT[i + 1][1], p); z = mix(zB(i, t), zB(i + 1, tb[i + 1]), p) + 4 * 340 * p * (1 - p); q = ecrase(t - tb[i], .34); }
  else { const a = TAU * 1.75 * seg(t, B.couche5 + .08, B.saut2, x => x < .3 ? x * x / .51 : (x - .15) / .85), ex = (730 + 185 * Math.cos(a)) * 1.24, ey = (250 + 78 * Math.sin(a)) * 1.24, p = part(t, B.saut2, B.ferme);
    x = mix(ex, 905, p); y = mix(ey, 310, p); z = zB(4, t) + 4 * 640 * p * (1 - p); q = t < B.saut2 ? ecrase(t - tb[4], .34) : ecrase(t - B.ferme, .45); }
  const m = seg(t, B.ferme, B.ferme + .45, expo), o = camB(t), p = proj(o, Pb, x - W2, y - H2, z + r * (1 - m));
  return { x: p.x, y: p.y, r: mix(r, 142.6, m) * p.k, corail: part(t, tb[1] - .02, tb[1] + .14), ...q, a: 1 - part(t, B.face - .3, B.face) };
}
function sceneB(t) {
  const v = t > 4.2 && t < B.accueil + .5; voir($('#Bs'), v); if (!v) return;
  const o = camB(t), k = ouvre(t), kf = seg(t, B.ferme + .22, B.face), el = $('#b-page'); $('#Bs').style.perspective = Pb + 'px';
  if (t < B.accueil) { el.style.transform = `translateY(${1150 * (1 - seg(t, 4.3, 5, sortie))}px) ` + cam(o); $('#Bs').style.opacity = 1; }
  else { const c = camC(t), q = proj(c.o, Pc, 688 - c.fx, 925 - c.fy), s = 730 * c.o.s / 1240; el.style.transform = `translate(${q.x - 960}px,${q.y - 540}px) scale(${s})`; $('#Bs').style.opacity = 1 - part(t, B.accueil + .1, B.accueil + .22); }
  pls.forEach((p, i) => {
    const dx = i ? 1900 * (1 - seg(t, tb[i] - .62, tb[i] - .06, expo)) : 0, vu = t > tb[i] - .62 || !i; voir(p.e, vu); if (!vu) return;
    const s = t - tb[i], suiv = i < 4 ? seg(t, tb[i + 1] - .1, tb[i + 1] + .3) : 0;
    p.e.style.transform = `translate3d(${dx}px,0,${zB(i, t)}px)`; p.e.style.opacity = part(t, tb[i] - .62, tb[i] - .4) * 1 || (i ? 0 : 1);
    p.v.style.opacity = clamp(k); p.n.style.opacity = s < 0 ? 0 : Math.exp(-s * 2.6) * clamp(k);
    const R = 1350 * seg(s, 0, .6, sortie); p.c.style.clipPath = R >= 1349 ? '' : `circle(${R}px at ${PT[i][0]}px ${PT[i][1]}px)`; voir(p.c, s >= 0);
    p.c.style.opacity = i === 4 ? clamp(k) : mix(1, mix(1, [.62, .8, .92, 1][i], suiv), clamp(k));
  });
  pls[3].c.style.color = teinte('#222326', '#ffffff', clamp(k)); $('.texte small').style.color = teinte('#a85a3d', '#ffc4b0', clamp(k));
  $('#b-ell').style.strokeDashoffset = -t * 4; $('#b-vol').style.strokeDashoffset = -t * 5;
  $('.flacon').style.opacity = t < B.ferme ? .95 : 1;
  motsB.forEach((e, i) => { const a = seg(t, tb[i], tb[i] + .4, expo), z = seg(t, i < 4 ? tb[i + 1] : B.saut2 + .3, (i < 4 ? tb[i + 1] : B.saut2 + .3) + .3, expo); voir(e, a > 0 && z < 1); e.style.transform = `translateY(${200 * (1 - a) - 200 * z}px)`; });
}

// ================= C : le vrai site =================
const Pc = 1700, pageC = $('#c-page'), bandes = [];
$('#c-bord').style.height = S.hauteur + 'px';
for (let i = 0; i < S.bandes; i++) { const im = new Image(); im.src = `images/site-${i}.jpg`; im.style.top = i * 1000 + 'px'; pageC.append(im); bandes.push(im); }
const omC = document.createElement('div'); omC.className = 'ombre'; omC.style.cssText = 'width:300px;height:300px;margin:-150px 0 0 -150px'; pageC.append(omC);
const tc = [B.saut3, B.pente1, B.pente2, B.pente3, B.pente4], PC = [[873, 800], [940, 1890], [480, 3560], [960, 5250], [450, 7330]];
const cle = [[B.saut3, 470], [B.pente1, 1800], [B.pente2, 3480], [B.pente3, 5230], [B.pente4, 7120], [19.2, 8250]];
function suivi(t) { if (t <= cle[0][0]) return 470;   const i = Math.min(cle.findLastIndex(c => c[0] <= t), cle.length - 2), pt = j => cle[clamp(j, 0, cle.length - 1)], [t0, y0] = pt(i), [t1, y1] = pt(i + 1), d = t1 - t0, p = part(t, t0, t1);
  const m = j => j <= 0 ? 0 : (pt(j + 1)[1] - pt(j - 1)[1]) / (pt(j + 1)[0] - pt(j - 1)[0]), h = [2 * p ** 3 - 3 * p * p + 1, p ** 3 - 2 * p * p + p, -2 * p ** 3 + 3 * p * p, p ** 3 - p * p];
  return h[0] * y0 + h[1] * d * m(i) + h[2] * y1 + h[3] * d * m(i + 1); }
function camC(t) {
  const z = seg(t, B.accueil, B.accueil + .8), k = seg(t, B.saut3 - .1, B.pente1 + .1), choc = tc.slice(1).reduce((a, x) => a + vibre(t - x, 5, 9), 0);
  return { fx: mix(688, 720, z), fy: mix(925, 436, z) + (suivi(t) - 470) + 34 * k, o: { rx: 50 * k, rz: (-17 + 26 * seg(t, B.pente1, B.pente4 + .8, doux)) * k, s: mix(1265 / 730, 1.345, z) - .08 * k, y: 60 * k + 9 * choc } };
}
function bouleC(t) {
  const c = camC(t), i = Math.min(tc.findLastIndex(x => x <= t), 3), p = part(t, tc[i], tc[i + 1]), av = i ? p : p ** 1.6, x = mix(PC[i][0], PC[i + 1][0], av), y = mix(PC[i][1], PC[i + 1][1], av), r = mix(52, 70, seg(t, tc[0], tc[1])), h = 4 * [330, 300, 300, 290][i] * p * (1 - p);
  const q = proj(c.o, Pc, x - c.fx, y - c.fy, h + r);
  return { x: q.x, y: q.y, r: r * q.k, corail: 1, sol: [x, y, h], ...(i || p > .9 ? ecrase(t - tc[i], .32) : {}) };
}
function sceneC(t) {
  const v = t >= B.accueil && t < 19.5; voir($('#C'), v); if (!v) return;
  const c = camC(t); $('#C').style.perspective = Pc + 'px'; $('#C').style.opacity = part(t, B.accueil, B.accueil + .14); pageC.style.transform = cam(c.o) + ` translate(${-c.fx}px,${-c.fy}px)`;
  bandes.forEach((b, i) => voir(b, (i + 1) * 1000 > c.fy - 2700 && i * 1000 < c.fy + 1300));
  const k = seg(t, B.saut3, B.pente1); $('#c-brume').style.background = `linear-gradient(180deg, rgba(206,224,255,${.96 * k}) 0%, rgba(214,228,255,${.6 * k}) 16%, rgba(228,236,255,0) 40%)`;
  const b = t >= B.saut3 && t < B.pente4 + .02 ? bouleC(t).sol : null; voir(omC, !!b); if (b) { const g = 1 + b[2] / 500; omC.style.transform = `translate(${b[0]}px,${b[1]}px) scale(${.62 * g})`; omC.style.opacity = .85 / g ** 1.6; }
}

// ================= D : cinq services =================
const D = ['identite', 'dev', 'motion', 'shop', 'seo'].map((n, i) => ({ el: $('#d' + (i + 1)), t: B[n], fin: [B.dev, B.motion, B.shop, B.seo, B.langue][i], h: $(`#d${i + 1} h2 span`) }));
const A1 = { x: 1300, y: 440, r: 110 }, A3 = { x: 560, y: 720, r: 46 }, A4 = { x: 1165, y: 304, r: 132 }, A5 = { x: 518, y: 195, r: 38 }, AE = { x: 800, y: 780, r: 134 };
const iris = (el, t, t0, x, y, d = .5) => { const R = 2300 * seg(t, t0, t0 + d, q => q ** 1.7); voir(el, t >= t0); el.style.clipPath = R >= 2299 ? '' : `circle(${R}px at ${x}px ${y}px)`; };
const marque = el => { el.innerHTML = '<div class="f" style="position:absolute;inset:0;background:radial-gradient(circle at 32% 28%,#fff 0%,#ffd9cb 18%,#ffa48a 46%,#b9a6ff 80%,#8c78f2 100%)"></div><svg viewBox="0 0 32 32" style="position:absolute;inset:0" fill="none" stroke="#ebf0f8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M11 9v14" pathLength="1" stroke-dasharray="1 2"/><path d="M21 9l-7 7 7 7" pathLength="1" stroke-dasharray="1 2"/></svg>'; Object.assign(el.style, { position: 'absolute', background: '#1f2025', overflow: 'hidden' }); const f = $('.f', el), ps = $$('path', el);
  return (s, x, y, a, b) => { const m = seg(s, .04, .36, expo), c = mix(a, b, ressort(s, 2.6, .6)); Object.assign(el.style, { left: x - c / 2 + 'px', top: y - c / 2 + 'px', width: c + 'px', height: c + 'px', borderRadius: mix(50, 28, m) + '%' }); f.style.opacity = 1 - part(s, .05, .3); ps.forEach((p, i) => { const q = seg(s, .3 + i * .14, .56 + i * .16); p.style.strokeDashoffset = 1 - q; p.style.opacity = q > 0 ? 1 : 0; }); }; };
const mk1 = marque($('#d1 .mk')), mk2 = marque($('#g .mk')), g1 = $$('#d1-g > *'); g1.forEach(e => e.style.strokeDasharray = '1 2');
const CODE = [['f', 'kofa'], ['', '({\n'], ['', '  design: '], ['s', '’sur-mesure’'], ['', ',\n  rapide: '], ['n', 'true'], ['', ',\n  accessible: '], ['n', 'true'], ['', ',\n})']], coul = { f: '#8ea2ff', s: '#ffab94', n: '#5fe03a', '': '#ebf0f8' };
const cars = []; { let r = 0, c = 0; for (const [k, s] of CODE) for (const ch of s.replace(/’/g, "'")) { const e = document.createElement('span'); e.textContent = ch; e.style.color = coul[k]; $('#d2 pre').append(e); if (ch === '\n') { r++; c = 0; } else c++; cars.push({ e, r, c }); } }
const LC = .60205 * 80, caret = t => { const n = Math.floor(cars.length * part(t, B.dev + .08, B.dev + 1.08)), q = n ? cars[n - 1] : { r: 0, c: 0 }; return { n, x: 300 + q.c * LC + 40, y: 104 + q.r * 120 + 62, r: 29 }; };
const bez = (() => { const f = (u, a, b) => 3 * (1 - u) ** 2 * u * a + 3 * (1 - u) * u * u * b + u ** 3; return x => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; f(m, .22, .36) < x ? a = m : b = m; } return [a, f(a, 1, 1)]; }; })();
const surCourbe = t => { const x = part(t, B.motion + .08, B.motion + 1.05), [u, y] = bez(x); return { u, x: mix(560, 1660, x), y: mix(720, 200, y), r: 46 }; };
const fant = Array.from({ length: 14 }, () => { const e = document.createElement('div'); e.className = 'orb'; e.style.cssText = 'width:92px;height:92px;left:0;top:0'; $('#d3-f').append(e); return e; });
const REQ = 'votre marque', res = $$('#d5 .res');
function scenesD(t) {
  D.forEach((d, i) => { const v = t >= d.t && t < d.fin + .55; voir(d.el, v); if (!v) return; const o = [A1, caret(d.t), A3, A4, A5][i]; iris(d.el, t, d.t, o.x, o.y);
    d.h.style.transform = `translateY(${210 * (1 - seg(t, d.t + .16, d.t + .56, expo))}px)`; });
  if (t >= D[0].t && t < D[0].fin + .55) { const s = t - D[0].t; mk1(s, A1.x, A1.y, 220, 400); g1.forEach((e, i) => e.style.strokeDashoffset = 1 - seg(s, .04 + i * .05, .6 + i * .05, sortie)); }
  if (t >= D[1].t && t < D[1].fin + .55) { const { n } = caret(t); cars.forEach((c, i) => c.e.style.visibility = i < n ? '' : 'hidden'); }
  if (t >= D[2].t && t < D[2].fin + .55) { const q = surCourbe(t); let L = 0; { const c = $('#d3-c'), tot = c.getTotalLength(); if (!c._l) { c._l = []; let k = 0; for (let i = 0; i <= 400; i++) { const w = c.getPointAtLength(tot * i / 400); c._l.push([w.x, i / 400]); } } const j = c._l.findIndex(w => w[0] >= q.x); L = j < 0 ? 1 : c._l[j][1]; c.style.strokeDasharray = '1000 2000'; c.style.strokeDashoffset = 1000 * (1 - L); c.style.opacity = L > .002 ? 1 : 0; }
    fant.forEach((e, i) => { const w = surCourbe(t - (i + 1) * .028); e.style.transform = `translate(${w.x - 46}px,${w.y - 46}px) scale(${1 - i * .045})`; e.style.opacity = t - (i + 1) * .028 > B.motion + .08 && Math.hypot(w.x - q.x, w.y - q.y) > 6 ? .36 * (1 - i / 14) : 0; }); }
  if (t >= D[3].t && t < D[3].fin + .55) { const s = t - D[3].t, c = seg(s, .02, .5, expo), ap = part(s, .42, .5) - part(s, .52, .66), v = part(s, .5, 1), arr = s - 1;
    $('#d4 .prod').style.transform = `translateY(${620 * (1 - c)}px)`; $('#d4 .aj').style.transform = `scale(${1 - .08 * ap})`;
    const b = 1 + .16 * Math.max(0, vibre(arr, 3, 7)) * 1.6, cc = seg(s, .15, .55, expo); $('#d4 .pan').style.transform = `scale(${cc * b})`; $('#d4 .nb').style.transform = `scale(${cc * b})`;
    const r = seg(arr, 0, .3, expo); $$('#d4 .nb i').forEach((e, i) => e.style.transform = `translateY(${78 * (i - r)}px)`);
    const o = $('#d4-o'); voir(o, v > 0 && v < 1); o.style.transform = `translate(${mix(1165, 1675, v) - 45}px,${mix(620, 235, v) - 4 * 250 * v * (1 - v) - 45}px) scale(${mix(1.1, .55, v)})`; }
  if (t >= D[4].t && t < D[4].fin + .55) { const s = t - D[4].t, l = $('#d5-l'); l.style.opacity = part(s, .02, .12) - part(t, B.langue - .24, B.langue - .16); l.style.transform = `scale(${mix(.6, 1, ressort(s, 3, .6))})`;
    const n = Math.floor((REQ.length + 1) * part(s, .12, .55)); $('#d5 .bar span').textContent = REQ.slice(0, n); $('#d5 .bar').style.transform = `scaleX(${seg(s, .0, .3, expo) * .06 + .94})`;
    const m = seg(s, .66, 1.02, douce), Y = [320, 456, 592]; res.forEach((e, i) => { const a = seg(s, .4 + i * .05, .75 + i * .05, expo), y = i === 2 ? mix(Y[2], Y[0], m) : mix(Y[i], Y[i + 1], m); e.style.top = y + 'px'; e.style.opacity = a; e.style.transform = `translateY(${60 * (1 - a)}px) scale(${i === 2 ? 1 + .05 * Math.sin(Math.PI * m) : 1})`; e.style.zIndex = i === 2 ? 2 : 1; }); }
}

// ================= E : français, anglais =================
const mots = (el, L) => L.flatMap((l, j) => { const d = document.createElement('div'); el.append(d); return l.split(/(?<= )/).map(w => { const s = document.createElement('span'); s.textContent = w; d.append(s); return s; }); });
const fr = mots($('#e-fr'), ['Votre prochain site', 'mérite du relief.']), en = mots($('#e-en'), ['Your next website', 'deserves real depth.']);
const glisse = t => ressort(t - B.en, 2.6, .72);
const posE = t => ({ x: AE.x + 320 * glisse(t), y: AE.y, r: AE.r });
function sceneE(t) {
  const v = t >= B.langue && t < 30.4; voir($('#E'), v); if (!v) return;
  const o = volE(B.langue); iris($('#E'), t, B.langue, o.x, o.y);
  const g = clamp(glisse(t)), e = seg(t, B.langue + .1, B.langue + .5, expo), z = 1 + .03 * vibre(t - B.fr, 4, 8);
  $('#e-txt').style.scale = 1 + .035 * part(t, B.langue + .2, B.saut4 + .4) ** 1.3;   // avance lente : jamais d'arrêt complet
  $('#e-tog').style.transform = `scale(${e * z})`; $('#e-tog').style.background = `linear-gradient(100deg, ${teinte('#415eee', '#7f8cf5', g)}, ${teinte('#8b8cf8', '#c3a4f0', g)} 50%, ${teinte('#b9a6ff', '#ffab94', g)})`;
  fr.forEach((s, i) => { const a = seg(t, B.langue + .12 + i * .05, B.langue + .6 + i * .05, expo), f = seg(t, B.en + i * .035, B.en + .2 + i * .035, carre); s.style.transform = `translateY(${120 * (1 - a)}px) rotateX(${95 * f}deg)`; s.style.opacity = a * (f < 1 ? 1 : 0); });
  en.forEach((s, i) => { const a = seg(t, B.en + .16 + i * .035, B.en + .56 + i * .035, expo); s.style.transform = `rotateX(${-95 * (1 - a)}deg)`; s.style.opacity = a > 0 ? 1 : 0; });
}
const volE = t => saut(t, B.langue - .22, B.fr, A5, AE, 60, .42);

// ================= F : K O F A =================
const Pf = 2100, fp = $('#f-plan'), HF = 150; fp.innerHTML = '<div id="f-sol" style="position:absolute;left:50%;top:50%;width:5600px;height:5600px;margin:-2800px 0 0 -2800px;background:radial-gradient(circle,rgba(142,162,255,.5) 2.6px,transparent 3.2px) 0 0/64px 64px;-webkit-mask:radial-gradient(closest-side,#000 15%,transparent 80%)"></div>';
const onde = [0, 1, 2].map(() => { const e = document.createElement('div'); e.style.cssText = 'position:absolute;width:1000px;height:1000px;margin:-500px 0 0 -500px;border-radius:50%'; fp.append(e); return e; });
const omF = document.createElement('div'); omF.className = 'ombre'; omF.style.cssText = 'width:760px;height:760px;margin:-380px 0 0 -380px'; fp.append(omF);
const LF = ['K', 'O', 'F', 'A'].map(c => volume(fp, c, 44)); LF.forEach(w => w.c.at(-1).style.color = '#f4f6fc'); LF.forEach(w => w.c.forEach((e, i) => { if (i < 43) e.style.color = teinte('#7d6be0', '#4a63f0', i / 42); }));
let oF;
const chocF = t => [B.K, B.F, B.A].reduce((a, x) => a + vibre(t - x, 6, 10), 0) + 2.4 * vibre(t - B.O, 5, 7);
const camF = t => { const d = seg(t, 29.8, 34.2, doux); return { rx: mix(60, 20, d), rz: mix(-30, -3, d), s: mix(.72, .8, d), y: mix(40, 10, d) + 12 * chocF(t), x: 0 }; };
function bouleF(t) { const p = part(t, B.O - .5, B.O), rl = 214, z = 2300 * (1 - p * p), o = camF(t), q = proj(o, Pf, oF.x - 940, oF.y - 280, z + rl * .92), e = ecrase(t - B.O, .3);
  return { x: q.x, y: q.y, r: rl * q.k, corail: 1, ...e, z }; }
function sceneF(t) {
  const v = t >= B.saut4 + .1 && t < B.carte + .6; voir($('#Fs'), v); if (!v) return;
  iris($('#Fs'), t, B.saut4 + .1, 1120, 780, .55); $('#Fs').style.perspective = Pf + 'px'; $('#f-cam').style.perspective = Pf + 'px'; fp.style.transform = cam(camF(t));
  [[LF[0], B.K], [LF[2], B.F], [LF[3], B.A]].forEach(([w, x]) => { const p = part(t, x - .3, x), s = t - B.O; w.pose(HF, 1, 1500 * (1 - p * p) + 60 * Math.max(0, vibre(s, 2.4, 6))); voir(w.m, true); if (p <= 0) w.m.style.opacity = 0; });
  LF[1].m.style.opacity = 0;
  onde.forEach((e, i) => { const q = seg(t, B.O + i * .13, B.O + 1.3 + i * .13, sortie); voir(e, q > 0 && q < 1); e.style.left = oF.x + 'px'; e.style.top = oF.y + 'px'; e.style.transform = `scale(${.4 + 2.6 * q})`; e.style.boxShadow = `inset 0 0 0 ${9 * (1 - q) + 1}px rgba(255,171,148,${.9 * (1 - q)})`; });
  const b = t > B.O - .5; voir(omF, b); if (b) { const z = bouleF(t).z / 2300; omF.style.left = oF.x + 'px'; omF.style.top = oF.y + 'px'; omF.style.transform = `scale(${1 + z})`; omF.style.opacity = 1 - .85 * z; }
}

// ================= G : carte de fin =================
const AG = { x: 638, y: 430, r: 96 }, kf = $$('#g .kf i');
function sceneG(t) {
  voir($('#g'), t >= B.carte); if (t < B.carte) return;
  const b = bouleF(B.carte), s = t - B.logo; iris($('#g'), t, B.carte, b.x, b.y, .6); voir($('#g .mk'), s >= 0); if (s >= 0) mk2(s, AG.x, AG.y, 192, 208);
  kf.forEach((e, i) => e.style.transform = `translateY(${270 * (1 - seg(s, .06 + i * .06, .62 + i * .06, expo))}px)`);
  $('#g .sl span').style.transform = `translateY(${90 * (1 - seg(s, .42, .95, expo))}px)`;
  const m = seg(s, .72, 1.25, expo); $('#g .ml').style.opacity = part(s, .72, .85); $('#g .ml').style.transform = `translate(-50%,${46 * (1 - m)}px) scale(${mix(.9, 1, m)})`;
  const q = seg(s, .95, 1.45, expo); $('#g .ps').style.opacity = part(s, .95, 1.15); $('#g .ps').style.transform = `translateY(${30 * (1 - q)}px)`;
  const w = t - B.carte; $('#g1').style.transform = `translate(${40 * Math.sin(w * .9)}px,${30 * w * .4}px)`; $('#g2').style.transform = `translate(${-26 * w}px,${22 * Math.sin(w)}px)`; $('#g3').style.transform = `translate(${30 * w - 60}px,${-14 * w}px)`;
}

// ================= la boule, d'un bout à l'autre =================
function trajet(t) {
  if (t < B.saut1) { const p = boutonA(t), e = part(t, B.saut1 - .2, B.saut1 - .04); return { ...p, sy: 1 - .22 * e, sx: 1 + .1 * e, y: p.y + 14 * e }; }
  if (t < B.couche1) return { ...saut(t, B.saut1, B.couche1, boutonA(B.saut1), bouleB(B.couche1), 250, .56), corail: 0 };
  if (t < B.face) return bouleB(t);
  if (t < B.saut3) return null;
  if (t < B.pente4) return bouleC(t);
  if (t < B.identite) return { ...saut(t, B.pente4, B.identite, bouleC(B.pente4 - 1e-4), A1, 130, .5), corail: 1 };
  if (t < B.identite + .08) return null;
  if (t < B.dev - .3) return null;
  if (t < B.dev) { const p = part(t, B.dev - .3, B.dev), a = caret(B.dev); return { ...saut(t, B.dev - .3, B.dev, { ...A1, r: 0 }, a, 120, .4), r: mix(0, 29, seg(p, 0, .5)) + 26 * Math.sin(Math.PI * p), corail: 1 }; }
  if (t < B.motion - .32) return { ...caret(t), corail: 1 };
  if (t < B.motion) return { ...saut(t, B.motion - .32, B.motion, caret(B.motion - .32), A3, 420, .45), corail: 1 };
  if (t < B.shop - .4) return { ...surCourbe(t), corail: 1, ...ecrase(t - B.motion, .2) };
  if (t < B.shop) return { ...saut(t, B.shop - .4, B.shop, surCourbe(B.shop - .4), A4, 80, .4), corail: 1 };
  if (t < B.seo - .34) return { ...A4, corail: 1, ...ecrase(t - B.shop, .26), y: A4.y + 7 * Math.sin((t - B.shop) * 4) };
  if (t < B.seo) return { ...saut(t, B.seo - .34, B.seo, { ...A4, y: A4.y + 7 * Math.sin((B.seo - .34 - B.shop) * 4) }, A5, 70, .45), corail: 1 };
  if (t < B.langue - .22) return { ...A5, corail: 1, a: 1 - part(t, B.seo, B.seo + .12) };
  if (t < B.fr) return { ...volE(t), corail: 1 - part(t, B.langue + .1, B.fr - .05) };
  if (t < B.saut4) { const g = glisse(t), e = part(t, B.saut4 - .2, B.saut4 - .03), v = Math.min(.3, Math.abs(glisse(t + .01) - glisse(t - .01)) * 2.2); const q = ecrase(t - B.fr, .26); return { ...posE(t), sx: q.sx * (1 + v) * (1 + .1 * e), sy: q.sy * (1 - v * .5) * (1 - .2 * e), y: AE.y + 24 * e, lab: g < .5 ? 'FR' : 'EN', labA: part(t, B.fr + .02, B.fr + .16) * clamp(Math.abs(g - .5) * 4) * (1 - part(t, B.saut4 - .1, B.saut4)) }; }
  if (t < B.O - .5) { const p = part(t, B.saut4, B.saut4 + .5), a = posE(B.saut4); return p >= 1 ? null : { x: a.x, y: a.y - 1300 * (1 - (1 - p) ** 1.6), r: a.r * (1 + .3 * p), sy: 1.18, sx: .92, corail: part(p, .1, .6) }; }
  if (t < B.carte) { const b = bouleF(t), e = part(t, B.carte - .2, B.carte - .02); return { ...b, sy: b.sy * (1 - .09 * e), sx: b.sx * (1 + .05 * e) }; }
  if (t < B.logo) return { ...saut(t, B.carte, B.logo, bouleF(B.carte), AG, 210, .42), corail: 1 };
  return null;
}

window.trajet = trajet;
window.renderAt = t => {
  // fonds
  $('#blanc').style.opacity = 1 - seg(t, B.relief - .1, B.relief + .5, expo); voir($('#blanc'), t < 3);
  const n = seg(t, B.saut1 + .1, 4.6, doux); voir($('#nuit'), n > 0 && t < 12.4); $('#nuit').style.transform = `translateY(${-1780 * (1 - n)}px)`;
  voir($('#ciel2'), t >= B.ferme && t < 20); if (t >= B.ferme && t < 20) { const q = bouleB(B.ferme); iris($('#ciel2'), t, B.ferme, q.x, q.y, .7); }
  sceneA(t); sceneB(t); sceneC(t); scenesD(t); sceneE(t); sceneF(t); sceneG(t);
  const p = trajet(t); balle(p && p.r > .5 ? p : null);
  // ombre portée à l'écran, pour le bouton FR / EN
  ombre(p && t > B.langue + .35 && t < B.saut4 + .1 ? { x: p.x, y: AE.y + 150, r: AE.r * .95, a: .55 * part(p.y, 250, AE.y), e: .8 } : null);
  // curseur du début
  const c = $('#cur'), g = seg(t, .05, B.clic - .12), k = boutonA(0); voir(c, t < B.relief + .15);
  c.style.transform = `translate(${mix(1560, k.x + 8, g)}px,${mix(1010, k.y + 6, g) - 60 * Math.sin(Math.PI * g)}px) scale(${1 - .16 * (part(t, B.clic - .07, B.clic) - part(t, B.clic + .02, B.clic + .14))})`; c.style.opacity = 1 - part(t, B.relief - .08, B.relief + .12);
};

// ---------- chargement ----------
await document.fonts.load('600 100px Inter'); await document.fonts.load('400 20px Inter'); await document.fonts.ready;
await Promise.all(bandes.map(i => i.decode()));
pr = { x: l1.offsetLeft + pil.offsetLeft, y: l1.offsetTop + pil.offsetTop };
{ const o = LF[1].m; oF = { x: o.offsetLeft + o.offsetWidth / 2, y: 280 }; }
renderAt(0); window.READY = true;
if (!location.search.includes('render')) { const t0 = performance.now(); (function lire() { renderAt(((performance.now() - t0) / 1000) % T.duration); requestAnimationFrame(lire); })(); }
