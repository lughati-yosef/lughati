/* لغاتي PWA — review (SRS flashcards), placement test, finish screen */
'use strict';

// ---- review
const Rev = { queue: [], total: 0, done: 0, xp: 0, correct: 0 };

function startReview(l) {
  const due = Store.dueItems(l, 20);
  if (!due.length) {
    const p = el('div');
    p.appendChild(topBar('مراجعة · ' + l.name, null, l.color));
    const e = el('div', 'center');
    e.style.padding = '50px 10px 24px'; e.style.fontSize = '17px'; e.style.fontWeight = '700'; e.style.whiteSpace = 'pre-line';
    e.textContent = Store.words(l.id) === 0
      ? 'لسه ما اتعلمتش كلمات في ' + l.name + '.\nخلّص أول درس وهتلاقي المراجعة هنا.'
      : 'مفيش كلمات مستحقة للمراجعة دلوقتي 🎉\nارجع بكرة، أو ذاكر الكلمات الضعيفة دلوقتي.';
    p.appendChild(e);
    if (Store.words(l.id) >= 3) {
      const b = el('button', 'btn', 'ذاكر أضعف الكلمات');
      b.style.background = l.color;
      b.onclick = () => { Rev.queue = Store.weakItems(l, 12); beginReview(l); };
      p.appendChild(b);
    }
    setContent(p, false);
    return;
  }
  Rev.queue = due;
  beginReview(l);
}

function beginReview(l) {
  Rev.total = Rev.queue.length; Rev.done = 0; Rev.xp = 0; Rev.correct = 0;
  reviewCard(l);
}

function reviewCard(l) {
  Nav.active = Nav.active || { ended: false, unmount() { document.getElementById('session').innerHTML = ''; } }; // marker for back handling
  if (!Rev.queue.length) {
    document.getElementById('session').innerHTML = '';
    Store.addXp(Rev.xp + 3);
    Store.inc('reviews', Rev.done);
    const grew = Store.touch();
    const na = checkAch();
    Nav.active = null;
    const acc = Rev.done === 0 ? 100 : Math.floor(Rev.correct * 100 / Rev.done);
    Nav.replace(() => finishScreen(l, 'المراجعة خلصت ✅', acc, Rev.xp + 3, grew, na, null));
    return;
  }
  const it = Rev.queue.shift();
  const t2a = Math.random() < 0.6;
  const host = document.getElementById('session');
  host.innerHTML = '';
  const root = el('div', 'sess');
  const top = el('div', 'sess-top');
  const x = el('button', 'x', '✕');
  x.onclick = () => confirmQuit();
  top.appendChild(x);
  const bar = el('div', 'bar');
  const fill = el('div');
  fill.style.background = l.color;
  fill.style.width = ((Rev.total - Rev.queue.length - 1) / Math.max(1, Rev.total)) * 100 + '%';
  bar.appendChild(fill);
  top.appendChild(bar);
  top.appendChild(el('div', 'lbl', 'مراجعة'));
  root.appendChild(top);
  const card = el('div', 'flash');
  if (t2a) {
    card.appendChild(el('div', 'q ltr' + (it.t.length > 12 ? ' small' : ''), it.t));
    if (l.id === 'ko' && Store.showRom() && it.r) card.appendChild(el('div', 'r ltr', it.r));
    const sp = el('button', 'spk', '🔊');
    sp.onclick = () => Speaker.speak(l.id, it.speak());
    card.appendChild(sp);
  } else {
    card.appendChild(el('div', 'q', it.a));
  }
  const ansBox = el('div');
  ansBox.style.display = 'none';
  ansBox.style.textAlign = 'center';
  card.appendChild(ansBox);
  root.appendChild(card);
  const foot = el('div', 'sess-foot');
  const pad = el('div', 'pad');
  const show = el('button', 'btn', 'اعرض الإجابة');
  show.style.background = l.color;
  pad.appendChild(show);
  foot.appendChild(pad);
  root.appendChild(foot);
  host.appendChild(root);
  if (t2a) setTimeout(() => Speaker.speak(l.id, it.speak()), 300);
  show.onclick = () => {
    ansBox.style.display = '';
    if (t2a) {
      const a1 = el('div', 'a', it.a); a1.style.color = l.color; ansBox.appendChild(a1);
    } else {
      ansBox.appendChild(el('div', 'a ltr', it.t));
      if (l.id === 'ko' && it.r) ansBox.appendChild(el('div', 'r ltr mt6', it.r));
      Speaker.speak(l.id, it.speak());
    }
    foot.innerHTML = '';
    const ca = Store.card(it);
    const ease = ca ? ca[0] : 2.5, ivl = ca ? ca[1] : 0, reps = ca ? ca[3] : 0;
    const row = el('div', 'rate-row');
    const names = ['نسيت', 'صعبة', 'كويسة', 'سهلة'];
    const cols = ['#EF4444', '#F59E0B', '#3B82F6', '#22C55E'];
    for (let q = 0; q < 4; q++) {
      const d = Store.next(ease, ivl, reps, q);
      const b = el('button');
      b.style.background = cols[q];
      b.appendChild(el('div', 'rn', names[q]));
      b.appendChild(el('div', 'rd', d === 0 ? 'دلوقتي' : d === 1 ? 'يوم' : d + ' أيام'));
      b.onclick = () => {
        Store.rateCard(it, q);
        Rev.done++;
        if (q >= 2) { Rev.correct++; Rev.xp += 1; }
        if (q === 0) { Rev.queue.push(it); Rev.total++; }
        sfx(q >= 2);
        reviewCard(l);
      };
      row.appendChild(b);
    }
    foot.appendChild(row);
  };
}

function reviewTab() {
  const p = el('div');
  const t = el('div', 'ttl mt6'); t.textContent = 'المراجعة';
  p.appendChild(t);
  p.appendChild(el('div', 'sub mt6', 'المراجعة المتباعدة: الكلمة بتيجي قدامك قبل ما تنساها بقليل. ده أسرع طريق للحفظ.'));
  const total = totalDue();
  const hc = el('div', 'card mt14');
  hc.style.background = total > 0 ? '#4F46E5' : tint('#22C55E', 0.25);
  const ht = el('div'); ht.style.fontSize = '20px'; ht.style.fontWeight = '800';
  ht.style.color = total > 0 ? '#fff' : '#166534';
  ht.textContent = total > 0 ? total + ' كلمة مستحقة النهاردة' : 'مفيش مراجعة مستحقة 🎉';
  hc.appendChild(ht);
  p.appendChild(hc);
  for (const l of C.langs) {
    const d = Store.due(l.id);
    const c = el('div', 'card tap mt10');
    c.style.border = d > 0 ? '2px solid ' + l.color : '1px solid #E3E5F1';
    const r = el('div', 'row');
    const n = el('div', 'grow'); n.style.fontSize = '18px'; n.style.fontWeight = '800'; n.textContent = l.name;
    r.appendChild(n);
    r.appendChild(el('div', 'sub b', d + ' مستحقة · ' + Store.words(l.id) + ' كلمة'));
    c.appendChild(r);
    c.onclick = () => Nav.go(() => startReview(l));
    p.appendChild(c);
  }
  setContent(p, true);
}

// ---- placement
function placementIntro(l) {
  const p = el('div');
  p.appendChild(topBar('اختبار تحديد المستوى', l.name, l.color));
  const c = el('div', 'card mt8');
  c.appendChild(el('div', null, '🎯')).style.fontSize = '44px';
  const t1 = el('div', 'mt10'); t1.style.fontSize = '16px';
  t1.textContent = 'اختبار قصير بيعرف إنت فين في ' + l.name + '. كل مرحلة 3 أسئلة، ولو غلطت في مرحلة بنقف ونفتحلك اللي قبلها.';
  c.appendChild(t1);
  c.appendChild(el('div', 'sub mt10', 'لو عدّيت مرحلة، الوحدات بتاعتها بتتفتح وكلماتها بتدخل المراجعة. ماتخمّنش، مفيش حاجة بتتخصم.'));
  if (Store.placed(l.id)) c.appendChild(el('div', 'sub b mt10', 'عملت الاختبار قبل كده. التقدم القديم محفوظ ومش هيتمسح.'));
  p.appendChild(c);
  const go = el('button', 'btn mt16', 'ابدأ الاختبار');
  go.style.background = l.color;
  go.onclick = () => Nav.replace(() => startPlacement(l));
  p.appendChild(go);
  setContent(p, false);
}

function startPlacement(l) {
  const tts = Speaker.available(l);
  const ex = [];
  for (let tier = 0; tier <= 4; tier++) {
    const pool = [];
    for (const u of l.units) if (u.level === tier) pool.push(...u.items);
    shuffle(pool);
    for (let k = 0; k < 3 && k < pool.length; k++) {
      const it = pool[k];
      const e = k === 0 ? Ex.mc(it, Ex.MC_T2A, pool) : k === 1 ? (tts ? Ex.listen(it, pool) : Ex.mc(it, Ex.MC_A2T, pool)) : Ex.mc(it, Ex.MC_A2T, pool);
      e.tier = tier;
      ex.push(e);
    }
  }
  const seen = [0, 0, 0, 0, 0], ok = [0, 0, 0, 0, 0];
  let passed = -1;
  const s = startSession(l, 'تحديد المستوى', ex, () => {
    Store.applyPlacement(l, passed);
    Store.addXp(5 + passed * 3);
    const grew = Store.touch();
    const na = checkAch();
    Nav.active = null;
    Nav.replace(() => placementResult(l, passed, grew, na));
  });
  s.hook = (e, good) => {
    seen[e.tier]++;
    if (good) ok[e.tier]++;
    if (seen[e.tier] >= 3) {
      if (ok[e.tier] >= 2) { passed = e.tier; return e.tier === 4; }
      return true;
    }
    return false;
  };
}

function placementResult(l, pt, grew, na) {
  const p = el('div');
  p.style.textAlign = 'center';
  const e = el('div', 'mt24'); e.style.fontSize = '60px'; e.textContent = '🎯';
  p.appendChild(e);
  const lvl = pt < 0 ? 'هتبدأ من الأول، وده أحسن' : pt === 0 ? 'الحروف والأصوات' : pt === 4 ? 'كل مستويات A1' : C.levels[pt];
  const t = el('div', 'mt14'); t.style.fontSize = '22px'; t.style.fontWeight = '800'; t.textContent = 'مستواك: ' + lvl;
  p.appendChild(t);
  const s = el('div', 'sub mt10');
  s.textContent = pt < 0 ? 'ابدأ من الوحدة الأولى بالراحة. كل خطوة بتتحسب.' : 'فتحنالك الوحدات اللي عدّيتها وحطينا كلماتها في المراجعة.';
  p.appendChild(s);
  for (const a of na) p.appendChild(achCard(a));
  const go = el('button', 'btn mt24', 'يلا نكمّل');
  go.style.background = l.color;
  go.onclick = () => Nav.back();
  p.appendChild(go);
  setContent(p, false);
}

// ---- finish
function finishScreen(l, title, acc, xp, grew, newAch, unit) {
  const p = el('div');
  p.style.textAlign = 'center';
  const e = el('div', 'mt24'); e.style.fontSize = '64px';
  e.textContent = acc === 100 ? '🏆' : acc >= 70 ? '🎉' : '💪';
  p.appendChild(e);
  const t = el('div', 'mt10'); t.style.fontSize = '24px'; t.style.fontWeight = '800'; t.textContent = title;
  p.appendChild(t);
  const row = el('div', 'stat2 mt18');
  row.appendChild(statCard('⭐', '+' + xp + ' XP', '#F59E0B'));
  row.appendChild(statCard('🎯', acc + '% دقة', acc >= 80 ? '#22C55E' : '#F59E0B'));
  p.appendChild(row);
  const g = el('div', 'card mt12');
  g.style.textAlign = 'start';
  g.appendChild(el('div', 'sub b', 'هدف النهاردة'));
  const gt = el('div', 'mt6'); gt.style.fontSize = '20px'; gt.style.fontWeight = '800';
  gt.textContent = Math.min(Store.todayXp(), Store.goal()) + ' / ' + Store.goal() + ' XP' + (Store.todayXp() >= Store.goal() ? '  ✅' : '');
  g.appendChild(gt);
  const pb = progressBar(Store.todayXp() / Store.goal(), Store.todayXp() >= Store.goal() ? '#22C55E' : '#4F46E5');
  pb.classList.add('mt10');
  g.appendChild(pb);
  p.appendChild(g);
  if (grew) {
    const s = el('div', 'mt16'); s.style.fontSize = '18px'; s.style.fontWeight = '800'; s.style.color = '#B45309';
    s.textContent = '🔥 سلسلتك بقت ' + Store.streak() + ' يوم!';
    p.appendChild(s);
  }
  for (const a of newAch) p.appendChild(achCard(a));
  const go = el('button', 'btn mt24', 'كمّل');
  go.style.background = l.color;
  go.onclick = () => Nav.back();
  p.appendChild(go);
  setContent(p, false);
}

function statCard(ic, tx, color) {
  const c = el('div', 'card stat-card');
  const e = el('div', 'e', ic);
  c.appendChild(e);
  const t = el('div', 't', tx);
  t.style.color = color;
  c.appendChild(t);
  return c;
}
