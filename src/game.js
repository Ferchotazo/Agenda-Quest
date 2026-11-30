// ============================================================
//  Agenda Quest — Motor del juego idle (canvas pixel art)
// ============================================================
(function () {
  const G = {};
  const H = 108;            // alto interno en píxeles
  const FONT = '8px "Press Start 2P"';
  let cv, ctx, hud, hctx, W = 400, scale = 3;
  const HS = 2; // resolución del HUD de texto
  let hooks = {};
  let biome = DATA.BIOMES[0];
  let layers = null;
  let skyKey = '';
  let t = 0, last = 0;
  let scroll = 0;
  let shake = 0;
  let flash = 0;

  const GROUND = () => H - 22; // línea de los pies

  // ---------- utilidades de color ----------
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgb = (a) => `rgb(${a[0] | 0},${a[1] | 0},${a[2] | 0})`;
  const mix = (a, b, k) => { const A = hex(a), B = hex(b); return rgb([A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k]); };
  const mixHex = (a, b, k) => { const A = hex(a), B = hex(b); const c = [0, 1, 2].map(i => Math.round(A[i] + (B[i] - A[i]) * k)); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); };
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function srand(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }

  // ---------- Hora del día ----------
  function dayPhase() {
    const d = new Date();
    const h = d.getHours() + d.getMinutes() / 60;
    let night = 0, dusk = 0;
    if (h < 5 || h >= 21) night = 1;
    else if (h < 7) { night = 1 - (h - 5) / 2; dusk = 1 - Math.abs(h - 6.3) / 1.3; }
    else if (h >= 18.5) { night = (h - 18.5) / 2.5; dusk = 1 - Math.abs(h - 19) / 2; }
    else if (h >= 17) { dusk = (h - 17) / 2; }
    return { h, night: clamp(night, 0, 1), dusk: clamp(dusk, 0, 1) };
  }

  // ---------- Construcción de capas del fondo ----------
  function buildSky() {
    const ph = biome.outdoor ? dayPhase() : { night: 0, dusk: 0 };
    const key = biome.id + W + ':' + ph.night.toFixed(2) + ph.dusk.toFixed(2);
    if (key === skyKey && layers && layers.sky) return;
    skyKey = key;
    const NIGHT = ['#070a20', '#141a44', '#2e3068'];
    const DUSK = ['#3a2a6a', '#d0604a', '#ffb070'];
    const cols = biome.sky.map((c, i) => {
      let x = mixHex(c, DUSK[i], ph.dusk * 0.75);
      x = mixHex(x, NIGHT[i], ph.night * 0.92);
      return x;
    });
    const [c, x] = canvas(W, H);
    const top = hex(cols[0]), mid = hex(cols[1]), bot = hex(cols[2]);
    const img = x.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      const k = y / (H * 0.78);
      for (let xx = 0; xx < W; xx++) {
        const th = (BAYER[y & 3][xx & 3] / 16 - 0.5) * 0.09;
        let kk = clamp(k + th, 0, 1);
        // cuantizado en bandas para look pixel
        kk = Math.round(kk * 14) / 14;
        let A, B, f;
        if (kk < 0.5) { A = top; B = mid; f = kk / 0.5; } else { A = mid; B = bot; f = (kk - 0.5) / 0.5; }
        const i = (y * W + xx) * 4;
        img.data[i] = A[0] + (B[0] - A[0]) * f;
        img.data[i + 1] = A[1] + (B[1] - A[1]) * f;
        img.data[i + 2] = A[2] + (B[2] - A[2]) * f;
        img.data[i + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
    // estrellas
    if (ph.night > 0.3 || !biome.outdoor) {
      const r = srand(7);
      const n = biome.outdoor ? 70 : 40;
      for (let i = 0; i < n; i++) {
        x.globalAlpha = (biome.outdoor ? ph.night : 0.5) * (0.4 + r() * 0.6);
        x.fillStyle = biome.outdoor ? '#ffffff' : biome.fxColor;
        x.fillRect((r() * W) | 0, (r() * H * 0.55) | 0, 1, 1);
      }
      x.globalAlpha = 1;
    }
    layers.sky = c;
    layers.phase = ph;
  }

  function ridge(x, w, h, baseY, amp, seed, freqs, color, rim, rimColor, blur) {
    const r = srand(seed);
    const ph = freqs.map(() => r() * Math.PI * 2);
    x.save();
    if (blur) x.filter = `blur(${blur}px)`;
    const heights = [];
    for (let i = 0; i < w; i++) {
      let v = 0;
      freqs.forEach((f, k) => { v += Math.sin((i / w) * Math.PI * 2 * f + ph[k]) / (k + 1); });
      heights.push(Math.round(baseY - amp * (v * 0.5 + 0.5)));
    }
    x.fillStyle = color;
    for (let i = 0; i < w; i++) x.fillRect(i, heights[i], 1, h - heights[i]);
    if (rim) {
      x.fillStyle = rimColor;
      for (let i = 0; i < w; i++) {
        if (heights[i] <= heights[(i + 1) % w]) x.fillRect(i, heights[i], 1, rim);
      }
    }
    x.restore();
    return heights;
  }

  function drawTree(x, kind, px, base, size, cols, r) {
    const [dark, mid, light] = cols;
    if (kind === 'round') {
      x.fillStyle = '#3a2618'; x.fillRect(px - 1, base - size * 0.6, 3, size * 0.6);
      const R = size * 0.55;
      for (let yy = -R; yy <= R; yy++) for (let xx = -R; xx <= R; xx++) {
        const d = (xx * xx + yy * yy) / (R * R);
        if (d > 1 + (r() - 0.5) * 0.25) continue;
        x.fillStyle = (xx + yy < -R * 0.4) ? light : (xx + yy > R * 0.5 ? dark : mid);
        x.fillRect(Math.round(px + xx), Math.round(base - size * 0.85 + yy), 1, 1);
      }
    } else if (kind === 'pine' || kind === 'snowpine') {
      x.fillStyle = '#2a1a12'; x.fillRect(px, base - 4, 2, 4);
      const hgt = size * 1.3;
      for (let yy = 0; yy < hgt; yy++) {
        const wdt = Math.floor((yy / hgt) * size * 0.55) + ((yy % 4 === 3) ? -1 : 0);
        for (let xx = -wdt; xx <= wdt; xx++) {
          let c = xx < 0 ? light : (xx > wdt * 0.4 ? dark : mid);
          if (kind === 'snowpine' && (yy % 4 === 0 || (yy % 4 === 1 && Math.abs(xx) < wdt - 1))) c = '#f4f8ff';
          if (kind === 'pine' && xx < 0) c = mid;
          x.fillStyle = c;
          x.fillRect(px + 1 + xx, base - 4 - hgt + yy, 1, 1);
        }
      }
    } else if (kind === 'cactus') {
      const hh = size;
      x.fillStyle = mid; x.fillRect(px, base - hh, 4, hh);
      x.fillStyle = light; x.fillRect(px, base - hh, 1, hh);
      x.fillStyle = dark; x.fillRect(px + 3, base - hh, 1, hh);
      x.fillStyle = mid; x.fillRect(px - 3, base - hh * 0.6, 3, 2); x.fillRect(px - 3, base - hh * 0.85, 2, hh * 0.25);
      x.fillRect(px + 4, base - hh * 0.45, 3, 2); x.fillRect(px + 5, base - hh * 0.7, 2, hh * 0.25);
    } else if (kind === 'crystal') {
      const hh = size;
      for (let k = -1; k <= 1; k++) {
        const ch = hh * (k === 0 ? 1 : 0.6);
        const cx = px + k * 4;
        for (let yy = 0; yy < ch; yy++) {
          const wdt = yy < ch * 0.3 ? Math.floor(yy / (ch * 0.3) * 2) : 2;
          for (let xx = -wdt; xx <= wdt; xx++) {
            x.fillStyle = xx < 0 ? light : (xx === 0 ? mid : dark);
            x.fillRect(cx + xx, base - ch + yy, 1, 1);
          }
        }
      }
    } else if (kind === 'dead') {
      x.fillStyle = dark;
      x.fillRect(px, base - size, 2, size);
      x.fillRect(px - 4, base - size * 0.7, 4, 1); x.fillRect(px - 5, base - size * 0.85, 1, 3);
      x.fillRect(px + 2, base - size * 0.55, 4, 1); x.fillRect(px + 6, base - size * 0.7, 1, 3);
      x.fillStyle = light; x.globalAlpha = 0.6; x.fillRect(px, base - 3, 2, 1); x.globalAlpha = 1;
    } else if (kind === 'tower') {
      const hh = size * 1.6;
      x.fillStyle = mid; x.fillRect(px, base - hh, 8, hh);
      x.fillStyle = light; x.fillRect(px, base - hh, 2, hh);
      x.fillStyle = dark; x.fillRect(px + 6, base - hh, 2, hh);
      x.fillStyle = '#5a6ab0'; for (let k = 0; k < 3; k++) x.fillRect(px + 3, base - hh + 6 + k * 8, 2, 3);
      x.fillStyle = '#e05a7a';
      for (let k = 0; k < 6; k++) x.fillRect(px + 4 - Math.floor(k * 0.9), base - hh - 6 + k, 1 + Math.floor(k * 1.8), 1);
    }
  }

  function buildLayers() {
    layers = layers || {};
    const TW = 512;
    const b = biome;
    // Montañas lejanas (con desenfoque leve tipo HD-2D)
    {
      const [c, x] = canvas(TW, H);
      ridge(x, TW, H, H * 0.55, 34, 11 + b.id.length, [1, 3, 7, 13], b.far[1], 0, null, 0.4);
      ridge(x, TW, H, H * 0.68, 26, 23 + b.id.length, [2, 5, 9], b.far[0], 1, mixHex(b.far[0], '#ffffff', 0.25), 0.3);
      if (b.id === 'cielo') {
        // nubes-castillo en la distancia
        x.fillStyle = '#ffffff'; x.globalAlpha = 0.5;
        for (let i = 0; i < 6; i++) { const px = i * 90 + 20; x.fillRect(px, H * 0.38, 5, 20); x.fillRect(px - 2, H * 0.38 - 3, 9, 3); }
        x.globalAlpha = 1;
      }
      layers.far = c;
    }
    // Colinas + árboles medios
    {
      const [c, x] = canvas(TW, H);
      const hs = ridge(x, TW, H, H * 0.8, 14, 37, [2, 4, 11], b.mid[0], 1, mixHex(b.mid[0], '#ffffff', 0.2), 0);
      const r = srand(99 + b.id.length);
      for (let i = 0; i < 18; i++) {
        const px = Math.floor(r() * (TW - 20)) + 10;
        drawTree(x, b.treeKind, px, hs[px] + 3, 9 + r() * 8, b.tree.map(cc => mixHex(cc, b.far[0], 0.35)), r);
      }
      layers.mid = c;
    }
    // Árboles cercanos (detrás del suelo)
    {
      const [c, x] = canvas(TW, H);
      const r = srand(1234 + b.id.length);
      ridge(x, TW, H, GROUND() + 2, 8, 77, [3, 6], b.near, 0, null, 0);
      for (let i = 0; i < 9; i++) {
        const px = Math.floor(r() * (TW - 30)) + 15;
        drawTree(x, b.treeKind, px, GROUND() + 1, 14 + r() * 12, b.tree, r);
      }
      layers.near = c;
    }
    // Suelo (tile de 64px)
    {
      const TWg = 64;
      const [c, x] = canvas(TWg, H);
      const g0 = GROUND();
      const [top, top2, dirt, dirt2] = b.ground;
      const r = srand(5);
      x.fillStyle = dirt; x.fillRect(0, g0 + 4, TWg, H - g0);
      for (let i = 0; i < 70; i++) {
        x.fillStyle = r() > 0.5 ? dirt2 : mixHex(dirt, '#ffffff', 0.12);
        x.fillRect((r() * TWg) | 0, (g0 + 6 + r() * (H - g0 - 6)) | 0, 2, 1);
      }
      if (b.deco === 'lava') {
        x.fillStyle = dirt; // grietas de lava brillantes
        for (let i = 0; i < 5; i++) { const px = (r() * TWg) | 0; x.fillRect(px, g0 + 8 + (r() * 10 | 0), 6, 1); }
        x.fillStyle = dirt2; x.fillRect(0, g0 + 4, TWg, H - g0);
        for (let i = 0; i < 6; i++) { x.fillStyle = '#ff6a1a'; const px = (r() * TWg) | 0, py = g0 + 7 + (r() * 12 | 0); x.fillRect(px, py, 5, 1); x.fillRect(px + 4, py + 1, 3, 1); }
      }
      x.fillStyle = top2; x.fillRect(0, g0, TWg, 5);
      x.fillStyle = top; x.fillRect(0, g0, TWg, 3);
      for (let i = 0; i < TWg; i++) {
        if ((i * 7) % 5 < 2) { x.fillStyle = top; x.fillRect(i, g0 - 1, 1, 1); }
        if ((i * 3) % 7 === 0) { x.fillStyle = top2; x.fillRect(i, g0 + 5, 1, 1); }
      }
      x.fillStyle = mixHex(top, '#ffffff', 0.35); for (let i = 0; i < TWg; i += 9) x.fillRect(i, g0, 2, 1);
      layers.ground = c;
    }
    // Primer plano (pasto/decos frente a los personajes, borroso)
    {
      const [c, x] = canvas(TW, H);
      const r = srand(42);
      const g0 = H;
      x.save();
      x.filter = 'blur(0.6px)';
      for (let i = 0; i < 40; i++) {
        const px = (r() * TW) | 0;
        const hh = 3 + (r() * 6 | 0);
        if (b.deco === 'flowers' || b.deco === 'ferns') {
          x.fillStyle = mixHex(b.ground[1], '#000000', 0.3);
          for (let k = 0; k < 4; k++) x.fillRect(px + k * 2 - 3, g0 - hh + (k % 2), 1, hh);
          if (b.deco === 'flowers' && r() > 0.5) { x.fillStyle = ['#ff7aa8', '#ffe066', '#ffffff', '#9ad0ff'][(r() * 4) | 0]; x.fillRect(px, g0 - hh - 1, 2, 2); }
        } else if (b.deco === 'rocks' || b.deco === 'ice' || b.deco === 'lava') {
          x.fillStyle = mixHex(b.ground[3], '#000000', 0.2); x.fillRect(px, g0 - 3, 5, 3); x.fillStyle = b.ground[2]; x.fillRect(px + 1, g0 - 4, 3, 1);
        } else if (b.deco === 'crystals') {
          x.fillStyle = b.tree[1]; x.fillRect(px, g0 - hh, 2, hh); x.fillStyle = b.tree[2]; x.fillRect(px, g0 - hh, 1, 2);
        } else if (b.deco === 'pillars') {
          x.fillStyle = '#ffffff'; x.globalAlpha = 0.8; x.fillRect(px, g0 - 4, 9, 4); x.fillRect(px + 2, g0 - 6, 6, 2); x.globalAlpha = 1;
        }
      }
      x.restore();
      layers.fg = c;
    }
    skyKey = '';
    buildSky();
  }

  // ---------- Partículas ----------
  const parts = [];   // partículas genéricas
  const texts = [];   // textos flotantes
  const ambient = [];

  function addText(str, x, y, color, big = false, life = 1.4) {
    texts.push({ str, x, y, color, big, life, max: life, vy: -14 });
  }
  function burst(x, y, color, n = 12, spd = 40, life = 0.7, glow = false) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = rand(spd * 0.3, spd);
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 10, g: 60, life: rand(life * 0.5, life), max: life, color, size: Math.random() > 0.7 ? 2 : 1, glow });
    }
  }
  function initAmbient() {
    ambient.length = 0;
    const n = { motes: 18, fireflies: 16, dust: 22, snow: 45, sparkle: 22, embers: 28 }[biome.fx] || 15;
    for (let i = 0; i < n; i++) ambient.push(newAmbient(true));
  }
  function newAmbient(anywhere) {
    const fx = biome.fx;
    const p = { x: rand(0, W), y: anywhere ? rand(0, H) : -4, ph: rand(0, 6.28), life: rand(3, 8) };
    if (fx === 'snow') { p.vx = rand(-8, -2); p.vy = rand(8, 16); p.s = Math.random() > 0.7 ? 2 : 1; }
    else if (fx === 'embers') { p.y = anywhere ? rand(0, H) : H + 2; p.vx = rand(-6, 2); p.vy = rand(-18, -8); p.s = 1; }
    else if (fx === 'dust') { p.vx = rand(-30, -15); p.vy = rand(-2, 2); p.s = 1; p.y = anywhere ? rand(H * 0.4, H) : rand(H * 0.4, H); p.x = anywhere ? p.x : W + 2; }
    else { p.vx = rand(-4, 4); p.vy = rand(-4, 2); p.s = 1; if (!anywhere) { p.y = rand(0, H); p.x = W + 2; } }
    return p;
  }

  // ---------- Héroe ----------
  const hero = {
    frames: null, weapon: null, pet: null,
    x: 70, frame: 0, ft: 0,
    swing: -1, swingT: 0, lunge: 0, hurt: 0,
    state: 'run', dead: false
  };
  G.setLook = function (look, petColor) {
    hero.frames = SPR.buildHero(look);
    hero.weapon = SPR.weapon(look.weapon);
    hero.pet = petColor || null;
  };

  function heroBaseY() { return GROUND() - 23; }

  function drawHero() {
    const f = hero.frames; if (!f) return;
    const running = hero.state === 'run';
    let img;
    const idx = Math.floor(hero.ft) % 4;
    if (hero.dead) img = f.dark;
    else if (hero.hurt > 0 && Math.floor(hero.hurt * 20) % 2 === 0) img = f.hit[0];
    else img = running ? f.run[idx] : f.idle[Math.floor(t * 2) % 2];
    const bob = running ? (idx % 2) : 0;
    const x = Math.round(hero.x + hero.lunge - 3), y = heroBaseY();
    // sombra
    ctx.fillStyle = 'rgba(10,6,20,0.35)';
    ctx.fillRect(x + 5, GROUND() - 1, 12, 2);
    ctx.fillRect(x + 7, GROUND(), 8, 1);
    if (hero.dead) {
      ctx.save(); ctx.translate(x + 11, GROUND() - 2); ctx.rotate(-Math.PI / 2); ctx.drawImage(img, -11, -22); ctx.restore();
      return;
    }
    ctx.drawImage(img, x, y);
    // arma
    const w = hero.weapon;
    let ang = 0.45 + Math.sin(t * 3) * 0.05;
    if (hero.swing >= 0) {
      const k = hero.swing;
      ang = k < 0.35 ? -1.6 + (k / 0.35) * -0.3 : -1.9 + ((k - 0.35) / 0.65) * 3.9;
    }
    const hx = x + f.hand.x, hy = y + f.hand.y + bob;
    if (w.glow) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + Math.sin(t * 6) * 0.1;
      const g = ctx.createRadialGradient(hx, hy - 6, 0, hx, hy - 6, 14);
      g.addColorStop(0, w.glow); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(hx - 16, hy - 22, 32, 32); ctx.restore();
    }
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(ang);
    ctx.drawImage(w.img, -Math.round(w.px), -Math.round(w.py));
    ctx.restore();
    // estela del golpe
    if (hero.swing >= 0.35 && hero.swing < 0.8) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = w.glow || '#ffffff'; ctx.globalAlpha = 0.55 * (1 - (hero.swing - 0.35) / 0.45);
      ctx.lineWidth = 2; ctx.beginPath();
      ctx.arc(hx, hy, 11, -1.9 - Math.PI / 2 + 0.2, ang - Math.PI / 2); ctx.stroke(); ctx.restore();
    }
    // mascota/espíritu
    if (hero.pet) {
      const px = x - 6 + Math.sin(t * 1.7) * 4, py = y + 2 + Math.sin(t * 3.1) * 3;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(px, py, 0, px, py, 9);
      g.addColorStop(0, hero.pet); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.7; ctx.fillStyle = g; ctx.fillRect(px - 10, py - 10, 20, 20); ctx.restore();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(px) - 1, Math.round(py) - 1, 2, 2);
      ctx.fillStyle = hero.pet; ctx.fillRect(Math.round(px) - 2, Math.round(py), 1, 1); ctx.fillRect(Math.round(px) + 1, Math.round(py), 1, 1);
      if (Math.random() < 0.15) parts.push({ x: px, y: py, vx: rand(-6, 6), vy: rand(-4, 6), g: 0, life: 0.6, max: 0.6, color: hero.pet, size: 1, glow: true });
    }
  }

  // ---------- Monstruos ----------
  let mob = null;
  let spawnT = 1.5;
  let atkT = 0;

  function spawnMob() {
    const kinds = ['slime', 'slime', 'bat', 'shroom'];
    const kind = kinds[(Math.random() * kinds.length) | 0];
    const st = hooks.heroStats ? hooks.heroStats() : { atk: 6 };
    const hp = Math.round(st.atk * rand(2.2, 3.2));
    mob = { kind, pal: biome.mobs[kind], x: W + 12, hp, max: hp, hurt: 0, dying: 0, ft: 0, def: Math.round(st.atk * 0.3) };
  }

  function mobSprite(m, frame) { return SPR.mob(m.kind, m.pal, frame); }

  function drawMob(m) {
    const img = mobSprite(m, Math.floor(m.ft * 6));
    let y = GROUND() - img.height + 1;
    let sx = 1, sy = 1;
    if (m.kind === 'slime') { const s = Math.sin(m.ft * 8); sy = 1 + s * 0.08; sx = 1 - s * 0.08; }
    if (m.kind === 'bat') y = GROUND() - 26 + Math.sin(m.ft * 5) * 3;
    ctx.fillStyle = 'rgba(10,6,20,0.3)';
    ctx.fillRect(Math.round(m.x + 1), GROUND() - 1, img.width - 2, 2);
    ctx.save();
    if (m.dying > 0) ctx.globalAlpha = 1 - m.dying;
    const ww = img.width * sx, hh = img.height * sy;
    const dx = Math.round(m.x + (img.width - ww) / 2), dy = Math.round(y + img.height - hh);
    ctx.drawImage(m.hurt > 0 ? SPR.whiteOf(img) : img, dx, dy, Math.round(ww), Math.round(hh));
    ctx.restore();
  }

  function dmgCalc(A, D, crit) {
    let x = A * A / (A + D) * rand(0.9, 1.1);
    const c = Math.random() * 100 < crit;
    if (c) x *= 1.8;
    return { dmg: Math.max(1, Math.round(x)), crit: c };
  }
  G.dmgCalc = dmgCalc;

  // ---------- Jefe ----------
  let boss = null; // {def, hp, max, x, state, ...}
  let banner = null; // {text, sub, life, color}

  G.startBoss = function (bossDef, heroStats, onEnd) {
    mob = null;
    const s = bossDef;
    const img = SPR.mob(s.kind, s.pal, 0);
    boss = {
      d: s, img, white: SPR.whiteOf(img), hp: s.hp, max: s.hp,
      x: W + 20, tx: Math.round(W * 0.58), lunge: 0, hurt: 0, phase: 'intro', pt: 0, turn: 'hero', turnT: 0, rounds: 0,
      hero: { hp: heroStats.hp, max: heroStats.hp, atk: heroStats.atk, def: heroStats.def, crit: heroStats.crit },
      onEnd
    };
    hero.state = 'idle';
    hero.dead = false;
    flash = 0.6; shake = 0.4;
    banner = { text: s.name.toUpperCase(), sub: '¡Un jefe te desafía!', life: 2.2, max: 2.2, color: '#ff6a6a' };
    hooks.sfx && hooks.sfx('boss');
  };
  G.inBoss = () => !!boss;

  function bossDraw() {
    const b = boss; if (!b) return;
    const s = b.d.scale;
    const w = b.img.width * s, h = b.img.height * s;
    let y = GROUND() - h + s;
    if (b.d.kind === 'bat') y = GROUND() - h - 14 + Math.sin(t * 4) * 4;
    else y += Math.round(Math.sin(t * 2.5) * 1);
    const x = Math.round(b.x + b.lunge);
    // aura
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const auraC = b.d.pal.e || b.d.pal.g || b.d.pal.r || b.d.pal.w || '#ff4a4a';
    const g = ctx.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, Math.max(w, h) * 0.75);
    g.addColorStop(0, auraC); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.18 + Math.sin(t * 3) * 0.06;
    ctx.fillStyle = g; ctx.fillRect(x - w, y - h, w * 3, h * 3);
    ctx.restore();
    ctx.fillStyle = 'rgba(10,6,20,0.35)';
    ctx.fillRect(x + 4, GROUND() - 1, w - 8, 3);
    if (b.phase === 'dead') {
      ctx.globalAlpha = clamp(1 - b.pt / 1.2, 0, 1);
    }
    ctx.drawImage(b.hurt > 0 ? b.white : b.img, x, Math.round(y), w, h);
    if (b.d.crown) {
      const c = SPR.crown();
      const cs = Math.max(2, s - 1);
      const cx = x + w / 2 - (c.width * cs) / 2;
      ctx.drawImage(c, Math.round(cx), Math.round(y - c.height * cs + s * 2), c.width * cs, c.height * cs);
    }
    ctx.globalAlpha = 1;
  }

  function bar(x, y, w, val, max, col, label, right) {
    ctx.fillStyle = '#120c1e'; ctx.fillRect(x - 1, y - 1, w + 2, 6);
    ctx.fillStyle = '#3a2a4a'; ctx.fillRect(x, y, w, 4);
    const k = clamp(val / max, 0, 1);
    ctx.fillStyle = col; ctx.fillRect(right ? x + w - Math.round(w * k) : x, y, Math.round(w * k), 4);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(right ? x + w - Math.round(w * k) : x, y, Math.round(w * k), 1);
    const txt = `${Math.max(0, Math.ceil(val))}/${max}`;
    outlined(label, right ? x + w - tw(label) : x, y - 6, '#ffffff');
    outlined(txt, right ? x : x + w - tw(txt), y + 6, '#e8dcc0');
  }

  function bossUpdate(dt) {
    const b = boss; if (!b) return;
    b.pt += dt;
    if (b.hurt > 0) b.hurt -= dt;
    b.lunge *= 0.8; hero.lunge *= 0.8;
    if (b.phase === 'intro') {
      b.x += (b.tx - b.x) * Math.min(1, dt * 2.5);
      if (b.pt > 2.2) { b.phase = 'fight'; b.pt = 0; b.turnT = 0.3; }
    } else if (b.phase === 'fight') {
      b.turnT -= dt;
      const speed = b.rounds > 14 ? 0.3 : 0.48;
      if (b.turnT <= 0) {
        if (b.turn === 'hero') {
          hero.swing = 0; hero.lunge = 14;
          const r = dmgCalc(b.hero.atk, b.d.def, b.hero.crit);
          setTimeout(() => {
            if (!boss) return;
            b.hp -= r.dmg; b.hurt = 0.15; b.lunge = 4;
            const cx = b.x + (b.img.width * b.d.scale) / 2;
            addText((r.crit ? '¡' : '') + r.dmg + (r.crit ? '!' : ''), cx + rand(-8, 8), GROUND() - b.img.height * b.d.scale - 4, r.crit ? '#ffe066' : '#ffffff', true);
            burst(cx - 10, GROUND() - 20, r.crit ? '#ffe066' : '#ffffff', r.crit ? 18 : 8, 50, 0.5, true);
            if (r.crit) { shake = 0.25; addText('CRÍTICO', cx - 16, GROUND() - b.img.height * b.d.scale - 16, '#ff9a3a'); }
            hooks.sfx && hooks.sfx(r.crit ? 'crit' : 'hit');
            if (b.hp <= 0) { b.phase = 'dead'; b.pt = 0; b.result = 'win'; flash = 0.8; shake = 0.6; hooks.sfx && hooks.sfx('victory'); }
          }, 160);
          b.turn = 'boss';
        } else {
          b.lunge = -22;
          const r = dmgCalc(b.d.atk, b.hero.def, b.d.crit);
          setTimeout(() => {
            if (!boss || b.phase !== 'fight') return;
            b.hero.hp -= r.dmg; hero.hurt = 0.3; shake = r.crit ? 0.35 : 0.18;
            addText(String(r.dmg), hero.x + 8 + rand(-4, 4), heroBaseY() - 10, r.crit ? '#ff4a4a' : '#ff9a9a', true);
            burst(hero.x + 10, heroBaseY() + 10, '#ff5a5a', 8, 40, 0.5);
            hooks.sfx && hooks.sfx('hurt');
            if (b.hero.hp <= 0) { b.phase = 'lost'; b.pt = 0; b.result = 'lose'; hero.dead = true; hooks.sfx && hooks.sfx('defeat'); }
          }, 180);
          b.turn = 'hero';
          b.rounds++;
        }
        b.turnT = speed;
      }
    } else if (b.phase === 'dead') {
      if (Math.random() < 0.6) burst(b.x + rand(0, b.img.width * b.d.scale), GROUND() - rand(0, b.img.height * b.d.scale), ['#ffe066', '#ffffff', '#ff9a3a'][(Math.random() * 3) | 0], 4, 60, 0.8, true);
      if (b.pt > 0.3 && !banner) banner = { text: '¡VICTORIA!', sub: `+${b.d.gold} oro · Título: ${b.d.title}`, life: 3, max: 3, color: '#ffe066' };
      if (b.pt > 3.2) endBoss();
    } else if (b.phase === 'lost') {
      if (b.pt > 0.5 && !banner) banner = { text: 'DERROTA...', sub: 'Completá tareas para subir de nivel', life: 3, max: 3, color: '#ff6a6a' };
      if (b.pt > 3.4) endBoss();
    }
  }
  function endBoss() {
    const b = boss; boss = null;
    hero.dead = false; hero.state = 'run'; hero.swing = -1;
    if (b.result === 'lose') hero.hurt = 1;
    b.onEnd && b.onEnd(b.result);
  }

  // ---------- Texto pixel con contorno ----------
  const BIG = '16px "Press Start 2P"';
  function tw(str, f = FONT) { hctx.font = f; return hctx.measureText(str).width / HS; }
  function outlined(str, x, y, color, f = FONT) {
    hctx.font = f; hctx.textBaseline = 'top';
    const o = f === BIG ? 2 : 1;
    x = Math.round(x * HS); y = Math.round(y * HS);
    hctx.fillStyle = '#120c1e';
    hctx.fillText(str, x - o, y); hctx.fillText(str, x + o, y); hctx.fillText(str, x, y - o); hctx.fillText(str, x, y + o);
    hctx.fillText(str, x + o, y + o);
    hctx.fillStyle = color; hctx.fillText(str, x, y);
  }

  // ---------- API de eventos ----------
  G.reward = function (xp, gold, label) {
    const hx = hero.x + 8, hy = heroBaseY() - 6;
    if (label) addText(label, hx - Math.min(60, label.length * 3), hy - 22, '#ffffff', false, 1.8);
    addText(`+${xp} XP`, hx - 10, hy - 10, '#9ae8ff', false, 1.6);
    setTimeout(() => addText(`+${gold} oro`, hx - 10, hy - 2, '#ffd447', false, 1.6), 250);
    burst(hx + 2, hy + 14, '#9ae8ff', 14, 40, 0.8, true);
    burst(hx + 2, hy + 14, '#ffd447', 10, 35, 0.8, true);
  };
  let pillar = 0;
  G.levelUp = function (lvl) {
    pillar = 1.6; flash = 0.5;
    banner = { text: `¡NIVEL ${lvl}!`, sub: 'ATK, DEF y VIT aumentaron', life: 2.6, max: 2.6, color: '#9ae8ff' };
    for (let i = 0; i < 4; i++) setTimeout(() => burst(hero.x + 10, heroBaseY() + 10, ['#ffffff', '#9ae8ff', '#ffe066'][i % 3], 20, 70, 1.1, true), i * 150);
  };
  G.message = function (text, color = '#ffffff') { addText(text, hero.x - 10, heroBaseY() - 20, color, false, 2); };

  let fade = 0, fadeCb = null;
  G.setBiome = function (idx, animated) {
    const nb = DATA.BIOMES[idx % DATA.BIOMES.length];
    if (animated) {
      fade = 0.001; fadeCb = () => { biome = nb; buildLayers(); initAmbient(); banner = { text: nb.name.toUpperCase(), sub: 'Nueva región', life: 2.5, max: 2.5, color: '#ffffff' }; };
    } else { biome = nb; if (layers) { buildLayers(); initAmbient(); } }
  };
  G.biomeName = () => biome.name;

  // ---------- Bucle principal ----------
  function update(dt) {
    t += dt;
    if (shake > 0) shake -= dt;
    if (flash > 0) flash -= dt;
    if (pillar > 0) pillar -= dt;
    if (hero.hurt > 0) hero.hurt -= dt;
    if (fade > 0) {
      fade += dt;
      if (fade > 0.6 && fadeCb) { fadeCb(); fadeCb = null; }
      if (fade > 1.2) fade = 0;
    }
    if (hero.swing >= 0) { hero.swing += dt * 3.2; if (hero.swing >= 1) hero.swing = -1; }

    if (boss) {
      bossUpdate(dt);
    } else {
      // carrera y monstruos
      if (mob && !mob.dying && mob.x - (hero.x + 14) < 4) hero.state = 'fight'; else if (!mob || mob.dying) hero.state = 'run';
      if (hero.state === 'run') {
        scroll += dt * 30;
        hero.ft += dt * 9;
        hero.lunge *= 0.85;
        if (!mob) { spawnT -= dt; if (spawnT <= 0) { spawnMob(); spawnT = rand(1.5, 4); } }
      } else {
        hero.lunge *= 0.85;
        atkT -= dt;
        if (atkT <= 0 && mob && !mob.dying) {
          atkT = 0.62;
          hero.swing = 0; hero.lunge = 4;
          const st = hooks.heroStats ? hooks.heroStats() : { atk: 6, crit: 5 };
          setTimeout(() => {
            if (!mob || mob.dying) return;
            const r = dmgCalc(st.atk, mob.def, st.crit);
            mob.hp -= r.dmg; mob.hurt = 0.12; mob.x += 3;
            addText(String(r.dmg), mob.x + 4 + rand(-3, 3), GROUND() - 22, r.crit ? '#ffe066' : '#ffffff', r.crit, 0.9);
            burst(mob.x + 4, GROUND() - 8, '#ffffff', 5, 30, 0.3);
            hooks.sfx && hooks.sfx(r.crit ? 'crit' : 'hit');
            if (mob.hp <= 0) {
              mob.dying = 0.001;
              const pal = mob.pal; const col = pal.g || pal.w || pal.r;
              burst(mob.x + 6, GROUND() - 6, col, 16, 45, 0.7);
              const gold = hooks.onKill ? hooks.onKill() : 0;
              if (gold > 0) {
                for (let i = 0; i < Math.min(gold, 5); i++) parts.push({ x: mob.x + 6, y: GROUND() - 8, vx: rand(-25, 10), vy: rand(-60, -35), g: 140, life: 0.9, max: 0.9, color: '#ffd447', size: 2, coin: true });
                addText(`+${gold}`, mob.x + 2, GROUND() - 30, '#ffd447', false, 1);
                hooks.sfx && hooks.sfx('coin');
              }
            }
          }, 140);
        }
      }
      if (mob) {
        mob.ft += dt;
        if (mob.hurt > 0) mob.hurt -= dt;
        if (mob.dying > 0) { mob.dying += dt * 2.2; if (mob.dying >= 1) mob = null; }
        else if (hero.state === 'run') mob.x -= dt * (30 + 14);
      }
    }

    // partículas
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vy += (p.g || 0) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.coin && p.y > GROUND() - 2) { p.y = GROUND() - 2; p.vy *= -0.4; p.vx *= 0.6; }
      if (hero.state === 'run' && !p.glow) p.x -= dt * 30;
    }
    for (let i = texts.length - 1; i >= 0; i--) {
      const p = texts[i]; p.life -= dt; p.y += p.vy * dt; p.vy *= 0.94;
      if (p.life <= 0) texts.splice(i, 1);
    }
    for (let i = 0; i < ambient.length; i++) {
      const p = ambient[i];
      p.ph += dt; p.life -= dt;
      p.x += (p.vx + Math.sin(p.ph * 1.3) * 3) * dt - (hero.state === 'run' && !boss ? dt * 8 : 0);
      p.y += (p.vy + Math.cos(p.ph) * 2) * dt;
      if (p.x < -4 || p.x > W + 6 || p.y > H + 4 || p.y < -6 || p.life <= 0) ambient[i] = newAmbient(false);
    }
    if (banner) { banner.life -= dt; if (banner.life <= 0) banner = null; }
  }

  function tileLayer(img, factor, y = 0) {
    if (!img) return;
    const off = ((scroll * factor) % img.width + img.width) % img.width;
    for (let x = -Math.floor(off); x < W; x += img.width) ctx.drawImage(img, x, y);
  }

  function render() {
    if (!layers) return;
    hctx.clearRect(0, 0, hud.width, hud.height);
    ctx.save();
    if (shake > 0) ctx.translate(Math.round(rand(-2, 2)), Math.round(rand(-1, 1)));
    ctx.drawImage(layers.sky, 0, 0);
    const ph = layers.phase || { night: 0, dusk: 0 };

    // sol / luna
    if (biome.outdoor) {
      const sx = W * 0.78, sy = 22 + ph.dusk * 18;
      const isMoon = ph.night > 0.6;
      const col = isMoon ? '#e8ecff' : biome.sun;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, isMoon ? 26 : 46);
      g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = isMoon ? 0.35 : 0.55; ctx.fillStyle = g; ctx.fillRect(sx - 50, sy - 50, 100, 100);
      ctx.restore();
      ctx.fillStyle = col;
      const r = isMoon ? 5 : 7;
      for (let yy = -r; yy <= r; yy++) { const w = Math.round(Math.sqrt(r * r - yy * yy)); ctx.fillRect(Math.round(sx - w), Math.round(sy + yy), w * 2, 1); }
      if (isMoon) { ctx.fillStyle = layers.sky ? '#2e3068' : '#000'; ctx.globalAlpha = 0.6; ctx.fillRect(Math.round(sx + 1), Math.round(sy - 3), 3, 3); ctx.globalAlpha = 1; }
    } else if (biome.id === 'volcan') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, H, 0, H * 0.3);
      g.addColorStop(0, 'rgba(255,90,20,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
    }

    // nubes
    if (biome.outdoor) {
      ctx.save(); ctx.globalAlpha = 0.55 - ph.night * 0.35;
      ctx.fillStyle = mixHex('#ffffff', biome.sky[2], 0.25);
      for (let i = 0; i < 5; i++) {
        const cx = ((i * 137 - scroll * 0.05 - t * 2) % (W + 80) + W + 80) % (W + 80) - 40;
        const cy = 12 + (i * 23) % 30;
        ctx.fillRect(Math.round(cx), cy, 26, 3); ctx.fillRect(Math.round(cx) + 5, cy - 2, 14, 2); ctx.fillRect(Math.round(cx) + 3, cy + 3, 18, 1);
      }
      ctx.restore();
    }

    tileLayer(layers.far, 0.08);
    // rayos de luz (god rays)
    if (biome.outdoor && ph.night < 0.6) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.07 * (1 - ph.night);
      ctx.fillStyle = biome.sun || '#ffffff';
      for (let i = 0; i < 4; i++) {
        const x0 = W * 0.78 - 10 + i * 9, sway = Math.sin(t * 0.3 + i) * 6;
        ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + 6, 0); ctx.lineTo(x0 - 60 + i * 14 + sway, H); ctx.lineTo(x0 - 90 + i * 14 + sway, H); ctx.fill();
      }
      ctx.restore();
    }
    tileLayer(layers.mid, 0.22);
    tileLayer(layers.near, 0.55);
    tileLayer(layers.ground, 1);

    // personajes
    if (pillar > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, pillar) * 0.5;
      const g = ctx.createLinearGradient(hero.x - 4, 0, hero.x + 26, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, '#bfefff'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(hero.x - 4, 0, 30, GROUND()); ctx.restore();
    }
    if (mob) drawMob(mob);
    bossDraw();
    drawHero();

    // partículas
    for (const p of parts) {
      const a = clamp(p.life / p.max, 0, 1);
      if (p.glow) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; }
      ctx.globalAlpha = p.coin ? 1 : a;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      if (p.coin) { ctx.fillStyle = '#fff6c0'; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
      ctx.globalAlpha = 1;
      if (p.glow) ctx.restore();
    }

    tileLayer(layers.fg, 1.35);

    // ambiente
    ctx.save();
    const glowFx = ['fireflies', 'sparkle', 'embers', 'motes'].includes(biome.fx);
    if (glowFx) ctx.globalCompositeOperation = 'lighter';
    for (const p of ambient) {
      let a = 0.8;
      if (biome.fx === 'fireflies' || biome.fx === 'sparkle') a = 0.35 + 0.65 * Math.abs(Math.sin(p.ph * 2));
      if (biome.fx === 'motes') a = 0.25 + 0.35 * Math.abs(Math.sin(p.ph));
      ctx.globalAlpha = a;
      ctx.fillStyle = biome.fxColor;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
      if (glowFx && biome.fx !== 'motes') { ctx.globalAlpha = a * 0.25; ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 3); }
    }
    ctx.restore();

    // Noche: oscurecer + luces
    if (biome.outdoor && ph.night > 0.02) {
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = ph.night * 0.55;
      ctx.fillStyle = '#3a3f8a'; ctx.fillRect(0, 0, W, H); ctx.restore();
      // farol del héroe
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = ph.night * 0.18;
      const g = ctx.createRadialGradient(hero.x + 10, heroBaseY() + 10, 0, hero.x + 10, heroBaseY() + 10, 40);
      g.addColorStop(0, '#ffcf8a'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(hero.x - 40, heroBaseY() - 40, 100, 100); ctx.restore();
    }
    // gradación de color cálida + viñeta
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.35;
    const cg = ctx.createLinearGradient(0, 0, W, H);
    cg.addColorStop(0, '#3a4a9a'); cg.addColorStop(1, ph.dusk > 0.3 ? '#ff8a4a' : '#ffd8a0');
    ctx.fillStyle = cg; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    const vg = ctx.createRadialGradient(W / 2, H * 0.55, H * 0.4, W / 2, H * 0.55, W * 0.65);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(8,4,20,0.55)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

    // textos flotantes
    for (const p of texts) {
      hctx.globalAlpha = clamp(p.life / p.max * 2, 0, 1);
      outlined(p.str, p.big ? p.x - tw(p.str, BIG) / 4 : p.x, p.y, p.color, p.big ? BIG : FONT);
    }
    hctx.globalAlpha = 1;

    // HUD de jefe
    if (boss) {
      const bw = Math.min(120, W * 0.3);
      bar(8, 14, bw, boss.hero.hp, boss.hero.max, '#5ae87a', hooks.heroName ? hooks.heroName() : 'Héroe', false);
      bar(W - bw - 8, 14, bw, boss.hp, boss.max, '#ff4a5a', boss.d.name, true);
    } else {
      // nombre de la región
      hctx.globalAlpha = 0.85;
      outlined(biome.name, 5, 4, '#f2e6c8');
      hctx.globalAlpha = 1;
    }

    if (banner) {
      const k = banner.life / banner.max;
      const a = clamp(Math.min(k * 4, (1 - k) * 6), 0, 1);
      ctx.globalAlpha = a * 0.75; ctx.fillStyle = '#0d0918';
      ctx.fillRect(0, H * 0.3, W, 30);
      ctx.fillStyle = banner.color; ctx.fillRect(0, H * 0.3, W, 1); ctx.fillRect(0, H * 0.3 + 29, W, 1);
      ctx.globalAlpha = a;
      hctx.globalAlpha = a;
      outlined(banner.text, (W - tw(banner.text, BIG)) / 2, H * 0.3 + 5, banner.color, BIG);
      if (banner.sub) outlined(banner.sub, (W - tw(banner.sub)) / 2, H * 0.3 + 18, '#e8dcc0');
      ctx.globalAlpha = 1; hctx.globalAlpha = 1;
    }
    if (flash > 0) { ctx.globalAlpha = clamp(flash, 0, 0.7); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    if (fade > 0) { ctx.globalAlpha = clamp(1 - Math.abs(fade - 0.6) / 0.6, 0, 1); ctx.fillStyle = '#05030c'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  function resize() {
    const r = cv.getBoundingClientRect();
    scale = Math.max(1, r.height / H);
    const nw = Math.ceil(r.width / scale);
    if (nw !== W || cv.height !== H) {
      W = nw; cv.width = W; cv.height = H;
      hud.width = W * HS; hud.height = H * HS;
      ctx.imageSmoothingEnabled = false;
      hero.x = Math.round(Math.min(90, W * 0.22));
      if (boss) boss.tx = Math.round(W * 0.58);
      skyKey = '';
      if (layers) { buildSky(); }
    }
  }

  G.init = function (canvasEl, h) {
    cv = canvasEl; hooks = h || {};
    ctx = cv.getContext('2d');
    hud = document.createElement('canvas');
    hud.className = 'hud';
    cv.parentNode.insertBefore(hud, cv.nextSibling);
    hctx = hud.getContext('2d');
    resize();
    buildLayers();
    initAmbient();
    new ResizeObserver(resize).observe(cv);
    setInterval(() => buildSky(), 60000); // ciclo día/noche real
    requestAnimationFrame(loop);
  };

  window.GAME = G;
})();
