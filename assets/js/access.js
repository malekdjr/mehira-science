/* ============================================================================
   MEHIRA SCIENCE — دخول التلاميذ (الاسم الكامل + تاريخ الميلاد)
   لا يُحفظ أي اسم أو تاريخ ميلاد في ملفات الموقع: فقط بصمات (SHA-256) مختصرة.
   يُعتبر التلميذ مسجّلاً إذا تطابق تاريخ ميلاده وكلمتان على الأقل من اسمه
   (بأي ترتيب، بدون اعتبار للحروف الكبيرة أو العلامات).
   ========================================================================== */
(function (root) {
  'use strict';

  function normWord(s) {
    return String(s || '').toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[ً-ٰٟـ]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
  }

  /* كلمات الاسم (3 أحرف فأكثر) بدون تكرار */
  function tokens(name) {
    const out = normWord(name).replace(/[^a-z0-9ء-ي]+/g, ' ').trim().split(' ')
      .filter(w => w.length >= 3);
    return Array.from(new Set(out));
  }

  /* تاريخ الميلاد بصيغة DDMMYYYY من (يوم، شهر، سنة) أو نص 15/03/2009 */
  function birthKey(d, m, y) {
    if (m === undefined) {
      const p = String(d || '').match(/(\d{1,4})\D+(\d{1,2})\D+(\d{1,4})/);
      if (!p) return '';
      [d, m, y] = p[1].length === 4 ? [p[3], p[2], p[1]] : [p[1], p[2], p[3]];
    }
    const dd = String(+d).padStart(2, '0'), mm = String(+m).padStart(2, '0'), yy = String(+y);
    if (!(+dd >= 1 && +dd <= 31 && +mm >= 1 && +mm <= 12 && yy.length === 4)) return '';
    return dd + mm + yy;
  }

  async function hash(salt, s) {
    const data = new TextEncoder().encode(salt + ':' + s);
    const buf = await root.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf)).slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  /* سجلّ تلميذ: { id, b: [بصمات تاريخ الميلاد], t: [بصمات كلمات الاسم] } */
  async function makeRecord(salt, name, births, extraNames) {
    const t = new Set();
    for (const n of [name].concat(extraNames || [])) for (const w of tokens(n)) t.add(await hash(salt, 'n|' + w));
    const b = [];
    for (const k of [].concat(births)) if (k) b.push(await hash(salt, 'b|' + k));
    const id = (await hash(salt, 'id|' + tokens(name).sort().join(' ') + '|' + [].concat(births)[0])).slice(0, 10);
    return { id, b, t: Array.from(t) };
  }

  /* البحث عن التلميذ: يعيد السجلّ أو null */
  async function check(access, name, bKey) {
    if (!access || !Array.isArray(access.students) || !bKey) return null;
    const words = tokens(name);
    if (words.length < 2) return null;
    const bh = await hash(access.salt, 'b|' + bKey);
    const th = [];
    for (const w of words) th.push(await hash(access.salt, 'n|' + w));
    let best = null, bestN = 0;
    for (const s of access.students) {
      if (!s.b.includes(bh)) continue;
      const n = th.filter(h => s.t.includes(h)).length;
      if (n >= Math.min(2, s.t.length) && n > bestN) { best = s; bestN = n; }
    }
    return best;
  }

  root.MehiraAccess = { tokens, birthKey, hash, makeRecord, check };
  if (typeof module !== 'undefined') module.exports = root.MehiraAccess;
})(typeof window !== 'undefined' ? window : globalThis);
