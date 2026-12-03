/* لغاتي PWA — navigation, home, language, unit, word bank */
'use strict';

const Nav = {
  stack: [], current: null, curTab: 0, active: null, suppress: false,
  pushHist() { if (!this.suppress && typeof history !== 'undefined') { try { history.pushState({ lug: 1 }, ''); } catch (e) {} } },
  go(fn) { if (this.current) this.stack.push(this.current); this.current = fn; this.pushHist(); fn(); },
  replace(fn) { this.current = fn; fn(); },
  tab(i) {
    this.curTab = i; this.stack = []; this.active = null;
    const f = [home, reviewTab, statsTab, settingsTab][i];
    this.current = f; this.pushHist(); f(); refreshNav();
  },
  back() {
    this.active = null;
    if (this.stack.length) { this.current = this.stack.pop(); this.current(); }
    else this.tab(this.curTab);
  },
};

function confirmQuit() {
  modal('تخرج؟ التقدم في الدرس ده مش هيتحفظ.', [
    { label: 'اخرج', color: '#EF4444', fn: () => { if (Nav.active) { const s = Nav.active; s.ended = true; s.unmount(); } Nav.back(); } },
    { label: 'كمّل', sec: true },
  ]);
}

function setContent(node, nav) {
  const host = document.getElementById('host');
  host.hidden = false;
  host.className = nav ? '' : 'nonav';
  host.innerHTML = '';
  const page = el('div', 'page');
  page.appendChild(node);
  host.appendChild(page);
  document.getElementById('nav').style.display = nav ? 'flex' : 'none';
  host.scrollTop = 0; window.scrollTo(0, 0);
}

function scrollPage() { return el('div'); }

function topBar(title, sub, color) {
  const t = el('div', 'topbar');
  const bk = el('button', 'bk', '→');
  bk.onclick = () => Nav.back();
  t.appendChild(bk);
  const c = el('div', 'grow');
  c.appendChild(el('h2', null, title));
  if (sub) c.appendChild(el('div', 'sub', sub));
  t.appendChild(c);
  return t;
}

function progressBar(frac, color) {
  const b = el('div', 'bar');
  const f = el('div');
  f.style.background = color;
  f.style.width = Math.max(0, Math.min(100, frac * 100)) + '%';
  b.appendChild(f);
  return b;
}
function starsStr(s) { return s === 0 ? '' : s === 1 ? '★☆☆' : s === 2 ? '★★☆' : '★★★'; }
function totalDue() { let c = 0; for (const l of C.langs) c += Store.due(l.id); return c; }

// ---- nav bar
function buildNav() {
  const n = document.getElementById('nav');
  n.innerHTML = '';
  const ic = ['🏠', '🔁', '📊', '⚙️'], tx = ['الرئيسية', 'مراجعة', 'إنجازاتي', 'إعدادات'];
  for (let i = 0; i < 4; i++) {
    const b = el('button');
    b.dataset.tab = i;
    b.appendChild(el('div', 'ni', ic[i]));
    b.appendChild(el('div', 'nt', tx[i]));
    b.onclick = () => Nav.tab(i);
    n.appendChild(b);
  }
}
function refreshNav() {
  const n = document.getElementById('nav');
  Array.from(n.children).forEach((b, i) => b.classList.toggle('on', i === Nav.curTab));
}

// ---- install instructions
function isStandalone() {
  return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
}
function installCard() {
  const c = el('div', 'card install mt14');
  c.appendChild(el('div', 't', '📲 ثبّت «لغاتي» على الآيفون'));
  c.appendChild(el('div', 's', 'هيفتح من الأيقونة زي أي تطبيق، وهيشتغل أوفلاين بالكامل:'));
  const ol = el('ol');
  const steps = [
    'افتح اللينك ده في متصفح سفاري',
    'اضغط زرار المشاركة (مربع وفيه سهم لفوق)',
    'اختار «إضافة إلى الشاشة الرئيسية» (Add to Home Screen)',
    'اضغط «إضافة» من فوق',
  ];
  for (const s of steps) ol.appendChild(el('li', null, s));
  c.appendChild(ol);
  c.appendChild(el('div', 'f', 'بعدها افتح «لغاتي» من الأيقونة على الشاشة. تقدمك بيتحفظ على الجهاز ده.'));
  const d = el('button', 'btn ghost', 'فهمت، بعدين');
  d.onclick = () => { Store.set('installDismissed', '1'); c.remove(); };
  c.appendChild(d);
  return c;
}

// ---- home
function home() {
  Store.refreshStreak();
  const p = el('div');
  const hdr = el('div', 'hero');
  const grow = el('div', 'grow');
  grow.appendChild(el('h1', null, 'أهلاً بيك 👋'));
  const msg = Store.activeToday()
    ? (Store.todayXp() >= Store.goal() ? 'هدف النهاردة خلص. عاش! 🎉' : 'كمّل لحد ما توصل هدفك')
    : (Store.streak() > 0 ? 'اعمل درس النهاردة عشان السلسلة متتقطعش' : 'ابدأ درس النهاردة وابدأ سلسلتك');
  grow.appendChild(el('div', 'msg', msg));
  const pills = el('div', 'pills');
  pills.appendChild(el('span', 'pill', '🔥 ' + Store.streak() + ' يوم'));
  pills.appendChild(el('span', 'pill', '⭐ ' + Store.totalXp() + ' XP'));
  if (Store.freezes() > 0) pills.appendChild(el('span', 'pill', '🧊 ' + Store.freezes()));
  grow.appendChild(pills);
  hdr.appendChild(grow);
  // ring
  const frac = Math.min(1, Store.todayXp() / Store.goal());
  const R = 34, circ = 2 * Math.PI * R;
  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ring.setAttribute('viewBox', '0 0 84 84'); ring.setAttribute('class', 'ring');
  ring.innerHTML = '<circle cx="42" cy="42" r="' + R + '" stroke="rgba(255,255,255,.25)" stroke-width="10" fill="none"/>' +
    '<circle cx="42" cy="42" r="' + R + '" stroke="#FDE68A" stroke-width="10" fill="none" stroke-linecap="round" transform="rotate(-90 42 42)" stroke-dasharray="' + (circ * frac) + ' ' + circ + '"/>' +
    '<text x="42" y="47" text-anchor="middle" fill="#fff" font-size="15" font-weight="700">' + Store.todayXp() + '/' + Store.goal() + '</text>';
  hdr.appendChild(ring);
  p.appendChild(hdr);

  if (!isStandalone() && Store.get('installDismissed', '0') !== '1') p.appendChild(installCard());

  // continue
  let lastL = langOf(Store.get('lastLang', 'ko')) || C.langs[0];
  let nu = Store.nextUnit(lastL);
  if (!nu) { for (const l of C.langs) { nu = Store.nextUnit(l); if (nu) { lastL = l; break; } } }
  if (nu) {
    const fu = nu, ln = Store.nextLesson(nu), lang = lastL;
    const cc = el('div', 'card tap mt14');
    cc.style.background = tint(lang.color, 0.14);
    cc.style.border = '2px solid ' + lang.color;
    cc.appendChild(el('div', 'sub b', 'كمّل من حيث وقفت · ' + lang.name));
    const t = el('div', 'mt6'); t.style.fontSize = '19px'; t.style.fontWeight = '800';
    t.textContent = fu.title + ' · درس ' + (ln + 1);
    cc.appendChild(t);
    const go = el('button', 'btn mt12', 'يلا');
    go.style.background = lang.color;
    go.onclick = (ev) => { ev.stopPropagation(); Nav.go(() => startLesson(fu, ln)); };
    cc.appendChild(go);
    p.appendChild(cc);
  }
  const due = totalDue();
  if (due > 0) {
    const rc = el('div', 'card tap mt12');
    rc.appendChild(el('div', 'b', '🔁 عندك ' + due + ' كلمة للمراجعة'));
    rc.appendChild(el('div', 'sub mt6', 'المراجعة المنتظمة هي اللي بتثبّت الكلمات في دماغك'));
    rc.onclick = () => Nav.tab(1);
    p.appendChild(rc);
  }
  const h2 = el('div', 'mt20'); h2.style.fontSize = '19px'; h2.style.fontWeight = '800'; h2.textContent = 'اللغات';
  p.appendChild(h2);
  for (const l of C.langs) p.appendChild(langCard(l));
  setContent(p, true);
}

function langCard(l) {
  const c = el('div', 'card tap mt10');
  const r = el('div', 'row');
  const badge = el('div', 'badge', l.native.charAt(0));
  badge.style.background = l.color;
  r.appendChild(badge);
  const t = el('div', 'grow');
  const nm = el('div', 'row');
  const n1 = el('div'); n1.style.fontSize = '19px'; n1.style.fontWeight = '800'; n1.textContent = l.name;
  nm.appendChild(n1);
  const nat = el('div', 'sub ltr'); nat.style.marginInlineStart = '8px'; nat.textContent = l.native;
  nm.appendChild(nat);
  t.appendChild(nm);
  const d = Store.lessonsDoneTotal(l), tot = Store.lessonsTotal(l);
  t.appendChild(el('div', 'sub mt6', d + ' من ' + tot + ' درس · ' + Store.words(l.id) + ' كلمة اتعلمت'));
  const pb = progressBar(tot ? d / tot : 0, l.color); pb.classList.add('mt8');
  t.appendChild(pb);
  r.appendChild(t);
  const due = Store.due(l.id);
  if (due > 0) {
    const dd = el('span', 'pill', '🔁 ' + due);
    dd.style.background = tint('#F59E0B', 0.25); dd.style.color = '#92400E';
    r.appendChild(dd);
  }
  c.appendChild(r);
  c.onclick = () => Nav.go(() => langScreen(l));
  return c;
}
