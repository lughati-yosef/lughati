/* لغاتي PWA — language screen, unit, words, review, placement, finish */
'use strict';

function langScreen(l) {
  Store.set('lastLang', l.id);
  const p = el('div');
  p.appendChild(topBar(l.name + '  ·  ' + l.native, 'الهدف: ' + l.goal + '  ·  ' + Store.lessonsDoneTotal(l) + '/' + Store.lessonsTotal(l) + ' درس', l.color));
  const acts = el('div', 'acts mt6');
  const ic = ['🎯', '🔁', '📚', '🎧'];
  const tx = ['تحديد المستوى', 'مراجعة', 'كلماتي', 'استماع'];
  for (let i = 0; i < 4; i++) {
    const b = el('button');
    b.appendChild(el('div', 'ai', ic[i]));
    let label = tx[i];
    if (i === 1 && Store.due(l.id) > 0) label += ' (' + Store.due(l.id) + ')';
    b.appendChild(el('div', 'at', label));
    b.onclick = () => {
      if (i === 0) Nav.go(() => placementIntro(l));
      else if (i === 1) Nav.go(() => startReview(l));
      else if (i === 2) Nav.go(() => wordBank(l, false));
      else startListenDrill(l);
    };
    acts.appendChild(b);
  }
  p.appendChild(acts);
  let lastLevel = -1;
  for (const u of l.units) {
    if (u.level !== lastLevel) {
      lastLevel = u.level;
      const lv = el('div', 'mt20');
      lv.style.fontSize = '15px'; lv.style.fontWeight = '800'; lv.style.color = l.color;
      lv.textContent = C.levels[u.level];
      p.appendChild(lv);
    }
    p.appendChild(unitTile(u));
  }
  setContent(p, false);
}

function unitTile(u) {
  const un = Store.unlocked(u), done = Store.unitDone(u);
  const c = el('div', 'card tap mt8' + (un ? '' : ' dim'));
  c.style.padding = '12px 14px';
  const r = el('div', 'row');
  const n = el('div', 'badge sm', !un ? '🔒' : done ? '✓' : '' + (u.index + 1));
  n.style.background = !un ? '#B8BCD4' : done ? '#22C55E' : u.lang.color;
  r.appendChild(n);
  const t = el('div', 'grow');
  const tt = el('div'); tt.style.fontSize = '17px'; tt.style.fontWeight = '800'; tt.textContent = u.title;
  t.appendChild(tt);
  const sub = u.items.length + (u.isAlpha() ? ' حرف/صوت' : u.isPhrase() ? ' جملة' : ' كلمة') + ' · ' + Store.doneLessons(u) + '/' + u.lessonCount() + ' دروس';
  t.appendChild(el('div', 'sub mt6', sub));
  r.appendChild(t);
  if (done) r.appendChild(el('div', 'stars', starsStr(Store.stars(u))));
  c.appendChild(r);
  c.onclick = () => {
    if (Store.unlocked(u)) Nav.go(() => unitScreen(u));
    else toast('خلّص الوحدة اللي قبلها، أو اعمل اختبار تحديد المستوى');
  };
  return c;
}

function unitScreen(u) {
  const p = el('div');
  p.appendChild(topBar(u.title, u.lang.name + ' · ' + C.levels[u.level], u.lang.color));
  for (let i = 0; i < u.lessonCount(); i++) {
    const k = i;
    const acc = Store.lessonAcc(u, i), done = acc >= 0;
    const next = !done && (i === 0 || Store.lessonAcc(u, i - 1) >= 0);
    const c = el('div', 'card tap mt10');
    const r = el('div', 'row');
    const n = el('div', 'badge xs', done ? '✓' : '' + (i + 1));
    n.style.background = done ? '#22C55E' : u.lang.color;
    r.appendChild(n);
    const t = el('div', 'grow');
    const tt = el('div'); tt.style.fontSize = '17px'; tt.style.fontWeight = '800'; tt.textContent = 'درس ' + (i + 1);
    t.appendChild(tt);
    const pv = el('div', 'sub mt6 ltr');
    pv.style.whiteSpace = 'nowrap'; pv.style.overflow = 'hidden'; pv.style.textOverflow = 'ellipsis';
    pv.textContent = u.lesson(i).map((it) => (it.t.length > 14 ? it.t.slice(0, 12) + '…' : it.t)).join(' · ');
    t.appendChild(pv);
    r.appendChild(t);
    const st = el('div');
    st.style.fontSize = '15px'; st.style.fontWeight = '800';
    st.style.color = done ? '#22C55E' : u.lang.color;
    st.textContent = done ? acc + '%' : next ? 'ابدأ ▶' : '';
    r.appendChild(st);
    c.appendChild(r);
    c.onclick = () => Nav.go(() => startLesson(u, k));
    p.appendChild(c);
  }
  const pr = el('button', 'btn mt16', '🎯 تمرين على كلمات الوحدة');
  pr.style.background = tint(u.lang.color, 0.2); pr.style.color = u.lang.color;
  pr.onclick = () => Nav.go(() => startPractice(u.lang, u.items, 'تمرين', false));
  p.appendChild(pr);
  const wh = el('div', 'sub b mt20'); wh.style.fontSize = '15px'; wh.textContent = 'كل الكلمات (اضغط للنطق)';
  p.appendChild(wh);
  for (const it of u.items) p.appendChild(wordRow(it, false));
  setContent(p, false);
}

function wordRow(it, showMastery) {
  const l = langOf(it.lang);
  const c = el('div', 'card tap mt8');
  c.style.padding = '10px 14px';
  const r = el('div', 'row');
  r.appendChild(el('div', null, '🔊')).style.fontSize = '20px';
  const t = el('div', 'grow');
  const a = el('div', 'ltr'); a.style.fontSize = '19px'; a.style.fontWeight = '800'; a.textContent = it.t;
  t.appendChild(a);
  if (Store.showRom() && it.r && l.id === 'ko') t.appendChild(el('div', 'sub ltr', it.r));
  else if (isAlphaItem(it) && it.r && l.id !== 'ko' && it.r !== it.t) t.appendChild(el('div', 'sub ltr', it.r));
  const am = el('div', 'mt6'); am.style.fontSize = '15px'; am.style.fontWeight = '800'; am.style.color = l.color; am.textContent = it.a;
  t.appendChild(am);
  r.appendChild(t);
  if (showMastery) {
    const cd = Store.card(it);
    const pill = el('span', 'pill', Store.mastery(cd));
    const col = Store.masteryColor(cd);
    pill.style.background = tint(col, 0.2); pill.style.color = col;
    r.appendChild(pill);
  }
  c.appendChild(r);
  c.onclick = () => Speaker.speak(it.lang, it.speak());
  return c;
}

function wordBank(l, weak) {
  const p = el('div');
  p.appendChild(topBar('كلماتي · ' + l.name, Store.words(l.id) + ' كلمة اتعلمت', l.color));
  const tabs = el('div', 'row');
  const mk = (label, on, fn) => {
    const b = el('button', 'pill', label);
    b.style.background = on ? l.color : '#E3E5F1';
    b.style.color = on ? '#fff' : '#1F2340';
    b.style.marginInlineEnd = '8px';
    b.onclick = fn;
    return b;
  };
  tabs.appendChild(mk('الكل', !weak, () => Nav.replace(() => wordBank(l, false))));
  tabs.appendChild(mk('الضعيفة', weak, () => Nav.replace(() => wordBank(l, true))));
  p.appendChild(tabs);
  let items = [];
  if (weak) items = Store.weakItems(l, 25);
  else for (const u of l.units) for (const it of u.items) if (Store.card(it)) items.push(it);
  if (!items.length) {
    const e = el('div', 'center');
    e.style.padding = '40px 10px'; e.style.fontSize = '16px'; e.style.fontWeight = '700'; e.style.color = '#7A7F9E';
    e.textContent = weak ? 'مفيش كلمات ضعيفة لسه' : 'لسه ما اتعلمتش كلمات. ابدأ أول درس!';
    p.appendChild(e);
  }
  for (const it of items) p.appendChild(wordRow(it, true));
  setContent(p, false);
}

// ---- sessions entry points
function startLesson(u, n) {
  Store.set('lastLang', u.lang.id);
  const ex = Ex.lesson(u, u.lesson(n), Speaker.available(u.lang));
  startSession(u.lang, 'درس ' + (n + 1) + '/' + u.lessonCount(), ex, (graded, correct, xp) => {
    const acc = graded === 0 ? 100 : Math.floor(correct * 100 / graded);
    Store.setLessonAcc(u, n, acc);
    const bonus = 5 + (acc === 100 ? 5 : 0);
    Store.addXp(xp + bonus);
    Store.inc('lessons', 1);
    if (acc === 100) Store.inc('perfect', 1);
    const grew = Store.touch();
    const newAch = checkAch();
    Nav.active = null;
    Nav.replace(() => finishScreen(u.lang, 'خلصت الدرس! 🎉', acc, xp + bonus, grew, newAch, u));
  });
}

function startPractice(l, items, title, listenOnly) {
  const ex = Ex.practice(l, items, 12, Speaker.available(l), listenOnly);
  startSession(l, title, ex, (graded, correct, xp) => {
    const acc = graded === 0 ? 100 : Math.floor(correct * 100 / graded);
    Store.addXp(xp + 3);
    Store.inc('practice', 1);
    const grew = Store.touch();
    const newAch = checkAch();
    Nav.active = null;
    Nav.replace(() => finishScreen(l, 'تمرين خلص 💪', acc, xp + 3, grew, newAch, null));
  });
}

function startListenDrill(l) {
  if (!Speaker.ready()) { toast('الصوت مش متاح على المتصفح ده'); return; }
  if (!Speaker.available(l)) { Speaker.warnOnce(l); return; }
  const pool = Store.learnedItems(l);
  if (pool.length < 4) { toast('اتعلّم كام كلمة الأول وبعدين تعالى هنا'); return; }
  Nav.go(() => startPractice(l, Store.learnedItems(l), 'استماع', true));
}
