/* لغاتي PWA — exercise renderers (Session prototype methods) */
'use strict';

Session.prototype.introX = function (b) {
  const it = this.cur.item;
  this.prompt(b, 'كلمة جديدة');
  b.appendChild(this.bigTarget(it));
  const a = el('div', 'meaning mt18', it.a);
  a.style.color = this.lang.color;
  b.appendChild(a);
  if (isAlphaItem(it) && it.r && this.lang.id !== 'ko') b.appendChild(el('div', 'sub center mt8 ltr', 'مثال: ' + it.r));
  this.autoSpeak(this.cur, it.speak(), 350);
  this.footerBtn('كمّل', null, () => { Store.learn(it); this.steps++; this.next(); });
};

Session.prototype.mcX = function (b) {
  const e = this.cur;
  const t2a = e.type === Ex.MC_T2A;
  const listen = e.type === Ex.LISTEN;
  const alpha = isAlphaItem(e.item);
  if (listen) {
    this.prompt(b, 'اسمع واختار اللي سمعته');
    const w = el('div', 'center');
    w.style.padding = '10px 0 20px';
    w.appendChild(this.speakBtn(e.item.speak(), true));
    b.appendChild(w);
    this.autoSpeak(e, e.item.speak(), 300);
  } else if (t2a) {
    this.prompt(b, alpha ? 'الحرف أو الصوت ده بيتنطق إزاي؟' : 'إيه معنى الكلمة دي؟');
    b.appendChild(this.bigTarget(e.item));
    this.autoSpeak(e, e.item.speak(), 300);
  } else {
    this.prompt(b, 'اختار الترجمة الصح');
    b.appendChild(el('div', 'ans-card', e.item.a));
  }
  const btns = [];
  for (const o of e.options) {
    const ob = el('button', 'opt' + (t2a ? '' : ' ltr'), this.optLabel(o, t2a));
    if (o === e.item || exLabel(o, t2a) === exLabel(e.item, t2a)) ob.dataset.correct = '1';
    btns.push(ob);
    b.appendChild(ob);
    ob.onclick = () => {
      const ok = o === e.item || exLabel(o, t2a) === exLabel(e.item, t2a);
      for (const x of btns) x.disabled = true;
      ob.classList.add(ok ? 'ok' : 'bad');
      if (!ok) {
        for (let i = 0; i < e.options.length; i++) {
          if (exLabel(e.options[i], t2a) === exLabel(e.item, t2a)) btns[i].classList.add('ok');
        }
      }
      if (e.type === Ex.LISTEN || e.type === Ex.MC_A2T) Speaker.speak(this.lang.id, e.item.speak());
      this.result(ok, ok ? null : (t2a ? e.item.a : e.item.t));
    };
  }
};

Session.prototype.typeX = function (b) {
  const e = this.cur, it = e.item;
  const ko = this.lang.id === 'ko' && !!it.r;
  if (e.type === Ex.LISTEN_TYPE) {
    this.prompt(b, 'اسمع واكتب اللي سمعته');
    const w = el('div', 'center');
    w.style.padding = '6px 0 14px';
    w.appendChild(this.speakBtn(it.speak(), true));
    b.appendChild(w);
    this.autoSpeak(e, it.speak(), 300);
  } else if (ko) {
    this.prompt(b, 'اكتب نطقها بالحروف الإنجليزي');
    b.appendChild(this.bigTarget(it));
  } else {
    this.prompt(b, 'اكتبها بـ' + this.lang.name);
    b.appendChild(el('div', 'ans-card', it.a));
  }
  const input = el('input', 'inp');
  input.setAttribute('autocapitalize', 'off');
  input.setAttribute('autocorrect', 'off');
  input.setAttribute('spellcheck', 'false');
  input.setAttribute('enterkeyhint', 'done');
  input.dataset.answer = ko ? it.r : it.t;
  b.appendChild(input);
  b.appendChild(el('div', 'sub center mt8', ko ? 'مثال: annyeonghaseyo' : 'ممكن تكتب من غير علامات التشكيل'));
  const answer = ko ? it.r + '  (' + it.t + ')' : it.t;
  const check = () => {
    const s = input.value;
    if (!s.trim()) return;
    const ok = checkType(e, s);
    input.disabled = true;
    input.classList.add(ok ? 'ok' : 'bad');
    Speaker.speak(this.lang.id, it.speak());
    this.result(ok, ok ? null : answer);
  };
  input.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') check(); });
  this.footerBtn('تحقق', null, check);
  const skip = el('button', 'skip', 'مش عارف');
  skip.onclick = () => { input.disabled = true; this.result(false, answer); };
  this.foot.querySelector('.pad').appendChild(skip);
  setTimeout(() => input.focus(), 250);
};

Session.prototype.matchX = function (b) {
  const e = this.cur;
  this.prompt(b, 'وصّل كل كلمة بمعناها');
  const cols = el('div', 'match-cols');
  const left = el('div', 'col'), right = el('div', 'col');
  cols.appendChild(left); cols.appendChild(right);
  b.appendChild(cols);
  const ls = shuffle(e.pairs.slice()), rs = shuffle(e.pairs.slice());
  let sel = null, selItem = null, selLeft = false;
  let remaining = e.pairs.length, mistakes = 0;
  const mkTile = (it, isLeft) => {
    const t = el('button', 'mtile' + (isLeft ? ' left' : ''), isLeft ? it.t : it.a);
    t.dataset.k = it.key();
    (isLeft ? left : right).appendChild(t);
    t.onclick = () => {
      if (isLeft) Speaker.speak(this.lang.id, it.speak());
      if (!sel || selLeft === isLeft) {
        if (sel) sel.classList.remove('sel');
        sel = t; selItem = it; selLeft = isLeft;
        t.classList.add('sel');
        return;
      }
      const ok = selItem === it;
      const prev = sel;
      sel = null;
      if (ok) {
        for (const x of [prev, t]) { x.classList.remove('sel'); x.classList.add('ok'); x.disabled = true; }
        remaining--;
        if (remaining === 0) this.result(mistakes === 0, mistakes === 0 ? null : 'ركّز شوية. غلطت ' + mistakes + ' مرات');
      } else {
        mistakes++;
        for (const x of [prev, t]) { x.classList.remove('sel'); x.classList.add('bad'); }
        setTimeout(() => { for (const x of [prev, t]) if (!x.disabled) x.classList.remove('bad'); }, 450);
      }
    };
  };
  for (const it of ls) mkTile(it, true);
  for (const it of rs) mkTile(it, false);
};

Session.prototype.buildX = function (b) {
  const e = this.cur;
  this.prompt(b, 'رتّب الجملة');
  b.appendChild(el('div', 'ans-card', e.item.a));
  const ans = el('div', 'flow ansbox');
  b.appendChild(ans);
  const bank = el('div', 'flow');
  bank.style.marginTop = '14px';
  b.appendChild(bank);
  let locked = false;
  let chk;
  const refreshChk = () => { chk.style.opacity = ans.children.length ? '1' : '0.5'; };
  for (const tk of e.tiles) {
    const tile = el('button', 'tile', tk);
    bank.appendChild(tile);
    tile.onclick = () => {
      if (locked) return;
      if (tile.parentElement === bank) {
        bank.removeChild(tile); ans.appendChild(tile);
        if (ans.children.length === 1) Speaker.speak(this.lang.id, tk);
      } else {
        ans.removeChild(tile); bank.appendChild(tile);
      }
      refreshChk();
    };
  }
  chk = this.footerBtn('تحقق', null, () => {
    if (!ans.children.length || locked) return;
    locked = true;
    const order = Array.from(ans.children).map((x) => x.textContent);
    const ok = order.length === e.tokens.length && order.every((v, i) => v === e.tokens[i]);
    ans.classList.add(ok ? 'ok' : 'bad');
    Speaker.speak(this.lang.id, e.item.speak());
    this.result(ok, ok ? null : e.item.t);
  });
  refreshChk();
};
