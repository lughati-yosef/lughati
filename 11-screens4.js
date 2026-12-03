/* لغاتي PWA — achievements, stats, settings, boot */
'use strict';

const ACH = [
  ['first', '🌱', 'أول خطوة', 'خلّص أول درس'], ['les10', '📘', '10 دروس', 'خلّص 10 دروس'], ['les50', '📚', '50 درس', 'خلّص 50 درس'],
  ['streak3', '🔥', '3 أيام ورا بعض', 'سلسلة 3 أيام'], ['streak7', '🔥', 'أسبوع كامل', 'سلسلة 7 أيام'], ['streak30', '🌋', 'شهر كامل', 'سلسلة 30 يوم'],
  ['xp100', '⭐', '100 XP', 'اجمع 100 XP'], ['xp500', '🌟', '500 XP', 'اجمع 500 XP'], ['xp2000', '💫', '2000 XP', 'اجمع 2000 XP'],
  ['w50', '🧠', '50 كلمة', 'اتعلم 50 كلمة'], ['w200', '🧠', '200 كلمة', 'اتعلم 200 كلمة'], ['w600', '🏛️', '600 كلمة', 'اتعلم 600 كلمة'],
  ['perfect', '💯', 'درس بدون غلطة', 'خلّص درس 100%'], ['perfect5', '🎯', '5 دروس مثالية', '5 دروس 100%'],
  ['place', '🧭', 'عرفت مستواك', 'اعمل اختبار تحديد مستوى'], ['poly', '🌍', 'متعدد اللغات', 'ابدأ 3 لغات'],
  ['alpha', '🔤', 'قرّيت الحروف', 'خلّص وحدات الحروف في لغة'], ['rev100', '🔁', '100 مراجعة', 'راجع 100 كلمة'],
  ['star3', '🏅', '3 نجوم', 'خد 3 نجوم في وحدة'], ['a1', '🎓', 'خلّصت لغة', 'خلّص كل وحدات لغة'],
];

function hasAch(id) {
  switch (id) {
    case 'first': return Store.cnt('lessons') >= 1;
    case 'les10': return Store.cnt('lessons') >= 10;
    case 'les50': return Store.cnt('lessons') >= 50;
    case 'streak3': return Store.bestStreak() >= 3;
    case 'streak7': return Store.bestStreak() >= 7;
    case 'streak30': return Store.bestStreak() >= 30;
    case 'xp100': return Store.totalXp() >= 100;
    case 'xp500': return Store.totalXp() >= 500;
    case 'xp2000': return Store.totalXp() >= 2000;
    case 'w50': return Store.totalWords() >= 50;
    case 'w200': return Store.totalWords() >= 200;
    case 'w600': return Store.totalWords() >= 600;
    case 'perfect': return Store.cnt('perfect') >= 1;
    case 'perfect5': return Store.cnt('perfect') >= 5;
    case 'place': return C.langs.some((l) => Store.placed(l.id));
    case 'poly': return C.langs.filter((l) => Store.lessonsDoneTotal(l) > 0).length >= 3;
    case 'alpha': return C.langs.some((l) => l.units.filter((u) => u.isAlpha()).every((u) => Store.unitDone(u)));
    case 'rev100': return Store.cnt('reviews') >= 100;
    case 'star3': return C.langs.some((l) => l.units.some((u) => Store.stars(u) === 3));
    case 'a1': return C.langs.some((l) => l.units.every((u) => Store.unitDone(u)));
  }
  return false;
}
function checkAch() {
  const n = [];
  const have = Store.ach();
  for (const a of ACH) if (!have.has(a[0]) && hasAch(a[0])) { Store.giveAch(a[0]); n.push(a[0]); }
  return n;
}
function achCard(id) {
  const a = ACH.find((x) => x[0] === id);
  const c = el('div', 'card ach-new mt12');
  c.style.textAlign = 'start';
  c.appendChild(el('div', 'e', a[1]));
  const t = el('div', 'grow');
  const t1 = el('div'); t1.style.fontSize = '17px'; t1.style.fontWeight = '800'; t1.textContent = 'إنجاز جديد! ' + a[2];
  t.appendChild(t1);
  t.appendChild(el('div', 'sub mt6', a[3]));
  c.appendChild(t);
  return c;
}

// ---- stats
const AR_DAYS = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];

function statsTab() {
  const p = el('div');
  const t = el('div', 'ttl mt6'); t.textContent = 'إنجازاتي';
  p.appendChild(t);
  // 7-day bars
  const g = el('div', 'card mt12');
  g.appendChild(el('div', 'sub b', 'آخر 7 أيام (XP)'));
  const bars = el('div', 'bars');
  const vals = [], labels = [];
  const goal = Store.goal(), td = today();
  let max = goal;
  for (let i = 0; i < 7; i++) { vals[i] = Store.xpOn(td - i); if (vals[i] > max) max = vals[i]; }
  const goalY = 16 + (1 - goal / max) * (150 - 16 - 22);
  const gl = el('div', 'goal-line'); gl.style.top = goalY + 'px';
  bars.appendChild(gl);
  for (let i = 0; i < 7; i++) {
    const d = new Date(Date.now() - i * 86400000);
    labels[i] = i === 0 ? 'النهاردة' : AR_DAYS[d.getDay()];
    const col = el('div', 'col');
    if (vals[i] > 0) col.appendChild(el('div', 'v', '' + vals[i]));
    const b = el('div', 'b');
    b.style.height = Math.max(4, (150 - 38) * vals[i] / max) + 'px';
    b.style.background = vals[i] >= goal ? '#22C55E' : vals[i] > 0 ? '#4F46E5' : '#E3E5F1';
    col.appendChild(b);
    col.appendChild(el('div', 'l', labels[i]));
    bars.appendChild(col);
  }
  g.appendChild(bars);
  p.appendChild(g);
  const r1 = el('div', 'stat3 mt12');
  r1.appendChild(statCard('🔥', Store.streak() + ' يوم', '#B45309'));
  r1.appendChild(statCard('⭐', Store.totalXp() + ' XP', '#F59E0B'));
  r1.appendChild(statCard('🧠', Store.totalWords() + ' كلمة', '#4F46E5'));
  p.appendChild(r1);
  const ans = Store.cnt('answered');
  const acc = ans === 0 ? 0 : Math.floor(Store.cnt('correct') * 100 / ans);
  const c2 = el('div', 'card mt12');
  const c2t = el('div'); c2t.style.fontSize = '14px'; c2t.style.fontWeight = '700';
  c2t.textContent = 'أطول سلسلة: ' + Store.bestStreak() + ' يوم  ·  الدقة: ' + acc + '%  ·  دروس: ' + Store.cnt('lessons');
  c2.appendChild(c2t);
  c2.appendChild(el('div', 'sub mt6', 'حماية السلسلة 🧊: ' + Store.freezes() + ' (بتاخد واحدة كل 7 أيام ورا بعض، وبتتستخدم لوحدها لو فوّت يوم)'));
  p.appendChild(c2);
  const lh = el('div', 'mt20'); lh.style.fontSize = '18px'; lh.style.fontWeight = '800'; lh.textContent = 'اللغات';
  p.appendChild(lh);
  for (const l of C.langs) {
    const c = el('div', 'card mt8');
    const r = el('div', 'row');
    const n = el('div', 'grow'); n.style.fontSize = '17px'; n.style.fontWeight = '800'; n.textContent = l.name;
    r.appendChild(n);
    r.appendChild(el('div', 'sub b', Store.words(l.id) + ' كلمة · ' + Store.lessonsDoneTotal(l) + '/' + Store.lessonsTotal(l) + ' درس'));
    c.appendChild(r);
    const pb = progressBar(Store.lessonsTotal(l) ? Store.lessonsDoneTotal(l) / Store.lessonsTotal(l) : 0, l.color);
    pb.classList.add('mt8');
    c.appendChild(pb);
    p.appendChild(c);
  }
  const ah = el('div', 'mt20'); ah.style.fontSize = '18px'; ah.style.fontWeight = '800'; ah.textContent = 'الأوسمة';
  p.appendChild(ah);
  const have = Store.ach();
  let got = 0;
  const grid = el('div', 'ach-grid mt8');
  for (const a of ACH) {
    const ok = have.has(a[0]);
    if (ok) got++;
    const c = el('div', 'card' + (ok ? '' : ' off'));
    c.appendChild(el('div', 'e', ok ? a[1] : '🔒'));
    c.appendChild(el('div', 'n', a[2]));
    c.appendChild(el('div', 'd', a[3]));
    grid.appendChild(c);
  }
  p.appendChild(el('div', 'sub mt6', got + ' من ' + ACH.length));
  p.appendChild(grid);
  setContent(p, true);
}

// ---- settings
function settingsTab() {
  const p = el('div');
  const t = el('div', 'ttl mt6'); t.textContent = 'الإعدادات';
  p.appendChild(t);
  // daily goal
  const g = el('div', 'card mt12');
  const gt = el('div'); gt.style.fontSize = '16px'; gt.style.fontWeight = '800'; gt.textContent = 'هدف اليوم (XP)';
  g.appendChild(gt);
  const gr = el('div', 'row mt10');
  gr.style.flexWrap = 'wrap'; gr.style.gap = '6px';
  const goals = [[10, ' خفيف'], [20, ' عادي'], [50, ' جاد'], [100, ' جامد']];
  for (const [v, lbl] of goals) {
    const b = el('button', 'pill', v + lbl);
    const on = Store.goal() === v;
    b.style.background = on ? '#4F46E5' : '#E3E5F1';
    b.style.color = on ? '#fff' : '#1F2340';
    b.onclick = () => { Store.setGoal(v); settingsTab(); };
    gr.appendChild(b);
  }
  g.appendChild(gr);
  p.appendChild(g);
  // speech rate
  const s = el('div', 'card mt12');
  const st = el('div'); st.style.fontSize = '16px'; st.style.fontWeight = '800'; st.textContent = 'سرعة النطق';
  s.appendChild(st);
  const sr = el('div', 'row mt10');
  sr.style.gap = '6px';
  const rates = [[0.6, 'بطيء'], [0.85, 'عادي'], [1.1, 'سريع']];
  for (const [v, lbl] of rates) {
    const on = Math.abs(Store.rate() - v) < 0.01;
    const b = el('button', 'pill', lbl);
    b.style.background = on ? '#4F46E5' : '#E3E5F1';
    b.style.color = on ? '#fff' : '#1F2340';
    b.onclick = () => { Store.setRate(v); settingsTab(); Speaker.speak('en', 'Hello'); };
    sr.appendChild(b);
  }
  s.appendChild(sr);
  p.appendChild(s);
  // toggles
  p.appendChild(toggleCard('أصوات صح/غلط', Store.sound(), (v) => Store.setSound(v)));
  p.appendChild(toggleCard('إظهار النطق باللاتيني للكوري', Store.showRom(), (v) => Store.setShowRom(v)));
  // voices
  const v = el('div', 'card mt12');
  const vt = el('div'); vt.style.fontSize = '16px'; vt.style.fontWeight = '800'; vt.textContent = 'أصوات اللغات على الجهاز';
  v.appendChild(vt);
  for (const l of C.langs) {
    const ok = Speaker.available(l);
    const row = el('div', 'mt8');
    row.style.fontSize = '14px';
    row.style.color = ok ? '#1F2340' : '#B45309';
    row.textContent = (ok ? '✅ ' : '⚠️ ') + l.name + (ok ? '' : '  (محتاج تنزيل صوت)');
    v.appendChild(row);
  }
  v.appendChild(el('div', 'sub mt8', 'لو لغة ناقصة على الآيفون: الإعدادات ← تسهيلات الاستخدام ← المحتوى المنطوق ← الأصوات ← نزّل صوت اللغة (محتاج نت مرة واحدة)، وبعدها هتشتغل من غير نت.'));
  p.appendChild(v);
  // install card (persistent entry)
  if (!isStandalone()) {
    const ic = installCard();
    p.appendChild(ic);
  }
  // reset
  const rs = el('div', 'card mt12');
  const rst = el('div'); rst.style.fontSize = '16px'; rst.style.fontWeight = '800'; rst.textContent = 'تصفير تقدم لغة';
  rs.appendChild(rst);
  const rf = el('div', 'row mt10');
  rf.style.flexWrap = 'wrap'; rf.style.gap = '6px';
  for (const l of C.langs) {
    const b = el('button', 'pill', l.name);
    b.style.background = tint('#EF4444', 0.15); b.style.color = '#B91C1C';
    b.onclick = () => modal('تمسح كل تقدم ' + l.name + ' (الدروس والكلمات)؟', [
      { label: 'امسح', color: '#EF4444', fn: () => { Store.resetLang(l); toast('اتصفّر'); } },
      { label: 'لأ', sec: true },
    ]);
    rf.appendChild(b);
  }
  rs.appendChild(rf);
  p.appendChild(rs);
  const ab = el('div', 'sub center mt20');
  ab.textContent = 'لغاتي ويب · النسخة 1.0 · شغال أوفلاين بالكامل، بدون حسابات أو نت.';
  p.appendChild(ab);
  setContent(p, true);
}

function toggleCard(label, on, cb) {
  const c = el('div', 'card mt12');
  const r = el('div', 'row');
  const t = el('div', 'grow'); t.style.fontSize = '16px'; t.style.fontWeight = '700'; t.textContent = label;
  r.appendChild(t);
  const sw = el('label', 'switch');
  const inp = document.createElement('input');
  inp.type = 'checkbox'; inp.checked = on;
  inp.onchange = () => cb(inp.checked);
  sw.appendChild(inp);
  sw.appendChild(el('span', 'tr'));
  r.appendChild(sw);
  c.appendChild(r);
  return c;
}

// ---- boot
async function boot() {
  const res = await fetch('content.json');
  parseContent(await res.json());
  Speaker.init();
  Store.refreshStreak();
  buildNav();
  document.getElementById('boot').remove();
  if (Store.consumeFrozeNotice()) toast('🧊 حماية السلسلة اتستخدمت عشان تفوّتش يوم');
  Nav.tab(0);
  if ('serviceWorker' in navigator) {
    try { navigator.serviceWorker.register('sw.js'); } catch (e) {}
  }
  // keep voices warm
  setTimeout(() => { if (Speaker.ready()) speechSynthesis.getVoices(); }, 800);
}

window.addEventListener('popstate', () => {
  Nav.suppress = true;
  try {
    if (Nav.active) { confirmQuit(); }
    else if (Nav.stack.length) { Nav.back(); }
    else if (Nav.curTab !== 0) { Nav.tab(0); }
  } finally {
    Nav.suppress = false;
  }
});

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
}
