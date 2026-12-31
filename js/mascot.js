// Kiko, the red mascot. It walks along the bottom of the page, hops onto game covers,
// can be picked up and thrown, and talks when clicked.
(function () {
  const NAME = 'Kiko';
  const px = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
  // A hat for each theme. css/themes.css shows and hides them.
  const santa = `${px(17, -8, 30, 8, '#d3202c')}${px(21, -14, 24, 6, '#d3202c')}${px(27, -19, 18, 5, '#d3202c')}${px(41, -17, 10, 6, '#d3202c')}${px(47, -12, 7, 7, '#d3202c')}${px(17, -3, 30, 3, '#a5141f')}${px(41, -11, 4, 8, '#a5141f')}${px(47, -6, 10, 9, '#fff')}${px(13, 0, 38, 7, '#fff')}${px(13, 5, 38, 2, '#cdd8ee')}`;
  const party = `${px(28, -20, 8, 6, '#fff')}${px(30, -14, 4, 3, '#ffd24a')}${px(27, -11, 10, 4, '#ff5fa2')}${px(25, -7, 14, 4, '#ffd24a')}${px(22, -3, 20, 4, '#ff5fa2')}${px(20, 1, 24, 4, '#ffd24a')}${px(18, 5, 28, 3, '#fff')}`;
  const picture = (pixels) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -20 64 28" width="64" height="28" shape-rendering="crispEdges">${pixels}</svg>`;
  const hats = { christmas: picture(santa), newyear: picture(party) };
  // legs: false leaves them out, for the runner game, which draws its own.
  const art = (legs = true, withHat = false) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 60" width="64" height="60" shape-rendering="crispEdges" aria-hidden="true">
    ${legs ? `<g class="leg">${px(17, 46, 9, 14, '#a81a20')}</g><g class="leg two">${px(38, 46, 9, 14, '#a81a20')}</g>` : ''}
    ${px(30, 0, 4, 6, '#ee3a35')}${px(34, 0, 5, 3, '#ee3a35')}
    ${px(10, 8, 44, 40, '#ee3a35')}${px(10, 43, 44, 5, '#c9252b')}
    ${px(10, 4, 44, 5, '#eceaf4')}${px(6, 8, 5, 12, '#eceaf4')}${px(53, 8, 5, 12, '#eceaf4')}
    ${px(2, 18, 10, 17, '#4a4560')}${px(52, 18, 10, 17, '#4a4560')}
    <g class="arm">${px(3, 38, 8, 6, '#ee3a35')}</g><g class="arm two">${px(53, 38, 8, 6, '#ee3a35')}</g>
    <g class="eyes">${px(21, 21, 6, 10, '#1a0d14')}${px(37, 21, 6, 10, '#1a0d14')}${px(21, 21, 3, 3, '#fff')}${px(37, 21, 3, 3, '#fff')}</g>
    ${px(15, 33, 6, 3, '#ff8a86')}${px(43, 33, 6, 3, '#ff8a86')}${px(29, 33, 6, 3, '#1a0d14')}
    ${withHat ? `<g class="hat santa">${santa}</g><g class="hat party">${party}</g>` : ''}
  </svg>`;
  window.KIKO = { name: NAME, art, hats };

  // Storage can be blocked, for example in private windows.
  const read = (store, key) => { try { return window[store].getItem(key); } catch { return null; } };
  const save = (store, key, value) => { try { window[store].setItem(key, value); } catch { /* not kept */ } };

  const games = (window.KIGA_GAMES || []).filter((g) => g.listed !== false);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const page = document.body.dataset.page;
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const lines = [
    `Hi! I'm ${NAME}.`, 'You can pick me up. Be gentle!', 'I run faster on the Fun page.', 'Everything here is free. Even me.',
    'Good music. Want to hear? Oh, wait.', 'I live on this website.', 'That tickles!', `There are ${games.length} games here. I counted.`,
    ...({
      home: ['Scroll down, there are more games.', 'I like the ones with bugs. The insect kind.'],
      browse: ['Try the coloured buttons to find a genre.', 'Looking for something? Use the search box.'],
      game: ['Good choice!', 'This one? I like this one.'],
      about: ['That is Kiga. We have the same headphones.', 'Kiga made me too.'],
      fun: ['Pick me! Pick Kiko Run!', 'I am great at jumping.'],
    }[page] || []),
  ];
  // On 31 December, how long until midnight
  const countdown = () => {
    const now = new Date();
    if (now.getMonth() !== 11 || now.getDate() !== 31) return '';
    const minutes = Math.ceil((new Date(now.getFullYear() + 1, 0, 1) - now) / 60000);
    const [n, unit] = minutes > 90 ? [Math.round(minutes / 60), 'hour'] : [minutes, 'minute'];
    return `Only ${n} ${unit}${n === 1 ? '' : 's'} until ${now.getFullYear() + 1}!`;
  };
  // What Kiko says in each theme. cheer is for the present or the rocket above the footer.
  const parties = {
    christmas: {
      greeting: () => 'Merry Christmas!',
      lines: ['Do you like my hat?', 'Snow! In a website!', 'I hid a present somewhere. Look all the way down.', 'Free games are the best presents.', "I can't feel my headphones."],
      cheer: ['A present! Is it a free game? It is a free game!', 'You found it! Pick a game, any game.', 'For me? Thank you! Here, have a game.'],
    },
    newyear: {
      greeting: () => countdown() || 'Happy New Year!',
      lines: ['Do you like my party hat?', 'Ooooh! Aaaah!', 'There is a rocket all the way down. You can light it!', 'My New Year plan: play more games.', 'Good thing I wear headphones.'],
      cheer: ['Wooooow! Again! Again!', 'That one was for you. Pick a game!', 'Boom! Now a game to celebrate?'],
    },
  };
  const festive = () => Object.entries(parties).find(([theme]) => window.KIGA_THEME?.is(theme))?.[1];

  const root = document.createElement('div');
  root.className = 'kiko';
  root.innerHTML = `<div class="kiko-bubble" hidden><p role="status"></p><div><button type="button" data-do="random">Random game</button><button type="button" data-do="hide">Hide me</button></div></div>
    <button type="button" class="kiko-body" aria-label="${NAME} the mascot. Press to talk">${art(true, true)}</button>`;
  document.body.append(root);
  const body = root.querySelector('.kiko-body');
  const bubble = root.querySelector('.kiko-bubble');
  const eyes = root.querySelector('.eyes');

  /* Position: x is the middle and y the feet, measured in the window. */
  const HALF = 30;
  const GRAVITY = 2000;
  // The floor is the bottom of the window, or the footer when it is showing, so its links stay free.
  const footer = document.querySelector('#footer');
  const floor = () => Math.max(200, Math.min(innerHeight - 4, footer.getBoundingClientRect().top));
  const clampX = (v) => Math.min(document.documentElement.clientWidth - HALF, Math.max(HALF, v));
  let x = clampX(+read('sessionStorage', 'kiko-x') || innerWidth * 0.8);
  let y = floor();
  let vx = 0;
  let vy = 0;
  let mode = 'idle'; // idle, walk, air, drag
  let goal = 0;      // where a walk ends
  let face = 1;
  let perch = null;  // { el, dx }: what it stands on, or null for the floor
  let hop = null;    // { el, dx, left }: a jump that is on its way to something
  let wait = 2;
  let bubbleTime = 0;

  const say = (text, menu) => {
    bubble.querySelector('p').textContent = text;
    bubble.lastElementChild.hidden = !menu;
    bubble.hidden = false;
    bubbleTime = menu ? 7 : 3.5;
    draw();
  };

  // A perch must be on screen, below the header, and wide enough.
  const canStand = (r) => r.top > 150 && r.top < innerHeight - 60 && r.width > 100;
  function choosePerch() {
    const width = document.documentElement.clientWidth;
    return pick([...document.querySelectorAll('.cover, .fun-tile, .genre, .avatar-card')].filter((el) => {
      const r = el.getBoundingClientRect();
      return canStand(r) && r.left > 0 && r.right < width && Math.abs(r.left + r.width / 2 - x) < 700;
    }));
  }
  function jumpTo(el) {
    const r = el.getBoundingClientRect();
    const dx = 30 + Math.random() * (r.width - 60);
    const time = 0.75;
    vx = (r.left + dx - x) / time;
    vy = (r.top - y) / time - (GRAVITY * time) / 2;
    face = Math.sign(vx) || 1;
    perch = null;
    hop = { el, dx, left: time };
    mode = 'air';
  }
  function fall(speedX = 0, speedY = 0) {
    perch = hop = null;
    vx = speedX;
    vy = speedY;
    mode = 'air';
  }
  function next() {
    const roll = Math.random();
    if (roll < 0.35) {
      const el = choosePerch();
      if (el) return jumpTo(el);
    }
    if (roll < 0.85) {
      if (perch) {
        const w = perch.el.getBoundingClientRect().width;
        if (roll < 0.5) return fall((Math.random() - 0.5) * 300, -420);
        goal = 25 + Math.random() * (w - 50);
      } else goal = clampX(x + (Math.random() - 0.5) * 700);
      mode = 'walk';
      return;
    }
    body.classList.add('wave');
    setTimeout(() => body.classList.remove('wave'), 1200);
    wait = 2.5;
  }

  function step(dt) {
    if (bubbleTime > 0 && !root.matches(':hover') && !root.contains(document.activeElement)) {
      bubbleTime -= dt;
      if (bubbleTime <= 0) bubble.hidden = true;
    }
    if (mode === 'drag') return;
    if (mode === 'air') {
      vy += GRAVITY * dt;
      x += vx * dt;
      y += vy * dt;
      if (!hop && x !== clampX(x)) { x = clampX(x); vx *= -0.6; }
      if (hop && (hop.left -= dt) <= 0) {
        const r = hop.el.getBoundingClientRect();
        // The page may have scrolled during the jump.
        if (hop.el.isConnected && canStand(r) && Math.abs(r.top - y) < 60) {
          perch = { el: hop.el, dx: hop.dx };
          mode = 'idle';
          wait = 2 + Math.random() * 4;
        }
        hop = null;
      }
      if (y >= floor() && vy > 0) {
        y = floor();
        if (vy > 700) { vy *= -0.35; vx *= 0.6; } else { mode = 'idle'; wait = 1 + Math.random() * 2; }
      }
      return;
    }
    if (perch) {
      const r = perch.el.getBoundingClientRect();
      const at = r.left + perch.dx;
      if (!perch.el.isConnected || r.top < 90 || r.top > innerHeight || at !== clampX(at)) { fall(); return; }
      x = at;
      y = r.top;
    } else {
      x = clampX(x);
      y = floor();
    }
    if (mode === 'walk') {
      const from = perch ? perch.dx : x;
      const move = Math.sign(goal - from) * Math.min(Math.abs(goal - from), 75 * dt);
      if (move) face = Math.sign(move);
      if (perch) perch.dx += move; else x += move;
      if (Math.abs(goal - from) < 1) { mode = 'idle'; wait = 1.5 + Math.random() * 4; }
    } else if (!bubble.hidden) wait = Math.max(wait, 1);
    else if ((wait -= dt) <= 0) next();
  }

  function draw() {
    body.dataset.mode = mode;
    body.style.setProperty('--face', face);
    root.style.transform = `translate(${x}px, ${y}px)`;
    if (bubble.hidden) return;
    // Keep the bubble inside the window even when Kiko is at the edge.
    const half = bubble.offsetWidth / 2;
    const width = document.documentElement.clientWidth;
    bubble.style.left = `${Math.min(width - half - 10, Math.max(half + 10, x)) - x}px`;
    bubble.classList.toggle('below', y < bubble.offsetHeight + 90);
  }

  let last = 0;
  let running = false;
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    step(dt);
    draw();
    requestAnimationFrame(frame);
  }
  function start() {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }

  /* Pick up, throw, click */
  let grab = null;
  body.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    body.setPointerCapture(e.pointerId);
    grab = { sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, t: e.timeStamp, vx: 0, vy: 0, moved: false };
  });
  body.addEventListener('pointermove', (e) => {
    if (!grab) return;
    if (!grab.moved && Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy) < 6) return;
    grab.moved = true;
    perch = hop = null;
    mode = 'drag';
    bubble.hidden = true;
    const dt = Math.max(1, e.timeStamp - grab.t) / 1000;
    const limit = (v) => Math.max(-1400, Math.min(1400, v));
    grab.vx = limit((e.clientX - grab.x) / dt);
    grab.vy = limit((e.clientY - grab.y) / dt);
    Object.assign(grab, { x: e.clientX, y: e.clientY, t: e.timeStamp });
    x = clampX(e.clientX);
    y = Math.min(floor(), Math.max(60, e.clientY + 28));
    draw();
  });
  const drop = (e) => {
    if (!grab) return;
    const still = e.timeStamp - grab.t > 80;
    if (grab.moved) {
      body.dataset.dragged = '1';
      if (calm) { mode = 'idle'; y = floor(); draw(); } else fall(still ? 0 : grab.vx, still ? 0 : grab.vy);
    }
    grab = null;
  };
  body.addEventListener('pointerup', drop);
  body.addEventListener('pointercancel', drop);
  let lastLine = '';
  body.addEventListener('click', () => {
    // Letting go after a drag also counts as a click.
    if (body.dataset.dragged) { delete body.dataset.dragged; return; }
    const line = pick([...(festive() ? [festive().greeting(), ...festive().lines] : []), ...lines].filter((l) => l !== lastLine));
    lastLine = line;
    if (!calm && mode !== 'air') {
      if (perch) { body.classList.remove('pop'); void body.offsetWidth; body.classList.add('pop'); } else fall(0, -480);
    }
    say(line, true);
  });
  addEventListener('pointermove', (e) => {
    const dx = e.clientX - x;
    const dy = e.clientY - (y - 34);
    const far = Math.hypot(dx, dy) || 1;
    eyes.style.transform = `translate(${(dx / far) * 3 * face}px, ${(dy / far) * 3}px)`;
  }, { passive: true });
  addEventListener('resize', () => { x = clampX(x); if (!perch && mode !== 'air') y = floor(); draw(); });
  // Without movement there is no loop to keep Kiko on the footer.
  if (calm) addEventListener('scroll', () => { y = floor(); draw(); }, { passive: true });
  addEventListener('pagehide', () => save('sessionStorage', 'kiko-x', Math.round(x)));

  /* Show and hide */
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'kiko-toggle';
  document.querySelector('#footer nav')?.append(toggle);
  function show(on) {
    root.hidden = !on;
    toggle.textContent = `${on ? 'Hide' : 'Show'} ${NAME}`;
    if (on && !calm) start(); else running = false;
    draw();
  }
  let wanted = read('localStorage', 'kiko-hidden') !== '1';
  const setWanted = (on) => {
    wanted = on;
    save('localStorage', 'kiko-hidden', on ? '0' : '1');
    bubble.hidden = true;
    show(on);
  };
  toggle.addEventListener('click', () => { setWanted(!wanted); if (wanted) say("I'm back!"); });
  bubble.addEventListener('click', (e) => {
    const what = e.target.dataset.do;
    if (what === 'random' && games.length) location.href = `game.html?id=${encodeURIComponent(pick(games).id)}`;
    if (what === 'hide') { setWanted(false); toggle.focus({ preventScroll: true }); }
  });
  document.addEventListener('kiga:theme', () => { if (!root.hidden && festive()) say(festive().greeting()); });
  window.KIKO.cheer = () => {
    if (root.hidden) return;
    if (!calm && mode !== 'drag') fall(0, -720);
    say(pick((festive() || parties.christmas).cheer), true);
  };
  // A game on the Fun page needs the whole screen, so Kiko steps aside.
  document.addEventListener('kiga:playing', (e) => { show(wanted && !e.detail); toggle.hidden = e.detail; });
  document.addEventListener('click', (e) => { if (e.target.closest('.actions .btn') && !root.hidden) say('Have fun!'); });

  show(wanted);
  if (wanted && !read('sessionStorage', 'kiko-met')) {
    save('sessionStorage', 'kiko-met', '1');
    setTimeout(() => { if (!root.hidden && bubble.hidden) say(festive() ? `${festive().greeting()} I'm ${NAME}. Click me.` : `Hi, I'm ${NAME}! Click me.`); }, 1800);
  }
})();
