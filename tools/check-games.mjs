// Checks data/games.js.  Run:  node tools/check-games.mjs
// Add --links to also test that every web link opens (needs internet).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const window = {};
new Function('window', fs.readFileSync(path.join(root, 'data/games.js'), 'utf8'))(window);
const games = window.KIGA_GAMES;

const PLATFORMS = ['PC', 'Browser', 'Android'];
const BADGES = ['', 'hot', 'updated', 'online'];
const errors = [];
const warnings = [];

// GitHub Pages treats Kcaro.html and KCaro.html as different files; Windows does not.
function existsExactly(file) {
  let dir = root;
  for (const part of file.split('/')) {
    if (!fs.existsSync(dir) || !fs.readdirSync(dir).includes(part)) return false;
    dir = path.join(dir, part);
  }
  return true;
}
const validDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(new Date(d)) && new Date(d).toISOString().startsWith(d);
const linkList = (g) => {
  const { extra = [], ...main } = g.links || {};
  return [...Object.values(main), ...extra.map((e) => e.url)].filter(Boolean);
};

const ids = new Set();
const oldPages = new Set();
for (const g of games) {
  const fail = (msg) => errors.push(`${g.id || g.title || '(no id)'}: ${msg}`);
  if (!/^[a-z0-9-]+$/.test(g.id || '')) fail('id must be lowercase letters, numbers and dashes');
  if (ids.has(g.id)) fail('id is used twice');
  ids.add(g.id);
  for (const key of ['title', 'desc']) if (!g[key]) fail(`${key} is missing`);
  for (const key of ['genres', 'platforms', 'images']) if (!g[key]?.length) fail(`${key} is empty`);
  for (const p of g.platforms || []) if (!PLATFORMS.includes(p)) fail(`unknown platform "${p}" (use ${PLATFORMS.join(', ')})`);
  if (!BADGES.includes(g.badge || '')) fail(`unknown badge "${g.badge}"`);
  if (!validDate(g.released || '')) fail('released must be a date like 2026-04-12');
  if (g.updated && !validDate(g.updated)) fail('updated must be a date like 2026-04-12');

  const links = linkList(g);
  if (!links.length) fail('has no download or play link');
  for (const file of [...(g.images || []), ...links.filter((l) => !/^https:\/\//.test(l))]) {
    if (!existsExactly(file)) fail(`file not found (check upper/lower case): ${file}`);
  }
  if (!existsExactly(`img/thumb/${g.id}.jpg`)) warnings.push(`${g.id}: no small cover yet, run tools/make-thumbs.ps1`);
  if (g.oldPage) {
    if (oldPages.has(g.oldPage)) fail(`oldPage ${g.oldPage} is used twice`);
    oldPages.add(g.oldPage);
    if (!existsExactly(g.oldPage)) fail(`oldPage not found: ${g.oldPage}`);
  }
}

if (process.argv.includes('--links')) {
  const queue = games.flatMap((g) => linkList(g).filter((l) => l.startsWith('https://')).map((url) => [g.id, url]));
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const [id, url] = queue.shift();
      const status = await fetch(url).then((r) => r.status, (e) => e.message);
      if (status !== 200) warnings.push(`${id}: link answered ${status}: ${url}`);
    }
  }));
}

warnings.forEach((w) => console.log('warning  ' + w));
errors.forEach((e) => console.log('ERROR    ' + e));
const hidden = games.filter((g) => g.listed === false).length;
console.log(`\n${games.length} games (${games.length - hidden} listed, ${hidden} hidden), ${oldPages.size} old pages, ${errors.length} errors, ${warnings.length} warnings`);
process.exit(errors.length ? 1 : 0);
