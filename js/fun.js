// The Fun page: four small games. Each one is a function that fills the stage and returns a function that stops it.
(function () {
  const { games, $, $$, esc, src, thumb, gameUrl, color, icons, params, calm } = window.KIGA;
  const kiko = window.KIKO;
  const main = $('#main');

  /* Saved scores. Storage can be blocked, for example in private windows. */
  const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem('fun-' + key)) ?? fallback; } catch { return fallback; } };
  const store = (key, value) => { try { localStorage.setItem('fun-' + key, JSON.stringify(value)); } catch { /* not kept */ } };
  const rand = (n) => Math.floor(Math.random() * n);
  const shuffle = (list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  /* Sound: made by the browser, so there are no audio files. It can only start after a click or key press. */
  let audio = null;
  let master = null;
  let muted = load('muted', false);
  function sound() {
    if (!audio) {
      audio = new AudioContext();
      master = audio.createGain();
      master.gain.value = muted ? 0 : 0.35;
      master.connect(audio.destination);
    }
    if (audio.state === 'suspended' && !document.hidden) audio.resume();
    return audio;
  }
  function note(freq, length = 0.12, { at = 0, type = 'square', volume = 0.25, slide = 0 } = {}) {
    const a = sound();
    const t = Math.max(a.currentTime, at);
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t + length);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + length);
  }

  /* A canvas that stays sharp and always thinks it is `tall` units high. */
  function makeCanvas(stage, tall, label) {
    const canvas = document.createElement('canvas');
    canvas.className = 'fun-canvas';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', label);
    stage.append(canvas);
    const view = { canvas, ctx: canvas.getContext('2d'), w: 0, h: tall };
    const fit = () => {
      const r = canvas.getBoundingClientRect();
      const ratio = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(r.width * ratio);
      canvas.height = Math.round(r.height * ratio);
      view.w = (r.width / r.height) * tall;
      view.ctx.setTransform(canvas.height / tall, 0, 0, canvas.height / tall, 0, 0);
    };
    const watch = new ResizeObserver(fit);
    watch.observe(canvas);
    fit();
    view.stop = () => watch.disconnect();
    return view;
  }
  // Runs draw(dt) every frame until the returned function is called.
  function loop(draw) {
    let on = true;
    let last = performance.now();
    const frame = (now) => {
      if (!on) return;
      const dt = Math.min(0.04, Math.max(0, now - last) / 1000);
      last = now;
      draw(dt);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    return () => { on = false; };
  }
  function overlay(stage, title, text, button, go) {
    $('.fun-over', stage)?.remove();
    const box = document.createElement('div');
    box.className = 'fun-over';
    box.innerHTML = `<h2>${title}</h2><p>${text}</p><button class="btn primary gleam" type="button">${button}</button>`;
    stage.append(box);
    $('button', box).addEventListener('click', () => { box.remove(); go(); });
    $('button', box).focus({ preventScroll: true });
    return box;
  }

  /* 1. Kiko Run */
  function run(stage) {
    const view = makeCanvas(stage, 300, 'Kiko running and jumping over spikes');
    const { ctx, canvas } = view;
    canvas.classList.add('wide');
    const sprite = new Image();
    sprite.src = 'data:image/svg+xml,' + encodeURIComponent(kiko.art(false));
    const hats = Object.entries(kiko.hats).map(([theme, svg]) => {
      const image = new Image();
      image.src = 'data:image/svg+xml,' + encodeURIComponent(svg);
      return { theme, image };
    });
    const GROUND = 250;
    const X = 70;
    let s;
    let playing = false;
    let held = false;
    const reset = () => { s = { y: GROUND, vy: 0, speed: 330, far: 0, stars: 0, gap: 500, things: [], bits: [], time: 0 }; };
    const hills = Array.from({ length: 14 }, (_, i) => ({ x: i * 110, h: 40 + rand(90) }));
    reset();

    const score = () => Math.floor(s.far / 40) + s.stars * 10;
    const jump = () => {
      held = true;
      if (!playing || s.y < GROUND) return;
      s.vy = -760;
      note(330, 0.14, { slide: 660, volume: 0.12 });
    };
    const begin = () => { reset(); playing = true; canvas.focus?.({ preventScroll: true }); sound(); };
    const end = () => {
      playing = false;
      note(220, 0.4, { slide: 60, volume: 0.25, type: 'sawtooth' });
      const best = load('run', 0);
      const now = score();
      if (now > best) store('run', now);
      setTimeout(() => stage.isConnected && overlay(stage, now > best ? 'New best!' : 'Ouch!', `You scored ${now}. ${now > best ? '' : `Your best is ${best}.`}`, 'Run again', begin), 450);
    };

    function spawn() {
      const wide = 24 + rand(s.speed > 420 ? 3 : 2) * 22;
      s.things.push({ kind: 'spike', x: view.w + 30, w: wide, h: 34 + rand(24) });
      // The gap grows with the speed, so there is always time to land and jump again.
      s.gap = s.speed * (0.95 + Math.random() * 0.8);
      if (Math.random() < 0.6) s.things.push({ kind: 'star', x: view.w + 30 + wide / 2 + (Math.random() < 0.5 ? 0 : s.gap / 2), y: Math.random() < 0.5 ? GROUND - 125 : GROUND - 40 });
      const star = s.things.at(-1);
      if (star.kind === 'star' && star.x < view.w + 60 + wide) star.y = GROUND - 125;
    }
    function update(dt) {
      s.time += dt;
      s.speed = Math.min(720, s.speed + 7 * dt);
      s.far += s.speed * dt;
      // Holding the jump makes it higher.
      s.vy += (held && s.vy < 0 ? 1900 : 3000) * dt;
      s.y = Math.min(GROUND, s.y + s.vy * dt);
      if (s.y === GROUND) s.vy = 0;
      s.gap -= s.speed * dt;
      if (s.gap <= 0) spawn();
      for (const t of s.things) {
        t.x -= s.speed * dt;
        if (t.kind === 'spike') {
          // A little smaller than it looks, so close calls are safe.
          if (t.x < X + 15 && t.x + t.w > X - 15 && s.y > GROUND - t.h + 9) return end();
        } else if (!t.got && Math.abs(t.x - X) < 34 && Math.abs(t.y - (s.y - 26)) < 42) {
          t.got = true;
          s.stars++;
          note(880, 0.08, { volume: 0.1 });
          note(1320, 0.14, { volume: 0.1, at: sound().currentTime + 0.07 });
          for (let i = 0; i < 8; i++) s.bits.push({ x: t.x, y: t.y, vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.7) * 260, left: 0.5 });
        }
      }
      s.things = s.things.filter((t) => t.x > -90 && !t.got);
      s.bits.forEach((b) => { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 500 * dt; b.left -= dt; });
      s.bits = s.bits.filter((b) => b.left > 0);
    }
    function star(x, y, r) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const d = i % 2 ? r * 0.45 : r;
        ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
      }
      ctx.fill();
    }
    function draw() {
      const w = view.w;
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
      sky.addColorStop(0, '#2a1650');
      sky.addColorStop(1, '#c2336a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, 300);
      ctx.fillStyle = '#ffd27a';
      ctx.beginPath();
      ctx.arc(w * 0.75, 120, 46, 0, 7);
      ctx.fill();
      ctx.fillStyle = 'rgb(50 18 70 / .75)';
      const span = 14 * 110;
      hills.forEach((h) => {
        const x = ((((h.x - s.far * 0.25) % span) + span) % span) - 120;
        ctx.fillRect(x, GROUND - h.h, 84, h.h);
      });
      ctx.fillStyle = '#1b1029';
      ctx.fillRect(0, GROUND, w, 50);
      ctx.fillStyle = '#ff7f9c';
      ctx.fillRect(0, GROUND, w, 4);
      ctx.fillStyle = '#3a2352';
      for (let x = -(s.far % 60); x < w; x += 60) ctx.fillRect(x, GROUND + 20, 26, 5);
      for (const t of s.things) {
        if (t.kind === 'star') { ctx.fillStyle = '#ffd84a'; star(t.x, t.y + Math.sin(s.time * 5) * 3, 14); continue; }
        ctx.fillStyle = '#eceaf4';
        const n = Math.round(t.w / 22);
        for (let i = 0; i < n; i++) {
          const one = t.w / n;
          ctx.beginPath();
          ctx.moveTo(t.x + i * one, GROUND);
          ctx.lineTo(t.x + (i + 0.5) * one, GROUND - t.h);
          ctx.lineTo(t.x + (i + 1) * one, GROUND);
          ctx.fill();
        }
      }
      ctx.fillStyle = '#ffd84a';
      s.bits.forEach((b) => ctx.fillRect(b.x, b.y, 5, 5));
      const air = s.y < GROUND;
      const lift = playing && !air ? Math.sin(s.time * 26) * 5 : 0;
      ctx.fillStyle = '#a81a20';
      ctx.fillRect(X - 14, s.y - 14 - Math.max(0, lift), 8, 14);
      ctx.fillRect(X + 6, s.y - 14 - Math.max(0, -lift), 8, 14);
      if (sprite.complete) ctx.drawImage(sprite, X - 29, s.y - 54, 58, 54);
      const hat = hats.find(({ theme }) => window.KIGA_THEME.is(theme))?.image;
      if (hat?.complete) ctx.drawImage(hat, X - 29, s.y - 72, 58, 25);
      ctx.fillStyle = '#fff';
      ctx.font = '800 22px Nunito, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`Score ${score()}`, 18, 34);
      ctx.textAlign = 'right';
      ctx.fillText(`Best ${Math.max(load('run', 0), score())}`, w - 18, 34);
    }
    const key = (e) => {
      if (e.code !== 'Space' && e.code !== 'ArrowUp' && e.code !== 'KeyW') return;
      if (e.target.closest?.('button, a, input')) return;
      e.preventDefault();
      if (!e.repeat) jump();
    };
    const up = () => { held = false; };
    canvas.tabIndex = -1;
    canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); jump(); });
    addEventListener('keydown', key);
    addEventListener('keyup', up);
    addEventListener('pointerup', up);
    const stopLoop = loop((dt) => { if (playing) update(dt); draw(); });
    overlay(stage, 'Kiko Run', 'Jump over the spikes and grab the stars.', 'Start', begin);
    return () => { playing = false; stopLoop(); view.stop(); removeEventListener('keydown', key); removeEventListener('keyup', up); removeEventListener('pointerup', up); };
  }

  /* 2. Beat Tap */
  function beat(stage) {
    const view = makeCanvas(stage, 420, 'Four lanes with notes falling towards a line');
    const { ctx, canvas } = view;
    const keys = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];
    const tints = ['#ff5a5f', '#ffc53d', '#4fdc8b', '#58c4ff'];
    const LINE = 350;
    const FALL = 1.5; // seconds from the top to the line
    const BEAT = 60 / 124;
    const BEATS = 96;
    const scale = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];
    const bass = [130.81, 110, 87.31, 98];
    let s = null;
    const flash = [0, 0, 0, 0];

    // A new tune every time. It starts slow and fills up.
    function compose() {
      const notes = [];
      let step = 3;
      let lane = rand(4);
      for (let half = 0; half < BEATS * 2; half++) {
        const at = half / 2;
        const chance = at < 16 ? (half % 4 ? 0 : 1) : at < 40 ? (half % 2 ? 0.12 : 0.85) : half % 2 ? 0.42 : 0.92;
        if (Math.random() > chance) continue;
        step = Math.max(0, Math.min(7, step + rand(5) - 2));
        const other = rand(3);
        lane = Math.random() < 0.15 ? lane : other >= lane ? other + 1 : other;
        notes.push({ at, lane, freq: scale[step] });
        if (at >= 56 && at % 4 === 0) notes.push({ at, lane: (lane + 2) % 4, freq: scale[(step + 2) % 8] });
      }
      return notes;
    }
    const best = () => load('beat', 0);
    const accuracy = () => {
      const total = s.hit + s.miss;
      return total ? Math.round((s.points / (total * 100)) * 100) : 100;
    };
    function begin() {
      const a = sound();
      s = { start: a.currentTime + 2, notes: compose(), hit: 0, miss: 0, points: 0, combo: 0, top: 0, word: '', wordTime: 0, next: 0 };
      canvas.focus({ preventScroll: true });
    }
    function judge(word) { s.word = word; s.wordTime = 0.5; }
    function press(lane) {
      flash[lane] = 1;
      if (!s) return;
      const now = sound().currentTime - s.start;
      const n = s.notes.filter((x) => !x.done && x.lane === lane && Math.abs(x.at * BEAT - now) < 0.17).sort((p, q) => p.at - q.at)[0];
      if (!n) return;
      const off = Math.abs(n.at * BEAT - now);
      n.done = true;
      s.hit++;
      s.combo++;
      s.top = Math.max(s.top, s.combo);
      s.points += off < 0.07 ? 100 : 60;
      judge(off < 0.07 ? 'Perfect' : 'Good');
      flash[lane] = 1.6;
      note(n.freq, 0.28, { type: 'triangle', volume: 0.6 });
    }
    function finish() {
      const result = accuracy();
      const letter = result >= 95 ? 'S' : result >= 85 ? 'A' : result >= 70 ? 'B' : result >= 50 ? 'C' : 'D';
      const old = best();
      if (result > old) store('beat', result);
      const text = `${result}% accuracy, longest combo ${s.top}.${result > old ? ' New best!' : ` Your best is ${old}%.`}`;
      s = null;
      overlay(stage, `Rank ${letter}`, text, 'Play again', begin);
    }
    function draw(dt) {
      const w = view.w;
      const lane = Math.min(110, (w - 24) / 4);
      const left = (w - lane * 4) / 2;
      const now = s ? audio.currentTime - s.start : 0;
      if (s) {
        // Book the drums and bass a little ahead, so slow frames can't make them late.
        while (s.next < BEATS && s.next * BEAT < now + 0.3) {
          const at = s.start + s.next * BEAT;
          note(150, 0.16, { at, slide: 45, type: 'sine', volume: 0.9 });
          if (s.next % 2) note(2400, 0.05, { at, volume: 0.07 });
          note(bass[Math.floor(s.next / 4) % 4], 0.22, { at: at + BEAT / 2, type: 'triangle', volume: 0.5 });
          s.next++;
        }
        for (const n of s.notes) {
          if (!n.done && now - n.at * BEAT > 0.17) { n.done = true; s.miss++; s.combo = 0; judge('Miss'); }
        }
      }
      const pulse = s && !calm ? 1 - ((((now / BEAT) % 1) + 1) % 1) : 0;
      const back = ctx.createLinearGradient(0, 0, 0, 420);
      back.addColorStop(0, '#150c2b');
      back.addColorStop(1, '#4a1450');
      ctx.fillStyle = back;
      ctx.fillRect(0, 0, w, 420);
      for (let i = 0; i < 4; i++) {
        const x = left + i * lane;
        flash[i] = Math.max(0, flash[i] - dt * 5);
        ctx.globalAlpha = 0.1 + Math.min(1, flash[i]) * 0.35;
        ctx.fillStyle = tints[i];
        ctx.fillRect(x + 2, 0, lane - 4, 420);
        ctx.globalAlpha = 1;
        ctx.lineWidth = 4;
        ctx.strokeStyle = tints[i];
        ctx.beginPath();
        ctx.roundRect(x + 6, LINE - 15 - pulse * 2, lane - 12, 30 + pulse * 4, 10);
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.font = '800 20px Nunito, sans-serif';
        ctx.fillText(keys[i].slice(3), x + lane / 2, LINE + 48);
      }
      if (!s) return;
      for (const n of s.notes) {
        const y = LINE - ((n.at * BEAT - now) / FALL) * LINE;
        if (n.done || y < -20) continue;
        ctx.fillStyle = tints[n.lane];
        ctx.beginPath();
        ctx.roundRect(left + n.lane * lane + 8, y - 12, lane - 16, 24, 9);
        ctx.fill();
        ctx.fillStyle = 'rgb(255 255 255 / .55)';
        ctx.fillRect(left + n.lane * lane + 18, y - 7, lane - 36, 4);
      }
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      if (now < 0) { ctx.font = '400 40px "Dela Gothic One", sans-serif'; ctx.fillText('Get ready', w / 2, 200); }
      if ((s.wordTime -= dt) > 0) { ctx.font = '400 30px "Dela Gothic One", sans-serif'; ctx.fillText(s.word, w / 2, 200); }
      if (s.combo > 4) { ctx.font = '800 22px Nunito, sans-serif'; ctx.fillText(`${s.combo} combo`, w / 2, 232); }
      ctx.font = '800 20px Nunito, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`${accuracy()}%`, w - 14, 30);
      ctx.fillStyle = '#ff5a7a';
      ctx.fillRect(0, 0, w * Math.max(0, Math.min(1, now / (BEATS * BEAT))), 5);
      if (now > BEATS * BEAT + 0.8) finish();
    }
    const key = (e) => {
      const lane = keys.indexOf(e.code);
      if (lane < 0 || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input')) return;
      press(lane);
    };
    canvas.tabIndex = -1;
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * view.w;
      const lane = Math.min(110, (view.w - 24) / 4);
      press(Math.max(0, Math.min(3, Math.floor((x - (view.w - lane * 4) / 2) / lane))));
    });
    // Freezing the sound clock also pauses the game, because the notes follow it.
    const hide = () => { if (audio && s) document.hidden ? audio.suspend() : audio.resume(); };
    addEventListener('keydown', key);
    document.addEventListener('visibilitychange', hide);
    const stopLoop = loop(draw);
    overlay(stage, 'Beat Tap', 'Hit each note when it reaches its box. Every song is new and lasts about 45 seconds.', 'Start', begin);
    return () => { s = null; stopLoop(); view.stop(); removeEventListener('keydown', key); document.removeEventListener('visibilitychange', hide); audio?.close(); audio = null; };
  }

  /* 3. Card Packs */
  const ranks = {
    legendary: { name: 'Legendary', chance: 5, tint: '#ffc53d' },
    epic: { name: 'Epic', chance: 15, tint: '#d26bff' },
    rare: { name: 'Rare', chance: 30, tint: '#4db8ff' },
    common: { name: 'Common', chance: 50, tint: '#a9a3bb' },
  };
  // The banner games are the rarest, then the hot ones, then those you can play in the browser.
  const rankOf = (g) => (g.featured ? 'legendary' : g.badge === 'hot' ? 'epic' : g.badge || g.platforms.includes('Browser') ? 'rare' : 'common');
  function packs(stage) {
    const owned = new Set(load('cards', []).filter((id) => games.some((g) => g.id === id)));
    const draw = () => {
      let roll = Math.random() * 100;
      const rank = Object.keys(ranks).find((r) => (roll -= ranks[r].chance) < 0) || 'common';
      const list = games.filter((g) => rankOf(g) === rank);
      const from = list.length ? list : games;
      return from[rand(from.length)];
    };
    stage.innerHTML = `<div class="pack-table"><div class="pack-row"></div><div class="pack-buttons"><button class="btn primary gleam" type="button" data-do="open">Open a pack</button><button class="btn" type="button" data-do="flip" hidden>Flip all</button></div><p class="note" role="status">Five cards in every pack, and at least one you don't have yet.</p></div>
      <div class="album"><h2>Your collection <span></span></h2><p class="odds">${Object.values(ranks).map((r) => `<span style="--c:${r.tint}">${r.name} ${r.chance}%</span>`).join('')}</p><div class="album-grid"></div></div>`;
    const row = $('.pack-row', stage);
    const flip = $('[data-do=flip]', stage);
    const status = $('.note', stage);
    const album = (fresh) => {
      $('.album h2 span', stage).textContent = `${owned.size} of ${games.length}`;
      $('.album-grid', stage).innerHTML = games.map((g) => (owned.has(g.id)
        ? `<a href="${gameUrl(g)}" title="${esc(g.title)}" style="--c:${ranks[rankOf(g)].tint}" class="${fresh?.has(g.id) ? 'fresh' : ''}"><img src="${src(thumb(g))}" data-full="${src(g.images[0])}" alt="${esc(g.title)}" loading="lazy"></a>`
        : '<span aria-label="Not found yet">?</span>')).join('');
    };
    row.innerHTML = Array.from({ length: 5 }, () => `<div class="pack-card ghost"><span class="pack-back">${kiko.art()}</span></div>`).join('');
    album();

    let waiting = 0;
    let fresh = new Set();
    function open() {
      const missing = games.filter((g) => !owned.has(g.id));
      const cards = [];
      while (cards.length < 5) { const g = draw(); if (!cards.includes(g)) cards.push(g); }
      if (missing.length && !cards.some((g) => !owned.has(g.id))) cards[rand(5)] = missing[rand(missing.length)];
      fresh = new Set(cards.filter((g) => !owned.has(g.id)).map((g) => g.id));
      cards.forEach((g) => owned.add(g.id));
      store('cards', [...owned]);
      waiting = 5;
      note(200, 0.2, { slide: 500, volume: 0.12, type: 'triangle' });
      row.innerHTML = cards.map((g, i) => {
        const rank = rankOf(g);
        return `<button type="button" class="pack-card ${rank}" style="--c:${ranks[rank].tint};--i:${i}" aria-label="Hidden card ${i + 1}. Flip it" data-id="${esc(g.id)}">
          <span class="pack-inner"><span class="pack-back">${kiko.art()}</span>
          <span class="pack-face"><img src="${src(thumb(g))}" data-full="${src(g.images[0])}" alt=""><b>${esc(g.title)}</b><i>${ranks[rank].name}</i>${fresh.has(g.id) ? '<em>New</em>' : ''}</span></span></button>`;
      }).join('');
      flip.hidden = false;
      $('[data-do=open]', stage).disabled = true;
      status.textContent = 'Tap a card to flip it.';
    }
    function turn(box) {
      if (box.classList.contains('turned')) { location.href = `game.html?id=${encodeURIComponent(box.dataset.id)}`; return; }
      const g = games.find((x) => x.id === box.dataset.id);
      const rank = rankOf(g);
      box.classList.add('turned');
      box.setAttribute('aria-label', `${g.title}, ${ranks[rank].name}. Open its page`);
      const tune = { common: [330], rare: [440, 554], epic: [440, 554, 659], legendary: [523, 659, 784, 1047] }[rank];
      tune.forEach((f, i) => note(f, 0.2, { at: sound().currentTime + i * 0.08, volume: 0.15, type: 'triangle' }));
      if (--waiting) return;
      flip.hidden = true;
      $('[data-do=open]', stage).disabled = false;
      status.textContent = owned.size === games.length ? `You have all ${games.length} cards. Kiga is impressed!` : `${fresh.size} new. Tap a card to see its game.`;
      album(fresh);
    }
    const timers = [];
    stage.onclick = (e) => {
      const box = e.target.closest('button.pack-card');
      if (box) turn(box);
      const what = e.target.closest('[data-do]')?.dataset.do;
      if (what === 'open') open();
      if (what === 'flip') {
        flip.hidden = true;
        $$('button.pack-card:not(.turned)', row).forEach((c, i) => timers.push(setTimeout(() => { if (!c.classList.contains('turned')) turn(c); }, i * 220)));
      }
    };
    return () => { timers.forEach(clearTimeout); stage.onclick = null; };
  }

  /* 4. Guess the Game */
  function guess(stage) {
    const ROUNDS = 10;
    const TIME = 12;
    let timer = 0;
    let stopClock = () => {};
    let deck;
    let round;
    let score;
    let right;
    function begin() { deck = shuffle(games).slice(0, ROUNDS); round = 0; score = 0; right = 0; ask(); }
    function ask() {
      const g = deck[round];
      // Wrong answers of the same genre are harder to tell apart.
      const alike = shuffle(games.filter((x) => x !== g && x.genres[0] === g.genres[0])).slice(0, 2);
      const others = shuffle(games.filter((x) => x !== g && !alike.includes(x))).slice(0, 3 - alike.length);
      const options = shuffle([g, ...alike, ...others]);
      stage.innerHTML = `<div class="quiz"><div class="quiz-head"><span>Question ${round + 1} of ${ROUNDS}</span><span>Score ${score}</span></div>
        <div class="quiz-pic"><img src="${src(thumb(g))}" data-full="${src(g.images[0])}" alt="A close-up from one of the games" style="transform-origin:${25 + rand(50)}% ${25 + rand(50)}%"></div>
        <div class="quiz-time"><i></i></div>
        <div class="quiz-options">${options.map((o) => `<button type="button" class="btn" data-id="${esc(o.id)}">${esc(o.title)}</button>`).join('')}</div><p class="sr" role="status"></p></div>`;
      const img = $('.quiz-pic img', stage);
      const bar = $('.quiz-time i', stage);
      let left = TIME;
      const show = () => { img.style.transform = `scale(${1 + 5 * (left / TIME) ** 1.4})`; bar.style.transform = `scaleX(${left / TIME})`; };
      show();
      stopClock = loop((dt) => { left = Math.max(0, left - dt); show(); if (!left) answer(null); });
      const answer = (button) => {
        stopClock();
        const ok = button?.dataset.id === g.id;
        const points = ok ? 50 + Math.round((left / TIME) * 50) : 0;
        score += points;
        right += ok;
        img.classList.add('whole');
        img.style.transform = '';
        $$('.quiz-options button', stage).forEach((b) => { b.disabled = true; if (b.dataset.id === g.id) b.classList.add('yes'); else if (b === button) b.classList.add('no'); });
        $('.sr', stage).textContent = ok ? `Right! ${points} points.` : `It was ${g.title}.`;
        $('.quiz-head span:last-child', stage).textContent = `Score ${score}`;
        if (ok) { note(660, 0.1, { volume: 0.15 }); note(990, 0.2, { volume: 0.15, at: sound().currentTime + 0.09 }); } else note(180, 0.3, { slide: 90, volume: 0.2 });
        timer = setTimeout(() => { round++; round < ROUNDS ? ask() : finish(); }, 1700);
      };
      $('.quiz-options', stage).onclick = (e) => { const b = e.target.closest('button'); if (b && !b.disabled) answer(b); };
    }
    function finish() {
      const best = load('guess', 0);
      if (score > best) store('guess', score);
      stage.innerHTML = '<div class="quiz blank"></div>';
      overlay(stage, `${right} out of ${ROUNDS}`, `You scored ${score}.${score > best ? ' New best!' : ` Your best is ${best}.`}`, 'Play again', begin);
    }
    stage.innerHTML = '<div class="quiz blank"></div>';
    overlay(stage, 'Guess the Game', 'Each picture starts very close and slowly zooms out. Answer early for more points.', 'Start', begin);
    return () => { stopClock(); clearTimeout(timer); };
  }

  /* The page */
  const covers = games.filter((g) => g.featured).concat(games).slice(0, 5);
  const list = {
    run: { title: 'Kiko Run', text: 'Jump the spikes, grab the stars.', how: 'Press Space or tap to jump. Hold for a higher jump.', tint: '#ff7a5c', play: run, best: () => load('run', 0) && `Best ${load('run', 0)}`, art: `<span class="art-run">${kiko.art(true, true)}<i></i><i></i></span>` },
    beat: { title: 'Beat Tap', text: 'Tap the falling notes in time.', how: 'Press D, F, J and K, or tap the lanes.', tint: '#c06bff', play: beat, best: () => load('beat', 0) && `Best ${load('beat', 0)}%`, art: '<span class="art-beat"><i></i><i></i><i></i><i></i></span>' },
    packs: { title: 'Card Packs', text: `Open packs and collect all ${games.length} games.`, how: 'Every card is a real game from this website.', tint: '#ffc53d', play: packs, best: () => load('cards', []).length && `${load('cards', []).length} of ${games.length}`, art: `<span class="art-packs">${covers.slice(0, 3).map((g) => `<img src="${src(thumb(g))}" alt="">`).join('')}</span>` },
    guess: { title: 'Guess the Game', text: 'Name the game from a close-up.', how: 'Ten questions, twelve seconds each.', tint: '#3fdcc9', play: guess, best: () => load('guess', 0) && `Best ${load('guess', 0)}`, art: `<span class="art-guess"><img src="${src(thumb(covers[4]))}" alt=""><b>?</b></span>` },
  };
  let stop = null;
  function show(focus) {
    stop?.();
    stop = null;
    const id = params().get('play');
    const game = Object.hasOwn(list, id || '') ? list[id] : null;
    document.dispatchEvent(new CustomEvent('kiga:playing', { detail: !!game }));
    document.title = `${game ? game.title : 'Fun'} - Kiga Games`;
    if (!game) {
      main.innerHTML = `<div class="wrap"><h1 class="page-title">Fun</h1><p class="fun-lead">Four small games to play right here. Nothing to download.</p>
        <div class="fun-tiles">${Object.entries(list).map(([key, g]) => `<a class="fun-tile gleam" href="fun.html?play=${key}" style="--c:${g.tint}">${g.art}<span class="fun-text"><b>${g.title}</b><span>${g.text}</span></span>${g.best() ? `<em>${g.best()}</em>` : ''}</a>`).join('')}</div></div>`;
      return;
    }
    main.innerHTML = `<div class="wrap" style="--c:${game.tint}"><div class="fun-head"><a class="arrow" href="fun.html" aria-label="Back to all games">${icons.left}</a><h1>${game.title}</h1><button class="btn" type="button" data-sound></button></div>
      <div class="fun-stage"></div><p class="fun-how">${game.how}</p></div>`;
    const button = $('[data-sound]');
    const label = () => { button.textContent = `Sound: ${muted ? 'off' : 'on'}`; };
    label();
    button.addEventListener('click', () => {
      muted = !muted;
      store('muted', muted);
      if (master) master.gain.value = muted ? 0 : 0.35;
      label();
      button.blur();
    });
    stop = game.play($('.fun-stage'));
    if (focus) scrollTo(0, 0);
  }
  main.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="fun.html"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    history.pushState(null, '', a.getAttribute('href'));
    show(true);
  });
  addEventListener('popstate', () => show(false));
  addEventListener('pageshow', (e) => { if (e.persisted) show(false); });
  show(false);
})();
