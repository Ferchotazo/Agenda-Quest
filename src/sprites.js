// ============================================================
//  Agenda Quest — Sprites pixel art (mapas de caracteres)
// ============================================================
(function () {
  const SPR = {};
  const cache = new Map();

  function pad(rows) {
    const w = Math.max(...rows.map(r => r.length));
    return rows.map(r => r.padEnd(w, '.'));
  }

  // Dibuja un mapa en un ctx en (ox,oy). '.' = transparente
  function drawMap(ctx, rows, pal, ox = 0, oy = 0, flip = false) {
    rows = pad(rows);
    const w = rows[0].length;
    for (let y = 0; y < rows.length; y++) {
      const r = rows[y];
      for (let x = 0; x < w; x++) {
        const ch = r[x];
        if (ch === '.' || ch === ' ') continue;
        const c = pal[ch];
        if (!c) continue;
        ctx.fillStyle = c;
        ctx.fillRect(ox + (flip ? w - 1 - x : x), oy + y, 1, 1);
      }
    }
  }

  function make(key, rows, pal, flip = false) {
    const k = key + (flip ? ':f' : '');
    if (cache.has(k)) return cache.get(k);
    rows = pad(rows);
    const c = document.createElement('canvas');
    c.width = rows[0].length; c.height = rows.length;
    drawMap(c.getContext('2d'), rows, pal, 0, 0, flip);
    cache.set(k, c);
    return c;
  }

  // Versión blanca (flash al recibir golpe)
  function whiteOf(src) {
    const c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    const x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = '#ffffff';
    x.fillRect(0, 0, c.width, c.height);
    return c;
  }

  // Silueta oscura (sombra)
  function tintOf(src, color) {
    const c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    const x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = color;
    x.fillRect(0, 0, c.width, c.height);
    return c;
  }

  // ---------------- HÉROE ----------------
  const HEAD = [
    '......ooooo.....',
    '.....ohhhhho....',
    '....ohhhhhhho...',
    '....ohhhsssso...',
    '....ohhssesso...',
    '....ohsssssso...',
    '.....osssssoo...',
    '......osso......'
  ];
  const BODY = [
    '.....oaaaaao....',
    '....oaaaaaaao...',
    '....oaAaaaaso...',
    '....oAaaaaaao...',
    '....obbbbbbbo...',
    '....oAaaaaaAo...',
    '.....oppppppo...'
  ];
  const LEGS = {
    stand: [
      '.....opPoopPo...',
      '.....opPoopPo...',
      '.....okkookko...',
      '....okkkookkko..',
      '....oooo..oooo..'
    ],
    a: [
      '....opPo.opPo...',
      '...opPo...opPo..',
      '..okko.....okko.',
      '.okkko.....okkko',
      '.oooo.......oooo'
    ],
    b: [
      '.....opPoopPo...',
      '.....opPo.opPo..',
      '....okko...okko.',
      '....okkko..oooo.',
      '....ooooo.......'
    ],
    c: [
      '....oPpo.oPpo...',
      '...oPpo...oPpo..',
      '..okko.....okko.',
      '.okkko.....okkko',
      '.oooo.......oooo'
    ],
    d: [
      '.....oPpooPpo...',
      '.....oPpo.oPpo..',
      '....okko...okko.',
      '....oooo..okkko.',
      '..........ooooo.'
    ]
  };

  const HELMETS = {
    h_none: null,
    h_hood: { dy: 0, rows: [
      '.....ooooooo....',
      '....ommmmmmmo...',
      '...ommmmmmmmmo..',
      '...omMmmmmmmo...',
      '...omM......o...',
      '...omM..........',
      '....oM..........'
    ] },
    h_cap: { dy: 0, rows: [
      '.....ooooooo....',
      '....ommmmmmmmo..',
      '....oMMMMMMMMMo.',
      '....oooooooooo..'
    ] },
    h_iron: { dy: 0, rows: [
      '.....ooooooo....',
      '....ommmmmmmo...',
      '...ommwmmmmmmo..',
      '...oMmmmvvvvmo..',
      '...oMmmm....mo..',
      '...oMMMo........'
    ] },
    h_horn: { dy: -3, rows: [
      '...w.......w....',
      '...ww.....ww....',
      '....ww...ww.....',
      '.....ooooooo....',
      '....ommmmmmmo...',
      '...ommwmmmmmmo..',
      '...oMmmmvvvvmo..',
      '...oMmmm....mo..',
      '...oMMMo........'
    ] },
    h_crown: { dy: -3, rows: [
      '.....g.g.g......',
      '.....ggggg......',
      '.....gGrGg......'
    ] }
  };
  const HELMET_PAL = {
    h_hood: { o: '#1a1326', m: '#3f6b4a', M: '#2a4a33' },
    h_cap: { o: '#1a1326', m: '#9a6a3c', M: '#6a4426' },
    h_iron: { o: '#1a1326', m: '#b9c2d3', M: '#78819a', v: '#14101f', w: '#ffffff' },
    h_horn: { o: '#1a1326', m: '#8f98ad', M: '#5c637a', v: '#14101f', w: '#f1e6c8' },
    h_crown: { o: '#1a1326', g: '#ffd447', G: '#d19a1a', r: '#e8324a' }
  };

  const ARMOR_PAL = {
    a_tunic: ['#7aa05a', '#4f7038', '#5a3a22'],
    a_leather: ['#a8743f', '#6a4426', '#3a2416'],
    a_chain: ['#aeb7c7', '#6c7488', '#4a3a2a'],
    a_robe: ['#6a55c8', '#3a2f7a', '#d9b44a'],
    a_plate: ['#e2e6ef', '#8d95ab', '#5a4a6a'],
    a_royal: ['#e0b23e', '#9a6f18', '#a0203a'],
    a_astral: ['#5fe0f0', '#2a7f9e', '#ffffff']
  };

  const HAIR = {
    castano: ['#7a4a2a', '#4e2d18'], negro: ['#2a2438', '#15111f'], rubio: ['#f2cd5c', '#c4922e'],
    pelirrojo: ['#d8552e', '#99331a'], plateado: ['#dfe3ee', '#9aa1b8'], azul: ['#4d8ee8', '#2b55a0'],
    rosa: ['#f28ac0', '#b8558a'], verde: ['#5fcf7a', '#2f8a4a']
  };

  const CAPE_PAL = {
    c_none: null,
    c_red: ['#c8304a', '#7e1a30'],
    c_blue: ['#3a78d8', '#1f4590'],
    c_purple: ['#7a3ab8', '#45206e'],
    c_gold: ['#f0b93a', '#b37a12']
  };

  // Construye los frames del héroe según equipo
  SPR.buildHero = function (look) {
    const armor = ARMOR_PAL[look.armor] || ARMOR_PAL.a_tunic;
    const hair = HAIR[look.hair] || HAIR.castano;
    const pal = {
      o: '#1a1326', s: '#f4c693', e: '#1a1326', h: hair[0],
      a: armor[0], A: armor[1], b: armor[2],
      p: '#3b3f6b', P: '#272a4d', k: '#5a3826'
    };
    const cape = CAPE_PAL[look.cape];
    const helm = HELMETS[look.helmet];
    const frames = {};
    const legOrder = { run: ['a', 'b', 'c', 'd'], idle: ['stand', 'stand'] };
    const W = 22, H = 26, OX = 3, OY = 4;

    function build(legKey, wave, bob) {
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const x = c.getContext('2d');
      // capa (detrás)
      if (cape) {
        for (let r = 0; r < 10; r++) {
          const y = OY + 8 + r + bob;
          const len = 2 + Math.floor(r * 0.55) + ((r + wave) % 3 === 0 ? 1 : 0);
          const x0 = OX + 5 - len;
          x.fillStyle = '#1a1326';
          x.fillRect(x0 - 1, y, 1, 1);
          x.fillStyle = r > 6 ? cape[1] : cape[0];
          x.fillRect(x0, y, len + 1, 1);
          x.fillStyle = cape[1];
          x.fillRect(x0, y, 1, 1);
        }
        x.fillStyle = '#1a1326';
        const lr = 9;
        const lenL = 2 + Math.floor(lr * 0.55);
        x.fillRect(OX + 5 - lenL - 1, OY + 18 + bob, lenL + 2, 1);
      }
      drawMap(x, HEAD, pal, OX, OY + bob);
      // pelo: sombra
      x.fillStyle = hair[1];
      x.fillRect(OX + 5, OY + 3 + bob, 1, 3);
      drawMap(x, BODY, pal, OX, OY + 8 + bob);
      drawMap(x, LEGS[legKey], pal, OX, OY + 15);
      if (helm) drawMap(x, helm.rows, HELMET_PAL[look.helmet], OX, OY + helm.dy + bob);
      return c;
    }
    frames.run = legOrder.run.map((k, i) => build(k, i, (i % 2 === 1) ? 1 : 0));
    frames.idle = [build('stand', 0, 0), build('stand', 1, 1)];
    frames.hit = frames.idle.map(whiteOf);
    frames.dark = tintOf(frames.idle[0], '#120c1e');
    frames.hand = { x: OX + 11, y: OY + 10 }; // pivote del arma
    frames.w = W; frames.h = H;
    return frames;
  };

  // ---------------- ARMAS ----------------
  const WEAPON_MAPS = {
    sword: { rows: [
      '..x..', '.xbx.', '.xbx.', '.xBx.', '.xbx.', '.xBx.', '.xbx.', '.xbx.',
      'xgggx', '..h..', '..h..', '..k..'], px: 2, py: 9.5 },
    axe: { rows: [
      '..xxx..', '.xbbbx.', 'xbbbBhx', 'xbbbBhx', '.xbbbhx', '..xxxh.',
      '.....h.', '.....h.', '.....h.', '.....h.', '.....h.', '.....k.'], px: 5, py: 9 },
    spear: { rows: [
      '..x..', '.xbx.', '.xbx.', 'xbBbx', '.xbx.', '..x..', '.rh..', 'r.h..',
      '..h..', '..h..', '..h..', '..h..', '..h..', '..k..'], px: 2, py: 10 },
    staff: { rows: [
      '.xxx.', 'xqQqx', 'xqqqx', '.xxx.', '.ghg.', '..h..', '..h..',
      '..h..', '..h..', '..h..', '..h..', '..k..'], px: 2, py: 8.5 }
  };
  const WEAPONS = {
    w_wood: { map: 'sword', pal: { x: '#2b1d14', b: '#c79a5e', B: '#8a5f33', g: '#6b4a2a', h: '#4a2f1c', k: '#6b4a2a' } },
    w_iron: { map: 'sword', pal: { x: '#1d1a2a', b: '#e6edf6', B: '#a3aec2', g: '#b88a3a', h: '#4a2f1c', k: '#b88a3a' } },
    w_axe: { map: 'axe', pal: { x: '#1d1a2a', b: '#c9d2e0', B: '#7d879e', h: '#6b4a2a', k: '#3b2a1c' } },
    w_spear: { map: 'spear', pal: { x: '#1d1a2a', b: '#f2f5fa', B: '#a8b3c8', h: '#8a5f33', k: '#d0a040', r: '#e8324a' } },
    w_staff: { map: 'staff', pal: { x: '#1d1a2a', q: '#7a5cff', Q: '#e2d6ff', g: '#ffd447', h: '#5a3a6a', k: '#ffd447' }, glow: '#9b7bff' },
    w_flame: { map: 'sword', pal: { x: '#3a0d0d', b: '#ffd25a', B: '#ff6a1f', g: '#a01e2a', h: '#2a1212', k: '#ffb020' }, glow: '#ff7a2a' },
    w_star: { map: 'sword', pal: { x: '#13203a', b: '#f2fbff', B: '#8fd6ff', g: '#ffd447', h: '#2a3a6a', k: '#ffd447' }, glow: '#8fe4ff' }
  };
  SPR.weapon = function (id) {
    const w = WEAPONS[id] || WEAPONS.w_wood;
    const m = WEAPON_MAPS[w.map];
    return { img: make('wpn:' + id, m.rows, w.pal), px: m.px, py: m.py, glow: w.glow };
  };

  // ---------------- MONSTRUOS ----------------
  const SLIME = [
    '....oooo....',
    '..oowwggoo..',
    '.ogwwggggggo',
    '.ogwgggggggo',
    'ogggegggeggo',
    'oggggggggggo',
    'oGGggggggGGo',
    '.oGGGGGGGGo.',
    '..oooooooo..'
  ];
  const BAT = [
    [
      'ow..........wo',
      'oww........wwo',
      'owwwo.oo.owwwo',
      '.owwwobbowwwo.',
      '..owwbbbbwwo..',
      '...obebbebo...',
      '....obbbbo....',
      '.....oooo.....'
    ],
    [
      '..............',
      '..............',
      '....oo..oo....',
      '...obbbbbbo...',
      '...obebbebo...',
      'owwwobbbbowwwo',
      '.owwwobbowwwo.',
      '..owo.oo..owo.',
      '...o......o...'
    ]
  ];
  const SHROOM = [
    '...oooo...',
    '.oorrrroo.',
    'orrwrrrwro',
    'orrrrrwrro',
    'oRRRRRRRRo',
    '.oooooooo.',
    '..oesseo..',
    '..oSsssSo.',
    '..oSsssSo.',
    '..oooooo..'
  ];
  const GOLEM = [
    '......oooooooo......',
    '.....ommmmmmmmo.....',
    '.....omeemmeemo.....',
    '.....ommmmmmmmo.....',
    '..oooommMMMMmmoooo..',
    '.ommmmmmmmmmmmmmmmo.',
    'ommmMmmmmccmmmmMmmmo',
    'ommmMmmmcCCcmmmMmmmo',
    'ommmMmmmmccmmmmMmmmo',
    'ommmo.ommmmmmo.ommmo',
    'ommmo.ommmmmmo.ommmo',
    'oMMMo.oMMMMMMo.oMMMo',
    '.ooo..ommoommo..ooo.',
    '......ommoommo......',
    '......ommoommo......',
    '.....oMMMooMMMo.....',
    '.....oooo..oooo.....'
  ];
  const DRAGON = [
    '......oo................',
    '.....ohho...............',
    '....oddddoo.............',
    '...oddeddddo......o.....',
    '..oddddddddo.....owo....',
    '.oddddddddoo....owwwo...',
    'oddtdtddddo....owwwwwo..',
    '.ooooodddddo..owwwwwwwo.',
    '.....oddddddoowwwwwwwwo.',
    '....odddddddddowwwwwwo..',
    '...oddbbbbdddddowwwwo...',
    '...odbbbbbbdddddoooo....',
    '...odbbbbbbddddddo......',
    '....obbbbbbdddddddoo....',
    '....oddddddddddddddddo..',
    '.....oddoo.oddo..ooddo..',
    '.....oddo..oddo....oo...',
    '.....oooo..oooo.........'
  ];
  const CROWN = [
    '.g..g..g.',
    '.gg.g.gg.',
    '.ggggggg.',
    '.gGrGrGg.'
  ];

  SPR.mob = function (kind, pal, frame = 0) {
    const key = 'mob:' + kind + ':' + JSON.stringify(pal) + ':' + frame;
    if (kind === 'slime') return make(key, SLIME, Object.assign({ o: '#1a1326', w: '#ffffff', e: '#1a1326' }, pal));
    if (kind === 'bat') return make(key, BAT[frame % 2], Object.assign({ o: '#1a1326', e: '#ffe066' }, pal));
    if (kind === 'shroom') return make(key, SHROOM, Object.assign({ o: '#1a1326', w: '#fff2e0', e: '#1a1326', s: '#f3e2c4', S: '#c9b08a' }, pal));
    if (kind === 'golem') return make(key, GOLEM, Object.assign({ o: '#12101c' }, pal));
    if (kind === 'dragon') return make(key, DRAGON, Object.assign({ o: '#12101c', t: '#ffffff' }, pal));
    return null;
  };
  SPR.crown = () => make('crown', CROWN, { g: '#ffd447', G: '#c48a12', r: '#e8324a' });

  SPR.make = make;
  SPR.drawMap = drawMap;
  SPR.whiteOf = whiteOf;
  SPR.tintOf = tintOf;
  SPR.HAIR = HAIR;
  window.SPR = SPR;
})();
