// Website themes. This runs in <head>, before anything is drawn, so the right theme shows from the start.
// A theme is a set of colours and decorations in css/themes.css, and pictures in img/<theme>/.
(function () {
  const root = document.documentElement;
  // Christmas turns itself on from 1 December to 6 January. Dates are month-day.
  const SEASONS = [{ theme: 'christmas', from: '12-01', to: '01-06' }];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const now = new Date();
  const day = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const season = SEASONS.find(({ from, to }) => (from <= to ? day >= from && day <= to : day >= from || day <= to))?.theme || '';

  // A visitor's own choice wins until the season changes. Then the calendar decides again.
  const KEY = 'kiga-theme';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  const save = (theme) => {
    try {
      if (theme === season) localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, JSON.stringify({ theme, season }));
    } catch { /* not kept, for example in private windows */ }
  };
  const kept = read();
  const valid = kept?.season === season && ['', 'christmas'].includes(kept.theme);
  root.dataset.theme = valid ? kept.theme : season;
  if (kept && !valid) save(season);

  const banner = (small) => `img/${root.dataset.theme ? root.dataset.theme + '/' : ''}banner${small ? '-small' : ''}.webp`;
  const is = (theme) => root.dataset.theme === theme;
  window.KIGA_THEME = { is, banner };

  function refresh() {
    document.querySelector('.theme-switch')?.setAttribute('aria-pressed', is('christmas'));
    const picture = document.querySelector('.site-banner picture');
    if (picture) {
      picture.querySelector('source').srcset = banner(true);
      picture.querySelector('img').src = banner();
    }
    decorate();
  }
  async function change(theme) {
    save(theme);
    const apply = () => {
      root.dataset.theme = theme;
      refresh();
      document.dispatchEvent(new CustomEvent('kiga:theme', { detail: theme }));
    };
    if (calm || !document.startViewTransition) return apply();
    // Loads the new banner first, so the fade does not show a gap.
    const next = new Image();
    next.src = `img/${theme ? theme + '/' : ''}banner${innerWidth <= 700 ? '-small' : ''}.webp`;
    await Promise.race([next.decode().catch(() => {}), new Promise((r) => setTimeout(r, 600))]);
    document.startViewTransition(apply);
  }

  /* Falling pixel snow, behind the content */
  const FLAKES = [['1'], ['010', '111', '010'], ['0010100', '0001000', '1010101', '0111110', '1010101', '0001000', '0010100']];
  let snow = null;
  let playing = false; // a game on the Fun page is open
  function startSnow() {
    const canvas = document.createElement('canvas');
    canvas.className = 'snow';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.append(canvas);
    const ctx = canvas.getContext('2d');
    const sprites = FLAKES.map((rows, kind) => {
      const size = kind === 0 ? 3 : 2;
      const sprite = document.createElement('canvas');
      sprite.width = sprite.height = rows.length * size;
      const c = sprite.getContext('2d');
      c.fillStyle = '#fff';
      rows.forEach((row, y) => [...row].forEach((on, x) => { if (on === '1') c.fillRect(x * size, y * size, size, size); }));
      return sprite;
    });
    let w = 0;
    let h = 0;
    let flakes = [];
    const make = (y) => {
      const roll = Math.random();
      const kind = roll < 0.5 ? 0 : roll < 0.85 ? 1 : 2;
      return { kind, x: Math.random() * w, y: y ?? -20, fall: 22 + kind * 12 + Math.random() * 22, sway: 8 + Math.random() * 18, turn: Math.random() * 6, alpha: 0.35 + Math.random() * 0.45 };
    };
    const resize = () => {
      w = canvas.width = innerWidth;
      h = canvas.height = innerHeight;
      // Fewer on small screens.
      const count = Math.round(Math.min(110, (w * h) / 12000));
      flakes = Array.from({ length: count }, (_, i) => flakes[i] || make(Math.random() * h));
    };
    resize();
    addEventListener('resize', resize);
    let frame = 0;
    let last = performance.now();
    const tick = (time) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (time - last) / 1000);
      last = time;
      canvas.hidden = playing;
      if (playing) return;
      ctx.clearRect(0, 0, w, h);
      flakes.forEach((f, i) => {
        f.y += f.fall * dt;
        f.turn += dt * 0.8;
        if (f.y > h + 10) flakes[i] = f = make();
        ctx.globalAlpha = f.alpha;
        ctx.drawImage(sprites[f.kind], Math.round(f.x + Math.sin(f.turn) * f.sway), Math.round(f.y));
      });
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('resize', resize);
      canvas.remove();
    };
  }

  /* A present in the snow above the footer. Opening it makes Kiko happy. */
  let gift = null;
  function addGift() {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gift';
    button.setAttribute('aria-label', 'Open the present');
    const box = (x, y, width, height, fill) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}"/>`;
    button.innerHTML = `<svg viewBox="0 0 44 44" width="44" height="44" shape-rendering="crispEdges" aria-hidden="true">
      ${box(4, 20, 36, 24, '#1f8a5b')}${box(4, 40, 36, 4, '#166844')}${box(18, 20, 8, 24, '#ffd24a')}
      <g class="lid">${box(0, 12, 44, 9, '#27a86f')}${box(18, 12, 8, 9, '#ffe08a')}${box(8, 4, 10, 8, '#ffd24a')}${box(26, 4, 10, 8, '#ffd24a')}${box(12, 7, 4, 3, '#b98a10')}${box(28, 7, 4, 3, '#b98a10')}${box(18, 8, 8, 4, '#ffb52e')}</g></svg>`;
    button.addEventListener('click', () => {
      if (!button.classList.contains('open')) {
        button.classList.add('open');
        if (!calm) burst(button);
      }
      window.KIKO?.cheer?.();
    });
    document.querySelector('#footer').append(button);
    return button;
  }
  function burst(from) {
    const { left, top, width } = from.getBoundingClientRect();
    for (let i = 0; i < 26; i += 1) {
      const bit = document.createElement('i');
      bit.className = 'gift-bit';
      bit.style.cssText = `left:${left + width / 2}px;top:${top + 10}px;background:${['#ff4d4d', '#ffd24a', '#4fdc8b', '#58c4ff', '#fff'][i % 5]}`;
      document.body.append(bit);
      const x = (Math.random() - 0.5) * 320;
      const up = 90 + Math.random() * 190;
      bit.animate([
        { transform: 'none' },
        { transform: `translate(${x * 0.7}px, ${-up}px) rotate(200deg)`, easing: 'ease-in', offset: 0.4 },
        { transform: `translate(${x}px, 60px) rotate(500deg)`, opacity: 0 },
      ], { duration: 1100 + Math.random() * 700, easing: 'ease-out' }).onfinish = () => bit.remove();
    }
  }

  function decorate() {
    const on = is('christmas');
    if (on && !snow && !calm) snow = startSnow();
    if (!on && snow) { snow(); snow = null; }
    if (on && !gift) gift = addGift();
    if (!on && gift) { gift.remove(); gift = null; }
  }

  document.addEventListener('click', (e) => { if (e.target.closest('.theme-switch')) change(is('christmas') ? '' : 'christmas'); });
  // The games on the Fun page get the computer to themselves.
  document.addEventListener('kiga:playing', (e) => { playing = e.detail; });
  document.addEventListener('DOMContentLoaded', refresh);
})();
