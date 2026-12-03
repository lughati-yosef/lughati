/* لغاتي PWA — exercise generation (port of Ex.java) */
'use strict';

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

function norm(s) {
  s = s.replace(/İ/g, 'i').replace(/I/g, 'i').toLowerCase().replace(/ß/g, 'ss').replace(/ı/g, 'i');
  s = s.normalize('NFD').replace(/\p{M}+/gu, '');
  s = s.replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
  return s;
}

function exLabel(it, t2a) { return t2a ? it.a : it.t; }

function checkType(e, input) {
  const x = norm(input); if (!x) return false;
  const it = e.item;
  if (it.lang === 'ko' && it.r) return x.replace(/ /g, '') === norm(it.r).replace(/ /g, '') || input.trim() === it.t;
  return x === norm(it.t);
}

function unitOfItem(it) {
  const l = langOf(it.lang);
  for (const u of l.units) if (u.id === it.unit) return u;
  return null;
}
function isAlphaItem(it) { const u = unitOfItem(it); return u ? u.isAlpha() : false; }
function isPhraseItem(it) { const u = unitOfItem(it); return u ? u.isPhrase() : false; }

const Ex = {
  INTRO: 0, MC_T2A: 1, MC_A2T: 2, LISTEN: 3, TYPE: 4, MATCH: 5, BUILD: 6, LISTEN_TYPE: 7,

  distract(ans, t2a, pool, n) {
    const c = shuffle(pool.slice());
    const seen = new Set([exLabel(ans, t2a)]);
    const r = [];
    for (const it of c) {
      if (r.length >= n) break;
      const l = exLabel(it, t2a);
      if (!seen.has(l)) { seen.add(l); r.push(it); }
    }
    return r;
  },
  sameKind(it) {
    const l = langOf(it.lang), alpha = isAlphaItem(it);
    const r = [];
    for (const u of l.units) if (u.isAlpha() === alpha) r.push(...u.items);
    return r;
  },

  mc(it, type, pool) {
    const e = { type, item: it, options: [], retry: false, tier: -1 };
    const t2a = type === Ex.MC_T2A;
    const p = pool.filter((x) => x !== it);
    const d = Ex.distract(it, t2a, p, 3);
    if (d.length < 3) {
      const more = Ex.distract(it, t2a, Ex.sameKind(it), 3);
      for (const m of more) {
        if (d.length >= 3) break;
        if (!d.some((q) => exLabel(q, t2a) === exLabel(m, t2a))) d.push(m);
      }
    }
    e.options = shuffle(d.concat([it]));
    return e;
  },
  listen(it, pool) { const e = Ex.mc(it, Ex.MC_A2T, pool); e.type = Ex.LISTEN; return e; },
  type(it, fromListen) { return { type: fromListen ? Ex.LISTEN_TYPE : Ex.TYPE, item: it, retry: false, tier: -1 }; },
  build(it, pool) {
    const e = { type: Ex.BUILD, item: it, retry: false, tier: -1 };
    e.tokens = it.t.split(' ');
    const tiles = e.tokens.slice();
    const extra = [];
    for (const o of pool) {
      if (o === it) continue;
      for (const tk of o.t.split(' ')) if (!e.tokens.includes(tk) && !extra.includes(tk)) extra.push(tk);
    }
    shuffle(extra);
    for (let i = 0; i < Math.min(2, extra.length); i++) tiles.push(extra[i]);
    e.tiles = shuffle(tiles);
    return e;
  },
  match(items) {
    const e = { type: Ex.MATCH, pairs: [], retry: false, tier: -1 };
    const seen = new Set();
    for (const it of shuffle(items.slice())) {
      if (e.pairs.length >= 5) break;
      if (!seen.has(it.a) && !seen.has(it.t)) { seen.add(it.a); seen.add(it.t); e.pairs.push(it); }
    }
    return e;
  },
  intro(it) { return { type: Ex.INTRO, item: it, retry: false, tier: -1 }; },

  lesson(u, items, tts) {
    const q = [];
    const alpha = u.isAlpha(), phrase = u.isPhrase();
    const pool = u.items;
    for (const it of items) q.push(Ex.intro(it));
    let s = shuffle(items.slice());
    for (const it of s) q.push(Ex.mc(it, Ex.MC_T2A, pool));
    if (items.length >= 3) { const m = Ex.match(items); if (m.pairs.length >= 3) q.push(m); }
    s = shuffle(s.slice());
    s.forEach((it, i) => {
      if (phrase && it.t.split(' ').length >= 2) q.push(i % 2 === 0 ? Ex.build(it, pool) : (tts ? Ex.listen(it, pool) : Ex.mc(it, Ex.MC_A2T, pool)));
      else if (i % 2 === 0 && tts) q.push(Ex.listen(it, pool));
      else q.push(Ex.mc(it, Ex.MC_A2T, pool));
    });
    if (!alpha) {
      s = shuffle(s.slice());
      const n = Math.floor((s.length + 1) / 2);
      for (let i = 0; i < n; i++) {
        const it = s[i];
        if (phrase && it.t.split(' ').length >= 2) q.push(Ex.build(it, pool));
        else q.push(Ex.type(it, tts && i % 2 === 1));
      }
    } else if (tts) {
      s = shuffle(s.slice());
      for (let i = 0; i < Math.min(3, s.length); i++) q.push(Ex.listen(s[i], pool));
    }
    return q;
  },
  practice(l, src, n, tts, listenOnly) {
    let c = shuffle(src.slice());
    if (c.length > n) c = c.slice(0, n);
    const q = [];
    let k = 0;
    for (const it of c) {
      const ph = isPhraseItem(it), al = isAlphaItem(it);
      const pool = src.length >= 6 ? src : Ex.sameKind(it);
      if (listenOnly) {
        if (!ph && !al && k % 3 === 2) q.push(Ex.type(it, true));
        else q.push(Ex.listen(it, pool));
      } else {
        switch (k % 4) {
          case 0: q.push(Ex.mc(it, Ex.MC_T2A, pool)); break;
          case 1: q.push(tts ? Ex.listen(it, pool) : Ex.mc(it, Ex.MC_A2T, pool)); break;
          case 2: q.push(ph && it.t.split(' ').length >= 2 ? Ex.build(it, pool) : Ex.mc(it, Ex.MC_A2T, pool)); break;
          default: q.push(al ? Ex.mc(it, Ex.MC_A2T, pool) : (ph && it.t.split(' ').length >= 2 ? Ex.build(it, pool) : Ex.type(it, false)));
        }
      }
      k++;
    }
    return q;
  },
};
