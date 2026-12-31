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
    hot: svg('<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-2.500 1.200-4 2.500-5 .2 1.500 1 2.500 2 3C10 8.500 10.500 5 12 2z"/>', true),
    updated: svg('<path d="M20 11a8 8 0 1 0-2.300 6.500M20 5v6h-6"/>'),
    online: svg('<path d="M4 10a12 12 0 0 1 16 0M7.500 14a7 7 0 0 1 9 0"/><circle cx="12" cy="18" r="1" fill="currentColor"/>'),
    star: svg('<path d="m12 2 2.700 6.800L22 9.500l-5.600 4.600L18.200 21 12 17.200 5.800 21l1.800-6.900L2 9.500l7.300-.7z"/>', true),
    friends: svg('<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.500c2.200.8 3.500 2.600 3.500 5.500"/>'),
    snowflake: svg('<path d="M12 2v20M3.300 7l17.400 10M20.700 7 3.300 17M9.500 3.500 12 6l2.500-2.500M9.500 20.500 12 18l2.500 2.500M3 10.500l3.400-.9-.9-3.400M21 13.500l-3.400.9.900 3.400M21 10.500l-3.400-.9.900-3.400M3 13.500l3.400.9-.9 3.400"/>'),
    firework: svg('<path d="M12 9V2M12 22v-7M9 12H2M22 12h-7M9.900 9.900 5 5M19 19l-4.900-4.900M14.100 9.900 19 5M5 19l4.900-4.900"/>'),
    grid: svg('<rect x="3" y="3" width="7.500" height="7.500" rx="2"/><rect x="13.500" y="3" width="7.500" height="7.500" rx="2"/><rect x="3" y="13.500" width="7.500" height="7.500" rx="2"/><rect x="13.500" y="13.500" width="7.500" height="7.500" rx="2"/>'),
  };
  const badges = { hot: 'Hot', updated: 'Updated', online: 'Online' };
  // Each genre has its own colour. A genre that is not here gets one made from its name.
  const genreColors = {
    Action: '#ff7066', Adventure: '#45d694', Arcade: '#ffb52e', 'Cards & Board': '#f27acb', Casual: '#62cbff',
    Fighting: '#ff8c52', Horror: '#b58aff', Platformer: '#8fe05c', Puzzle: '#a3a0ff', Racing: '#ffdc4a',
    Rhythm: '#ff82b2', Roguelike: '#d29bff', Shooter: '#ff7a85', Sports: '#3fdcc9', Strategy: '#7db2ff',
  };
  const color = (genre) => genreColors[genre] || `hsl(${[...genre].reduce((n, c) => n + c.charCodeAt(0) * 37, 0) % 360} 85% 70%)`;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
    if (!box || img.classList.contains('back') || box.classList.contains('portrait') || img.naturalHeight <= img.naturalWidth) return;
    box.classList.add('portrait');
    const back = new Image();
    back.className = 'back';
    back.alt = '';
    back.src = img.src;
    box.prepend(back);
  }, true);

  /* Cards glow with a blurred copy of their own cover, made the first time they are hovered. */
  document.addEventListener('pointerover', (e) => {
    const box = e.target.closest?.('.card');
    if (!box || e.pointerType === 'touch' || $('.glow', box)) return;
    const glow = new Image();
    glow.className = 'glow';
    glow.alt = '';
    glow.src = $('.cover img:not(.back)', box).src;
    box.prepend(glow);
  });
  // The cover that was clicked grows into the screenshot on the game page.
  document.addEventListener('click', (e) => {
    const box = e.target.closest?.('.card');
    if (!box) return;
    $$('.cover, .shot').forEach((c) => { c.style.viewTransitionName = 'none'; });
    $('.cover', box).style.viewTransitionName = 'cover';
  });

  /* Shared pieces */
  const tag = (g, open) => (g.badge ? `<span class="tag t-${g.badge}${open ? ' open' : ''}">${icons[g.badge]}<b>${badges[g.badge]}</b></span>` : '');

  function card(g, i) {
    return `<a class="card" href="${gameUrl(g)}" title="${esc(g.title)}" style="--c:${color(g.genres[0])};--i:${Math.min(i, 11)}">
      <span class="cover gleam"><img src="${src(thumb(g))}" data-full="${src(g.images[0])}" alt="" loading="lazy">${tag(g)}</span>
      <span class="card-title">${esc(g.title)}</span>
      <span class="card-meta"><span>${esc(g.genres[0])}</span><span class="platforms">${g.platforms.map((p) => `<span class="${p}">${icons[p]}<span class="sr">${p}</span></span>`).join('')}</span></span>
    </a>`;
  }

  // Sections rise into view the first time they are scrolled to.
  function wireReveal() {
    const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      seen.unobserve(e.target);
    }), { rootMargin: '0px 0px -8% 0px' });
    $$('.reveal').forEach((x) => seen.observe(x));
  }

  function layout() {
    const link = (href, name, id) => `<a href="${href}"${page === id ? ' aria-current="page"' : ''}>${name}</a>`;
    $('#header').innerHTML = `<a class="skip" href="#main">Skip to content</a>
      <div class="wrap">
        <a class="brand" href="index.html"><img src="img/logo.svg" alt="" width="42" height="42">Kiga Games</a>
        <nav class="site-nav" aria-label="Main">${link('index.html', 'Home', 'home')}${link('browse.html', 'Browse', 'browse')}${link('fun.html', 'Fun', 'fun')}${link('about.html', 'About', 'about')}</nav>
        <form class="search" action="browse.html" role="search">${icons.search}<input type="search" name="q" placeholder="Search games" aria-label="Search games" autocomplete="off"></form>
        <button type="button" class="theme-switch" aria-label="${KIGA_THEME.name}" title="${KIGA_THEME.name}">${KIGA_THEME.offered === 'newyear' ? icons.firework : icons.snowflake}</button>
      </div>`;
    $('#footer').innerHTML = `<div class="wrap"><span>© ${new Date().getFullYear()} Kiga Studio</span>
      <nav aria-label="Social links">
        <a href="https://www.youtube.com/channel/UCnbIUsnpXaXXc7Y9SeCZ4OA" target="_blank" rel="noopener" style="--c:#ff5c5c">YouTube</a>
        <a href="https://www.facebook.com/ga.kiet.925" target="_blank" rel="noopener" style="--c:#6ea8ff">Facebook</a>
        <a href="https://github.com/KietGa" target="_blank" rel="noopener" style="--c:#ffffff">GitHub</a>
        <a href="https://discord.gg/KuQ9JjSFZq" target="_blank" rel="noopener" style="--c:#9aa5ff">Discord</a>
      </nav></div>`;
  }

  function shelf(title, list, icon, tint, href) {
    if (!list.length) return '';
    return `<section class="section reveal" data-shelf aria-label="${esc(title)}" style="--c:${tint}">
      <div class="section-head">${icons[icon]}<h2>${href ? `<a href="${href}">${esc(title)}</a>` : esc(title)}</h2>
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
        <div class="hero-text"><h2>${esc(g.title)}</h2><p>${esc(g.desc)}</p><a class="btn primary gleam" href="${gameUrl(g)}">Get for free</a></div></div>`).join('')}</div>
      <div class="hero-list">${list.map((g) => `<button type="button" style="--c:${color(g.genres[0])}"><img src="${src(thumb(g))}" data-full="${src(g.images[0])}" alt=""><span>${esc(g.title)}</span></button>`).join('')}</div>
    </section>`;
  }

  function wireHero() {
    const root = $('.hero');
    if (!root) return;
    const slides = $$('.hero-slide', root);
    const list = $('.hero-list', root);
    const buttons = $$('button', list);
    let current = 0;
    const show = (i) => {
      current = i;
      slides.forEach((s, n) => s.classList.toggle('on', n === i));
      buttons.forEach((b, n) => (n === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
    };
    // The bar filling up behind the current game is the timer: when it is full, the next game shows.
    // Once someone picks a game, stop changing it under them.
    list.classList.toggle('auto', !calm && slides.length > 1);
    list.addEventListener('animationend', (e) => { if (e.animationName === 'fill') show((current + 1) % slides.length); });
    buttons.forEach((b, i) => b.addEventListener('click', () => { list.classList.remove('auto'); show(i); }));
    show(0);
  }

  function countGenres() {
    const counts = {};
    games.forEach((g) => g.genres.forEach((x) => { counts[x] = (counts[x] || 0) + 1; }));
    return Object.entries(counts).sort((a, b) => a[0].localeCompare(b[0]));
  }

  function genreTiles() {
    const used = new Set();
    return countGenres().map(([name, n], i) => {
      const list = games.filter((g) => g.genres.includes(name));
      // Prefer a game whose main genre this is, and avoid showing one cover twice.
      const pick = list.find((g) => g.genres[0] === name && !used.has(g)) || list.find((g) => !used.has(g)) || list[0];
      used.add(pick);
      return `<a class="genre gleam" href="browse.html?genre=${encodeURIComponent(name)}" style="--c:${color(name)};--i:${Math.min(i, 11)}"><img src="${src(thumb(pick))}" data-full="${src(pick.images[0])}" alt="" loading="lazy"><b>${esc(name)}</b><span>${n}<span class="sr"> games</span></span></a>`;
    }).join('');
  }

  function home() {
    const on = (p) => games.filter((g) => g.platforms.includes(p));
    $('#main').innerHTML = `<div class="wrap"><h1 class="site-banner"><picture><source media="(max-width: 700px)" srcset="${KIGA_THEME.banner(true)}" width="800" height="310">
      <img src="${KIGA_THEME.banner()}" width="1920" height="360" alt="Kiga Games: free games for PC, browser and Android" fetchpriority="high"></picture></h1>
      ${hero(games.filter((g) => g.featured).sort((a, b) => a.featured - b.featured))}
      ${shelf('New releases', games.slice(0, 12), 'star', '#ffc53d', 'browse.html')}
      ${shelf('Play in your browser', on('Browser').slice(0, 12), 'Browser', 'var(--browser)', 'browse.html?platform=Browser')}
      ${shelf('Play with friends', games.filter((g) => g.modes.includes('Multiplayer')).slice(0, 12), 'friends', '#ff82b2')}
      ${shelf('On Android', on('Android').slice(0, 12), 'Android', 'var(--android)', 'browse.html?platform=Android')}
      <section class="section reveal" aria-label="Browse by genre" style="--c:var(--pc)"><div class="section-head">${icons.grid}<h2>Browse by genre</h2></div>
        <div class="genres">${genreTiles()}</div>
        <p class="center"><a class="btn" href="browse.html">See all ${games.length} games</a></p></section></div>`;
    wireHero();
    wireShelves();
    wireReveal();
  }

  /* Browse */
  function browse() {
    const option = (value, text) => `<option value="${esc(value)}">${esc(text)}</option>`;
    const choice = (name, value, inside, style) => `<button type="button" data-name="${name}" data-value="${esc(value)}" ${style}>${inside}</button>`;
    $('#main').innerHTML = `<div class="wrap"><h1 class="page-title">Browse games</h1>
      <div class="chips" role="group" aria-label="Genre">${choice('genre', '', 'All genres', 'style="--c:#fff"')}${countGenres().map(([n]) => choice('genre', n, esc(n), `style="--c:${color(n)}"`)).join('')}</div>
      <div class="toolbar">
        <div class="tabs" role="group" aria-label="Show">${choice('tag', '', 'All', '')}${Object.entries(badges).map(([k, v]) => choice('tag', k, icons[k] + v, `class="t-${k}"`)).join('')}</div>
        <span class="count" role="status"></span>
        <label>Platform<select name="platform">${option('', 'All')}${['PC', 'Browser', 'Android'].map((p) => option(p, p)).join('')}</select></label>
        <label>Sort by<select name="sort">${option('', 'Newest')}${option('oldest', 'Oldest')}${option('az', 'A to Z')}</select></label>
      </div>
      <div class="grid"></div>
      <div class="empty" hidden><h2>No games found</h2><p>Try a different search, or clear the filters.</p><button class="btn primary" type="button">Show all games</button></div></div>`;
    const search = $('.search input');
    const selects = $$('.toolbar select');
    const buttons = $$('[data-name]');

    const draw = (animate) => {
      const p = params();
      search.value = p.get('q') || '';
      selects.forEach((s) => { s.value = p.get(s.name) || ''; if (s.selectedIndex < 0) s.value = ''; });
      buttons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.value === (p.get(b.dataset.name) || '')));
      const genre = p.get('genre');
      const badge = p.get('tag');
      const [platform, sort] = selects.map((s) => s.value);
      const words = plain(search.value).split(' ');
      const found = games.filter((g) => {
        const text = plain([g.title, g.desc, ...g.genres, ...g.modes].join(' '));
        return (!genre || g.genres.includes(genre)) && (!badge || g.badge === badge) && (!platform || g.platforms.includes(platform)) && words.every((w) => text.includes(w));
      });
      if (sort === 'oldest') found.reverse();
      if (sort === 'az') found.sort((a, b) => a.title.localeCompare(b.title, 'en', { numeric: true }));
      $('.grid').classList.toggle('enter', animate);
      $('.grid').innerHTML = found.map(card).join('');
      $('.empty').hidden = found.length > 0;
      $('.count').textContent = `${found.length} ${found.length === 1 ? 'game' : 'games'}`;
    };
    // The address holds the filters, so it can be shared and Back works.
    const apply = (values, typing) => {
      const p = params();
      Object.entries(values).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
      const url = 'browse.html' + (p.size ? '?' + p : '');
      history[typing ? 'replaceState' : 'pushState'](null, '', url);
      draw(!typing);
    };
    search.addEventListener('input', () => apply({ q: search.value }, true));
    $('.search').addEventListener('submit', (e) => { e.preventDefault(); search.blur(); });
    selects.forEach((s) => s.addEventListener('change', () => apply({ [s.name]: s.value })));
    buttons.forEach((b) => b.addEventListener('click', () => apply({ [b.dataset.name]: b.dataset.value })));
    $('.empty button').addEventListener('click', () => { apply({ q: '', genre: '', tag: '', platform: '', sort: '' }); search.focus(); });
    addEventListener('popstate', () => draw(false));
    draw(true);
    // On a phone the chosen genre can be off to the side.
    const chips = $('.chips');
    chips.scrollLeft = $('[aria-pressed=true]', chips)?.offsetLeft - 40 || 0;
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
      return `<a class="btn${i ? '' : ' primary gleam'}" href="${web ? esc(url) : src(url)}" ${web ? 'target="_blank" rel="noopener"' : 'download'}>${icon}${esc(text)}</a>`;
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
      ['Genres', g.genres.map((x) => `<a href="browse.html?genre=${encodeURIComponent(x)}" style="--c:${color(x)}">${esc(x)}</a>`).join('')],
      ['Players', (g.modes || []).join(', ')],
      ['Publisher', esc(g.publisher || 'Kiga Studio')],
    ].filter(([, v]) => v);
    const score = (x) => x.genres.filter((n) => g.genres.includes(n)).length * 2 + (x.genres[0] === g.genres[0] ? 1 : 0);
    const similar = games.filter((x) => x !== g && score(x)).sort((a, b) => score(b) - score(a)).slice(0, 8);
    const many = g.images.length > 1;

    $('#main').innerHTML = `<div class="backdrop" aria-hidden="true"><img src="${src(thumb(g))}" data-full="${src(g.images[0])}" alt=""></div>
      <div class="wrap" style="--c:${color(g.genres[0])}"><div class="game-head"><h1 class="game-title">${esc(g.title)}</h1>${tag(g, true)}</div>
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
      </div>${shelf('More like this', similar, 'grid', color(g.genres[0]))}</div>`;
    $$('.shots button').forEach((b, i, buttons) => b.addEventListener('click', () => {
      buttons.forEach((x) => x.removeAttribute('aria-current'));
      b.setAttribute('aria-current', 'true');
      const img = $('.shot img');
      $('.shot').href = img.src = encodeURI(g.images[i]);
      img.classList.remove('swap');
      void img.offsetWidth; // restarts the fade
      img.classList.add('swap');
    }));
    wireShelves();
    wireReveal();
  }

  /* About */
  function about() {
    const first = games[games.length - 1];
    const years = {};
    games.forEach((g) => (years[g.released.slice(0, 4)] ||= []).push(g));
    const find = (id) => games.find((g) => g.id === id);
    const gameLink = (id) => (find(id) ? `<a href="${gameUrl(find(id))}">${esc(find(id).title)}</a>` : '');
    // What Kiga likes, with games here that show it.
    const likes = [
      ['Anime', '#ff82b2', [gameLink('waifu-defense'), gameLink('unity-chan-go')]],
      ['Card games', '#f27acb', [gameLink('kabide'), '<a href="browse.html?genre=Cards%20%26%20Board">All card and board games</a>']],
      ['Roguelikes', '#d29bff', [gameLink('scoundrel'), '<a href="browse.html?genre=Roguelike">All roguelikes</a>']],
      ['Music and rhythm games', '#ffb52e', [gameLink('rhymix-2'), '<a href="fun.html?play=beat">Beat Tap</a>']],
      ['Playing with friends', '#62cbff', ['<a href="browse.html?q=multiplayer">All multiplayer games</a>']],
    ];
    $('#main').innerHTML = `<div class="wrap">
      <section class="about">
        <div class="avatar-card"><img src="img/kiga-avatar.jpg" width="480" height="480" alt="Kiga, wearing glasses and headphones"></div>
        <div><h1>Hi, I'm Kiga</h1>
          <p>Making games is my job. It's also what I do when I'm not working, and this website is where those games end up.</p>
          <p>I build them mostly in Unity, under the name Kiga Studio. Some are big, some are silly, and some started as "what if I mixed these two games together?"</p>
          <p class="about-links"><a class="btn primary gleam" href="browse.html">See my games</a><a class="btn" href="https://discord.gg/KuQ9JjSFZq" target="_blank" rel="noopener">Join the Discord</a></p></div>
      </section>
      <section class="section reveal" aria-label="Things I like" style="--c:#ff82b2"><div class="section-head">${icons.star}<h2>Things I like</h2></div>
        <ul class="likes">${likes.map(([name, tint, links]) => `<li style="--c:${tint}"><b>${name}</b><span>${links.filter(Boolean).join('')}</span></li>`).join('')}</ul></section>
      <section class="section reveal" aria-label="About this website" style="--c:var(--browser)"><div class="section-head">${icons.Browser}<h2>About this website</h2></div>
        <div class="about-site"><p>Kiga Games holds ${games.length} of my games, and all of them are free. Some run right in your browser, and the rest are downloads for PC or Android.</p>
          <p>The oldest one here is <a href="${gameUrl(first)}">${esc(first.title)}</a> from ${date(first.released)}. If you only have a minute, try the small games on the <a href="fun.html">Fun page</a>.</p></div></section>
      <section class="section reveal" aria-label="Year by year" style="--c:#ffc53d"><div class="section-head">${icons.grid}<h2>Year by year</h2></div>
        ${Object.entries(years).sort((a, b) => b[0] - a[0]).map(([year, list]) => `<div class="year"><h3>${year}<span>${list.length} ${list.length === 1 ? 'game' : 'games'}</span></h3>
          <div class="year-games">${list.map((g) => `<a href="${gameUrl(g)}" title="${esc(g.title)}" style="--c:${color(g.genres[0])}"><img src="${src(thumb(g))}" data-full="${src(g.images[0])}" alt="${esc(g.title)}" loading="lazy"></a>`).join('')}</div></div>`).join('')}</section></div>`;
    wireReveal();
  }

  layout();
  // The Fun page is drawn by js/fun.js, which uses these.
  window.KIGA = { games, $, $$, esc, src, thumb, gameUrl, color, icons, params, calm };
  ({ home, browse, about, game: gamePage })[page]?.();
})();
