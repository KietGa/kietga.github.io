// Website themes. This runs in <head>, before anything is drawn, so the right theme shows from the start.
// A theme is a set of colours and decorations in css/themes.css, and pictures in img/<theme>/.
(function () {
  const root = document.documentElement;
  // Themes turn themselves on between these dates. Dates are month-day.
  const SEASONS = [
    { theme: 'christmas', from: '12-01', to: '12-30' },
    { theme: 'newyear', from: '12-31', to: '01-06' },
  ];
  const NAMES = { christmas: 'Christmas theme', newyear: 'New Year theme' };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const now = new Date();
  const day = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const season = SEASONS.find(({ from, to }) => (from <= to ? day >= from && day <= to : day >= from || day <= to))?.theme || '';
  // The one that the switch in the header turns on and off
  const offered = season || 'christmas';
  // The year being celebrated: on 31 December that is already the next one.
  const year = now.getFullYear() + (now.getMonth() === 11 ? 1 : 0);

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
  const valid = kept?.season === season && ['', offered].includes(kept.theme);
  root.dataset.theme = valid ? kept.theme : season;
  if (kept && !valid) save(season);

  const banner = (small) => `img/${root.dataset.theme ? root.dataset.theme + '/' : ''}banner${small ? '-small' : ''}.webp`;
  const is = (theme) => root.dataset.theme === theme;
  window.KIGA_THEME = { is, banner, offered, name: NAMES[offered], year };

  function refresh() {
    document.querySelector('.theme-switch')?.setAttribute('aria-pressed', is(offered));
    const picture = document.querySelector('.site-banner picture');
    if (picture) {
      picture.querySelector('source').srcset = banner(true);
      picture.querySelector('img').src = banner();
    }
    const title = document.querySelector('.site-banner');
    if (title) title.dataset.year = year;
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

  /* A moving picture behind the content. resize(w, h) prepares it and draw(ctx, w, h, dt) paints one frame. */
  let playing = false; // a game on the Fun page is open
  function startSky({ resize, draw }) {
    const canvas = document.createElement('canvas');
    canvas.className = 'theme-sky';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.append(canvas);
    const ctx = canvas.getContext('2d');
    const fit = () => {
      canvas.width = innerWidth;
      canvas.height = innerHeight;
      resize(canvas.width, canvas.height);
    };
    fit();
    addEventListener('resize', fit);
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(time) {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (time - last) / 1000);
      last = time;
      canvas.hidden = playing;
      if (playing) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      draw(ctx, canvas.width, canvas.height, dt);
    });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('resize', fit);
      canvas.remove();
    };
  }

  /* Christmas: falling pixel snow */
  const FLAKES = [['1'], ['010', '111', '010'], ['0010100', '0001000', '1010101', '0111110', '1010101', '0001000', '0010100']];
  function snow() {
    const sprites = FLAKES.map((rows, kind) => {
      const size = kind === 0 ? 3 : 2;
      const sprite = document.createElement('canvas');
      sprite.width = sprite.height = rows.length * size;
      const c = sprite.getContext('2d');
      c.fillStyle = '#fff';
      rows.forEach((row, y) => [...row].forEach((on, x) => { if (on === '1') c.fillRect(x * size, y * size, size, size); }));
      return sprite;
    });
    let flakes = [];
    const make = (w, y = -20) => {
      const roll = Math.random();
      const kind = roll < 0.5 ? 0 : roll < 0.85 ? 1 : 2;
      return { kind, x: Math.random() * w, y, fall: 22 + kind * 12 + Math.random() * 22, sway: 8 + Math.random() * 18, turn: Math.random() * 6, alpha: 0.35 + Math.random() * 0.45 };
    };
    return {
      resize(w, h) {
        // Fewer on small screens.
        const count = Math.round(Math.min(110, (w * h) / 12000));
        flakes = Array.from({ length: count }, (_, i) => flakes[i] || make(w, Math.random() * h));
      },
      draw(ctx, w, h, dt) {
        flakes.forEach((f, i) => {
          f.y += f.fall * dt;
          f.turn += dt * 0.8;
          if (f.y > h + 10) flakes[i] = f = make(w);
          ctx.globalAlpha = f.alpha;
          ctx.drawImage(sprites[f.kind], Math.round(f.x + Math.sin(f.turn) * f.sway), Math.round(f.y));
        });
      },
    };
  }

  /* New Year: falling pixel stars. They twinkle, and the big ones leave a short trail. */
  const STARS = [['010', '111', '010'], ['00100', '00100', '11111', '00100', '00100'], ['000010000', '000010000', '000111000', '111111111', '011111110', '001111100', '011111110', '011000110', '110000011']];
  const STAR_COLORS = ['#ffd24a', '#ffd24a', '#fff3c4', '#ff9ecb', '#9be8ff'];
  function stars() {
    const sprites = STARS.map((rows) => STAR_COLORS.map((color) => {
      const sprite = document.createElement('canvas');
      sprite.width = sprite.height = rows.length * 2;
      const c = sprite.getContext('2d');
      c.fillStyle = color;
      rows.forEach((row, y) => [...row].forEach((on, x) => { if (on === '1') c.fillRect(x * 2, y * 2, 2, 2); }));
      return sprite;
    }));
    let list = [];
    const make = (w, y = -20) => {
      const roll = Math.random();
      const kind = roll < 0.45 ? 0 : roll < 0.75 ? 1 : 2;
      return { kind, color: Math.floor(Math.random() * STAR_COLORS.length), x: Math.random() * w * 1.15, y, fall: 34 + kind * 26 + Math.random() * 30, turn: Math.random() * 6, alpha: 0.5 + Math.random() * 0.4 };
    };
    return {
      resize(w, h) {
        // Fewer on small screens.
        const count = Math.round(Math.min(90, (w * h) / 14000));
        list = Array.from({ length: count }, (_, i) => list[i] || make(w, Math.random() * h));
      },
      draw(ctx, w, h, dt) {
        list.forEach((star, i) => {
          star.y += star.fall * dt;
          star.x -= star.fall * 0.22 * dt;
          star.turn += dt * 2.4;
          if (star.y > h + 40) list[i] = star = make(w);
          const sprite = sprites[star.kind][star.color];
          const alpha = star.alpha * (0.7 + Math.sin(star.turn) * 0.3);
          const x = Math.round(star.x);
          const y = Math.round(star.y);
          if (star.kind === 2) {
            ctx.fillStyle = STAR_COLORS[star.color];
            for (let k = 1; k < 6; k += 1) {
              ctx.globalAlpha = alpha * (0.5 - k * 0.08);
              ctx.fillRect(x + 8 + Math.round(k * 1.6), y - k * 7, 3, 3);
            }
          }
          ctx.globalAlpha = alpha;
          ctx.drawImage(sprite, x, y);
        });
      },
    };
  }

  /* A present in the snow above the footer. Opening it makes Kiko happy. */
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
        const { left, top, width } = button.getBoundingClientRect();
        if (!calm) burst(left + width / 2, top + 10);
      }
      window.KIKO?.cheer?.();
    });
    document.querySelector('#footer').append(button);
    return button;
  }
  function burst(left, top) {
    for (let i = 0; i < 26; i += 1) {
      const bit = document.createElement('i');
      bit.className = 'gift-bit';
      bit.style.cssText = `left:${left}px;top:${top}px;background:${['#ff4d4d', '#ffd24a', '#4fdc8b', '#58c4ff', '#fff'][i % 5]}`;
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

  /* A rocket on the rooftops above the footer. It can be lit again and again. */
  function addRocket() {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'rocket';
    button.setAttribute('aria-label', 'Light the firework');
    const box = (x, y, width, height, fill) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}"/>`;
    button.innerHTML = `<svg viewBox="0 0 44 56" width="44" height="56" shape-rendering="crispEdges" aria-hidden="true">
      ${box(20, 34, 4, 22, '#a87a4a')}${box(18, 0, 8, 4, '#ff5fa2')}${box(14, 4, 16, 4, '#ff5fa2')}${box(10, 8, 24, 4, '#c22b78')}
      ${box(12, 12, 20, 26, '#ffd24a')}${box(12, 18, 20, 5, '#fff')}${box(12, 28, 20, 5, '#fff')}${box(28, 12, 4, 26, '#c9971c')}
      ${box(6, 30, 6, 10, '#ff5fa2')}${box(32, 30, 6, 10, '#c22b78')}
      <g class="flame">${box(16, 38, 12, 6, '#ff8a3d')}${box(18, 44, 8, 5, '#ffe08a')}</g></svg>`;
    let flying = false;
    button.addEventListener('click', async () => {
      if (flying) return;
      window.KIKO?.cheer?.();
      if (calm) return;
      flying = true;
      button.classList.add('lit');
      const { left, top, width } = button.getBoundingClientRect();
      const up = Math.max(80, top - innerHeight * 0.3);
      await button.animate([{ transform: 'none' }, { transform: 'translateY(4px)', offset: 0.2 }, { transform: `translateY(${-up}px)` }], { duration: 1000, easing: 'ease-in' }).finished;
      button.classList.remove('lit');
      burst(left + width / 2, top - up + 10);
      // A new rocket rises from behind the rooftops.
      await button.animate([{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 0, transform: 'translateY(40px)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { duration: 1600, easing: 'ease-out' }).finished;
      flying = false;
    });
    document.querySelector('#footer').append(button);
    return button;
  }

  let decorated = '';
  let stopSky = null;
  let extra = null;
  function decorate() {
    const theme = root.dataset.theme;
    if (theme === decorated) return;
    decorated = theme;
    stopSky?.();
    extra?.remove();
    const make = { christmas: [snow, addGift], newyear: [stars, addRocket] }[theme];
    stopSky = make && !calm ? startSky(make[0]()) : null;
    extra = make ? make[1]() : null;
  }

  document.addEventListener('click', (e) => { if (e.target.closest('.theme-switch')) change(is(offered) ? '' : offered); });
  // The games on the Fun page get the computer to themselves.
  document.addEventListener('kiga:playing', (e) => { playing = e.detail; });
  document.addEventListener('DOMContentLoaded', refresh);
})();
