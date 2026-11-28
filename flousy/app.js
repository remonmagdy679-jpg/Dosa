/* أبو حنان — كل البيانات بتتحفظ على الجهاز (localStorage) ومش بتتبعت لأي سيرفر */
'use strict';
(() => {
  const APP = 'أبو حنان';
  const KEY = 'flousy.v1';          // مفتاح البيانات (ثابت عشان البيانات القديمة ماتضيعش)
  const LOCK_KEY = 'abuhanan.lock'; // الرقم السري (متشفّر) — منفصل عن النسخة الاحتياطية
  const PIN_LEN = 4;
  const VIEWS = ['home', 'tx', 'debts', 'settings'];
  const TITLES = { home: APP, tx: 'السجل', debts: 'الديون والسلف', settings: 'الإعدادات' };
  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const DAYS = ['الحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
  const EXP_COLORS = ['#0f766e', '#f59e0b', '#e11d48', '#6366f1', '#10b981', '#f97316', '#0ea5e9', '#8b5cf6', '#ec4899', '#84cc16', '#06b6d4', '#a16207', '#64748b'];
  const INC_COLORS = ['#16a34a', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ec4899', '#64748b'];
  const EXTRA_COLORS = ['#14b8a6', '#d946ef', '#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f43f5e'];
  const EMOJIS = ['🍔', '☕', '🚕', '⛽', '💡', '🏠', '📱', '🛒', '👕', '💊', '🎉', '👨‍👩‍👧', '💼', '🎁', '📚', '✈️', '🐠', '🤿', '🚬', '🐱', '🏋️', '💇', '🧾', '🔧', '🚗', '💰', '🪙', '🤝', '🛍️', '📈', '🏦', '➕'];

  /* ---------- helpers ---------- */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const r2 = n => Math.round((+n || 0) * 100) / 100;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const pad = n => String(n).padStart(2, '0');
  const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => dstr(new Date());
  const curYM = () => today().slice(0, 7);
  const parseDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  const pct = n => Math.round(n * 100) + '%';

  function shiftMonth(ym, k) {
    let [y, m] = ym.split('-').map(Number);
    m += k;
    while (m < 1) { m += 12; y--; }
    while (m > 12) { m -= 12; y++; }
    return `${y}-${pad(m)}`;
  }
  const monthName = ym => MONTHS[+ym.slice(5, 7) - 1];
  const monthLabel = ym => `${monthName(ym)} ${ym.slice(0, 4)}`;
  function fmtDay(ds) {
    if (!ds) return '';
    const d = parseDate(ds);
    const s = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
    return d.getFullYear() === new Date().getFullYear() ? s : `${s} ${d.getFullYear()}`;
  }
  function dayLabel(ds) {
    if (ds === today()) return 'النهارده';
    const y = new Date(); y.setDate(y.getDate() - 1);
    if (ds === dstr(y)) return 'امبارح';
    return `${DAYS[parseDate(ds).getDay()]} ${fmtDay(ds)}`;
  }
  function plural(n, one, two, few, many) {
    if (n === 1) return one;
    if (n === 2) return two;
    if (n >= 3 && n <= 10) return `${n} ${few}`;
    return `${n} ${many}`;
  }
  const opsCount = n => plural(n, 'عملية واحدة', 'عمليتين', 'عمليات', 'عملية');
  const peopleCount = n => n === 0 ? 'مفيش حد' : plural(n, 'شخص واحد', 'شخصين', 'أشخاص', 'شخص');

  function money(n, signed = false) {
    const v = r2(n);
    const sign = v < 0 ? '−' : (signed && v > 0 ? '+' : '');
    return `<span class="money"><span class="num">${sign}${nf.format(Math.abs(v))}</span> <span class="cur">${esc(S.currency)}</span></span>`;
  }
  const moneyText = n => `${nf.format(r2(n))} ${S.currency}`;

  function parseAmount(str) {
    let s = String(str ?? '')
      .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/٫/g, '.')
      .replace(/[,،٬\s]/g, '');
    if (!s || !/^[0-9.+]+$/.test(s)) return NaN;
    let total = 0;
    for (const p of s.split('+')) {
      if (!p) continue;
      const n = Number(p);
      if (!isFinite(n)) return NaN;
      total += n;
    }
    return r2(total);
  }

  /* ---------- state ---------- */
  function makeDefaults() {
    const exp = [['أكل وشرب', '🍔'], ['مواصلات', '🚕'], ['فواتير البيت', '💡'], ['إيجار', '🏠'], ['موبايل ونت', '📱'], ['سوبر ماركت', '🛒'], ['لبس', '👕'], ['صحة ودوا', '💊'], ['خروجات', '🎉'], ['العيلة', '👨‍👩‍👧'], ['شغل وبيزنس', '💼'], ['هدايا', '🎁'], ['تانية', '📦']];
    const inc = [['مرتب', '💰'], ['رحلات', '🐠'], ['عمولات', '🤝'], ['تيبس', '🪙'], ['متجر أونلاين', '🛍️'], ['تانية', '➕']];
    return {
      v: 1, currency: 'ج.م', theme: 'auto', budget: 0, opening: 0, onboarded: false,
      categories: [
        ...exp.map(([name, icon], i) => ({ id: 'e' + (i + 1), type: 'expense', name, icon, color: EXP_COLORS[i % EXP_COLORS.length], fixed: name === 'تانية' })),
        ...inc.map(([name, icon], i) => ({ id: 'i' + (i + 1), type: 'income', name, icon, color: INC_COLORS[i % INC_COLORS.length], fixed: name === 'تانية' })),
      ],
      transactions: [],
      debts: [],
    };
  }

  function normalize(d) {
    const out = makeDefaults();
    if (!d || typeof d !== 'object') return out;
    for (const k of ['currency', 'theme', 'budget', 'opening', 'onboarded', 'pinAsked']) if (k in d) out[k] = d[k];
    out.pinAsked = !!out.pinAsked;
    out.currency = String(out.currency || 'ج.م').slice(0, 6);
    if (!['auto', 'light', 'dark'].includes(out.theme)) out.theme = 'auto';
    out.budget = Math.max(0, r2(out.budget));
    out.opening = r2(out.opening);
    out.onboarded = !!out.onboarded;
    if (Array.isArray(d.categories) && d.categories.length) {
      out.categories = d.categories
        .filter(c => c && c.id && c.name && (c.type === 'expense' || c.type === 'income'))
        .map(c => ({ id: String(c.id), type: c.type, name: String(c.name).slice(0, 30), icon: String(c.icon || '🏷️').slice(0, 8), color: /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : '#64748b', fixed: !!c.fixed }));
    }
    for (const type of ['expense', 'income']) {
      if (!out.categories.some(c => c.type === type && c.fixed)) {
        out.categories.push({ id: uid(), type, name: 'تانية', icon: type === 'expense' ? '📦' : '➕', color: '#64748b', fixed: true });
      }
    }
    const okDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
    out.transactions = (Array.isArray(d.transactions) ? d.transactions : [])
      .filter(t => t && t.id && (t.type === 'expense' || t.type === 'income') && +t.amount > 0 && okDate(t.date))
      .map(t => ({ id: String(t.id), type: t.type, amount: r2(t.amount), catId: String(t.catId), date: t.date, note: String(t.note || '').slice(0, 120), at: +t.at || 0 }));
    out.debts = (Array.isArray(d.debts) ? d.debts : [])
      .filter(x => x && x.id && (x.dir === 'lent' || x.dir === 'borrowed') && +x.amount > 0)
      .map(x => ({
        id: String(x.id), dir: x.dir, person: String(x.person || 'من غير اسم').slice(0, 40), amount: r2(x.amount),
        date: okDate(x.date) ? x.date : today(), due: okDate(x.due) ? x.due : '', note: String(x.note || '').slice(0, 120),
        affects: x.affects !== false, at: +x.at || 0,
        payments: (Array.isArray(x.payments) ? x.payments : []).filter(p => p && +p.amount > 0)
          .map(p => ({ id: String(p.id || uid()), amount: r2(p.amount), date: okDate(p.date) ? p.date : today(), note: String(p.note || '').slice(0, 80) })),
      }));
    return out;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return normalize(JSON.parse(raw));
    } catch (e) { /* ignore */ }
    return makeDefaults();
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { toast('مش قادر أحفظ على الجهاز! خد نسخة احتياطية من الإعدادات'); }
  }

  let S = load();
  const UI = { view: 'home', month: curYM(), txType: 'all', txCat: null, q: '', debtDir: 'lent', showClosed: false, setCatType: 'expense', editCat: null, newIcon: '🏷️' };

  /* ---------- calculations ---------- */
  const OTHER_FALLBACK = { id: '', name: 'تانية', icon: '📦', color: '#64748b' };
  function catById(id, type) {
    return S.categories.find(c => c.id === id) || S.categories.find(c => c.type === type && c.fixed) || OTHER_FALLBACK;
  }
  const monthTx = ym => S.transactions.filter(t => t.date.startsWith(ym));
  function sums(list) {
    let inc = 0, exp = 0;
    for (const t of list) { if (t.type === 'income') inc += t.amount; else exp += t.amount; }
    return { inc: r2(inc), exp: r2(exp) };
  }
  function breakdown(list, type) {
    const m = new Map();
    for (const t of list) if (t.type === type) {
      const c = catById(t.catId, type);
      m.set(c.id, (m.get(c.id) || 0) + t.amount);
    }
    return [...m].map(([id, total]) => ({ cat: catById(id, type), total: r2(total) })).sort((a, b) => b.total - a.total);
  }
  const paidOf = d => r2(d.payments.reduce((a, p) => a + p.amount, 0));
  const remainingOf = d => Math.max(0, r2(d.amount - paidOf(d)));
  function debtTotals() {
    let lent = 0, borrowed = 0;
    for (const d of S.debts) { const r = remainingOf(d); if (d.dir === 'lent') lent += r; else borrowed += r; }
    return { lent: r2(lent), borrowed: r2(borrowed) };
  }
  /* الفلوس اللي معاك = رصيد البداية + الدخل − المصاريف ± حركة الديون */
  function cashNow() {
    const { inc, exp } = sums(S.transactions);
    let c = S.opening + inc - exp;
    for (const d of S.debts) {
      const paid = paidOf(d);
      if (d.dir === 'lent') c += (d.affects ? -d.amount : 0) + paid;
      else c += (d.affects ? d.amount : 0) - paid;
    }
    return r2(c);
  }
  function daysElapsed(ym) {
    const cur = curYM();
    if (ym > cur) return 0;
    if (ym === cur) return new Date().getDate();
    const [y, m] = ym.split('-').map(Number);
    return new Date(y, m, 0).getDate();
  }

  /* ---------- UI bits ---------- */
  function iconBox(c) { return `<span class="ic" style="background:${c.color}22">${esc(c.icon)}</span>`; }
  function empty(msg, em = '🪹') { return `<div class="empty"><span class="em">${em}</span>${msg}</div>`; }
  function txRow(t, showDate = false) {
    const c = catById(t.catId, t.type);
    const sub = [showDate ? dayLabel(t.date) : '', esc(t.note)].filter(Boolean).join(' · ');
    return `<button type="button" class="tx" data-tx="${t.id}">${iconBox(c)}
      <span class="tx-main"><b>${esc(c.name)}</b>${sub ? `<small>${sub}</small>` : ''}</span>
      <span class="tx-amt ${t.type === 'income' ? 'in' : 'out'}">${money(t.type === 'income' ? t.amount : -t.amount, true)}</span></button>`;
  }

  function donut(items, total) {
    const R = 54, C = 2 * Math.PI * R, gap = items.length > 1 ? 2 : 0;
    let off = 0;
    const segs = items.map(it => {
      const len = (it.total / total) * C;
      const draw = Math.max(0.01, len - gap);
      const s = `<circle r="${R}" cx="70" cy="70" fill="none" stroke="${it.cat.color}" stroke-width="16" stroke-dasharray="${draw.toFixed(2)} ${(C - draw).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}"/>`;
      off += len;
      return s;
    }).join('');
    return `<svg viewBox="0 0 140 140" class="donut" aria-hidden="true"><circle r="${R}" cx="70" cy="70" fill="none" stroke="var(--card-2)" stroke-width="16"/><g transform="rotate(-90 70 70) scale(1 1)">${segs}</g></svg>`;
  }

  function legend(items, total) {
    const max = items[0]?.total || 1;
    return `<ul class="legend">${items.map(it => `<li><button type="button" data-cat="${it.cat.id}">
      ${iconBox(it.cat)}<span class="nm">${esc(it.cat.name)}</span><span class="am">${money(it.total)}</span>
      <span class="lbar"><i style="width:${(it.total / max) * 100}%;background:${it.cat.color}"></i></span><span class="pc">${pct(it.total / total)}</span>
    </button></li>`).join('')}</ul>`;
  }

  function budgetBlock(exp) {
    if (!(S.budget > 0)) return `<button type="button" class="budget-empty" data-go="settings">🎯 حدد ميزانية للشهر عشان تعرف وصلت لفين</button>`;
    const r = exp / S.budget;
    const cls = r >= 1 ? 'over' : r >= 0.8 ? 'warn' : '';
    const msg = r >= 1 ? `⚠️ عدّيت الميزانية بـ ${money(exp - S.budget)}` : `فاضل لك ${money(S.budget - exp)} (${pct(1 - r)})`;
    return `<div class="budget ${cls}"><div class="budget-row"><span>🎯 الميزانية</span><span>${money(exp)} من ${money(S.budget)}</span></div>
      <div class="bar"><i style="width:${Math.min(100, r * 100)}%"></i></div><small>${msg}</small></div>`;
  }

  function insights(inc, exp, expItems) {
    const out = [];
    if (expItems.length && exp > 0) {
      const t = expItems[0];
      out.push(`${esc(t.cat.icon)} أكتر حاجة صرفت عليها: <b>${esc(t.cat.name)}</b> — ${pct(t.total / exp)} من مصاريفك`);
    }
    if (inc > 0) {
      const r = (inc - exp) / inc;
      out.push(r >= 0 ? `🌱 وفّرت <b>${pct(r)}</b> من دخلك الشهر ده` : `⚠️ صرفت أكتر من دخلك بـ <b>${money(exp - inc)}</b>`);
    }
    const prev = sums(monthTx(shiftMonth(UI.month, -1))).exp;
    if (prev > 0 && exp > 0 && UI.month !== curYM()) {
      const d = (exp - prev) / prev;
      out.push(d <= 0 ? `📉 مصاريفك قلّت عن الشهر اللي قبله بـ <b>${pct(-d)}</b>` : `📈 مصاريفك زادت عن الشهر اللي قبله بـ <b>${pct(d)}</b>`);
    } else if (prev > 0 && exp > 0) {
      out.push(`🗓️ الشهر اللي فات صرفت <b>${money(prev)}</b> في الشهر كله`);
    }
    const days = daysElapsed(UI.month);
    if (exp > 0 && days > 0) out.push(`📅 متوسط صرفك في اليوم: <b>${money(exp / days)}</b>`);
    return out;
  }

  function trend() {
    const months = [];
    for (let i = 5; i >= 0; i--) months.push(shiftMonth(UI.month, -i));
    const data = months.map(m => ({ m, ...sums(monthTx(m)) }));
    const max = Math.max(1, ...data.flatMap(d => [d.inc, d.exp]));
    if (data.every(d => !d.inc && !d.exp)) return '';
    return `<section class="card"><div class="card-head"><h3>آخر 6 شهور</h3><small>دخل ومصاريف</small></div>
      <div class="trend">${data.map(d => `<button type="button" class="tcol ${d.m === UI.month ? 'cur' : ''}" data-month="${d.m}" title="${monthLabel(d.m)}">
        <div class="tbars"><i class="b-in" style="height:${(d.inc / max) * 100}%"></i><i class="b-out" style="height:${(d.exp / max) * 100}%"></i></div>
        <span>${monthName(d.m)}</span></button>`).join('')}</div>
      <div class="trend-key"><span class="k-in">دخل</span><span class="k-out">مصاريف</span></div></section>`;
  }

  /* ---------- views ---------- */
  function renderHome() {
    const list = monthTx(UI.month);
    const { inc, exp } = sums(list);
    const cash = cashNow();
    const { lent, borrowed } = debtTotals();
    const expItems = breakdown(list, 'expense');
    const incItems = breakdown(list, 'income');
    const mName = monthName(UI.month);
    let h = '';

    if (!LOCK && !S.pinAsked) {
      h += `<section class="card pin-hint"><span>🔒</span><div><b>حط رقم سري للتطبيق</b><small>عشان محدش يفتحه غيرك</small></div>
        <button type="button" class="btn primary" id="pin-set">حط رقم</button>
        <button type="button" class="later" id="pin-later" aria-label="مش دلوقتي">✕</button></section>`;
    }

    if (!S.onboarded && !S.transactions.length && !S.debts.length) {
      h += `<section class="card welcome"><h3>أهلاً يا ${APP} 👋</h3>
        <p>ابدأ بإنك تكتب الفلوس اللي معاك دلوقتي (كاش + بنك + محفظة). بعد كده سجّل أي فلوس تدخلك أو تصرفها، وهنا هتشوف كل حاجة.</p>
        <div class="welcome-row"><input id="opening-in" inputmode="decimal" placeholder="مثلاً 5000" autocomplete="off"><button type="button" class="btn primary" id="opening-save">يلا نبدأ</button></div>
        <button type="button" class="link" id="opening-skip">أبدأ من صفر</button></section>`;
    }

    const net = r2(cash + lent - borrowed);
    h += `<section class="hero">
      <div class="hero-label">الفلوس اللي معاك دلوقتي</div>
      <div class="hero-amt">${money(cash)}</div>
      ${lent || borrowed ? `<div class="hero-net">لو كل الديون اتسددت: ${money(net)}</div>` : ''}
      <div class="hero-chips">
        <button type="button" data-go="debts" data-dir="lent"><span>ليا برا 🤲</span>${money(lent)}</button>
        <button type="button" data-go="debts" data-dir="borrowed"><span>عليا 🧾</span>${money(borrowed)}</button>
      </div>
      <div class="hero-actions">
        <button type="button" class="btn-in" data-add="income">+ دخل</button>
        <button type="button" class="btn-out" data-add="expense">− مصروف</button>
      </div></section>`;

    const diff = r2(inc - exp);
    h += `<section class="card"><div class="card-head"><h3>شهر ${mName}</h3><small>${opsCount(list.length)}</small></div>
      <div class="stats">
        <div class="stat in"><span>دخلك</span><b>${money(inc)}</b></div>
        <div class="stat out"><span>صرفت</span><b>${money(exp)}</b></div>
        <div class="stat net ${diff < 0 ? 'neg' : ''}"><span>${diff < 0 ? 'زيادة عن دخلك' : 'فاضل / وفّرت'}</span><b>${money(Math.abs(diff))}</b></div>
      </div>${budgetBlock(exp)}</section>`;

    const tips = insights(inc, exp, expItems);
    if (tips.length) h += `<section class="card"><div class="card-head"><h3>ملخص سريع</h3></div><ul class="insights">${tips.map(t => `<li>${t}</li>`).join('')}</ul></section>`;

    h += `<section class="card"><div class="card-head"><h3>فلوسك راحت فين؟</h3><small>${mName}</small></div>
      ${expItems.length
        ? `<div class="donut-wrap">${donut(expItems, exp)}<div class="donut-center"><small>المصاريف</small><b>${money(exp)}</b></div></div>${legend(expItems, exp)}`
        : empty('لسه ماسجلتش مصاريف الشهر ده', '🧾')}</section>`;

    h += `<section class="card"><div class="card-head"><h3>دخلك جه منين؟</h3><small>${mName}</small></div>
      ${incItems.length ? legend(incItems, inc) : empty('لسه ماسجلتش دخل الشهر ده', '💰')}</section>`;

    h += trend();

    const latest = [...S.transactions].sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at).slice(0, 5);
    h += `<section class="card"><div class="card-head"><h3>آخر العمليات</h3>${latest.length ? '<button type="button" class="link" data-go="tx">شوف الكل</button>' : ''}</div>
      ${latest.length ? latest.map(t => txRow(t, true)).join('') : empty('اضغط على + تحت وسجّل أول عملية', '✍️')}</section>`;

    $('#view-home').innerHTML = h;
  }

  function renderTx() {
    let list = monthTx(UI.month);
    const all = sums(list);
    if (UI.txType !== 'all') list = list.filter(t => t.type === UI.txType);
    if (UI.txCat) list = list.filter(t => catById(t.catId, t.type).id === UI.txCat);
    const q = UI.q.trim().toLowerCase();
    if (q) list = list.filter(t => t.note.toLowerCase().includes(q) || catById(t.catId, t.type).name.toLowerCase().includes(q) || String(t.amount).includes(q));
    list.sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at);

    $$('#tx-filter button').forEach(b => b.classList.toggle('on', b.dataset.v === UI.txType));
    const fc = UI.txCat ? S.categories.find(c => c.id === UI.txCat) : null;
    $('#tx-catfilter').innerHTML = fc ? `<button type="button" class="filter-chip" id="clear-cat">${esc(fc.icon)} ${esc(fc.name)} <span aria-hidden="true">✕</span></button>` : '';

    const filtered = sums(list);
    const isFiltered = UI.txType !== 'all' || UI.txCat || q;
    $('#tx-summary').innerHTML = `<div class="sum-row">
      <div class="stat in"><span>${isFiltered ? 'دخل (النتايج)' : `دخل ${monthName(UI.month)}`}</span><b>${money(isFiltered ? filtered.inc : all.inc)}</b></div>
      <div class="stat out"><span>${isFiltered ? 'مصاريف (النتايج)' : `مصاريف ${monthName(UI.month)}`}</span><b>${money(isFiltered ? filtered.exp : all.exp)}</b></div></div>`;

    if (!list.length) {
      $('#tx-list').innerHTML = `<div class="card">${empty(isFiltered ? 'مفيش نتايج' : `مفيش عمليات في ${monthLabel(UI.month)}`, '🔍')}</div>`;
      return;
    }
    const groups = new Map();
    for (const t of list) { if (!groups.has(t.date)) groups.set(t.date, []); groups.get(t.date).push(t); }
    $('#tx-list').innerHTML = [...groups].map(([date, items]) => {
      const s = sums(items);
      const tot = [s.exp ? `<span class="out-c">صرفت ${money(s.exp)}</span>` : '', s.inc ? `دخل ${money(s.inc)}` : ''].filter(Boolean).join(' · ');
      return `<div class="day"><div class="day-head"><b>${dayLabel(date)}</b><span>${tot}</span></div><div class="card">${items.map(t => txRow(t)).join('')}</div></div>`;
    }).join('');
  }

  function waLink(d) {
    const msg = `أهلاً ${d.person} 👋\nبفكّرك بس بالـ ${moneyText(remainingOf(d))} اللي ليا عندك${d.note ? ` (${d.note})` : ''}.\nشكراً ❤️`;
    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  }
  function debtCard(d) {
    const paid = paidOf(d), rem = remainingOf(d), done = rem <= 0;
    const late = !done && d.due && d.due < today();
    const meta = [fmtDay(d.date)];
    if (d.due && !done) meta.push(late ? `⏰ متأخر — كان ميعاده ${fmtDay(d.due)}` : `ميعاده ${fmtDay(d.due)}`);
    const isLent = d.dir === 'lent';
    return `<article class="debt ${d.dir} ${done ? 'done' : ''}">
      <div class="debt-top">
        <span class="avatar">${esc([...d.person.trim()][0] || '؟')}</span>
        <div class="debt-who"><b>${esc(d.person)}</b><small class="${late ? 'late' : ''}">${meta.join(' · ')}</small>${d.note ? `<small>${esc(d.note)}</small>` : ''}</div>
        <div class="debt-amt">${done ? `<span class="paid-tag">اتسدد ✓</span><small>${money(d.amount)}</small>` : `${money(rem)}${paid > 0 ? `<small>فاضل من ${money(d.amount)}</small>` : ''}`}</div>
      </div>
      ${paid > 0 && !done ? `<div class="bar"><i style="width:${(paid / d.amount) * 100}%"></i></div>` : ''}
      <div class="debt-actions">
        ${done ? '' : `<button type="button" class="main-act" data-pay="${d.id}">${isLent ? 'رجّعلي جزء' : 'سدّدت جزء'}</button>
        <button type="button" data-settle="${d.id}">${isLent ? 'رجّعهم كلهم ✓' : 'سدّدتهم كلهم ✓'}</button>`}
        ${!done && isLent ? `<a class="wa" href="${waLink(d)}" target="_blank" rel="noopener">فكّره واتساب</a>` : ''}
        <button type="button" class="more" data-edit-debt="${d.id}" aria-label="تعديل">✎</button>
      </div>
      ${d.payments.length ? `<details class="pays"><summary>الدفعات (${d.payments.length}) — ${isLent ? 'رجع' : 'سدّدت'} ${money(paid)}</summary><ul>
        ${d.payments.slice().sort((a, b) => b.date.localeCompare(a.date)).map(p => `<li><span>${fmtDay(p.date)}${p.note ? ' · ' + esc(p.note) : ''}</span>${money(p.amount)}<button type="button" data-delpay="${d.id}|${p.id}" aria-label="مسح الدفعة">×</button></li>`).join('')}
      </ul></details>` : ''}
    </article>`;
  }

  function renderDebts() {
    const { lent, borrowed } = debtTotals();
    const ppl = dir => new Set(S.debts.filter(d => d.dir === dir && remainingOf(d) > 0).map(d => d.person.trim())).size;
    $('#debt-sum').innerHTML = `
      <button type="button" class="dsum lent ${UI.debtDir === 'lent' ? 'on' : ''}" data-dir="lent"><span>ليا عند الناس</span><b>${money(lent)}</b><small>${peopleCount(ppl('lent'))}</small></button>
      <button type="button" class="dsum borrowed ${UI.debtDir === 'borrowed' ? 'on' : ''}" data-dir="borrowed"><span>عليا للناس</span><b>${money(borrowed)}</b><small>${peopleCount(ppl('borrowed'))}</small></button>`;
    const all = S.debts.filter(d => d.dir === UI.debtDir);
    const open = all.filter(d => remainingOf(d) > 0).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || b.date.localeCompare(a.date));
    const closed = all.filter(d => remainingOf(d) <= 0).sort((a, b) => b.date.localeCompare(a.date));
    let h = open.length ? open.map(debtCard).join('') : `<div class="card">${empty(UI.debtDir === 'lent' ? 'مفيش حد عليه فلوس ليك 👌' : 'مش عليك فلوس لحد 👌', UI.debtDir === 'lent' ? '🤲' : '🧾')}</div>`;
    if (closed.length) {
      h += `<button type="button" class="closed-toggle" id="toggle-closed">${UI.showClosed ? 'خبّي' : 'اعرض'} اللي اتسددت (${closed.length})</button>`;
      if (UI.showClosed) h += closed.map(debtCard).join('');
    }
    $('#debt-list').innerHTML = h;
    $('#debt-add').textContent = UI.debtDir === 'lent' ? '+ حد استلف منك أو عليه فلوس ليك' : '+ استلفت من حد أو عليك فلوس';
  }

  function renderSettings() {
    const cats = S.categories.filter(c => c.type === UI.setCatType);
    const editing = UI.editCat ? S.categories.find(c => c.id === UI.editCat) : null;
    const used = id => S.transactions.filter(t => t.catId === id).length;
    const after = LOCK ? (LOCK.after ?? 60) : 60;
    const lockCard = LOCK
      ? `<section class="card set"><h3>🔒 الرقم السري</h3>
          <p class="muted">القفل شغال ✓ التطبيق مش هيفتح غير بالرقم السري.</p>
          <div class="set-row" style="border-top:0"><span>يقفل تاني لو سبته</span>
            <div class="seg" id="set-after" style="width:200px">${[[0, 'فوراً'], [60, 'دقيقة'], [300, '5 دقايق']].map(([v, l]) => `<button type="button" data-v="${v}" class="${after === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
          <div class="data-btns">
            <button type="button" class="btn" id="pin-change">🔑 غيّر الرقم</button>
            <button type="button" class="btn danger-ghost" id="pin-off">🔓 شيل القفل</button>
          </div>
          <button type="button" class="btn primary block" id="pin-lock-now" style="margin-top:8px">🔒 اقفل دلوقتي</button></section>`
      : `<section class="card set"><h3>🔒 الرقم السري</h3>
          <p class="muted">حط رقم سري من ${PIN_LEN} أرقام، والتطبيق مش هيفتح غير بيه.</p>
          <button type="button" class="btn primary block" id="pin-set" style="margin-top:10px">حط رقم سري</button></section>`;
    $('#view-settings').innerHTML = `
      ${lockCard}
      <section class="card set"><h3>عام</h3>
        <div class="set-row"><span>العملة</span>
          <div class="quick" id="cur-quick">${['ج.م', '€', '$'].map(c => `<button type="button" data-cur="${c}" class="${S.currency === c ? 'on' : ''}">${c}</button>`).join('')}
          <input id="set-cur" value="${esc(S.currency)}" maxlength="6" style="width:64px" aria-label="عملة تانية"></div></div>
        <div class="set-row"><span>المظهر</span>
          <div class="seg" id="set-theme" style="width:190px">${[['auto', 'تلقائي'], ['light', 'فاتح'], ['dark', 'غامق']].map(([v, l]) => `<button type="button" data-v="${v}" class="${S.theme === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
        <label class="set-row"><span>ميزانية الشهر<small>أقصى حاجة عايز تصرفها في الشهر</small></span>
          <input id="set-budget" inputmode="decimal" value="${S.budget || ''}" placeholder="من غير"></label>
        <label class="set-row"><span>الرصيد اللي بدأت بيه<small>الفلوس اللي كانت معاك أول ما بدأت</small></span>
          <input id="set-opening" inputmode="decimal" value="${S.opening || ''}" placeholder="0"></label>
      </section>

      <section class="card set"><h3>التصنيفات</h3>
        <div class="seg" id="set-cat-type">
          <button type="button" data-v="expense" class="${UI.setCatType === 'expense' ? 'on' : ''}">المصاريف</button>
          <button type="button" data-v="income" class="${UI.setCatType === 'income' ? 'on' : ''}">الدخل</button></div>
        <div class="cat-chips">${cats.map(c => `<span class="cat-chip ${UI.editCat === c.id ? 'on' : ''}">
            <button type="button" data-editcat="${c.id}" title="تعديل">${esc(c.icon)} ${esc(c.name)}${used(c.id) ? ` <small class="muted">(${used(c.id)})</small>` : ''}</button>
            ${c.fixed ? '<span class="fixed-ic" title="ثابت">🔒</span>' : `<button type="button" class="del" data-delcat="${c.id}" aria-label="مسح ${esc(c.name)}">×</button>`}
          </span>`).join('')}</div>
        <div class="add-cat">
          <input class="emo" id="cat-icon" value="${esc(editing ? editing.icon : UI.newIcon)}" maxlength="8" aria-label="الأيقونة">
          <input id="cat-name" maxlength="30" placeholder="${editing ? 'اسم التصنيف' : 'تصنيف جديد، مثلاً: قهوة'}" value="${editing ? esc(editing.name) : ''}">
          <button type="button" class="btn primary" id="cat-save">${editing ? 'حفظ' : 'إضافة'}</button>
        </div>
        <div class="emoji-row">${EMOJIS.map(e => `<button type="button" data-emo="${e}">${e}</button>`).join('')}</div>
        ${editing ? '<button type="button" class="link" id="cat-cancel" style="margin-top:8px">إلغاء التعديل</button>' : '<p class="hint" style="margin-top:8px">اضغط على أي تصنيف عشان تعدّل اسمه أو أيقونته.</p>'}
      </section>

      <section class="card set"><h3>بياناتك</h3>
        <p class="muted">بياناتك محفوظة على الجهاز ده بس، ومش بتتبعت لأي حد. خد نسخة احتياطية كل فترة، وتقدر ترجّعها على أي موبايل.</p>
        <div class="data-btns">
          <button type="button" class="btn" id="exp-json">⬇️ نسخة احتياطية</button>
          <button type="button" class="btn" id="imp-json">⬆️ استرجاع نسخة</button>
          <button type="button" class="btn" id="exp-csv">📊 تصدير Excel</button>
          <button type="button" class="btn danger-ghost" id="wipe">🗑️ مسح كل حاجة</button>
        </div>
      </section>

      <section class="card set" id="install-card"><h3>📲 نزّله على الموبايل</h3>
        <p class="muted" id="install-text">أندرويد (Chrome): من القائمة ⋮ اختار «تثبيت التطبيق» أو «إضافة للشاشة الرئيسية».<br>آيفون (Safari): زرار المشاركة ⬆️ ← «إضافة إلى الشاشة الرئيسية».</p>
        <button type="button" class="btn primary block" id="install-btn" hidden style="margin-top:10px">ثبّت التطبيق</button>
      </section>
      <p class="about">${APP} · v1.1 · شغال من غير نت</p>`;
    $('#install-btn').hidden = !deferredInstall;
  }

  function updateHeader() {
    $('#top-title').textContent = TITLES[UI.view];
    const showMonth = UI.view === 'home' || UI.view === 'tx';
    $('#month-nav').hidden = !showMonth;
    $('#m-label').textContent = monthLabel(UI.month);
    $('#m-next').disabled = false;
  }

  function render() {
    updateHeader();
    if (UI.view === 'home') renderHome();
    else if (UI.view === 'tx') renderTx();
    else if (UI.view === 'debts') renderDebts();
    else renderSettings();
  }

  function go(view) {
    if (!VIEWS.includes(view)) view = 'home';
    const changed = UI.view !== view;
    UI.view = view;
    $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
    $$('.tabbar [data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === view));
    render();
    if (changed) window.scrollTo(0, 0);
  }
  function nav(view) {
    if (('#' + view) === location.hash || (view === 'home' && !location.hash)) go(view);
    else location.hash = view;
  }

  /* ---------- toast / dialogs ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }
  function invalid(sel, msg) {
    const el = $(sel);
    el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
    toast(msg);
    return false;
  }
  function openDlg(sel) {
    $$('[data-cur]').forEach(e => { e.textContent = S.currency; });
    const d = $(sel);
    if (!d.open) d.showModal();
  }
  const closeDlg = sel => { const d = $(sel); if (d.open) d.close(); };
  function ask(msg, okLabel = 'أيوه، امسح', danger = true) {
    return new Promise(res => {
      const d = $('#dlg-confirm');
      $('#cf-msg').textContent = msg;
      const ok = $('#cf-ok');
      ok.textContent = okLabel;
      ok.className = `btn grow ${danger ? 'danger' : 'primary'}`;
      d.returnValue = '';
      d.addEventListener('close', () => res(d.returnValue === 'ok'), { once: true });
      d.showModal();
    });
  }

  /* ---------- transaction sheet ---------- */
  let editTx = null, txType = 'expense', txCat = null;
  function defaultDate() { return UI.month === curYM() ? today() : `${UI.month}-01`; }
  function paintTxForm() {
    $$('#tx-type button').forEach(b => b.classList.toggle('on', b.dataset.v === txType));
    $('#tx-amount-wrap').classList.toggle('income', txType === 'income');
    if (!editTx) $('#tx-title').textContent = txType === 'income' ? 'دخل جديد' : 'مصروف جديد';
    $('.field-label', $('#form-tx')).textContent = txType === 'income' ? 'جه منين؟' : 'على إيه؟';
    $('#tx-cats').innerHTML = S.categories.filter(c => c.type === txType).map(c =>
      `<button type="button" class="cat ${c.id === txCat ? 'on' : ''}" data-c="${c.id}" style="--c:${c.color}"><span>${esc(c.icon)}</span><small>${esc(c.name)}</small></button>`).join('');
  }
  function openTx(id, type = 'expense') {
    const t = id ? S.transactions.find(x => x.id === id) : null;
    editTx = t;
    txType = t ? t.type : type;
    txCat = t ? catById(t.catId, t.type).id : null;
    $('#tx-title').textContent = 'تعديل العملية';
    $('#tx-amount').value = t ? t.amount : '';
    $('#tx-date').value = t ? t.date : defaultDate();
    $('#tx-note').value = t ? t.note : '';
    $('#tx-del').hidden = !t;
    paintTxForm();
    openDlg('#dlg-tx');
    if (!t) setTimeout(() => $('#tx-amount').focus(), 80);
  }

  /* ---------- debt sheet ---------- */
  let editDebt = null, debtDir = 'lent';
  function paintDebtForm() {
    $$('#debt-dir button').forEach(b => b.classList.toggle('on', b.dataset.v === debtDir));
    const w = $('#debt-amount-wrap');
    w.classList.toggle('lent', debtDir === 'lent');
    w.classList.toggle('borrowed', debtDir === 'borrowed');
    if (!editDebt) $('#debt-title').textContent = debtDir === 'lent' ? 'فلوس ليك عند حد' : 'فلوس عليك لحد';
    $('#debt-person-label').textContent = debtDir === 'lent' ? 'مين اللي عليه الفلوس؟' : 'ليه عندك فلوس مين؟';
    $('#debt-affects-label').textContent = debtDir === 'lent' ? 'الفلوس دي خرجت من جيبي (سلفة)' : 'الفلوس دي دخلت جيبي (استلفتها)';
    $('#debt-affects-hint').textContent = debtDir === 'lent'
      ? 'هتتخصم من رصيدك دلوقتي وترجع لما يسدد. شيل العلامة لو دي فلوس شغل ليك لسه ماتدفعتش.'
      : 'هتتزوّد على رصيدك دلوقتي وتتخصم لما تسدد. شيل العلامة لو دي حاجة اشتريتها بالآجل.';
    const names = [...new Set(S.debts.map(d => d.person.trim()))];
    $('#people').innerHTML = names.map(n => `<option value="${esc(n)}">`).join('');
  }
  function openDebt(id, dir) {
    const d = id ? S.debts.find(x => x.id === id) : null;
    editDebt = d;
    debtDir = d ? d.dir : (dir || UI.debtDir);
    $('#debt-title').textContent = 'تعديل';
    $('#debt-person').value = d ? d.person : '';
    $('#debt-amount').value = d ? d.amount : '';
    $('#debt-date').value = d ? d.date : today();
    $('#debt-due').value = d ? d.due : '';
    $('#debt-note').value = d ? d.note : '';
    $('#debt-affects').checked = d ? d.affects : true;
    $('#debt-del').hidden = !d;
    paintDebtForm();
    openDlg('#dlg-debt');
    if (!d) setTimeout(() => $('#debt-person').focus(), 80);
  }

  /* ---------- payment sheet ---------- */
  let payDebt = null;
  function openPay(id) {
    const d = S.debts.find(x => x.id === id);
    if (!d) return;
    payDebt = d;
    const rem = remainingOf(d);
    $('#pay-title').textContent = d.dir === 'lent' ? `${d.person} رجّعلك كام؟` : `سدّدت كام لـ ${d.person}؟`;
    $('#pay-left').innerHTML = `الباقي: ${money(rem)}`;
    $('#pay-amount').value = '';
    $('#pay-amount').placeholder = String(rem);
    $('#pay-date').value = today();
    $('#pay-note').value = '';
    openDlg('#dlg-pay');
    setTimeout(() => $('#pay-amount').focus(), 80);
  }

  /* ---------- theme ---------- */
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  function applyTheme() {
    const root = document.documentElement;
    if (S.theme === 'auto') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', S.theme);
    const dark = S.theme === 'dark' || (S.theme === 'auto' && mq.matches);
    $('meta[name="theme-color"]').setAttribute('content', dark ? '#0b1412' : '#f3f6f4');
  }
  mq.addEventListener?.('change', applyTheme);

  /* ---------- export / import ---------- */
  function download(name, content, type) {
    const blob = new Blob([content], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function exportCSV() {
    const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [['التاريخ', 'النوع', 'التصنيف', 'المبلغ', 'ملاحظة']];
    [...S.transactions].sort((a, b) => a.date.localeCompare(b.date)).forEach(t => {
      rows.push([t.date, t.type === 'income' ? 'دخل' : 'مصروف', catById(t.catId, t.type).name, t.type === 'income' ? t.amount : -t.amount, t.note]);
    });
    if (S.debts.length) {
      rows.push([]);
      rows.push(['الديون']);
      rows.push(['التاريخ', 'النوع', 'الشخص', 'المبلغ', 'اتسدد', 'الباقي', 'ميعاد السداد', 'ملاحظة']);
      S.debts.forEach(d => rows.push([d.date, d.dir === 'lent' ? 'ليا' : 'عليا', d.person, d.amount, paidOf(d), remainingOf(d), d.due, d.note]));
    }
    download(`abu-hanan-${today()}.csv`, '﻿' + rows.map(r => r.map(q).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
    toast('اتصدّر ✓ افتحه بـ Excel أو Google Sheets');
  }

  /* ---------- القفل بالرقم السري ---------- */
  function loadLock() {
    try {
      const l = JSON.parse(localStorage.getItem(LOCK_KEY) || 'null');
      if (l && l.hash && l.salt) return l;
    } catch (e) { /* ignore */ }
    return null;
  }
  function saveLock() {
    try {
      if (LOCK) localStorage.setItem(LOCK_KEY, JSON.stringify(LOCK));
      else localStorage.removeItem(LOCK_KEY);
    } catch (e) { /* ignore */ }
  }
  let LOCK = loadLock();

  async function hashPin(pin, salt, alg) {
    const data = new TextEncoder().encode(`${salt}:${pin}`);
    if (alg === 'sha256' && window.crypto?.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', data);
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 2166136261;
    for (const b of data) { h ^= b; h = Math.imul(h, 16777619); }
    return 'f' + (h >>> 0).toString(16);
  }
  const randomSalt = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');

  const pinPad = { buf: '', onDone: null, busy: false };
  const lockOpen = () => !$('#lock').hidden;
  function paintDots() { $$('#lock-dots i').forEach((d, i) => d.classList.toggle('on', i < pinPad.buf.length)); }
  function padMsg(m) { $('#lock-msg').textContent = m || ''; }
  function showPad({ title, sub, cancelable = false, forgot = false, onDone }) {
    pinPad.buf = ''; pinPad.onDone = onDone; pinPad.busy = false;
    $('#lock-title').textContent = title;
    $('#lock-sub').textContent = sub;
    padMsg('');
    $('#lock-cancel').hidden = !cancelable;
    $('#kp-forgot').disabled = !forgot;
    paintDots();
    $$('dialog[open]').forEach(d => d.close());
    $('#lock').hidden = false;
    document.body.classList.add('locked');
  }
  function hidePad() {
    $('#lock').hidden = true;
    document.body.classList.remove('locked');
    pinPad.onDone = null; pinPad.buf = '';
  }
  function padFail(msg) {
    pinPad.buf = '';
    paintDots();
    padMsg(msg);
    const d = $('#lock-dots');
    d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake');
    if (navigator.vibrate) navigator.vibrate(120);
  }
  async function padKey(k) {
    if (pinPad.busy || !pinPad.onDone) return;
    if (k === 'back') { pinPad.buf = pinPad.buf.slice(0, -1); paintDots(); return; }
    if (k === 'forgot') return forgotPin();
    if (!/^\d$/.test(k) || pinPad.buf.length >= PIN_LEN) return;
    pinPad.buf += k;
    paintDots();
    padMsg('');
    if (pinPad.buf.length === PIN_LEN) {
      pinPad.busy = true;
      const pin = pinPad.buf;
      await new Promise(r => setTimeout(r, 140));
      try { await pinPad.onDone(pin); } finally { pinPad.busy = false; }
    }
  }
  const lockWait = () => { const ms = (LOCK?.until || 0) - Date.now(); return ms > 0 ? Math.ceil(ms / 1000) : 0; };
  async function checkPin(pin) {
    const wait = lockWait();
    if (wait) { padFail(`استنى ${wait} ثانية وجرّب تاني`); return false; }
    if (await hashPin(pin, LOCK.salt, LOCK.alg) === LOCK.hash) {
      LOCK.fails = 0; LOCK.until = 0; saveLock();
      return true;
    }
    LOCK.fails = (LOCK.fails || 0) + 1;
    const left = 5 - (LOCK.fails % 5);
    if (left === 5) {
      LOCK.until = Date.now() + 30000;
      saveLock();
      padFail('غلط 5 مرات ورا بعض — استنى 30 ثانية');
    } else {
      saveLock();
      padFail(`الرقم غلط — فاضل ${plural(left, 'محاولة واحدة', 'محاولتين', 'محاولات', 'محاولة')}`);
    }
    return false;
  }
  function lockNow() {
    if (!LOCK) return;
    showPad({
      title: `أهلاً يا ${APP} 👋`, sub: 'اكتب الرقم السري', forgot: true,
      onDone: async pin => { if (await checkPin(pin)) hidePad(); },
    });
    const wait = lockWait();
    if (wait) padMsg(`استنى ${wait} ثانية وجرّب تاني`);
  }
  function setupPin() {
    showPad({
      title: 'رقم سري جديد', sub: `اختار رقم سري من ${PIN_LEN} أرقام`, cancelable: true,
      onDone: async first => {
        showPad({
          title: 'رقم سري جديد', sub: 'اكتبه تاني عشان نتأكد', cancelable: true,
          onDone: async second => {
            if (second !== first) { setupPin(); padFail('الرقمين مش زي بعض، جرّب تاني'); return; }
            const salt = randomSalt();
            const alg = window.crypto?.subtle ? 'sha256' : 'fnv';
            LOCK = { v: 1, hash: await hashPin(first, salt, alg), salt, alg, len: PIN_LEN, fails: 0, until: 0, after: LOCK?.after ?? 60 };
            S.pinAsked = true;
            saveLock(); save();
            hidePad(); render();
            toast('القفل اتفعّل 🔒 متنساش الرقم');
          },
        });
      },
    });
  }
  function verifyPin(sub, then) {
    showPad({
      title: 'الرقم السري', sub, cancelable: true,
      onDone: async pin => { if (await checkPin(pin)) then(); },
    });
  }
  async function forgotPin() {
    const ok = await ask('لو نسيت الرقم السري، الحل الوحيد إنك تمسح كل البيانات وتبدأ من جديد (وترجّع نسخة احتياطية لو معاك). تمسح؟', 'امسح وابدأ من جديد');
    if (!ok) return;
    S = makeDefaults(); save();
    LOCK = null; saveLock();
    applyTheme();
    UI.month = curYM();
    hidePad();
    nav('home');
    toast('اتمسح كل حاجة والقفل اتشال');
  }
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (!LOCK) return;
    if (document.hidden) {
      hiddenAt = Date.now();
      if ((LOCK.after ?? 60) === 0 && !lockOpen()) lockNow();
    } else if (hiddenAt && !lockOpen() && Date.now() - hiddenAt >= (LOCK.after ?? 60) * 1000) {
      lockNow();
    }
  });

  /* ---------- events ---------- */
  document.addEventListener('click', async e => {
    const t = e.target.closest('button, a');
    if (!t) return;
    const ds = t.dataset;

    if (ds.k) return padKey(ds.k);
    if (ds.view) return nav(ds.view);
    if (t.id === 'fab') return UI.view === 'debts' ? openDebt(null, UI.debtDir) : openTx(null, 'expense');
    if (ds.add) return openTx(null, ds.add);
    if (ds.go) { if (ds.dir) UI.debtDir = ds.dir; return nav(ds.go); }
    if (ds.tx) return openTx(ds.tx);
    if (ds.cat && t.closest('.legend')) { UI.txCat = ds.cat; UI.txType = 'all'; return nav('tx'); }
    if (ds.month) { UI.month = ds.month; return render(); }
    if ('close' in ds) return t.closest('dialog').close();

    switch (t.id) {
      case 'm-prev': UI.month = shiftMonth(UI.month, -1); return render();
      case 'm-next': UI.month = shiftMonth(UI.month, 1); return render();
      case 'm-label': UI.month = curYM(); return render();
      case 'clear-cat': UI.txCat = null; return renderTx();
      case 'opening-save': {
        const v = parseAmount($('#opening-in').value);
        if (!(v >= 0)) return invalid('#opening-in', 'اكتب رقم صحيح');
        S.opening = v; S.onboarded = true; save(); render(); return toast('تمام ✓ يلا سجّل أول عملية');
      }
      case 'opening-skip': S.onboarded = true; save(); return render();
      case 'debt-add': return openDebt(null, UI.debtDir);
      case 'toggle-closed': UI.showClosed = !UI.showClosed; return renderDebts();
      case 'tx-del': {
        if (!editTx || !(await ask('تمسح العملية دي؟'))) return;
        S.transactions = S.transactions.filter(x => x.id !== editTx.id);
        save(); closeDlg('#dlg-tx'); render(); return toast('اتمسحت');
      }
      case 'debt-del': {
        if (!editDebt || !(await ask(`تمسح الدين ده بكل دفعاته؟`))) return;
        S.debts = S.debts.filter(x => x.id !== editDebt.id);
        save(); closeDlg('#dlg-debt'); render(); return toast('اتمسح');
      }
      case 'exp-json':
        download(`abu-hanan-backup-${today()}.json`, JSON.stringify(S, null, 1), 'application/json');
        return toast('النسخة اتحفظت ✓ ابعتها لنفسك على الواتساب أو الإيميل');
      case 'imp-json': return $('#imp-file').click();
      case 'exp-csv': return exportCSV();
      case 'wipe': {
        if (!(await ask('هتمسح كل العمليات والديون والإعدادات. متأكد؟ (خد نسخة احتياطية الأول)'))) return;
        S = makeDefaults(); save(); applyTheme(); UI.month = curYM(); render(); return toast('اتمسح كل حاجة');
      }
      case 'pin-set': return setupPin();
      case 'pin-later': S.pinAsked = true; save(); return render();
      case 'pin-change': return verifyPin('اكتب الرقم الحالي', setupPin);
      case 'pin-off': return verifyPin('اكتب الرقم الحالي عشان تشيل القفل', () => {
        LOCK = null; saveLock(); hidePad(); render(); toast('القفل اتشال 🔓');
      });
      case 'pin-lock-now': return lockNow();
      case 'lock-cancel': hidePad(); return render();
      case 'cat-save': return saveCategory();
      case 'cat-cancel': UI.editCat = null; return renderSettings();
      case 'install-btn':
        if (deferredInstall) { deferredInstall.prompt(); deferredInstall = null; t.hidden = true; }
        return;
    }

    if (t.closest('#tx-type')) { txType = ds.v; if (!editTx || editTx.type !== txType) txCat = null; else txCat = catById(editTx.catId, txType).id; return paintTxForm(); }
    if (ds.c && t.closest('#tx-cats')) { txCat = ds.c; $$('#tx-cats .cat').forEach(b => b.classList.toggle('on', b.dataset.c === txCat)); return; }
    if (t.closest('#debt-dir')) { debtDir = ds.v; return paintDebtForm(); }
    if (t.closest('#tx-filter')) { UI.txType = ds.v; return renderTx(); }
    if (ds.dir && t.closest('#debt-sum')) { UI.debtDir = ds.dir; return renderDebts(); }

    if (ds.pay) return openPay(ds.pay);
    if (ds.settle) {
      const d = S.debts.find(x => x.id === ds.settle);
      if (!d) return;
      const rem = remainingOf(d);
      const msg = d.dir === 'lent' ? `${d.person} رجّعلك الـ ${moneyText(rem)} كلهم؟` : `سدّدت الـ ${moneyText(rem)} كلهم لـ ${d.person}؟`;
      if (!(await ask(msg, 'أيوه ✓', false))) return;
      d.payments.push({ id: uid(), amount: rem, date: today(), note: '' });
      save(); render(); return toast('خلصت 🎉');
    }
    if (ds.editDebt) return openDebt(ds.editDebt);
    if (ds.delpay) {
      const [did, pid] = ds.delpay.split('|');
      const d = S.debts.find(x => x.id === did);
      if (!d || !(await ask('تمسح الدفعة دي؟'))) return;
      d.payments = d.payments.filter(p => p.id !== pid);
      save(); return render();
    }

    if (ds.cur) { S.currency = ds.cur; save(); return renderSettings(); }
    if (t.closest('#set-theme')) { S.theme = ds.v; save(); applyTheme(); return renderSettings(); }
    if (t.closest('#set-after') && LOCK) { LOCK.after = +ds.v; saveLock(); return renderSettings(); }
    if (t.closest('#set-cat-type')) { UI.setCatType = ds.v; UI.editCat = null; return renderSettings(); }
    if (ds.emo) { const inp = $('#cat-icon'); inp.value = ds.emo; UI.newIcon = ds.emo; return; }
    if (ds.editcat) { UI.editCat = UI.editCat === ds.editcat ? null : ds.editcat; renderSettings(); if (UI.editCat) $('#cat-name').focus(); return; }
    if (ds.delcat) {
      const c = S.categories.find(x => x.id === ds.delcat);
      if (!c || c.fixed) return;
      const n = S.transactions.filter(x => x.catId === c.id).length;
      const other = S.categories.find(x => x.type === c.type && x.fixed);
      if (!(await ask(n ? `تمسح «${c.name}»؟ الـ ${opsCount(n)} اللي فيه هيتنقلوا لـ «${other.name}».` : `تمسح «${c.name}»؟`))) return;
      S.transactions.forEach(x => { if (x.catId === c.id) x.catId = other.id; });
      S.categories = S.categories.filter(x => x.id !== c.id);
      if (UI.editCat === c.id) UI.editCat = null;
      save(); return renderSettings();
    }
  });

  function saveCategory() {
    const name = $('#cat-name').value.trim().slice(0, 30);
    const icon = ($('#cat-icon').value.trim() || '🏷️').slice(0, 8);
    if (!name) return invalid('#cat-name', 'اكتب اسم التصنيف');
    const editing = UI.editCat ? S.categories.find(c => c.id === UI.editCat) : null;
    const dup = S.categories.find(c => c.type === UI.setCatType && c.name === name && c !== editing);
    if (dup) return invalid('#cat-name', 'التصنيف ده موجود');
    if (editing) {
      editing.name = name; editing.icon = icon;
      UI.editCat = null;
      toast('اتعدّل ✓');
    } else {
      const usedColors = new Set(S.categories.filter(c => c.type === UI.setCatType).map(c => c.color));
      const color = [...EXP_COLORS, ...EXTRA_COLORS].find(c => !usedColors.has(c)) || EXTRA_COLORS[S.categories.length % EXTRA_COLORS.length];
      const list = S.categories;
      const fixedIdx = list.findIndex(c => c.type === UI.setCatType && c.fixed);
      const cat = { id: uid(), type: UI.setCatType, name, icon, color, fixed: false };
      if (fixedIdx >= 0) list.splice(fixedIdx, 0, cat); else list.push(cat);
      UI.newIcon = '🏷️';
      toast('اتضاف ✓');
    }
    save(); renderSettings();
  }

  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'set-cur') { S.currency = (t.value.trim() || 'ج.م').slice(0, 6); save(); renderSettings(); }
    else if (t.id === 'set-budget') { const v = parseAmount(t.value); S.budget = v > 0 ? v : 0; save(); toast(S.budget ? 'الميزانية اتحفظت ✓' : 'الميزانية اتشالت'); }
    else if (t.id === 'set-opening') { const v = t.value.trim() ? parseAmount(t.value) : 0; if (isNaN(v)) return invalid('#set-opening', 'اكتب رقم صحيح'); S.opening = v; S.onboarded = true; save(); toast('اتحفظ ✓'); }
    else if (t.id === 'imp-file') importFile(t);
  });

  async function importFile(input) {
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!data || !Array.isArray(data.transactions)) throw new Error('bad');
      const n = data.transactions.length, m = Array.isArray(data.debts) ? data.debts.length : 0;
      if (!(await ask(`النسخة فيها ${opsCount(n)} و${m} دين. هتحل مكان بياناتك الحالية. تكمل؟`, 'أيوه، استرجع', false))) return;
      S = normalize(data);
      S.onboarded = true;
      save(); applyTheme(); render();
      toast('اترجعت ✓');
    } catch (err) {
      toast('الملف ده مش نسخة احتياطية من التطبيق');
    }
  }

  let qTimer;
  $('#tx-q').addEventListener('input', e => {
    clearTimeout(qTimer);
    qTimer = setTimeout(() => { UI.q = e.target.value; renderTx(); }, 120);
  });

  document.addEventListener('keydown', e => {
    if (lockOpen()) {
      const k = e.key.replace(/[٠-٩]/, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
      if (/^[0-9]$/.test(k)) { e.preventDefault(); padKey(k); }
      else if (e.key === 'Backspace') { e.preventDefault(); padKey('back'); }
      else if (e.key === 'Escape' && !$('#lock-cancel').hidden) { hidePad(); render(); }
      return;
    }
    if (e.key === 'Enter' && e.target.id === 'opening-in') { e.preventDefault(); $('#opening-save').click(); }
    if (e.key === 'Enter' && (e.target.id === 'cat-name' || e.target.id === 'cat-icon')) { e.preventDefault(); saveCategory(); }
  });

  $('#form-tx').addEventListener('submit', e => {
    e.preventDefault();
    const amount = parseAmount($('#tx-amount').value);
    if (!(amount > 0)) return invalid('#tx-amount-wrap', 'اكتب المبلغ');
    if (!txCat) return invalid('#tx-cats', txType === 'income' ? 'اختار الدخل جه منين' : 'اختار صرفت على إيه');
    const date = $('#tx-date').value || today();
    const note = $('#tx-note').value.trim().slice(0, 120);
    const wasEdit = !!editTx;
    if (editTx) Object.assign(editTx, { type: txType, amount, catId: txCat, date, note });
    else S.transactions.push({ id: uid(), type: txType, amount, catId: txCat, date, note, at: Date.now() });
    S.onboarded = true;
    save();
    closeDlg('#dlg-tx');
    if (date.slice(0, 7) !== UI.month) UI.month = date.slice(0, 7);
    render();
    toast(wasEdit ? 'اتعدّلت ✓' : (txType === 'income' ? 'الدخل اتسجل ✓' : 'المصروف اتسجل ✓'));
  });

  $('#form-debt').addEventListener('submit', e => {
    e.preventDefault();
    const person = $('#debt-person').value.trim().slice(0, 40);
    const amount = parseAmount($('#debt-amount').value);
    if (!person) return invalid('#debt-person', 'اكتب اسم الشخص');
    if (!(amount > 0)) return invalid('#debt-amount-wrap', 'اكتب المبلغ');
    const fields = {
      dir: debtDir, person, amount,
      date: $('#debt-date').value || today(),
      due: $('#debt-due').value || '',
      note: $('#debt-note').value.trim().slice(0, 120),
      affects: $('#debt-affects').checked,
    };
    const wasEdit = !!editDebt;
    if (editDebt) Object.assign(editDebt, fields);
    else S.debts.push({ id: uid(), ...fields, payments: [], at: Date.now() });
    S.onboarded = true;
    UI.debtDir = debtDir;
    save();
    closeDlg('#dlg-debt');
    if (UI.view !== 'debts') nav('debts'); else render();
    toast(wasEdit ? 'اتعدّل ✓' : 'اتسجل ✓');
  });

  $('#form-pay').addEventListener('submit', e => {
    e.preventDefault();
    if (!payDebt) return;
    let amount = parseAmount($('#pay-amount').value || $('#pay-amount').placeholder);
    if (!(amount > 0)) return invalid('#pay-amount', 'اكتب المبلغ');
    const rem = remainingOf(payDebt);
    if (amount > rem) amount = rem;
    payDebt.payments.push({ id: uid(), amount, date: $('#pay-date').value || today(), note: $('#pay-note').value.trim().slice(0, 80) });
    save();
    closeDlg('#dlg-pay');
    render();
    toast(remainingOf(payDebt) <= 0 ? 'خلصت 🎉 الحساب اتقفل' : `اتسجل ✓ فاضل ${moneyText(remainingOf(payDebt))}`);
  });

  $$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

  window.addEventListener('hashchange', () => go(location.hash.slice(1)));
  window.addEventListener('storage', e => { if (e.key === KEY) { S = load(); applyTheme(); render(); } });

  /* ---------- PWA ---------- */
  let deferredInstall = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstall = e;
    const b = $('#install-btn');
    if (b) b.hidden = false;
  });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    // لما تنزل نسخة جديدة من التطبيق، الصفحة بتتحدّث لوحدها مرة واحدة
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloaded) return;
      reloaded = true;
      location.reload();
    });
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then(reg => reg.update()).catch(() => {});
    });
  }

  /* ---------- start ---------- */
  applyTheme();
  go(location.hash.slice(1) || 'home');
  if (LOCK) lockNow();
})();
