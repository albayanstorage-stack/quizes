// Bangla / English toggle for the lesson site. Needs window.EN (assets/en.js) loaded first.
// Language comes from ?lang=en|bn, then localStorage 'ab-lang' (shared with the order page), default Bangla.
{
  const q = new URLSearchParams(location.search).get('lang');
  let lang = q || (() => { try { return localStorage.getItem('ab-lang'); } catch (e) { return null; } })() || 'bn';
  if (lang !== 'en') lang = 'bn';
  if (q) try { localStorage.setItem('ab-lang', lang); } catch (e) {}
  const EN = window.EN || {};
  const D = '০১২৩৪৫৬৭৮৯';
  const num = s => String(s).replace(/[০-৯]/g, d => D.indexOf(d));
  // Translate one Bangla string; falls back to the Bangla text.
  function T(s) {
    if (lang !== 'en' || s == null) return s;
    const t = String(s).trim();
    if (!t) return s;
    if (EN[t] != null) return EN[t];
    let m;
    if ((m = t.match(/^অধ্যায় ([০-৯\d]+)$/))) return 'Lesson ' + num(m[1]);
    if ((m = t.match(/^অধ্যায় ([০-৯\d]+): (.+)$/))) return 'Lesson ' + num(m[1]) + ': ' + T(m[2]);
    if ((m = t.match(/^অনুশীলনী ([০-৯\d]+)$/))) return 'Exercise ' + num(m[1]);
    if ((m = t.match(/^অনুশীলনী ([০-৯\d]+): (.+)$/))) return 'Exercise ' + num(m[1]) + ': ' + T(m[2]);
    if ((m = t.match(/^কিডস ([০-৯\d]+): সব লেসন$/))) return 'Kids ' + num(m[1]) + ': All lessons';
    if ((m = t.match(/^কিডস ([০-৯\d]+)$/))) return 'Kids ' + num(m[1]);
    if ((m = t.match(/^← (.+)$/))) return '← ' + T(m[1]);
    if ((m = t.match(/^(.+): কিডস ([০-৯\d]+), (অধ্যায়|অনুশীলনী) ([০-৯\d]+)$/)))
      return T(m[1]) + ': Kids ' + num(m[2]) + ', ' + (m[3] === 'অধ্যায়' ? 'Lesson ' : 'Exercise ') + num(m[4]);
    return s;
  }
  // FNV-1a 32-bit of the UTF-8 text, same as make_en.py h(): names the English audio file.
  function hash(s) {
    let x = 0x811c9dc5;
    for (const b of new TextEncoder().encode(s)) x = Math.imul(x ^ b, 0x01000193) >>> 0;
    return x.toString(16).padStart(8, '0');
  }
  window.I18N = { lang, T, hash, en: lang === 'en' };

  const css = document.createElement('style');
  css.textContent = `header{position:relative}
.lang{position:absolute;top:12px;right:12px;z-index:3;display:inline-flex;background:#ffffff26;border:1px solid #ffffff55;border-radius:99px;padding:3px;gap:2px}
.lang button{border:0;background:transparent;color:#fff;font:700 13.5px 'Baloo Da 2',sans-serif;padding:4px 11px;border-radius:99px;cursor:pointer}
.lang button[aria-pressed=true]{background:#fff;color:var(--green)}
@media (max-width:480px){.lang{top:8px;right:8px}.lang button{padding:3px 8px;font-size:12.5px}}`;
  document.head.appendChild(css);

  function translateTree(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => n.parentElement.closest('script,style,.ar,.lang') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    const nodes = [];
    while (w.nextNode()) nodes.push(w.currentNode);
    for (const n of nodes) {
      const t = T(n.nodeValue);
      if (t !== n.nodeValue) n.nodeValue = n.nodeValue.replace(n.nodeValue.trim(), t);
    }
  }
  function apply() {
    document.documentElement.lang = lang;
    const h = document.querySelector('header');
    if (h && !h.querySelector('.lang')) {
      const g = document.createElement('div');
      g.className = 'lang'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Language / ভাষা');
      g.innerHTML = `<button type="button" data-lang="bn" aria-pressed="${lang === 'bn'}">বাংলা</button><button type="button" data-lang="en" aria-pressed="${lang === 'en'}">English</button>`;
      g.querySelectorAll('button').forEach(b => b.onclick = () => {
        if (b.dataset.lang === lang) return;
        try { localStorage.setItem('ab-lang', b.dataset.lang); } catch (e) {}
        const u = new URL(location.href); u.searchParams.delete('lang'); location.href = u.toString();
      });
      h.appendChild(g);
    }
    if (lang !== 'en') return;
    document.title = T(document.title);
    translateTree(document.body);
    document.querySelectorAll('[aria-label]').forEach(e => e.setAttribute('aria-label', T(e.getAttribute('aria-label'))));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply); else apply();
}
