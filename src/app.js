// ============================================================
//  Agenda Quest — Lógica de la app (agenda + progresión RPG)
// ============================================================
(function () {
  'use strict';
  const { BIOMES, BOSSES, ITEMS, TONICS, tonicPrice, DIFFICULTY, TYPES, xpNext, baseStats, HUNT_CAP } = DATA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const pad2 = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const parseYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
  const today = () => ymd(new Date());
  const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const DOW = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const fmtLong = (s) => { const d = parseYmd(s); return `${DOW[d.getDay()]} ${d.getDate()} de ${MONTHS[d.getMonth()].toLowerCase()}`; };
  const itemById = (id) => ITEMS.find(i => i.id === id);
  const isNative = !!window.native;

  // ---------------- Iconos pixel ----------------
  const ICONS = {
    coin: { rows: ['..oooo..', '.oyyyyo.', 'oyYyyyyo', 'oyYyyyyo', 'oyYyyyyo', 'oyyyyyYo', '.oyyyYo.', '..oooo..'], pal: { o: '#5a3a0a', y: '#ffd447', Y: '#fff6c0' } },
    atk: { rows: ['......wo', '.....wwo', '....wwo.', 'o..wwo..', '.oww o..'.replace(' ', 'o'), '..oo....', '.o.o....', 'o.......'], pal: { o: '#3a2a4a', w: '#e8eef8' } },
    def: { rows: ['oooooooo', 'obbbbbbo', 'obBbbbbo', 'obBbbbbo', 'obbbbbbo', '.obbbbo.', '..obbo..', '...oo...'], pal: { o: '#1a1326', b: '#7ac8ff', B: '#d8f0ff' } },
    vit: { rows: ['.oo..oo.', 'orrooRro', 'orRrrrro', 'orrrrrro', '.orrrro.', '..orro..', '...oo...', '........'], pal: { o: '#2a0a12', r: '#ff5a6a', R: '#ffc0c8' } },
    hero: { rows: ['..oooo..', '.ohhhho.', '.ohssso.', '..osso..', '.oaaaao.', 'oaaaaaao', '.oaaaao.', '.oo..oo.'], pal: { o: '#1a1326', h: '#7a4a2a', s: '#f4c693', a: '#7ac8ff' } },
    shop: { rows: ['.oooooo.', 'orrwwrro', 'oooooooo', '.oyyyyo.', '.oyooyo.', '.oyooyo.', '.oyyyyo.', '.oooooo.'], pal: { o: '#1a1326', r: '#ff5a6a', w: '#ffffff', y: '#c8945a' } },
    skull: { rows: ['.oooooo.', 'owwwwwwo', 'owoowoow', 'owoowoow', 'owwwwwwo', '.owowowo', '.owwwwo.', '..oooo..'], pal: { o: '#1a1326', w: '#f2e6c8' } },
    book: { rows: ['oooooooo', 'obbbbbwo', 'obyybbwo', 'obbbbbwo', 'obyybbwo', 'obbbbbwo', 'oooooooo', '........'], pal: { o: '#1a1326', b: '#8a5ad8', y: '#ffd447', w: '#f2e6c8' } },
    edit: { rows: ['.....oo.', '....oyyo', '...oyyo.', '..oyyo..', '.oyyo...', 'oppo....', 'ooo.....', '........'], pal: { o: '#1a1326', y: '#ffd447', p: '#f4c693' } },
    gear: { rows: ['...oo...', '.o.gg.o.', '.oggggo.', 'oggoogg o'.replace(' ', ''), 'oggoogg.'.replace('.', 'o'), '.oggggo.', '.o.gg.o.', '...oo...'], pal: { o: '#1a1326', g: '#b9aed0' } }
  };
  function iconURL(name) {
    const ic = ICONS[name];
    const c = document.createElement('canvas'); c.width = 8; c.height = 8;
    SPR.drawMap(c.getContext('2d'), ic.rows, ic.pal);
    return c.toDataURL();
  }
  function injectIcons() {
    let css = '';
    for (const k in ICONS) css += `.ic-${k}{background-image:url(${iconURL(k)})}`;
    css += `.coin{background-image:url(${iconURL('coin')})}`;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  }
  const COIN = '<i class="coin"></i>';

  // ---------------- Estado ----------------
  function defaultState() {
    return {
      version: 1,
      hero: {
        name: 'Héroe', level: 1, xp: 0, gold: 0, goldEarned: 0,
        equip: { weapon: 'w_wood', armor: 'a_tunic', helmet: 'h_none', cape: 'c_none', accessory: 'x_none', hair: 'hair_castano' },
        owned: ['w_wood', 'a_tunic', 'h_none', 'c_none', 'x_none', 'hair_castano'],
        tonics: { atk: 0, def: 0, vit: 0 },
        chapter: 0, cycle: 1, bossLockLevel: 0, titles: [],
        kills: 0, tasksDone: 0, bossesWon: 0, bossesLost: 0,
        hunt: { day: '', gold: 0 }
      },
      events: [],
      fired: {},
      snooze: {},
      log: [],
      settings: { volume: 0.6, idleSfx: false, sound: true }
    };
  }
  let S = defaultState();
  let saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      if (isNative) window.native.save(S);
      else localStorage.setItem('agendaquest', JSON.stringify(S));
    }, 250);
  }
  async function load() {
    let data = null;
    try { data = isNative ? await window.native.load() : JSON.parse(localStorage.getItem('agendaquest') || 'null'); } catch (e) { data = null; }
    if (data && data.hero) {
      const d = defaultState();
      S = Object.assign(d, data);
      S.hero = Object.assign(d.hero, data.hero);
      S.hero.equip = Object.assign(defaultState().hero.equip, data.hero.equip || {});
      S.hero.tonics = Object.assign({ atk: 0, def: 0, vit: 0 }, data.hero.tonics || {});
      S.settings = Object.assign(defaultState().settings, data.settings || {});
    } else {
      seedWelcome();
      save();
    }
  }
  function seedWelcome() {
    const t = today();
    const nowH = new Date().getHours();
    S.events.push(
      { id: uid(), title: '¡Completá tu primera misión!', type: 'tarea', date: t, time: '', difficulty: 1, remind: null, alarm: false, repeat: 'none', notes: 'Tocá el casillero de la derecha para completarla y ganar XP y oro.', done: false, doneDates: [] },
      { id: uid(), title: 'Tomar agua', type: 'habito', date: t, time: '', difficulty: 1, remind: null, alarm: false, repeat: 'daily', notes: '', done: false, doneDates: [] },
      { id: uid(), title: 'Planificar la semana', type: 'tarea', date: t, time: pad2(Math.min(23, nowH + 1)) + ':00', difficulty: 2, remind: 10, alarm: false, repeat: 'none', notes: '', done: false, doneDates: [] }
    );
    addLog('Comienza la aventura en la Pradera del Alba.');
  }
  function addLog(text) {
    S.log.unshift({ t: Date.now(), text });
    if (S.log.length > 300) S.log.length = 300;
  }

  // ---------------- Héroe ----------------
  function gearStats() {
    const s = { atk: 0, def: 0, vit: 0, crit: 0 };
    Object.values(S.hero.equip).forEach(id => { const it = itemById(id); if (it) for (const k in it.stats) s[k] += it.stats[k]; });
    return s;
  }
  function heroStats() {
    const b = baseStats(S.hero.level), g = gearStats(), t = S.hero.tonics;
    const atk = b.atk + g.atk + t.atk, def = b.def + g.def + t.def, vit = b.vit + g.vit + t.vit;
    return { atk, def, vit, crit: b.crit + g.crit, hp: vit * 10 };
  }
  function heroLook(over = {}) {
    const e = Object.assign({}, S.hero.equip, over);
    return { weapon: e.weapon, armor: e.armor, helmet: e.helmet, cape: e.cape, hair: (itemById(e.hair) || {}).hair || 'castano' };
  }
  function petColor() { const it = itemById(S.hero.equip.accessory); return it && it.pet; }
  function refreshHeroLook() {
    GAME.setLook(heroLook(), petColor());
    drawPortrait($('#portrait'), heroLook(), 1);
  }
  function drawPortrait(canvas, look, sc = 1, crop = true) {
    const f = SPR.buildHero(look);
    const x = canvas.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.clearRect(0, 0, canvas.width, canvas.height);
    if (crop) {
      // retrato: cabeza y torso
      x.drawImage(f.idle[0], 0, 0, f.w, 18, 0, 0, canvas.width, canvas.height);
    } else {
      x.drawImage(f.idle[0], 0, 0, f.w * sc, f.h * sc);
      const w = SPR.weapon(look.weapon);
      x.save();
      x.translate(f.hand.x * sc, f.hand.y * sc);
      x.rotate(0.45);
      x.drawImage(w.img, -w.px * sc, -w.py * sc, w.img.width * sc, w.img.height * sc);
      x.restore();
    }
  }

  function currentBoss() {
    const base = BOSSES[S.hero.chapter % BOSSES.length];
    const m = 1 + 0.75 * (S.hero.cycle - 1);
    return Object.assign({}, base, {
      atk: Math.round(base.atk * m), def: Math.round(base.def * m), hp: Math.round(base.hp * m),
      gold: Math.round(base.gold * m), rec: base.rec + 30 * (S.hero.cycle - 1),
      name: base.name + (S.hero.cycle > 1 ? ` +${S.hero.cycle - 1}` : '')
    });
  }
  function winChance(hs, b, n = 500) {
    let w = 0;
    for (let i = 0; i < n; i++) {
      let hh = hs.hp, bh = b.hp;
      for (let r = 0; r < 300; r++) {
        bh -= GAME.dmgCalc(hs.atk, b.def, hs.crit).dmg; if (bh <= 0) { w++; break; }
        hh -= GAME.dmgCalc(b.atk, hs.def, b.crit).dmg; if (hh <= 0) break;
      }
    }
    return w / n;
  }

  function gainReward(xp, gold, label) {
    const h = S.hero;
    h.xp += xp; h.gold += gold; h.goldEarned += gold;
    GAME.reward(xp, gold, label);
    let leveled = false;
    while (h.xp >= xpNext(h.level)) {
      h.xp -= xpNext(h.level); h.level++; leveled = true;
    }
    if (leveled) {
      setTimeout(() => { GAME.levelUp(h.level); sfx('levelup'); }, 500);
      addLog(`¡Subiste al nivel ${h.level}!`);
      toast(`¡Nivel ${h.level}!`, 'ATK, DEF y VIT aumentaron.' + (h.bossLockLevel && h.level >= h.bossLockLevel ? ' ¡Ya podés volver a desafiar al jefe!' : ''));
    }
    bumpGold();
    renderHeader();
    save();
  }

  // ---------------- Sonido ----------------
  function sfx(name) {
    if (!S.settings.sound) return;
    if (!GAME.inBoss() && ['hit', 'crit', 'hurt'].includes(name) && !S.settings.idleSfx) return;
    if (!GAME.inBoss() && name === 'coin' && !S.settings.idleSfx) return;
    AUDIO.play(name);
  }

  // ---------------- Cabecera ----------------
  function renderHeader() {
    const h = S.hero, st = heroStats();
    $('#heroName').textContent = h.name;
    $('#heroLvl').textContent = h.level;
    const need = xpNext(h.level);
    $('#xpFill').style.width = (100 * h.xp / need) + '%';
    $('#xpText').textContent = `${h.xp} / ${need} XP`;
    $('#sAtk').textContent = st.atk; $('#sDef').textContent = st.def; $('#sVit').textContent = st.vit;
    $('#gold').textContent = h.gold.toLocaleString('es-AR');
    const hunt = h.hunt.day === today() ? h.hunt.gold : 0;
    $('#huntInfo').textContent = `Caza hoy ${hunt}/${HUNT_CAP}`;
    const bossBtn = $('.btn-boss');
    bossBtn.classList.toggle('ready', !(h.bossLockLevel && h.level < h.bossLockLevel));
  }
  function bumpGold() { const g = $('.gold-box'); g.classList.remove('bump'); void g.offsetWidth; g.classList.add('bump'); }

  // ---------------- Eventos / ocurrencias ----------------
  function occursOn(ev, d) {
    if (d < ev.date) return false;
    if (ev.until && d > ev.until) return false;
    switch (ev.repeat) {
      case 'none': return ev.date === d;
      case 'daily': return true;
      case 'weekdays': { const w = parseYmd(d).getDay(); return w >= 1 && w <= 5; }
      case 'weekly': return parseYmd(d).getDay() === parseYmd(ev.date).getDay();
      case 'monthly': return parseYmd(d).getDate() === parseYmd(ev.date).getDate();
    }
    return false;
  }
  const isDone = (ev, d) => ev.repeat === 'none' ? !!ev.done : (ev.doneDates || []).includes(d);
  function itemsOn(d) {
    return S.events.filter(ev => occursOn(ev, d)).sort((a, b) => (a.time || '99') < (b.time || '99') ? -1 : 1);
  }
  function overdue() {
    const t = today();
    return S.events.filter(ev => ev.repeat === 'none' && !ev.done && ev.date < t && ev.type !== 'evento')
      .sort((a, b) => a.date < b.date ? -1 : 1);
  }

  // ---------------- Calendario ----------------
  let viewY, viewM, selDate;
  function renderCalendar() {
    $('#monthTitle').textContent = `${MONTHS[viewM]} ${viewY}`;
    const first = new Date(viewY, viewM, 1);
    const offset = (first.getDay() + 6) % 7;
    const start = new Date(viewY, viewM, 1 - offset);
    const t = today();
    let html = '';
    for (let i = 0; i < 42; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const ds = ymd(d);
      const its = itemsOn(ds);
      const cls = ['day'];
      if (d.getMonth() !== viewM) cls.push('other');
      if (ds === t) cls.push('today');
      if (ds === selDate) cls.push('sel');
      const dots = its.slice(0, 8).map(ev => `<i class="dot ${isDone(ev, ds) ? 'done' : ''}" style="background:${TYPES[ev.type].color}"></i>`).join('');
      html += `<div class="${cls.join(' ')}" data-date="${ds}"><span class="n">${d.getDate()}</span><div class="dots">${dots}${its.length > 8 ? '<span class="more">+</span>' : ''}</div></div>`;
    }
    $('#calGrid').innerHTML = html;
  }

  // ---------------- Agenda ----------------
  let tab = 'day';
  const REMIND_TXT = (m) => m == null ? '' : m === 0 ? 'a la hora' : m < 60 ? `${m} min antes` : m < 1440 ? `${m / 60} h antes` : `${m / 1440} día antes`;
  const REPEAT_TXT = { none: '', daily: 'Diario', weekdays: 'Lun a Vie', weekly: 'Semanal', monthly: 'Mensual' };

  function questHTML(ev, d, showDate) {
    const done = isDone(ev, d);
    const ty = TYPES[ev.type], df = DIFFICULTY[ev.difficulty];
    const meta = [
      `<span class="chip" style="color:${ty.color}">${ty.icon} ${ty.name}</span>`,
      `<span class="chip" style="color:${df.color}">${df.name} · +${df.xp}XP +${df.gold}${COIN}</span>`
    ];
    if (ev.remind != null) meta.push(`<span title="Recordatorio">🔔 ${REMIND_TXT(ev.remind)}</span>`);
    if (ev.alarm) meta.push(`<span title="Alarma" style="color:#ff9aa8">⏰ alarma</span>`);
    if (ev.repeat !== 'none') meta.push(`<span>↻ ${REPEAT_TXT[ev.repeat]}</span>`);
    if (showDate) meta.unshift(`<span style="color:#ffe08a">${fmtLong(d)}</span>`);
    const label = ev.type === 'evento' ? (done ? '✔' : '✔') : '✔';
    return `<div class="quest ${done ? 'done' : ''}" style="--qc:${ty.color}" data-id="${ev.id}" data-date="${d}">
      <div class="q-time">${ev.time ? ev.time : '<small>todo el</small>día'}</div>
      <div>
        <div class="q-title">${esc(ev.title)}</div>
        <div class="q-meta">${meta.join('')}</div>
        ${ev.notes ? `<div class="q-notes">${esc(ev.notes)}</div>` : ''}
      </div>
      <div class="q-actions">
        <button class="check ${done ? 'on' : ''}" data-act="toggle" title="${ev.type === 'evento' ? '¡Asistí!' : 'Completar'}">${label}</button>
        <button class="btn btn-sm btn-ghost" data-act="edit" title="Editar"><i class="ic ic-edit"></i></button>
      </div>
    </div>`;
  }

  function renderAgenda() {
    const list = $('#agendaList');
    const od = overdue();
    $('#overdueCount').textContent = od.length ? od.length : '';
    let html = '';
    if (tab === 'day') {
      const its = itemsOn(selDate);
      const pend = its.filter(e => !isDone(e, selDate)).length;
      $('#agendaTitle').innerHTML = `<span>${fmtLong(selDate)}${selDate === today() ? ' · Hoy' : ''}</span><small>${its.length ? `${pend} pendiente${pend === 1 ? '' : 's'} de ${its.length}` : ''}</small>`;
      html = its.map(ev => questHTML(ev, selDate)).join('');
      if (!its.length) html = `<div class="empty"><span class="px">Sin misiones este día</span>Agregá una tarea, evento o hábito y tu héroe ganará XP y oro al completarla.</div>`;
    } else if (tab === 'upcoming') {
      $('#agendaTitle').innerHTML = `<span>Próximos 7 días</span>`;
      for (let i = 0; i < 7; i++) {
        const d = addDays(today(), i);
        itemsOn(d).filter(e => !isDone(e, d)).forEach(ev => { html += questHTML(ev, d, true); });
      }
      if (!html) html = `<div class="empty"><span class="px">Todo despejado</span>No hay nada pendiente para la próxima semana.</div>`;
    } else {
      $('#agendaTitle').innerHTML = `<span>Misiones atrasadas</span><small>Todavía podés completarlas</small>`;
      html = od.map(ev => questHTML(ev, ev.date, true)).join('');
      if (!html) html = `<div class="empty"><span class="px">¡Nada atrasado!</span>Tu héroe está al día.</div>`;
    }
    list.innerHTML = html;
  }

  function renderAll() { renderHeader(); renderCalendar(); renderAgenda(); }

  // ---------------- Completar ----------------
  function toggleDone(id, d) {
    const ev = S.events.find(e => e.id === id); if (!ev) return;
    if (isDone(ev, d)) {
      toast('Ya completada', 'Las misiones completadas no se pueden desmarcar (salvo con “Deshacer” justo después).');
      return;
    }
    const snapshot = JSON.parse(JSON.stringify(S.hero));
    if (ev.repeat === 'none') ev.done = true; else (ev.doneDates = ev.doneDates || []).push(d);
    const df = DIFFICULTY[ev.difficulty];
    S.hero.tasksDone++;
    addLog(`${ev.type === 'evento' ? 'Asististe a' : 'Completaste'} “${ev.title}” (+${df.xp} XP, +${df.gold} oro)`);
    sfx('complete');
    gainReward(df.xp, df.gold, ev.type === 'evento' ? '¡Evento cumplido!' : '¡Misión cumplida!');
    renderAll();
    toast('¡Misión cumplida!', `+${df.xp} XP · +${df.gold} oro`, 'Deshacer', () => {
      S.hero = snapshot;
      if (ev.repeat === 'none') ev.done = false; else ev.doneDates = ev.doneDates.filter(x => x !== d);
      S.log.shift();
      refreshHeroLook(); renderAll(); save();
    });
  }

  // ---------------- Modal de evento ----------------
  function openEventModal(ev, presetDate) {
    const isNew = !ev;
    const e = ev ? Object.assign({}, ev) : { title: '', type: 'tarea', date: presetDate || selDate, time: '', difficulty: 2, remind: null, alarm: false, repeat: 'none', notes: '' };
    const remindOpts = [[null, 'Sin recordatorio'], [0, 'A la hora exacta'], [5, '5 minutos antes'], [10, '10 minutos antes'], [15, '15 minutos antes'], [30, '30 minutos antes'], [60, '1 hora antes'], [120, '2 horas antes'], [1440, '1 día antes']];
    const html = `
      <div class="modal-head"><h3>${isNew ? 'Nueva misión' : 'Editar misión'}</h3><button class="btn btn-sm btn-ghost" data-close>✕</button></div>
      <div class="modal-body">
        <div class="form">
          <div class="field full"><label>TÍTULO</label><input type="text" id="fTitle" maxlength="120" placeholder="Ej: Entregar el informe, Turno con el dentista, Ir al gimnasio…" value="${esc(e.title)}"></div>
          <div class="field full"><label>TIPO</label><div class="seg" id="fType">
            ${Object.entries(TYPES).map(([k, v]) => `<button data-v="${k}" style="--c:${v.color}" class="${e.type === k ? 'on' : ''}">${v.icon} ${v.name}<small>${k === 'tarea' ? 'algo para hacer' : k === 'evento' ? 'un lugar y hora' : 'algo que se repite'}</small></button>`).join('')}
          </div></div>
          <div class="field"><label>FECHA</label><input type="date" id="fDate" value="${e.date}"></div>
          <div class="field"><label>HORA (opcional)</label><input type="time" id="fTime" value="${e.time || ''}"></div>
          <div class="field full"><label>DIFICULTAD · RECOMPENSA</label><div class="seg" id="fDiff">
            ${Object.entries(DIFFICULTY).map(([k, v]) => `<button data-v="${k}" style="--c:${v.color}" class="${+e.difficulty === +k ? 'on' : ''}">${v.name}<small>+${v.xp} XP · +${v.gold} oro</small></button>`).join('')}
          </div></div>
          <div class="field"><label>RECORDATORIO</label><select id="fRemind">
            ${remindOpts.map(([v, l]) => `<option value="${v}" ${String(e.remind) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}
          </select><div class="hint" id="remindHint"></div></div>
          <div class="field"><label>REPETIR</label><select id="fRepeat">
            ${[['none', 'No se repite'], ['daily', 'Todos los días'], ['weekdays', 'Lunes a viernes'], ['weekly', 'Cada semana'], ['monthly', 'Cada mes']].map(([v, l]) => `<option value="${v}" ${e.repeat === v ? 'selected' : ''}>${l}</option>`).join('')}
          </select></div>
          <div class="field full"><label class="toggle"><input type="checkbox" id="fAlarm" ${e.alarm ? 'checked' : ''}><span class="sw"></span>Alarma sonora a la hora exacta <span class="hint">— suena hasta que la detengas y abre la app</span></label></div>
          <div class="field full"><label>NOTAS</label><textarea id="fNotes" placeholder="Detalles, dirección, lo que tengas que llevar…">${esc(e.notes)}</textarea></div>
        </div>
      </div>
      <div class="modal-foot">
        ${isNew ? '' : '<button class="btn btn-red" id="fDelete">Eliminar</button>'}
        <span class="spacer"></span>
        <button class="btn btn-ghost" data-close>Cancelar</button>
        <button class="btn btn-gold" id="fSave">${isNew ? 'Aceptar misión' : 'Guardar'}</button>
      </div>`;
    openModal(html, '', (m) => {
      const segPick = (sel) => m.querySelector(sel).addEventListener('click', (evt) => {
        const b = evt.target.closest('button'); if (!b) return;
        $$(sel + ' button', m).forEach(x => x.classList.toggle('on', x === b));
        sfx('click');
      });
      segPick('#fType'); segPick('#fDiff');
      const hint = () => {
        const noTime = !$('#fTime', m).value;
        $('#remindHint', m).textContent = noTime && $('#fRemind', m).value !== 'null' ? 'Sin hora: te aviso a las 9:00 de ese día.' : '';
        $('#fAlarm', m).disabled = noTime;
        if (noTime) $('#fAlarm', m).checked = false;
        $('#fAlarm', m).closest('.toggle').style.opacity = noTime ? 0.45 : 1;
      };
      $('#fTime', m).addEventListener('input', hint); $('#fRemind', m).addEventListener('change', hint); hint();
      $('#fType', m).addEventListener('click', () => {
        const t = $('#fType .on', m).dataset.v;
        if (t === 'habito' && $('#fRepeat', m).value === 'none') $('#fRepeat', m).value = 'daily';
      });
      setTimeout(() => $('#fTitle', m).focus(), 50);
      $('#fTitle', m).addEventListener('keydown', (k) => { if (k.key === 'Enter') $('#fSave', m).click(); });
      $('#fSave', m).addEventListener('click', () => {
        const title = $('#fTitle', m).value.trim();
        if (!title) { $('#fTitle', m).focus(); $('#fTitle', m).style.borderColor = 'var(--red)'; return; }
        const data = {
          title, type: $('#fType .on', m).dataset.v, date: $('#fDate', m).value || today(), time: $('#fTime', m).value,
          difficulty: +$('#fDiff .on', m).dataset.v, remind: $('#fRemind', m).value === 'null' ? null : +$('#fRemind', m).value,
          alarm: $('#fAlarm', m).checked, repeat: $('#fRepeat', m).value, notes: $('#fNotes', m).value.trim()
        };
        if (isNew) {
          S.events.push(Object.assign({ id: uid(), done: false, doneDates: [] }, data));
          addLog(`Nueva misión: “${title}”`);
        } else {
          const target = S.events.find(x => x.id === ev.id);
          const timingChanged = target.date !== data.date || target.time !== data.time || target.remind !== data.remind;
          Object.assign(target, data);
          if (timingChanged) for (const k in S.fired) if (k.startsWith(target.id + '|')) delete S.fired[k];
        }
        selDate = data.date;
        const d = parseYmd(selDate); viewY = d.getFullYear(); viewM = d.getMonth();
        sfx('equip'); save(); closeModal(); renderAll();
      });
      const del = $('#fDelete', m);
      if (del) del.addEventListener('click', () => {
        if (del.dataset.sure) {
          S.events = S.events.filter(x => x.id !== ev.id);
          save(); closeModal(); renderAll();
        } else { del.dataset.sure = 1; del.textContent = '¿Seguro? Tocá de nuevo'; }
      });
    });
  }

  // ---------------- Modales genéricos ----------------
  let modalLock = false;
  function openModal(html, cls, onMount, lock = false) {
    const layer = $('#modalLayer'), m = $('#modal');
    m.className = 'modal ' + (cls || '');
    m.innerHTML = html;
    layer.classList.remove('hidden');
    modalLock = lock;
    $$('[data-close]', m).forEach(b => b.addEventListener('click', closeModal));
    onMount && onMount(m);
  }
  function closeModal() {
    if (alarmActive) return;
    $('#modalLayer').classList.add('hidden');
    $('#modal').innerHTML = '';
    modalLock = false;
  }

  // ---------------- Toasts ----------------
  function toast(title, body, actionLabel, action, ms = 5000) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<div class="grow"><b>${esc(title)}</b>${esc(body || '')}</div>${actionLabel ? `<button class="btn btn-sm">${esc(actionLabel)}</button>` : ''}`;
    $('#toasts').appendChild(el);
    const kill = () => { el.style.transition = '.2s'; el.style.opacity = 0; setTimeout(() => el.remove(), 200); };
    if (actionLabel) el.querySelector('button').addEventListener('click', () => { action(); kill(); });
    setTimeout(kill, ms);
  }

  // ---------------- Recordatorios y alarmas ----------------
  let alarmActive = false;
  const alarmQueue = [];
  function occurrenceTime(ev, d, forRemind) {
    if (ev.time) { const [h, mi] = ev.time.split(':').map(Number); const x = parseYmd(d); x.setHours(h, mi, 0, 0); return x.getTime(); }
    if (forRemind) { const x = parseYmd(d); x.setHours(9, 0, 0, 0); return x.getTime(); }
    return null;
  }
  function checkReminders() {
    const now = Date.now();
    const t = today();
    const days = [addDays(t, -1), t, addDays(t, 1), addDays(t, 2)];
    for (const d of days) {
      for (const ev of S.events) {
        if (!occursOn(ev, d) || isDone(ev, d)) continue;
        // Recordatorio previo
        if (ev.remind != null && !(ev.alarm && ev.remind === 0)) {
          const at = occurrenceTime(ev, d, true);
          const trig = at - ev.remind * 60000;
          const key = `${ev.id}|${d}|r`;
          if (!S.fired[key] && now >= trig && now < Math.max(trig + 15 * 60000, at)) {
            S.fired[key] = now; save();
            const when = ev.time ? `${ev.remind === 0 ? 'Ahora' : 'A las ' + ev.time}` : 'Hoy';
            sfx('reminder');
            toast('🔔 Recordatorio', `${ev.title} — ${when}`, 'Ver', () => goTo(d), 9000);
            if (isNative) window.native.notify('🔔 ' + ev.title, `${when}${ev.notes ? ' · ' + ev.notes.slice(0, 80) : ''}`, false);
          }
        }
        // Alarma
        if (ev.alarm && ev.time) {
          const key = `${ev.id}|${d}|a`;
          const snooze = S.snooze[key];
          const at = snooze || occurrenceTime(ev, d);
          if ((!S.fired[key] || (snooze && S.fired[key] < snooze)) && now >= at && now < at + 30 * 60000) {
            S.fired[key] = now; delete S.snooze[key]; save();
            alarmQueue.push({ ev, d });
          }
        }
      }
    }
    if (!alarmActive && alarmQueue.length) showAlarm(alarmQueue.shift());
    // limpieza
    const lim = now - 4 * 86400000;
    for (const k in S.fired) if (S.fired[k] < lim) delete S.fired[k];
  }
  function showAlarm({ ev, d }) {
    alarmActive = true;
    if (S.settings.sound) AUDIO.startAlarm();
    if (isNative) window.native.notify('⏰ ' + ev.title, `Alarma · ${ev.time}`, true);
    const df = DIFFICULTY[ev.difficulty];
    const html = `
      <div class="alarm-modal">
        <div class="alarm-bell">⏰</div>
        <div class="alarm-time">${ev.time} · ${fmtLong(d)}</div>
        <div class="alarm-title">${esc(ev.title)}</div>
        ${ev.notes ? `<div class="hint" style="margin-top:6px">${esc(ev.notes)}</div>` : ''}
        <div class="modal-foot" style="justify-content:center;margin-top:20px">
          <button class="btn" id="aSnooze">Posponer 5 min</button>
          <button class="btn btn-ghost" id="aStop">Detener</button>
          <button class="btn btn-green" id="aDone">✔ ${ev.type === 'evento' ? '¡Voy / Asistí!' : '¡Hecho!'} (+${df.xp} XP)</button>
        </div>
      </div>`;
    openModal(html, '', (m) => {
      const finish = () => { AUDIO.stopAlarm(); alarmActive = false; closeModal(); if (alarmQueue.length) setTimeout(() => showAlarm(alarmQueue.shift()), 400); };
      $('#aSnooze', m).addEventListener('click', () => { S.snooze[`${ev.id}|${d}|a`] = Date.now() + 5 * 60000; save(); toast('Alarma pospuesta', 'Vuelve a sonar en 5 minutos.'); finish(); });
      $('#aStop', m).addEventListener('click', finish);
      $('#aDone', m).addEventListener('click', () => { finish(); toggleDone(ev.id, d); });
    }, true);
  }
  function goTo(d) { selDate = d; const x = parseYmd(d); viewY = x.getFullYear(); viewM = x.getMonth(); tab = 'day'; setTab('day'); renderAll(); }

  // ---------------- Mercado ----------------
  const SLOT_NAMES = { weapon: 'Armas', armor: 'Armaduras', helmet: 'Cascos', cape: 'Capas', accessory: 'Accesorios', hair: 'Peinados', tonic: 'Tónicos' };
  const STAT_N = { atk: 'ATK', def: 'DEF', vit: 'VIT', crit: 'CRIT%' };
  let shopTab = 'weapon';
  function openMarket() {
    openModal(`
      <div class="modal-head"><h3>Mercado del Pueblo</h3><div class="price">${COIN}<b id="mkGold">${S.hero.gold}</b></div><button class="btn btn-sm btn-ghost" data-close>✕</button></div>
      <div class="shop-tabs" id="shopTabs">${Object.entries(SLOT_NAMES).map(([k, v]) => `<button class="tab ${k === shopTab ? 'active' : ''}" data-s="${k}">${v}</button>`).join('')}</div>
      <div class="modal-body"><div class="shop-grid" id="shopGrid"></div></div>
      <div class="modal-foot"><span class="hint" style="flex:1">Completá misiones para ganar oro. Cazar monstruos da hasta ${HUNT_CAP} de oro por día.</span><button class="btn" data-close>Cerrar</button></div>`, 'wide', (m) => {
      $('#shopTabs', m).addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (!b) return; shopTab = b.dataset.s; $$('#shopTabs .tab', m).forEach(x => x.classList.toggle('active', x === b)); renderShop(m); sfx('click'); });
      renderShop(m);
    });
  }
  function statLine(stats, cmp) {
    const keys = new Set([...Object.keys(stats || {}), ...Object.keys(cmp || {})]);
    if (!keys.size) return '<span class="neu">Solo estético</span>';
    return [...keys].map(k => {
      const v = (stats[k] || 0), diff = v - ((cmp || {})[k] || 0);
      const cls = cmp ? (diff > 0 ? 'up' : diff < 0 ? 'down' : 'neu') : 'up';
      return `<span class="${cls}">${STAT_N[k]} ${v >= 0 ? '+' : ''}${v}${cmp && diff ? ` (${diff > 0 ? '▲' : '▼'}${Math.abs(diff)})` : ''}</span>`;
    }).join('');
  }
  function renderShop(m) {
    const grid = $('#shopGrid', m);
    $('#mkGold', m).textContent = S.hero.gold;
    let html = '';
    if (shopTab === 'tonic') {
      html = TONICS.map(t => {
        const n = S.hero.tonics[t.stat] / t.amount, price = tonicPrice(n);
        return `<div class="item"><canvas width="22" height="24" data-tonic="${t.stat}"></canvas><div><div class="nm">${t.name}</div><div class="ds">${t.desc}</div><div class="st"><span class="neu">Comprados: ${n}</span></div></div>
          <div class="act"><span class="price ${S.hero.gold < price ? 'cant' : ''}">${COIN}${price}</span><button class="btn btn-sm btn-gold" data-tonic-buy="${t.id}" ${S.hero.gold < price ? 'disabled' : ''}>Beber</button></div></div>`;
      }).join('');
    } else {
      const cur = itemById(S.hero.equip[shopTab]);
      html = ITEMS.filter(i => i.slot === shopTab).map(it => {
        const owned = S.hero.owned.includes(it.id), eq = S.hero.equip[shopTab] === it.id;
        const btn = eq ? '<button class="btn btn-sm" disabled>Equipado</button>'
          : owned ? `<button class="btn btn-sm btn-green" data-equip="${it.id}">Equipar</button>`
            : `<button class="btn btn-sm btn-gold" data-buy="${it.id}" ${S.hero.gold < it.price ? 'disabled' : ''}>Comprar</button>`;
        return `<div class="item ${owned ? 'owned' : ''} ${eq ? 'equipped' : ''}"><canvas width="22" height="24" data-prev="${it.id}"></canvas>
          <div><div class="nm">${esc(it.name)}</div><div class="ds">${esc(it.desc)}</div><div class="st">${statLine(it.stats, eq ? null : cur && cur.stats)}</div></div>
          <div class="act">${owned ? '<span class="hint">En tu inventario</span>' : `<span class="price ${S.hero.gold < it.price ? 'cant' : ''}">${COIN}${it.price}</span>`}${btn}</div></div>`;
      }).join('');
    }
    grid.innerHTML = html;
    // vistas previas: el héroe con el objeto puesto
    $$('canvas[data-prev]', grid).forEach(c => {
      const it = itemById(c.dataset.prev);
      const look = heroLook({ [it.slot]: it.id });
      const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
      c.width = 24; c.height = 26;
      if (it.slot === 'weapon') {
        const w = SPR.weapon(it.id);
        x.save(); x.translate(12, 13); x.rotate(0.785); x.drawImage(w.img, -w.img.width / 2, -w.img.height / 2); x.restore();
      } else {
        drawPortrait(c, look, 1, false);
        if (it.pet) { x.fillStyle = it.pet; x.fillRect(1, 6, 2, 2); x.fillStyle = '#fff'; x.fillRect(1, 6, 1, 1); }
      }
    });
    $$('canvas[data-tonic]', grid).forEach(c => {
      const col = { atk: '#ff5a6a', def: '#7ac8ff', vit: '#8be38b' }[c.dataset.tonic];
      SPR.drawMap(c.getContext('2d'), ['........', '...oo...', '...ww...', '..owwo..', '.occcco.', 'occCccco', 'occCccco', 'occccccco'.slice(0, 8), '.oooooo.'], { o: '#1a1326', w: '#d8d8e8', c: col, C: '#ffffff' }, 7, 6);
      c.style.imageRendering = 'pixelated';
    });
    grid.onclick = (e) => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.buy) {
        const it = itemById(b.dataset.buy);
        if (S.hero.gold < it.price) return;
        S.hero.gold -= it.price; S.hero.owned.push(it.id); S.hero.equip[it.slot] = it.id;
        addLog(`Compraste ${it.name} por ${it.price} oro.`);
        sfx('buy'); toast('¡Compra realizada!', `${it.name} equipado.`);
      } else if (b.dataset.equip) {
        const it = itemById(b.dataset.equip);
        S.hero.equip[it.slot] = it.id; sfx('equip');
      } else if (b.dataset.tonicBuy) {
        const t = TONICS.find(x => x.id === b.dataset.tonicBuy);
        const n = S.hero.tonics[t.stat] / t.amount, price = tonicPrice(n);
        if (S.hero.gold < price) return;
        S.hero.gold -= price; S.hero.tonics[t.stat] += t.amount;
        addLog(`Bebiste un ${t.name} (${t.desc}).`);
        sfx('levelup'); GAME.message(t.desc, '#8be38b');
      }
      refreshHeroLook(); renderHeader(); renderShop(m); save();
    };
  }

  // ---------------- Héroe ----------------
  function openHero() {
    const h = S.hero, b = baseStats(h.level), g = gearStats(), t = h.tonics, st = heroStats();
    const SL = { weapon: 'ARMA', armor: 'ARMADURA', helmet: 'CASCO', cape: 'CAPA', accessory: 'ACCESORIO', hair: 'PEINADO' };
    openModal(`
      <div class="modal-head"><h3>Ficha del héroe</h3><button class="btn btn-sm btn-ghost" data-close>✕</button></div>
      <div class="modal-body">
        <div class="hero-sheet">
          <div>
            <div class="hero-portrait"><canvas id="bigHero" width="22" height="26"></canvas></div>
            <div class="field" style="margin-top:10px"><label>NOMBRE</label><input type="text" id="hName" maxlength="18" value="${esc(h.name)}"></div>
          </div>
          <div>
            <div style="font-family:var(--px);font-size:10px;color:var(--blue);margin-bottom:6px">NIVEL ${h.level} · ${h.xp}/${xpNext(h.level)} XP</div>
            <table class="stat-table">
              <tr><th></th><th>NIVEL</th><th>EQUIPO</th><th>TÓNICOS</th><th>TOTAL</th></tr>
              <tr><td>⚔ Ataque</td><td>${b.atk}</td><td>+${g.atk}</td><td>+${t.atk}</td><td class="tot">${st.atk}</td></tr>
              <tr><td>🛡 Defensa</td><td>${b.def}</td><td>+${g.def}</td><td>+${t.def}</td><td class="tot">${st.def}</td></tr>
              <tr><td>❤ Vitalidad</td><td>${b.vit}</td><td>+${g.vit}</td><td>+${t.vit}</td><td class="tot">${st.vit}</td></tr>
              <tr><td>✦ Crítico</td><td>${b.crit}%</td><td>+${g.crit}%</td><td>—</td><td class="tot">${st.crit}%</td></tr>
              <tr><td>Vida en combate</td><td colspan="3" class="hint">VIT × 10</td><td class="tot">${st.hp}</td></tr>
            </table>
            <div class="hint" style="margin-top:4px">Cada nivel: +2 ATK, +1 DEF, +2 VIT.</div>
            <div class="slots">${Object.entries(SL).map(([k, v]) => `<div class="slot"><span>${v}</span>${esc((itemById(h.equip[k]) || {}).name || '—')}</div>`).join('')}</div>
            <div class="titles">${h.titles.length ? h.titles.map(x => `<span class="title-chip">★ ${esc(x)}</span>`).join('') : '<span class="hint">Derrotá jefes para ganar títulos.</span>'}</div>
          </div>
        </div>
        <div class="kpis">
          <div class="kpi"><b>${h.tasksDone}</b><span>misiones cumplidas</span></div>
          <div class="kpi"><b>${h.kills}</b><span>monstruos cazados</span></div>
          <div class="kpi"><b>${h.bossesWon}</b><span>jefes derrotados</span></div>
          <div class="kpi"><b>${h.goldEarned.toLocaleString('es-AR')}</b><span>oro ganado</span></div>
        </div>
      </div>
      <div class="modal-foot"><button class="btn" data-open2="market">Ir al mercado</button><span class="spacer"></span><button class="btn btn-gold" id="hSave">Listo</button></div>`, '', (m) => {
      const c = $('#bigHero', m); drawPortrait(c, heroLook(), 1, false);
      const saveName = () => { const v = $('#hName', m).value.trim(); if (v) { S.hero.name = v; renderHeader(); save(); } };
      $('#hSave', m).addEventListener('click', () => { saveName(); closeModal(); });
      $('[data-open2]', m).addEventListener('click', () => { saveName(); openMarket(); });
    });
  }

  // ---------------- Jefe ----------------
  function openBoss() {
    const b = currentBoss(), hs = heroStats(), h = S.hero;
    const locked = h.bossLockLevel && h.level < h.bossLockLevel;
    const chance = winChance(hs, b);
    const chTxt = chance > 0.85 ? 'Victoria casi segura' : chance > 0.6 ? 'Buenas chances' : chance > 0.4 ? 'Combate parejo' : chance > 0.15 ? 'Muy arriesgado' : 'Prácticamente imposible';
    const nodes = BOSSES.map((x, i) => `<div class="node ${i < h.chapter ? 'done' : i === h.chapter ? 'cur' : ''}" title="${x.name}">${i < h.chapter ? '✔' : i + 1}</div>`).join('<div class="line"></div>');
    openModal(`
      <div class="modal-head"><h3>Desafío del jefe ${h.cycle > 1 ? `· Ciclo ${h.cycle}` : ''}</h3><button class="btn btn-sm btn-ghost" data-close>✕</button></div>
      <div class="modal-body">
        <div class="boss-wrap">
          <div class="boss-art"><canvas id="bossCv"></canvas></div>
          <div>
            <div class="boss-name">${esc(b.name)}</div>
            <div class="boss-sub">Guardián de ${BIOMES[h.chapter % BIOMES.length].name} · Nivel recomendado ${b.rec}</div>
            <table class="vs-table">
              <tr><td><b>${esc(h.name)}</b> (Nv ${h.level})</td><td class="mid">VS</td><td><b>${esc(b.name)}</b></td></tr>
              <tr><td>${hs.hp}</td><td class="mid">VIDA</td><td>${b.hp}</td></tr>
              <tr><td>${hs.atk}</td><td class="mid">ATK</td><td>${b.atk}</td></tr>
              <tr><td>${hs.def}</td><td class="mid">DEF</td><td>${b.def}</td></tr>
              <tr><td>${hs.crit}%</td><td class="mid">CRIT</td><td>${b.crit}%</td></tr>
            </table>
            <div class="chance"><div class="chance-bar"><div style="width:${Math.round(chance * 100)}%"></div></div>
              <div class="chance-txt">Probabilidad de victoria estimada: <b style="color:#fff">${Math.round(chance * 100)}%</b> — ${chTxt}</div></div>
            <div class="hint" style="margin-top:6px">Recompensa: ${COIN} ${b.gold} oro · Título “${esc(b.title)}” · Nueva región</div>
            ${locked ? `<div class="locked-box">💀 ${esc(b.name)} te derrotó. Necesitás llegar al <b>nivel ${h.bossLockLevel}</b> para volver a desafiarlo. ¡Seguí completando misiones!</div>` : ''}
          </div>
        </div>
        <div class="boss-map">${nodes}</div>
      </div>
      <div class="modal-foot"><span class="hint" style="flex:1">Si perdés no perdés nada, pero tendrás que subir un nivel para reintentarlo.</span>
        <button class="btn btn-ghost" data-close>Todavía no</button>
        <button class="btn btn-boss" id="fightBtn" ${locked || GAME.inBoss() ? 'disabled' : ''}>⚔ ¡Combatir!</button></div>`, 'wide', (m) => {
      const c = $('#bossCv', m);
      const img = SPR.mob(b.kind, b.pal, 0);
      const sc = Math.floor(Math.min(220 / img.width, 200 / img.height));
      c.width = img.width * sc; c.height = img.height * sc + (b.crown ? 4 * sc : 0);
      const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
      x.drawImage(img, 0, b.crown ? 4 * sc : 0, img.width * sc, img.height * sc);
      if (b.crown) { const cr = SPR.crown(); const cs = Math.max(2, Math.floor(sc * 0.7)); x.drawImage(cr, (c.width - cr.width * cs) / 2, 0, cr.width * cs, cr.height * cs); }
      $('#fightBtn', m).addEventListener('click', () => { closeModal(); startBossFight(b); });
    });
  }
  function startBossFight(b) {
    $('#stage').scrollIntoView({ behavior: 'smooth' });
    GAME.startBoss(b, heroStats(), (result) => {
      const h = S.hero;
      if (result === 'win') {
        h.gold += b.gold; h.goldEarned += b.gold; h.bossesWon++;
        if (!h.titles.includes(b.title)) h.titles.push(b.title);
        h.bossLockLevel = 0;
        addLog(`¡Derrotaste a ${b.name}! +${b.gold} oro y el título “${b.title}”.`);
        h.chapter++;
        if (h.chapter >= BOSSES.length) { h.chapter = 0; h.cycle++; addLog(`¡Completaste el ciclo! Comienza el ciclo ${h.cycle}: los jefes son más fuertes.`); }
        GAME.setBiome(h.chapter, true);
        toast('¡Victoria!', `${b.name} cayó. Avanzás a ${BIOMES[h.chapter].name}.`);
        bumpGold();
      } else {
        h.bossesLost++;
        h.bossLockLevel = h.level + 1;
        addLog(`${b.name} te derrotó en el nivel ${h.level}. Subí al nivel ${h.level + 1} para reintentarlo.`);
        toast('Derrota…', `Completá misiones hasta el nivel ${h.level + 1} para volver a intentarlo.`, null, null, 7000);
      }
      renderHeader(); save();
    });
  }

  // ---------------- Crónica ----------------
  function openLog() {
    const f = (ts) => { const d = new Date(ts); return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
    openModal(`
      <div class="modal-head"><h3>Crónica del héroe</h3><button class="btn btn-sm btn-ghost" data-close>✕</button></div>
      <div class="modal-body"><div class="log-list">${S.log.length ? S.log.map(l => `<div class="log-item"><span>${f(l.t)}</span><div>${esc(l.text)}</div></div>`).join('') : '<div class="empty">La historia recién empieza…</div>'}</div></div>
      <div class="modal-foot"><button class="btn" data-close>Cerrar</button></div>`);
  }

  // ---------------- Ajustes ----------------
  async function openSettings() {
    const auto = isNative ? await window.native.getAutostart() : false;
    openModal(`
      <div class="modal-head"><h3>Ajustes</h3><button class="btn btn-sm btn-ghost" data-close>✕</button></div>
      <div class="modal-body"><div class="form">
        <div class="field full"><label class="toggle"><input type="checkbox" id="sSound" ${S.settings.sound ? 'checked' : ''}><span class="sw"></span>Sonido (recompensas, recordatorios y alarmas)</label></div>
        <div class="field full"><label class="toggle"><input type="checkbox" id="sIdle" ${S.settings.idleSfx ? 'checked' : ''}><span class="sw"></span>Sonidos del combate idle (golpes y monedas)</label></div>
        <div class="field full"><label>VOLUMEN</label><input type="range" id="sVol" min="0" max="1" step="0.05" value="${S.settings.volume}" style="width:100%"></div>
        <div class="field full"><label class="toggle"><input type="checkbox" id="sAuto" ${auto ? 'checked' : ''} ${isNative ? '' : 'disabled'}><span class="sw"></span>Iniciar con Windows (minimizado en la bandeja)</label>
          <div class="hint">Al cerrar la ventana, la app queda en la bandeja del sistema para seguir avisándote. Para salir del todo: clic derecho en el ícono de la bandeja → Salir.</div></div>
        <div class="field"><label>PROBAR</label><div class="seg"><button id="sTestR">🔔 Recordatorio</button><button id="sTestA">⏰ Alarma</button></div></div>
        <div class="field"><label>DATOS</label><div class="seg"><button id="sExport">Exportar copia</button><button id="sImport">Importar copia</button></div></div>
      </div></div>
      <div class="modal-foot">${isNative ? '<button class="btn btn-red" id="sQuit">Salir de la app</button>' : ''}<span class="spacer"></span><button class="btn btn-gold" data-close>Listo</button></div>`, '', (m) => {
      $('#sSound', m).onchange = (e) => { S.settings.sound = e.target.checked; save(); };
      $('#sIdle', m).onchange = (e) => { S.settings.idleSfx = e.target.checked; save(); };
      $('#sVol', m).oninput = (e) => { S.settings.volume = +e.target.value; AUDIO.setVolume(S.settings.volume); save(); };
      $('#sVol', m).onchange = () => AUDIO.play('coin');
      $('#sAuto', m).onchange = async (e) => { if (isNative) e.target.checked = await window.native.setAutostart(e.target.checked); };
      $('#sTestR', m).onclick = () => { AUDIO.play('reminder'); toast('🔔 Recordatorio de prueba', 'Así se ven tus recordatorios.'); if (isNative) window.native.notify('🔔 Recordatorio de prueba', 'Así te va a avisar Agenda Quest.', false); };
      $('#sTestA', m).onclick = () => { closeModal(); showAlarm({ ev: { id: 'test', title: 'Alarma de prueba', time: `${pad2(new Date().getHours())}:${pad2(new Date().getMinutes())}`, type: 'tarea', difficulty: 1, notes: 'Si la completás no da recompensa (es de prueba).' }, d: today() }); };
      $('#sExport', m).onclick = () => {
        const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `agenda-quest-${today()}.json`; a.click();
      };
      $('#sImport', m).onclick = () => {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
        inp.onchange = async () => {
          try {
            const data = JSON.parse(await inp.files[0].text());
            if (!data.hero || !Array.isArray(data.events)) throw new Error('formato');
            S = Object.assign(defaultState(), data);
            save(); refreshHeroLook(); GAME.setBiome(S.hero.chapter); renderAll(); closeModal(); toast('Copia importada', 'Tus datos fueron restaurados.');
          } catch (e) { toast('No se pudo importar', 'El archivo no es una copia válida de Agenda Quest.'); }
        };
        inp.click();
      };
      const q = $('#sQuit', m); if (q) q.onclick = () => window.native.quit();
    });
  }

  // ---------------- Pestañas / eventos de UI ----------------
  function setTab(t) { tab = t; $$('#agendaTabs .tab').forEach(x => x.classList.toggle('active', x.dataset.tab === t)); renderAgenda(); }

  function bindUI() {
    $('#prevMonth').onclick = () => { viewM--; if (viewM < 0) { viewM = 11; viewY--; } renderCalendar(); sfx('click'); };
    $('#nextMonth').onclick = () => { viewM++; if (viewM > 11) { viewM = 0; viewY++; } renderCalendar(); sfx('click'); };
    $('#todayBtn').onclick = () => goTo(today());
    $('#calGrid').addEventListener('click', (e) => {
      const d = e.target.closest('.day'); if (!d) return;
      selDate = d.dataset.date;
      const x = parseYmd(selDate);
      if (x.getMonth() !== viewM) { viewM = x.getMonth(); viewY = x.getFullYear(); }
      setTab('day'); renderCalendar(); sfx('click');
    });
    $('#calGrid').addEventListener('dblclick', (e) => { const d = e.target.closest('.day'); if (d) openEventModal(null, d.dataset.date); });
    $('#agendaTabs').addEventListener('click', (e) => { const b = e.target.closest('.tab'); if (b) { setTab(b.dataset.tab); sfx('click'); } });
    $('#addBtn').onclick = () => openEventModal(null);
    $('#agendaList').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const q = b.closest('.quest');
      if (b.dataset.act === 'toggle') toggleDone(q.dataset.id, q.dataset.date);
      if (b.dataset.act === 'edit') openEventModal(S.events.find(x => x.id === q.dataset.id));
    });
    $$('[data-open]').forEach(b => b.addEventListener('click', () => {
      sfx('click');
      ({ hero: openHero, market: openMarket, boss: openBoss, log: openLog, settings: openSettings })[b.dataset.open]();
    }));
    $('#heroBadge').onclick = openHero;
    $('#modalLayer').addEventListener('mousedown', (e) => { if (e.target.id === 'modalLayer' && !modalLock) closeModal(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modalLock) closeModal();
      if (e.key.toLowerCase() === 'n' && e.ctrlKey) { e.preventDefault(); openEventModal(null); }
    });
    // desbloquear audio con la primera interacción
    document.addEventListener('pointerdown', () => AUDIO.setVolume(S.settings.volume), { once: true });
  }

  // ---------------- Caza idle ----------------
  function onKill() {
    const h = S.hero;
    h.kills++;
    if (h.hunt.day !== today()) h.hunt = { day: today(), gold: 0 };
    let g = 0;
    if (h.hunt.gold < HUNT_CAP && Math.random() < 0.4) {
      g = Math.min(HUNT_CAP - h.hunt.gold, 1 + Math.floor(h.chapter / 2) + (h.cycle - 1));
      h.hunt.gold += g; h.gold += g; h.goldEarned += g;
      if (h.hunt.gold >= HUNT_CAP) toast('Botín diario completo', `Tu héroe juntó ${HUNT_CAP} de oro cazando hoy. Para más oro: ¡completá misiones!`);
    }
    renderHeader();
    save();
    return g;
  }

  // ---------------- Inicio ----------------
  async function init() {
    injectIcons();
    await load();
    AUDIO.setVolume(S.settings.volume);
    const t = new Date();
    viewY = t.getFullYear(); viewM = t.getMonth(); selDate = today();
    await document.fonts.ready;
    GAME.setBiome(S.hero.chapter);
    GAME.init($('#game'), {
      heroStats, onKill, sfx, heroName: () => S.hero.name
    });
    refreshHeroLook();
    bindUI();
    renderAll();
    checkReminders();
    setInterval(checkReminders, 10000);
    if (isNative && window.native.onUpdateReady) {
      window.native.onUpdateReady((v) => toast('¡Nueva versión ' + v + '!', 'Se instala sola al salir de la app, o reiniciá ahora.', 'Reiniciar', () => window.native.installUpdate(), 60000));
    }
    // si cambia el día, refrescar
    let lastDay = today();
    setInterval(() => { if (today() !== lastDay) { lastDay = today(); if (selDate < lastDay) selDate = lastDay; renderAll(); } }, 30000);
  }
  init();
})();
