/* ============================================================================
   MEHIRA SCIENCE — شاشة دخول التلاميذ
   الموقع مخصّص لتلاميذ الأستاذ فقط: الاسم الكامل + تاريخ الميلاد.
   ========================================================================== */
(function () {
  'use strict';
  const html = document.documentElement;
  const open = () => html.classList.remove('gate-on');
  const C = window.CONTENT || {};
  const acc = C.access;
  const KEY = 'mehira.student';
  const A = window.MehiraAccess;

  /* القفل غير مفعّل، أو معاينة من لوحة التحكم */
  const preview = /[?&]preview\b/.test(location.search) && localStorage.getItem('mehira.draft');
  if (!acc || acc.enabled === false || !(acc.students || []).length || !A || !window.crypto || !crypto.subtle || preview) { open(); return; }

  let sess = null;
  try { sess = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* */ }
  if (sess && acc.students.some(s => s.id === sess.id)) { open(); addLogout(sess); return; }
  localStorage.removeItem(KEY);

  /* ---------------------------------------------- الواجهة */
  const months = ['جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const opt = (v, t) => `<option value="${v}">${t}</option>`;
  let days = opt('', 'اليوم'), mons = opt('', 'الشهر'), years = opt('', 'السنة');
  for (let d = 1; d <= 31; d++) days += opt(d, String(d).padStart(2, '0'));
  months.forEach((m, i) => { mons += opt(i + 1, `${String(i + 1).padStart(2, '0')} - ${m}`); });
  for (let y = 2013; y >= 2000; y--) years += opt(y, y);
  const wa = `https://wa.me/${(C.contact || {}).whatsapp || ''}?text=${encodeURIComponent('السلام عليكم أستاذ، لا أستطيع الدخول إلى الموقع.')}`;

  const gate = document.createElement('div');
  gate.id = 'gate';
  gate.innerHTML = `
    <form class="gate__card" novalidate>
      <img class="gate__logo" src="assets/img/logo.png" alt="Mehira Science">
      <h1>مرحباً بك 👋</h1>
      <p class="gate__lead">هذا الموقع خاص بتلاميذ الأستاذ مهيرة.<br>أدخل اسمك وتاريخ ميلادك للدخول.</p>

      <label class="gate__f">
        <span>اللقب والاسم</span>
        <input id="gName" type="text" dir="auto" autocomplete="off" autocapitalize="words" placeholder="مثال: Slaimi Wail">
        <small>بالحروف الفرنسية، كما كتبتهما في الاستمارة</small>
      </label>

      <div class="gate__f">
        <span>تاريخ الميلاد</span>
        <div class="gate__date">
          <select id="gD" aria-label="اليوم">${days}</select>
          <select id="gM" aria-label="الشهر">${mons}</select>
          <select id="gY" aria-label="السنة">${years}</select>
        </div>
      </div>

      <p class="gate__err" id="gErr" hidden></p>
      <button class="gate__btn" type="submit" id="gBtn">دخول</button>
      <a class="gate__help" href="${wa}" target="_blank" rel="noopener">لم تستطع الدخول؟ راسل الأستاذ على واتساب</a>
    </form>`;
  document.body.appendChild(gate);

  const $ = (s) => gate.querySelector(s);
  const err = $('#gErr'), btn = $('#gBtn');
  let fails = 0, waitUntil = 0;
  const say = (m) => { err.hidden = false; err.innerHTML = m; };

  $('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (Date.now() < waitUntil) { say(`محاولات كثيرة. انتظر ${Math.ceil((waitUntil - Date.now()) / 1000)} ثانية ثم أعد المحاولة.`); return; }
    const name = $('#gName').value.trim();
    if (A.tokens(name).length < 2) { say('اكتب <b>اللقب والاسم</b> معاً (كلمتان على الأقل).'); $('#gName').focus(); return; }
    const bk = A.birthKey($('#gD').value, $('#gM').value, $('#gY').value);
    if (!$('#gD').value || !$('#gM').value || !$('#gY').value || !bk) { say('اختر <b>يوم وشهر وسنة</b> ميلادك.'); return; }

    btn.disabled = true; btn.textContent = 'جارٍ التحقق…'; err.hidden = true;
    const rec = await A.check(acc, name, bk);
    if (rec) {
      const s = { id: rec.id, name: name.split(/\s+/).slice(-1)[0], at: Date.now() };
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (ex) { /* */ }
      gate.classList.add('is-out');
      setTimeout(() => { gate.remove(); open(); addLogout(s); window.scrollTo(0, 0); }, 350);
      return;
    }
    fails++;
    if (fails >= 5) { waitUntil = Date.now() + 30000; fails = 0; }
    btn.disabled = false; btn.textContent = 'دخول';
    say('لم نجد اسمك بهذا التاريخ.<br>تأكد من <b>كتابة اسمك كما في الاستمارة</b> ومن <b>تاريخ الميلاد</b>، ثم أعد المحاولة.');
  });

  /* ---------------------------------------------- زر الخروج */
  function addLogout(s) {
    const place = () => {
      const bar = document.querySelector('.topbar__links');
      if (!bar || bar.querySelector('.gate-out')) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'topbar__link gate-out';
      b.innerHTML = `<span>👤 ${String(s.name || '').replace(/[<>&"]/g, '')}</span><span class="gate-out__x">خروج</span>`;
      b.addEventListener('click', () => {
        if (!confirm('تسجيل الخروج من الموقع؟')) return;
        localStorage.removeItem(KEY);
        location.reload();
      });
      bar.prepend(b);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', place); else place();
  }
})();
