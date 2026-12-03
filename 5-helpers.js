/* لغاتي PWA — helpers: DOM, sounds, toast, modal, Speaker (Web Speech) */
'use strict';

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function tint(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f + 255 * (1 - f));
  const g = Math.round(((n >> 8) & 255) * f + 255 * (1 - f));
  const b = Math.round((n & 255) * f + 255 * (1 - f));
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

// ---- toast
let toastTimer = null;
function toast(msg) {
  const t = document.getElementById('toast');
  t.innerHTML = '';
  t.appendChild(el('div', 't', msg));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.innerHTML = ''; }, 2800);
}

// ---- modal
function modal(msg, buttons) {
  const ov = document.getElementById('overlay');
  ov.innerHTML = '';
  const bg = el('div', 'modal-bg');
  const m = el('div', 'modal');
  m.appendChild(el('div', 'mt', msg));
  const mb = el('div', 'mb');
  for (const b of buttons) {
    const btn = el('button', 'btn' + (b.sec ? ' sec' : ''), b.label);
    if (!b.sec) btn.style.background = b.color || '#EF4444';
    btn.onclick = () => { ov.innerHTML = ''; if (b.fn) b.fn(); };
    mb.appendChild(btn);
  }
  m.appendChild(mb); bg.appendChild(m); ov.appendChild(bg);
}

// ---- sounds (WebAudio, mirrors ToneGenerator ack/nack)
let AC = null;
function sfx(ok) {
  if (!Store.sound()) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const t0 = AC.currentTime;
    const notes = ok ? [[660, 0, 0.09], [880, 0.09, 0.12]] : [[220, 0, 0.18]];
    for (const [f, dt, dur] of notes) {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.001, t0 + dt);
      g.gain.exponentialRampToValueAtTime(0.12, t0 + dt + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dt + dur);
      o.connect(g); g.connect(AC.destination);
      o.start(t0 + dt); o.stop(t0 + dt + dur + 0.02);
    }
  } catch (e) {}
}

// ---- Speaker: Web Speech API
const Speaker = {
  voices: [],
  warned: new Set(),
  init() {
    if (!('speechSynthesis' in window)) return;
    const load = () => { Speaker.voices = speechSynthesis.getVoices() || []; };
    load();
    speechSynthesis.onvoiceschanged = load;
  },
  ready() { return 'speechSynthesis' in window; },
  prefix(l) { return l.locale.split('-')[0].toLowerCase(); },
  voiceFor(l) {
    if (!Speaker.voices.length) return null;
    const loc = l.locale.toLowerCase(), pre = Speaker.prefix(l);
    return Speaker.voices.find((v) => (v.lang || '').toLowerCase() === loc)
      || Speaker.voices.find((v) => (v.lang || '').toLowerCase().replace('_', '-').startsWith(pre + '-'))
      || Speaker.voices.find((v) => (v.lang || '').toLowerCase().startsWith(pre))
      || null;
  },
  available(l) {
    if (!Speaker.ready()) return false;
    if (!Speaker.voices.length) return true; // list not loaded yet — let iOS pick by lang
    return !!Speaker.voiceFor(l);
  },
  speak(langId, text) {
    if (!Speaker.ready() || !text) return;
    const l = langOf(langId);
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = l.locale;
      u.rate = Store.rate();
      const v = Speaker.voiceFor(l);
      if (v) u.voice = v;
      setTimeout(() => { try { speechSynthesis.resume(); speechSynthesis.speak(u); } catch (e) {} }, 60);
    } catch (e) {}
  },
  warnOnce(l) {
    if (Speaker.warned.has(l.id)) { toast('صوت ' + l.name + ' مش متنزّل. نزّله من إعدادات الصوت'); return; }
    Speaker.warned.add(l.id);
    modal('صوت ' + l.name + ' مش متنزّل على الجهاز. على الآيفون: الإعدادات ← تسهيلات الاستخدام ← المحتوى المنطوق ← الأصوات ← نزّل ' + l.nativeName + ' (محتاج نت مرة واحدة بس)، وبعدها هيشتغل أوفلاين.', [
      { label: 'تمام', sec: true },
    ]);
  },
};
