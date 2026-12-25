// Book access lock for lesson pages. The quiz questions (LESSON.qenc) and the video (video.enc) are encrypted
// with the book's key. A buyer types the access code that came with the book once; the order Sheet's
// Apps Script checks it (max 3 phones per code) and returns the key, which this phone then keeps.
{
  const ENDPOINT = 'https://script.google.com/macros/s/AKfycbx5Pb9fVG5RfTdiTCxjFHTyICUskGqKyZ428TcXqyuu5YxKid_0uDJnSwG4XpsvX-Xy/exec';
  const WA = '01733-235384';
  const L = window.LESSON, $ = s => document.querySelector(s);
  const en = !!(window.I18N && window.I18N.en);
  const tr = (bn, e) => en ? e : bn;
  const QUIZ = '../../assets/quiz.js?v=5';
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
    del: k => { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const loadQuiz = () => { const s = document.createElement('script'); s.src = QUIZ; document.body.appendChild(s); };
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const keyName = 'ab-key-' + L.enc;
  const bookNo = String(L.enc || '').slice(1);
  const bnNum = s => String(s).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);

  async function decrypt(key, bytes) {
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12));
  }

  const css = document.createElement('style');
  css.textContent = `.lockbox{background:#fff;border:2px solid #fecaca;border-radius:20px;padding:22px 18px;text-align:center;box-shadow:0 4px 18px #0000000f;margin:8px 0 14px}
.lockbox .ic{font-size:44px;line-height:1}.lockbox h2{margin:6px 0 4px;font-size:22px;color:#991b1b}
.lockbox p{margin:6px 0;font-size:16px;line-height:1.5}.lockbox input{font:700 22px/1.2 monospace;letter-spacing:2px;text-transform:uppercase;text-align:center;width:min(300px,90%);padding:10px;border:2px solid #e5e7eb;border-radius:12px;margin:10px 0 6px}
.lockbox input:focus{outline:none;border-color:#b91c1c}.lockbox button{font:800 18px 'Baloo Da 2',sans-serif;background:#b91c1c;color:#fff;border:0;border-radius:99px;padding:10px 28px;cursor:pointer}
.lockbox button:disabled{opacity:.6}.lockbox .err{color:#b91c1c;font-weight:700;min-height:1.4em}.lockbox small{color:#6b7280}
.vplay{position:relative;cursor:pointer}.vplay img{width:100%;display:block;border-radius:inherit}
.vplay .pb{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
.vplay .pb span{background:#b91c1cdd;color:#fff;font:800 18px 'Baloo Da 2',sans-serif;border-radius:99px;padding:12px 24px;box-shadow:0 4px 14px #0004}`;
  document.head.appendChild(css);

  function showLock(msg) {
    $('#go').style.display = 'none'; $('.note').style.display = 'none';
    $('#video').innerHTML = `<img src="poster.jpg" alt="" style="width:100%;display:block;filter:blur(3px) brightness(.8)">`;
    const box = document.createElement('div'); box.className = 'lockbox'; box.id = 'lockbox';
    box.innerHTML = `<div class="ic">🔒</div>
      <h2>${tr('এই ভিডিও ও কুইজ বইয়ের ক্রেতাদের জন্য', 'This video and quiz are for book owners')}</h2>
      <p>${tr(`কিডস ${bnNum(bookNo)} বইয়ের সাথে পাওয়া অ্যাক্সেস কোডটি লিখুন। একবার লিখলেই এই ফোনে সব অধ্যায় খুলে যাবে।`,
        `Type the access code that came with your Kids ${bookNo} book. You only need to do this once on this phone.`)}</p>
      <input id="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="K${bookNo}-XXXX-XXXX" maxlength="16">
      <div class="err" id="err">${msg || ''}</div>
      <button id="unlock">${tr('খুলুন', 'Unlock')}</button>
      <p><small>${tr(`কোড পাননি? WhatsApp করুন ${WA}`, `No code? WhatsApp us at ${WA}`)}</small></p>`;
    $('#video').after(box);
    const go = async () => {
      const raw = $('#code').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      const err = t => { $('#err').textContent = t; $('#unlock').disabled = false; };
      if (!/^K[1-4][A-Z0-9]{8}$/.test(raw)) return err(tr('কোডটা ঠিকমতো লিখুন, যেমন K4-AB2C-D3EF', 'Please type the full code, like K4-AB2C-D3EF'));
      if (raw[1] !== bookNo) return err(tr(`এটা কিডস ${bnNum(raw[1])} বইয়ের কোড। কিডস ${bnNum(raw[1])} এর লেসনে এটা দিন।`, `This code is for Kids ${raw[1]}. Use it on a Kids ${raw[1]} lesson.`));
      $('#unlock').disabled = true; $('#err').textContent = tr('যাচাই করা হচ্ছে…', 'Checking…');
      let dev = store.get('ab-device');
      if (!dev) { dev = Array.from(crypto.getRandomValues(new Uint8Array(9)), b => b.toString(16).padStart(2, '0')).join(''); store.set('ab-device', dev); }
      try {
        const r = await fetch(`${ENDPOINT}?code=${encodeURIComponent(raw)}&device=${dev}`);
        const j = await r.json();
        if (!j.ok) return err(j.err === 'full'
          ? tr(`এই কোড ইতিমধ্যে ৩টা ফোনে ব্যবহার হয়েছে। সাহায্যের জন্য WhatsApp করুন ${WA}`, `This code is already used on 3 phones. WhatsApp ${WA} for help.`)
          : j.err === 'blocked' ? tr(`এই কোডটি বন্ধ করা হয়েছে। WhatsApp করুন ${WA}`, `This code has been blocked. WhatsApp ${WA}.`)
          : tr('কোডটি সঠিক নয়। আবার দেখে লিখুন।', 'That code is not right. Please check and try again.'));
        store.set('ab-key-' + j.book, j.key);
        if (j.book !== L.enc) return err(tr('এই কোড অন্য বইয়ের।', 'This code is for another book.'));
        const ok = await open(j.key);
        if (!ok) err(tr('খুলতে সমস্যা হয়েছে, পেজটা রিফ্রেশ করুন।', 'Could not open, please refresh the page.'));
      } catch (e) { err(tr('ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।', 'Check your internet connection and try again.')); }
    };
    $('#unlock').onclick = go;
    $('#code').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  }

  async function open(k, temp) {
    let key;
    try {
      key = await crypto.subtle.importKey('raw', b64(k), 'AES-GCM', false, ['decrypt']);
      L.questions = JSON.parse(new TextDecoder().decode(await decrypt(key, b64(L.qenc))));
    } catch (e) { if (!temp) store.del(keyName); return false; }
    const lb = $('#lockbox'); if (lb) lb.remove();
    $('#go').style.display = ''; $('.note').style.display = '';
    videoPlayer(key);
    loadQuiz();
    return true;
  }

  // The video is downloaded and decrypted only when the child taps play.
  function videoPlayer(key) {
    const v = $('#video');
    v.innerHTML = `<div class="vplay"><img src="poster.jpg" alt=""><div class="pb"><span>▶ ${tr('ভিডিও দেখো', 'Watch the video')}</span></div></div>`;
    v.querySelector('.vplay').onclick = async () => {
      const lab = v.querySelector('.pb span');
      try {
        const r = await fetch(L.video + '?v=' + (L.vv || 2), { cache: 'no-cache' });
        const total = +r.headers.get('content-length') || 0, rd = r.body && r.body.getReader();
        let buf;
        if (rd) {
          const parts = []; let got = 0;
          for (;;) {
            const { done, value } = await rd.read(); if (done) break;
            parts.push(value); got += value.length;
            if (total) lab.textContent = tr(`লোড হচ্ছে ${bnNum(Math.round(got * 100 / total))}%`, `Loading ${Math.round(got * 100 / total)}%`);
          }
          buf = new Uint8Array(got); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
        } else buf = new Uint8Array(await r.arrayBuffer());
        const url = URL.createObjectURL(new Blob([await decrypt(key, buf)], { type: 'video/mp4' }));
        v.innerHTML = `<video src="${url}" controls playsinline autoplay poster="poster.jpg"></video>`;
      } catch (e) { lab.textContent = tr('লোড হয়নি, আবার চাপুন', 'Failed, tap to retry'); }
    };
  }

  if (!L.enc) {
    const v = $('#video');
    v.innerHTML = `<video src="${L.video}" controls playsinline preload="metadata" poster="poster.jpg"></video>`;
    loadQuiz();
  } else {
    // While the office has opened all lessons (Settings tab in the order Sheet), the key comes without a code
    // and is not kept on the phone, so closing again needs no change here.
    const tryOpen = () => fetch(`${ENDPOINT}?open=${L.enc}`).then(r => r.json())
      .then(j => (j.ok ? open(j.key, true) : false)).catch(() => false);
    const k = store.get(keyName);
    (k ? open(k) : Promise.resolve(false)).then(ok => ok || tryOpen()).then(ok => { if (!ok) showLock(); });
  }
}
