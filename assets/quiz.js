// Qayedatul Bayan lesson quiz engine. Each lesson page defines window.LESSON before loading this file.
{
  const L = window.LESSON, $ = s => document.querySelector(s);
  const I = window.I18N || { en: false, T: s => s }, T = I.T;
  // English mode: text from assets/en.js, audio from assets/a/en/<hash of the English text>.mp3
  const enA = s => L.shared + 'en/' + I.hash(s) + '.mp3';
  const AUD = I.en ? {
    q: q => enA(T(q.text)), intro: enA("Let's start the quiz! You get a star for every right answer."),
    ok1: enA('MashaAllah! Exactly right!'), ok2: enA('Well done! Very nice!'), no: enA('Not quite, try again.'),
    end: enA('MashaAllah! You finished the quiz. BarakAllahu feekum!')
  } : { q: q => q.audio, intro: L.intro, ok1: L.shared + 'ok1.mp3', ok2: L.shared + 'ok2.mp3', no: L.shared + 'no.mp3', end: L.shared + 'end.mp3' };
  const ARROW = {
    down: '<svg viewBox="0 0 100 100"><path d="M50 8v70M26 56l24 26 24-26" fill="none" stroke="#991b1b" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    up: '<svg viewBox="0 0 100 100"><path d="M50 92V22M26 44l24-26 24 26" fill="none" stroke="#991b1b" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    left: '<svg viewBox="0 0 100 100"><path d="M92 50H22M44 26 18 50l26 24" fill="none" stroke="#991b1b" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    wave: '<svg viewBox="0 0 100 100"><path d="M6 50c11-22 21-22 22 0s11 22 22 0 11-22 22 0 11 22 22 0" fill="none" stroke="#991b1b" stroke-width="7" stroke-linecap="round"/></svg>',
    zig: '<svg viewBox="0 0 100 100"><path d="M6 62 22 34 38 62 54 34 70 62 86 34 94 48" fill="none" stroke="#991b1b" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    loop: '<svg viewBox="0 0 100 100"><path d="M6 60c10 0 14-24 4-24s-6 24 8 24 18-24 8-24-6 24 8 24 18-24 8-24-6 24 8 24 18-24 8-24-6 24 8 24" fill="none" stroke="#991b1b" stroke-width="6" stroke-linecap="round"/></svg>',
    line: '<svg viewBox="0 0 100 100"><path d="M8 50h84" fill="none" stroke="#991b1b" stroke-width="8" stroke-linecap="round"/></svg>',
    right: '<svg viewBox="0 0 100 100"><path d="M8 50h70M56 26l26 24-26 24" fill="none" stroke="#991b1b" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let ac;
  function tone(kind) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const t = ac.currentTime, notes = kind === 'ok' ? [1318, 1976] : kind === 'end' ? [1047, 1318, 1568, 2093] : [330];
      notes.forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = kind === 'no' ? 'triangle' : 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t + i * .12); g.gain.linearRampToValueAtTime(.18, t + i * .12 + .01);
        g.gain.exponentialRampToValueAtTime(.001, t + i * .12 + (kind === 'no' ? .25 : .6));
        o.connect(g).connect(ac.destination); o.start(t + i * .12); o.stop(t + i * .12 + .7);
      });
    } catch (e) {}
  }
  // Voice clips: all downloaded when the page opens and decoded once the quiz starts (that tap also unlocks
  // sound on phones), so each clip plays at once. Falls back to a plain <audio> element if Web Audio fails.
  const clips = {}, bufs = {};
  const allSrc = () => [AUD.intro, AUD.ok1, AUD.ok2, AUD.no, AUD.end, ...L.questions.map(AUD.q)].filter(Boolean);
  allSrc().forEach(src => { clips[src] = fetch(src).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).catch(() => null); });
  function getAC() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} return ac; }
  function decode(src) {
    if (!bufs[src]) bufs[src] = (clips[src] || Promise.resolve(null)).then(ab => ab && getAC() ? new Promise((ok, no) => ac.decodeAudioData(ab.slice(0), ok, no)) : null).catch(() => null);
    return bufs[src];
  }
  let cur = null, curEl = null, sayId = 0;
  function stopVoice() { try { cur && cur.stop(); } catch (e) {} cur = null; try { curEl && curEl.pause(); } catch (e) {} curEl = null; }
  // play one clip after `delay` ms; onEnd runs when it finishes (or fails)
  function say(src, delay = 0, onEnd) {
    if (!src) { onEnd && onEnd(); return; }
    const id = ++sayId, t0 = Date.now();
    decode(src).then(buf => {
      setTimeout(() => {
        if (id !== sayId) return;
        stopVoice();
        if (buf) {
          const n = ac.createBufferSource(); n.buffer = buf; n.connect(ac.destination);
          n.onended = () => { if (cur === n) { cur = null; onEnd && onEnd(); } };
          cur = n; n.start();
        } else {
          const el = new Audio(src); curEl = el;
          el.onended = el.onerror = () => onEnd && onEnd();
          el.play().catch(() => onEnd && onEnd());
        }
      }, Math.max(0, delay - (Date.now() - t0)));
    });
  }
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let qi = 0, stars = 0, firstTry = true;
  const qs = L.questions;
  function optHTML(o) {
    if (o.arrow) return ARROW[o.arrow] + (o.label ? `<span>${esc(T(o.label))}</span>` : '');
    if (o.color) return `<span style="width:84px;height:84px;border-radius:50%;background:${/^#[0-9a-f]{6}$/i.test(o.color) ? o.color : '#ccc'};border:4px solid #fff;box-shadow:0 2px 6px #0003"></span>` + (o.label ? `<span>${esc(T(o.label))}</span>` : '');
    if (o.glyph) {
      const tf = [o.rot ? `rotate(${+o.rot}deg)` : '', o.flip ? 'scaleX(-1)' : ''].join(' ').trim();
      return `<span class="ar" style="${tf ? `transform:${tf}` : ''}">${esc(o.glyph)}</span>` + (o.label ? `<span>${esc(T(o.label))}</span>` : '');
    }
    return `<span style="font-size:${o.small ? 30 : 44}px">${esc(T(o.label))}</span>`;
  }
  function show() {
    const q = qs[qi]; firstTry = true;
    $('#count').textContent = `${qi + 1} / ${qs.length}`;
    $('#stars').innerHTML = qs.map((_, i) => i < stars ? '<b>★</b>' : '★').join('');
    $('#q').innerHTML = `${esc(T(q.text))} <button class="hear" aria-label="${esc(T('আবার শোনো'))}">🔊</button>`;
    $('#q .hear').onclick = () => say(AUD.q(q));
    $('#pic').innerHTML = q.pic ? q.pic.map(g => `<span class="ar">${esc(g)}</span>`).join('') : '';
    $('#pic').style.display = q.pic ? 'flex' : 'none';
    $('#opts').innerHTML = shuffle(q.options).map(o => `<button class="opt" data-ok="${o.correct ? 1 : 0}">${optHTML(o)}</button>`).join('');
    $('#fb').textContent = ''; $('#fb').className = 'fb'; $('#next').style.display = 'none';
    document.querySelectorAll('.opt').forEach(b => b.onclick = () => pick(b));
    say(AUD.q(q), 150);
  }
  function pick(b) {
    if (b.dataset.ok === '1') {
      b.classList.add('right'); tone('ok');
      document.querySelectorAll('.opt').forEach(x => x.disabled = true);
      if (firstTry) stars++;
      $('#stars').innerHTML = qs.map((_, i) => i < stars ? '<b>★</b>' : '★').join('');
      const k = qi % 2; $('#fb').textContent = T(k ? 'শাবাশ! খুব সুন্দর!' : 'মাশাআল্লাহ! একদম ঠিক!'); $('#fb').className = 'fb ok';
      say(k ? AUD.ok2 : AUD.ok1, 350);
      $('#next').style.display = 'block';
    } else {
      firstTry = false; b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); tone('no');
      $('#fb').textContent = T('হয়নি, আবার চেষ্টা করো।'); $('#fb').className = 'fb no';
      say(AUD.no, 250);
    }
  }
  $('#next').onclick = () => { qi++; qi < qs.length ? show() : finish(); };
  function finish() {
    tone('end'); say(AUD.end, 500);
    $('#quiz').innerHTML = `<div class="done"><div class="st">${'★'.repeat(stars)}<span style="color:#ddd">${'★'.repeat(qs.length - stars)}</span></div>
      <p class="big">${T('মাশাআল্লাহ!')}</p><p style="font-size:22px;margin:4px 0">${I.en ? `You got ${stars} of ${qs.length} stars` : `তুমি ${qs.length}টার মধ্যে ${stars}টা তারা পেয়েছো`}</p>
      <p style="font-size:20px;margin:0;color:#b91c1c">${T('বারাকাল্লাহু ফীকুম')}</p>
      <button class="start" id="again" style="margin-top:16px">${T('আবার খেলো')}</button></div>`;
    $('#again').onclick = () => location.reload();
  }
  $('#go').onclick = () => {
    $('#quiz').style.display = 'block'; $('#go').style.display = 'none'; $('.note').style.display = 'none';
    getAC(); allSrc().forEach(decode);   // inside the tap: unlock sound and decode every clip
    tone('ok');
    // first question starts when the intro ends (or after 8 s if sound is blocked)
    let started = false; const go = () => { if (!started) { started = true; show(); } };
    say(AUD.intro, 300, () => setTimeout(go, 250));
    setTimeout(go, 8000);
    $('#quiz').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
}
