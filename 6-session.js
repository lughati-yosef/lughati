/* لغاتي PWA — Session: runs a queue of exercises (port of Session.java) */
'use strict';

const OKS = ['تمام! ✓', 'برافو! ✓', 'ممتاز! ✓', 'عاش! ✓', 'حلو أوي! ✓', 'صح! ✓'];

class Session {
  constructor(lang, title, exList, onFinish) {
    this.lang = lang; this.title = title; this.onFinish = onFinish; this.hook = null;
    this.queue = exList.slice();
    this.total = Math.max(1, exList.length);
    this.steps = 0; this.graded = 0; this.correct = 0; this.xp = 0;
    this.ended = false; this.cur = null;
  }

  mount() {
    Nav.active = this;
    const host = document.getElementById('session');
    host.innerHTML = '';
    const root = el('div', 'sess');
    const top = el('div', 'sess-top');
    const x = el('button', 'x', '✕');
    x.onclick = () => confirmQuit();
    top.appendChild(x);
    this.barFill = el('div');
    this.barFill.style.background = this.lang ? this.lang.color : '#4F46E5';
    const bar = el('div', 'bar'); bar.appendChild(this.barFill);
    top.appendChild(bar);
    top.appendChild(el('div', 'lbl', this.title));
    root.appendChild(top);
    this.body = el('div', 'sess-body');
    this.inner = el('div', 'inner');
    this.body.appendChild(this.inner);
    root.appendChild(this.body);
    this.foot = el('div', 'sess-foot');
    root.appendChild(this.foot);
    host.appendChild(root);
    this.root = root;
  }

  unmount() { document.getElementById('session').innerHTML = ''; Nav.active = null; }

  setBar() { this.barFill.style.width = Math.min(100, (this.steps / this.total) * 100) + '%'; }

  start() { this.mount(); this.next(); }

  rom() { return Store.showRom() && this.lang.id === 'ko'; }

  speakBtn(text, big) {
    const s = el('button', 'spk' + (big ? ' big' : ''), '🔊');
    s.onclick = () => Speaker.speak(this.lang.id, text);
    return s;
  }

  next() {
    this.foot.className = 'sess-foot';
    this.foot.innerHTML = '';
    this.setBar();
    if (!this.queue.length) { this.ended = true; this.unmount(); this.onFinish(this.graded, this.correct, this.xp); return; }
    this.cur = this.queue.shift();
    this.inner.innerHTML = '';
    this.body.scrollTop = 0;
    switch (this.cur.type) {
      case Ex.INTRO: this.introX(this.inner); break;
      case Ex.MC_T2A: case Ex.MC_A2T: case Ex.LISTEN: this.mcX(this.inner); break;
      case Ex.TYPE: case Ex.LISTEN_TYPE: this.typeX(this.inner); break;
      case Ex.MATCH: this.matchX(this.inner); break;
      case Ex.BUILD: this.buildX(this.inner); break;
    }
  }

  prompt(b, s) { b.appendChild(el('div', 'prompt', s)); }

  optLabel(it, t2a) {
    let s = exLabel(it, t2a);
    if (!t2a && this.rom() && it.r && !isAlphaItem(it)) s += '\n' + it.r;
    return s;
  }

  bigTarget(it) {
    const w = el('div', 'big');
    w.appendChild(el('div', 't ltr' + (it.t.length > 12 ? ' small' : ''), it.t));
    if (this.rom() && it.r) w.appendChild(el('div', 'r ltr', it.r));
    w.appendChild(this.speakBtn(it.speak(), false));
    return w;
  }

  autoSpeak(e, text, delay) {
    setTimeout(() => { if (this.cur === e && !this.ended) Speaker.speak(this.lang.id, text); }, delay || 300);
  }

  footerBtn(label, color, fn) {
    const pad = el('div', 'pad');
    const b = el('button', 'btn', label);
    b.style.background = color || (this.lang ? this.lang.color : '#4F46E5');
    b.onclick = fn;
    pad.appendChild(b);
    this.foot.appendChild(pad);
    return b;
  }

  copyEx(e) {
    const r = { type: e.type, item: e.item, options: e.options, pairs: e.pairs, tiles: e.tiles, tokens: e.tokens, retry: false, tier: e.tier };
    if (e.type === Ex.MC_T2A || e.type === Ex.MC_A2T || e.type === Ex.LISTEN) r.options = shuffle(e.options.slice());
    return r;
  }

  result(ok, correctText) {
    const e = this.cur;
    this.steps++;
    if (!e.retry) {
      this.graded++;
      if (ok) { this.correct++; this.xp += 2; }
      Store.inc('answered', 1);
      if (ok) Store.inc('correct', 1);
    }
    if (!ok && e.type !== Ex.MATCH) Store.softWrong(e.item);
    sfx(ok);
    const stop = this.hook ? !!this.hook(e, ok) : false;
    if (!ok && !e.retry && !this.hook) {
      const r = this.copyEx(e); r.retry = true;
      this.queue.push(r); this.total++;
    }
    this.foot.innerHTML = '';
    this.foot.className = 'sess-foot ' + (ok ? 'ok' : 'bad');
    const pad = el('div', 'pad');
    pad.appendChild(el('div', 'msg', ok ? OKS[Math.floor(Math.random() * OKS.length)] : 'مش كده'));
    if (correctText != null) pad.appendChild(el('div', 'corr ltr', (ok ? '' : 'الصح: ') + correctText));
    const go = el('button', 'btn', 'كمّل');
    go.style.background = ok ? '#22C55E' : '#EF4444';
    go.style.marginTop = '12px';
    go.onclick = () => {
      if (stop) { this.ended = true; this.unmount(); this.onFinish(this.graded, this.correct, this.xp); }
      else this.next();
    };
    pad.appendChild(go);
    this.foot.appendChild(pad);
    this.setBar();
  }
}

function startSession(lang, title, exList, onFinish) {
  const s = new Session(lang, title, exList, onFinish);
  s.start();
  return s;
}
