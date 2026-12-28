// Fonctions de mouvement. Toutes dépendent du temps seul : aucun état, aucun hasard non semé.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const part = (t, a, b) => clamp((t - a) / (b - a));              // avancement 0..1 entre deux instants
export const entree = x => x ** 3, sortie = x => 1 - (1 - x) ** 3;
export const douce = x => x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2;
// Ressort de 0 vers 1. s = secondes depuis le départ, hz = vitesse, z = amortissement (plus bas = plus de rebond).
export function ressort(s, hz = 2.5, z = .5) {
  if (s <= 0) return 0;
  const w = 2 * Math.PI * hz; if (z >= 1) return 1 - Math.exp(-w * s) * (1 + w * s);
  const d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * s) * (Math.cos(d * s) + z * w / d * Math.sin(d * s));
}
// Vibration après un choc : part de 0, oscille, s'éteint.
export const vibre = (s, hz = 5, k = 9) => s <= 0 ? 0 : Math.exp(-k * s) * Math.sin(2 * Math.PI * hz * s);
// Hasard reproductible : alea(7) donne toujours le même nombre entre 0 et 1.
export function alea(i) { let x = (Math.imul(i | 0, 374761393) + 668265263) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; }
// Instants d'un événement de timing.json, et temps écoulé depuis le dernier.
export const instants = (T, nom) => T.events.filter(e => e.nom === nom).map(e => e.t);
export function depuis(T, nom, t) {
  const d = instants(T, nom).map(e => T.loop ? (t - e + 2 * T.duration) % T.duration : t - e).filter(x => x >= 0);
  return d.length ? Math.min(...d) : Infinity;
}
