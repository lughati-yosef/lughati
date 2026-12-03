/* لغاتي PWA — core: content model + Store (localStorage) */
'use strict';

const C = { langs: [], levels: [], byId: {} };

function parseContent(root) {
  C.levels = root.levels;
  for (const jl of root.langs) {
    const l = { id: jl.id, name: jl.name, native: jl.native, locale: jl.locale, goal: jl.goal, color: jl.color, units: [], byKey: {} };
    jl.units.forEach((ju, j) => {
      const u = { id: ju.id, title: ju.title, kind: ju.kind, level: ju.level, items: [], lang: l, index: j };
      u.isAlpha = () => u.kind === 'alpha';
      u.isPhrase = () => u.kind === 'phrase';
      u.lessonCount = () => Math.ceil(u.items.length / (u.isPhrase() ? 5 : 6));
      u.lesson = (n) => {
        const c = u.lessonCount(), base = Math.floor(u.items.length / c), extra = u.items.length % c;
        const from = n * base + Math.min(n, extra), len = base + (n < extra ? 1 : 0);
        return u.items.slice(from, from + len);
      };
      ju.items.forEach((ji, k) => {
        const it = { t: ji[0] || '', a: ji[1] || '', r: ji[2] || '', s: ji[3] || '', unit: u.id, lang: l.id, i: k };
        it.key = () => it.lang + '|' + it.unit + '|' + it.i;
        it.speak = () => (it.s && it.s.length ? it.s : it.t);
        u.items.push(it); l.byKey[it.key()] = it;
      });
      l.units.push(u);
    });
    C.langs.push(l); C.byId[l.id] = l;
  }
}
function langOf(id) { return C.byId[id]; }
function today() { return Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000); }

const Store = {
  pk: (k) => 'lughati:' + k,
  get(k, d) { const v = localStorage.getItem(this.pk(k)); return v === null ? d : v; },
  set(k, v) { localStorage.setItem(this.pk(k), String(v)); },
  del(k) { localStorage.removeItem(this.pk(k)); },
  getI(k, d) { const v = parseInt(this.get(k, ''), 10); return isNaN(v) ? d : v; },
  getF(k, d) { const v = parseFloat(this.get(k, '')); return isNaN(v) ? d : v; },
  getJ(k, d) { try { const v = JSON.parse(this.get(k, '')); return v == null ? d : v; } catch (e) { return d; } },
  setJ(k, v) { this.set(k, JSON.stringify(v)); },

  // settings
  goal() { return this.getI('goal', 20); },
  setGoal(g) { this.set('goal', g); },
  rate() { return this.getF('rate', 0.85); },
  setRate(r) { this.set('rate', r); },
  sound() { return this.get('sound', '1') === '1'; },
  setSound(b) { this.set('sound', b ? '1' : '0'); },
  showRom() { return this.get('rom', '1') === '1'; },
  setShowRom(b) { this.set('rom', b ? '1' : '0'); },

  // xp / streak
  totalXp() { return this.getI('xp', 0); },
  days() { return this.getJ('xpdays', {}); },
  xpOn(d) { return this.days()[d] || 0; },
  todayXp() { return this.xpOn(today()); },
  addXp(n) {
    if (n <= 0) return;
    const d = this.days(), t = today();
    d[t] = (d[t] || 0) + n;
    const nd = {};
    for (const k of Object.keys(d)) if (parseInt(k, 10) >= t - 90) nd[k] = d[k];
    this.setJ('xpdays', nd); this.set('xp', this.totalXp() + n);
  },
  streak() { return this.getI('streak', 0); },
  freezes() { return this.getI('freezes', 0); },
  lastDay() { return this.getI('last', -1000); },
  refreshStreak() {
    const t = today(), last = this.lastDay();
    if (last < t - 1 && this.streak() > 0) {
      if (last === t - 2 && this.freezes() > 0) {
        this.set('freezes', this.freezes() - 1); this.set('last', t - 1); this.set('froze', '1');
      } else this.set('streak', 0);
    }
  },
  consumeFrozeNotice() { const b = this.get('froze', '0') === '1'; if (b) this.set('froze', '0'); return b; },
  activeToday() { return this.lastDay() === today(); },
  touch() {
    const t = today(); if (this.lastDay() === t) return false;
    const s = this.streak() + 1; let f = this.freezes();
    if (s % 7 === 0 && f < 2) f++;
    this.set('streak', s); this.set('last', t); this.set('freezes', f);
    this.set('best', Math.max(s, this.getI('best', 0)));
    return true;
  },
  bestStreak() { return Math.max(this.getI('best', 0), this.streak()); },

  // counters
  cnt(k) { return this.getI('c_' + k, 0); },
  inc(k, n) { this.set('c_' + k, this.cnt(k) + n); },

  // lessons
  lessons(lang) { return this.getJ('les_' + lang, {}); },
  lessonAcc(u, n) { const a = this.lessons(u.lang.id)[u.id]; return a == null || a[n] == null ? -1 : a[n]; },
  setLessonAcc(u, n, acc) {
    const o = this.lessons(u.lang.id); let a = o[u.id];
    if (!Array.isArray(a)) a = [];
    while (a.length < u.lessonCount()) a.push(-1);
    a[n] = Math.max(a[n] == null ? -1 : a[n], acc); o[u.id] = a;
    this.setJ('les_' + u.lang.id, o);
  },
  doneLessons(u) { let c = 0; for (let i = 0; i < u.lessonCount(); i++) if (this.lessonAcc(u, i) >= 0) c++; return c; },
  unitDone(u) { return this.doneLessons(u) >= u.lessonCount(); },
  stars(u) {
    if (!this.unitDone(u)) return 0;
    let sum = 0; for (let i = 0; i < u.lessonCount(); i++) sum += this.lessonAcc(u, i);
    const avg = Math.floor(sum / u.lessonCount());
    return avg >= 95 ? 3 : avg >= 80 ? 2 : 1;
  },
  unlocked(u) {
    if (u.index === 0) return true;
    if (u.index <= this.getI('placed_' + u.lang.id, 0)) return true;
    return this.unitDone(u.lang.units[u.index - 1]);
  },
  lessonsDoneTotal(l) { let c = 0; for (const u of l.units) c += this.doneLessons(u); return c; },
  lessonsTotal(l) { let c = 0; for (const u of l.units) c += u.lessonCount(); return c; },
  nextUnit(l) { for (const u of l.units) if (this.unlocked(u) && !this.unitDone(u)) return u; return null; },
  nextLesson(u) { for (let i = 0; i < u.lessonCount(); i++) if (this.lessonAcc(u, i) < 0) return i; return 0; },

  // placement
  placed(lang) { return this.get('pl_' + lang, '0') === '1'; },
  applyPlacement(l, passedTier) {
    let idx = 0;
    for (const u of l.units) {
      if (u.level <= passedTier) {
        for (let i = 0; i < u.lessonCount(); i++) if (this.lessonAcc(u, i) < 0) this.setLessonAcc(u, i, 75);
        for (const it of u.items) if (!this.srs(l.id)[it.key()]) this.addCard(it, 3);
        idx = u.index + 1;
      }
    }
    this.set('placed_' + l.id, idx); this.set('pl_' + l.id, '1');
  },

  // SRS — card: [ease, ivl, due, reps, lapses]
  _srsCache: {},
  srs(lang) {
    if (!this._srsCache[lang]) this._srsCache[lang] = this.getJ('srs_' + lang, {});
    return this._srsCache[lang];
  },
  saveSrs(lang) { this.setJ('srs_' + lang, this.srs(lang)); },
  addCard(it, ivl) { this.srs(it.lang)[it.key()] = [2.5, ivl, today() + ivl, 1, 0]; this.saveSrs(it.lang); },
  learn(it) { if (!this.srs(it.lang)[it.key()]) this.addCard(it, 1); },
  card(it) { return this.srs(it.lang)[it.key()] || null; },
  words(lang) { return Object.keys(this.srs(lang)).length; },
  due(lang) {
    let c = 0; const t = today();
    for (const k of Object.keys(this.srs(lang))) { const a = this.srs(lang)[k]; if (a && a[2] <= t) c++; }
    return c;
  },
  dueItems(l, max) {
    const t = today(), o = this.srs(l.id);
    const keys = Object.keys(o).filter((k) => o[k] && o[k][2] <= t).sort((x, y) => o[x][2] - o[y][2]);
    const r = [];
    for (const k of keys) { const it = l.byKey[k]; if (it) r.push(it); if (r.length >= max) break; }
    return r;
  },
  weakItems(l, max) {
    const o = this.srs(l.id);
    const keys = Object.keys(o).sort((x, y) => (o[x][0] - o[x][4] * 0.3) - (o[y][0] - o[y][4] * 0.3));
    const r = [];
    for (const k of keys) { const it = l.byKey[k]; if (it) r.push(it); if (r.length >= max) break; }
    return r;
  },
  learnedItems(l) {
    const r = [];
    for (const k of Object.keys(this.srs(l.id))) { const it = l.byKey[k]; if (it) r.push(it); }
    return r;
  },
  rateCard(it, q) {
    let a = this.card(it);
    if (!a) { this.learn(it); a = this.card(it); }
    let ease = a[0], ivl = a[1], reps = a[3], lapses = a[4];
    const n = Store.next(ease, ivl, reps, q);
    if (q === 0) { lapses++; ease = Math.max(1.3, ease - 0.2); reps = 0; }
    else { if (q === 1) ease = Math.max(1.3, ease - 0.15); if (q === 3) ease += 0.15; reps++; }
    this.srs(it.lang)[it.key()] = [ease, n, today() + n, reps, lapses];
    this.saveSrs(it.lang);
  },
  next(ease, ivl, reps, q) {
    if (q === 0) return 0;
    if (q === 1) return Math.max(1, Math.round(Math.max(ivl, 1) * 1.2));
    if (q === 2) return reps === 0 ? 1 : reps === 1 ? 3 : Math.round(Math.max(ivl, 1) * ease);
    return Math.max(4, Math.round(Math.max(ivl, 1) * ease * 1.3));
  },
  softWrong(it) {
    const a = this.card(it); if (!a) return;
    a[0] = Math.max(1.3, a[0] - 0.1); a[4] = a[4] + 1; a[2] = Math.min(a[2], today() + 1);
    this.saveSrs(it.lang);
  },
  mastery(a) { if (!a) return 'جديدة'; const i = a[1]; return i < 3 ? 'جديدة' : i < 10 ? 'بتثبت' : i < 30 ? 'قوية' : 'متقنة'; },
  masteryColor(a) { const i = a ? a[1] : 0; return i < 3 ? '#F59E0B' : i < 10 ? '#3B82F6' : i < 30 ? '#22C55E' : '#8B5CF6'; },

  // achievements
  ach() { return new Set(this.getJ('ach', [])); },
  giveAch(id) { const s = this.ach(); s.add(id); this.setJ('ach', Array.from(s)); },
  totalWords() { let c = 0; for (const l of C.langs) c += this.words(l.id); return c; },
  resetLang(l) {
    delete this._srsCache[l.id];
    this.del('les_' + l.id); this.del('srs_' + l.id); this.del('placed_' + l.id); this.del('pl_' + l.id);
  },
};
