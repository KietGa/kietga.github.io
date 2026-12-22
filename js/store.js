// Draws every page of the store from data/games.js.
(function () {
  const all = window.KIGA_GAMES || [];
  const byNewest = (a, b) => b.released.localeCompare(a.released);
  const games = all.filter((g) => g.listed !== false).sort(byNewest);
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const page = document.body.dataset.page;
  const params = () => new URLSearchParams(location.search);

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const src = (path) => esc(encodeURI(path));
  const gameUrl = (g) => `game.html?id=${encodeURIComponent(g.id)}`;
  const thumb = (g) => `img/thumb/${g.id}.jpg`;
  const date = (d) => new Date(d + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  // "Rock & roll" and accents should not get in the way of a search.
  const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();

  const svg = (body, fill) => `<svg viewBox="0 0 24 24" aria-hidden="true" ${fill ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'}>${body}</svg>`;
  const icons = {
    search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'),
    left: svg('<path d="m15 5-7 7 7 7"/>'),
    right: svg('<path d="m9 5 7 7-7 7"/>'),
    PC: svg('<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>'),
    Browser: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'),
    Android: svg('<rect x="6.5" y="2.5" width="11" height="19" rx="2"/><path d="M11 18h2"/>'),
    play: svg('<path d="M7 4v16l13-8z"/>', true),
    download: svg('<path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/>'),
  };
  const badges = { hot: 'Hot', updated: 'Updated', online: 'Online' };

  /* Images: use the original when a small cover is missing, and frame portrait art. */
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (img.tagName === 'IMG' && img.dataset.full) {
      img.src = img.dataset.full;
      delete img.dataset.full;
    }
  }, true);
  document.addEventListener('load', (e) => {
    const img = e.target;
    const box = img.tagName === 'IMG' && img.closest('.cover');
    if (!box || box.classList.contains('portrait') || img.naturalHeight <= img.naturalWidth) return;
    box.classList.add('portrait');
    const back = new Image();
    back.className = 'back';
    back.alt = '';
    back.src = img.src;
    box.prepend(back);
  }, true);

  /* Shared pieces */
  function card(g) {
    return `<a class="card" href="${gameUrl(g)}">
      <span class="cover"><img src="${src(thumb(g))}" data-full="${src(g.images[0])}" alt="" loading="lazy">${g.badge ? `<span class="badge ${g.badge}">${badges[g.badge]}</span>` : ''}</span>
      <span class="card-title">${esc(g.title)}</span>
      <span class="card-meta"><span>${esc(g.genres[0])}</span><span class="platforms">${g.platforms.map((p) => `<span title="${p}">${icons[p]}<span class="sr">${p}</span></span>`).join('')}</span></span>
    </a>`;
  }

  function layout() {
    const link = (href, name, id) => `<a href="${href}"${page === id ? ' aria-current="page"' : ''}>${name}</a>`;
    $('#header').innerHTML = `<a class="skip" href="#main">Skip to content</a>
      <div class="wrap">
        <a class="brand" href="index.html"><img src="img/kiga.png" alt="" width="42" height="42">Kiga Games</a>
        <nav class="site-nav" aria-label="Main">${link('index.html', 'Home', 'home')}${link('browse.html', 'Browse', 'browse')}</nav>
        <form class="search" action="browse.html" role="search">${icons.search}<input type="search" name="q" placeholder="Search games" aria-label="Search games" autocomplete="off"></form>
      </div>`;
    $('#footer').innerHTML = `<div class="wrap"><span>© ${new Date().getFullYear()} Kiga Studio</span>
      <nav aria-label="Social links">
        <a href="https://www.youtube.com/channel/UCnbIUsnpXaXXc7Y9SeCZ4OA" target="_blank" rel="noopener">YouTube</a>
        <a href="https://www.facebook.com/ga.kiet.925" target="_blank" rel="noopener">Facebook</a>
        <a href="https://github.com/KietGa" target="_blank" rel="noopener">GitHub</a>
        <a href="https://discord.gg/KuQ9JjSFZq" target="_blank" rel="noopener">Discord</a>
      </nav></div>`;
  }

  function shelf(title, list, href) {
    if (!list.length) return '';
    return `<section class="section" data-shelf aria-label="${esc(title)}">
      <div class="section-head"><h2>${href ? `<a href="${href}">${esc(title)}</a>` : esc(title)}</h2>
        <button class="arrow" data-dir="-1" aria-label="Scroll left">${icons.left}</button>
        <button class="arrow" data-dir="1" aria-label="Scroll right">${icons.right}</button></div>
      <div class="shelf">${list.map(card).join('')}</div></section>`;
  }

  function wireShelves() {
    $$('[data-shelf]').forEach((section) => {
      const row = $('.shelf', section);
      const [prev, next] = $$('.arrow', section);
      const update = () => {
        prev.disabled = row.scrollLeft < 8;
        next.disabled = row.scrollLeft + row.clientWidth > row.scrollWidth - 8;
        prev.hidden = next.hidden = prev.disabled && next.disabled;
      };
      [prev, next].forEach((b) => b.addEventListener('click', () => row.scrollBy({ left: b.dataset.dir * row.clientWidth, behavior: 'smooth' })));
      row.addEventListener('scroll', update, { passive: true });
      new ResizeObserver(update).observe(row);
    });
  }

  /* Home */
  function hero(list) {
    if (!list.length) return '';
    return `<section class="hero" aria-label="Featured games">
      <div class="hero-stage">${list.map((g, i) => `<div class="hero-slide">
        <img src="${src(g.images[0])}" alt="" ${i ? 'loading="lazy"' : ''}>
        <div class="hero-text"><h2>${esc(g.title)}</h2><p>${esc(g.desc)}</p><a class="btn primary" href="${gameUrl(g)}">Get for free</a></div></div>`).join('')}</div>
      <div class="hero-list">${list.map((g) => `<button type="button"><img src="${src(thumb(g))}" data-full="${src(g.images[0])}" alt=""><span>${esc(g.title)}</span></button>`).join('')}</div>
    </section>`;
  }

  function wireHero() {
    const root = $('.hero');
    if (!root) return;
    const slides = $$('.hero-slide', root);
    const buttons = $$('.hero-list button', root);
    let current = 0;
    let stopped = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const show = (i) => {
      current = i;
      slides.forEach((s, n) => s.classList.toggle('on', n === i));
      buttons.forEach((b, n) => (n === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
    };
    // Once someone picks a game, stop changing it under them.
    buttons.forEach((b, i) => b.addEventListener('click', () => { stopped = true; show(i); }));
    show(0);
    setInterval(() => {
      if (stopped || document.hidden || root.matches(':hover') || root.contains(document.activeElement)) return;
      show((current + 1) % slides.length);
    }, 7000);
  }

  function countGenres() {
    const counts = {};
    games.forEach((g) => g.genres.forEach((x) => { counts[x] = (counts[x] || 0) + 1; }));
    return Object.entries(counts).sort((a, b) => a[0].localeCompare(b[0]));
  }

  function home() {
    const on = (p) => games.filter((g) => g.platforms.includes(p));
    $('#main').innerHTML = `<div class="wrap"><h1 class="sr">Kiga Games: free games by Kiga Studio</h1>
      ${hero(games.filter((g) => g.featured))}
      ${shelf('New releases', games.slice(0, 12), 'browse.html')}
      ${shelf('Play in your browser', on('Browser').slice(0, 12), 'browse.html?platform=Browser')}
      ${shelf('Play with friends', games.filter((g) => g.modes.includes('Multiplayer')).slice(0, 12))}
      ${shelf('On Android', on('Android').slice(0, 12), 'browse.html?platform=Android')}
      <section class="section" aria-label="Browse by genre"><div class="section-head"><h2>Browse by genre</h2></div>
        <div class="genres">${countGenres().map(([name, n]) => `<a href="browse.html?genre=${encodeURIComponent(name)}">${esc(name)}<span>${n}</span></a>`).join('')}</div>
        <p class="center"><a class="btn" href="browse.html">See all ${games.length} games</a></p></section></div>`;
    wireHero();
    wireShelves();
  }

  /* Browse */
  function browse() {
    const option = (value, text) => `<option value="${esc(value)}">${esc(text)}</option>`;
    $('#main').innerHTML = `<div class="wrap"><h1 class="page-title">Browse games</h1>
      <form class="filters">
        <label>Genre<select name="genre">${option('', 'All genres')}${countGenres().map(([n]) => option(n, n)).join('')}</select></label>
        <label>Platform<select name="platform">${option('', 'All platforms')}${['PC', 'Browser', 'Android'].map((p) => option(p, p)).join('')}</select></label>
        <label>Sort by<select name="sort">${option('', 'Newest first')}${option('oldest', 'Oldest first')}${option('az', 'A to Z')}</select></label>
        <span class="count" role="status"></span>
      </form>
      <div class="grid"></div>
      <div class="empty" hidden><h2>No games found</h2><p>Try a different search, or clear the filters.</p><button class="btn primary" type="button">Show all games</button></div></div>`;
    const search = $('.search input');
    const selects = $$('.filters select');

    const draw = () => {
      const p = params();
      search.value = p.get('q') || '';
      selects.forEach((s) => { s.value = p.get(s.name) || ''; if (s.selectedIndex < 0) s.value = ''; });
      const [genre, platform, sort] = selects.map((s) => s.value);
      const words = plain(search.value).split(' ');
      const found = games.filter((g) => {
        const text = plain([g.title, g.desc, ...g.genres, ...g.modes].join(' '));
        return (!genre || g.genres.includes(genre)) && (!platform || g.platforms.includes(platform)) && words.every((w) => text.includes(w));
      });
      if (sort === 'oldest') found.reverse();
      if (sort === 'az') found.sort((a, b) => a.title.localeCompare(b.title, 'en', { numeric: true }));
      $('.grid').innerHTML = found.map(card).join('');
      $('.empty').hidden = found.length > 0;
      $('.count').textContent = `${found.length} ${found.length === 1 ? 'game' : 'games'}`;
    };
    // The address holds the filters, so it can be shared and Back works.
    const apply = (values, replace) => {
      const p = params();
      Object.entries(values).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
      const url = 'browse.html' + (p.size ? '?' + p : '');
      history[replace ? 'replaceState' : 'pushState'](null, '', url);
      draw();
    };
    let typed = '';
    search.addEventListener('input', () => {
      typed = search.value;
      apply({ q: typed }, true);
      search.value = typed;
    });
    $('.search').addEventListener('submit', (e) => { e.preventDefault(); search.blur(); });
    selects.forEach((s) => s.addEventListener('change', () => apply({ [s.name]: s.value })));
    $('.empty button').addEventListener('click', () => { apply({ q: '', genre: '', platform: '', sort: '' }); search.focus(); });
    addEventListener('popstate', draw);
    draw();
  }

  /* Game page */
  function actions(g) {
    const l = g.links;
    const list = [
      l.play && [l.play, 'Play in browser', icons.play],
      l.download && [l.download, 'Download for PC', icons.download],
      l.googlePlay && [l.googlePlay, 'Get on Google Play', icons.play],
      l.apk && [l.apk, 'Download Android APK', icons.download],
      ...(l.extra || []).map((e) => [e.url, e.label, '']),
    ].filter(Boolean);
    return list.map(([url, text, icon], i) => {
      const web = /^https?:/.test(url);
      return `<a class="btn${i ? '' : ' primary'}" href="${web ? esc(url) : src(url)}" ${web ? 'target="_blank" rel="noopener"' : 'download'}>${icon}${esc(text)}</a>`;
    }).join('');
  }

  function gamePage() {
    const g = all.find((x) => x.id === params().get('id'));
    if (!g) {
      $('#main').innerHTML = `<div class="wrap"><div class="empty" style="margin-top:36px"><h1>Game not found</h1><p>This game may have moved. You can find every game on the browse page.</p><a class="btn primary" href="browse.html">Browse games</a></div></div>`;
      return;
    }
    document.title = `${g.title} - Kiga Games`;
    const facts = [
      ['Version', esc(g.version || '')],
      ['Released', date(g.released)],
      ['Updated', g.updated && g.updated !== g.released ? date(g.updated) : ''],
      ['Platforms', g.platforms.join(', ')],
      ['Genres', g.genres.map((x) => `<a href="browse.html?genre=${encodeURIComponent(x)}">${esc(x)}</a>`).join(', ')],
      ['Players', (g.modes || []).join(', ')],
      ['Publisher', esc(g.publisher || 'Kiga Studio')],
    ].filter(([, v]) => v);
    const score = (x) => x.genres.filter((n) => g.genres.includes(n)).length * 2 + (x.genres[0] === g.genres[0] ? 1 : 0);
    const similar = games.filter((x) => x !== g && score(x)).sort((a, b) => score(b) - score(a)).slice(0, 8);
    const many = g.images.length > 1;

    $('#main').innerHTML = `<div class="wrap"><h1 class="game-title">${esc(g.title)}</h1>
      <div class="game">
        <div class="game-media">
          <a class="shot" href="${src(g.images[0])}" target="_blank" title="Open full size"><img src="${src(g.images[0])}" alt="Screenshot of ${esc(g.title)}"></a>
          ${many ? `<div class="shots">${g.images.map((x, i) => `<button type="button" aria-label="Screenshot ${i + 1}"${i ? '' : ' aria-current="true"'}><img src="${src(x)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
          <p class="game-desc">${esc(g.desc)}</p>
        </div>
        <aside class="game-side" aria-label="Get this game">
          <p class="price">Free</p>${g.note ? `<p class="note">${esc(g.note)}</p>` : ''}
          <div class="actions">${actions(g)}</div>
          <dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
        </aside>
      </div>${shelf('More like this', similar)}</div>`;
    $$('.shots button').forEach((b, i, buttons) => b.addEventListener('click', () => {
      buttons.forEach((x) => x.removeAttribute('aria-current'));
      b.setAttribute('aria-current', 'true');
      $('.shot').href = $('.shot img').src = encodeURI(g.images[i]);
    }));
    wireShelves();
  }

  layout();
  ({ home, browse, game: gamePage })[page]();
})();
