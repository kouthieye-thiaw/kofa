#!/usr/bin/env node
// Fabrique en/index.html à partir de index.html et de outils/en.json.
//   node outils/traduire.mjs           écrit la page anglaise
//   node outils/traduire.mjs --test    vérifie seulement qu'elle est à jour et complète
// Après toute modification d'un texte de index.html : corriger en.json, puis relancer.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const lire = f => fs.readFileSync(path.join(racine, f), 'utf8');
const dico = Object.entries(JSON.parse(lire('outils/en.json')));
const erreurs = [];

// 1. textes : du plus long au plus court, pour qu'un mot court n'entame pas une phrase
let page = lire('index.html');
const poses = [];
for (const [fr, en] of dico.sort((a, b) => b[0].length - a[0].length)) {
  if (!page.includes(fr)) { erreurs.push(`introuvable dans index.html : ${fr}`); continue; }
  page = page.replaceAll(fr, `\u0001${poses.push(en) - 1}\u0002`);
}
page = page.replace(/\u0001(\d+)\u0002/g, (_, i) => poses[i]);

// 2. langue, chemins, bascule
page = page
  .replace('<html lang="fr">', '<html lang="en">')
  .replace('content="fr_FR"', 'content="en_GB"')
  .replace(/(href|src|content|poster)="(css|js|fonts|img|video)\//g, '$1="../$2/')
  .replace(/url\(img\//g, 'url(../img/')
  .replace('hreflang="fr" href="index.html"', 'hreflang="fr" href="../index.html"')
  .replace('hreflang="en" href="en/index.html"', 'hreflang="en" href="index.html"')
  .replace(/<a class="lang"[^]*?<\/a>/, '<a class="lang" href="../index.html" hreflang="fr" aria-label="Lire cette page en français"><span>FR</span><span class="on">EN</span></a>');

// 3. reste-t-il du français ? (la bascule et la démonstration « FR » du héros sont voulues)
const reste = page
  .replace(/<a class="lang"[^]*?<\/a>/, '').replace(/<div class="lg-row"><b>FR[^]*?<\/div>/, '')
  .replace(/<!--[^]*?-->|<style[^]*?<\/style>|<script[^]*?<\/script>/g, '')
  .replace(/<[^>]*?(?:content|aria-label|data-text|value)="([^"]*)"[^>]*>/g, '\n$1\n').replace(/<[^>]+>/g, '\n').replace(/&nbsp;/g, ' ')
  .split('\n').map(l => l.trim())
  .filter(l => /[éèêàùçôîœ]|\b(le|la|les|des|une|un|du|votre|vos|et|qui|pour|avec|sur|dans)\b/i.test(l));
reste.forEach(l => erreurs.push(`encore en français : ${l}`));

const cible = path.join(racine, 'en/index.html');
if (process.argv.includes('--test')) {
  if (!fs.existsSync(cible) || fs.readFileSync(cible, 'utf8') !== page) erreurs.push('en/index.html n’est pas à jour : relancer node outils/traduire.mjs');
} else if (!erreurs.length) { fs.mkdirSync(path.dirname(cible), { recursive: true }); fs.writeFileSync(cible, page); }
console.log(erreurs.length ? erreurs.join('\n') : `OK : ${dico.length} textes traduits, aucun reste de français`);
process.exit(erreurs.length ? 1 : 0);
