/* أبو حنان — كل البيانات بتتحفظ على الجهاز (localStorage) ومش بتتبعت لأي سيرفر */
'use strict';
(() => {
  const APP = 'أبو حنان';
  const KEY = 'flousy.v1';          // مفتاح البيانات (ثابت عشان البيانات القديمة ماتضيعش)
  const LOCK_KEY = 'abuhanan.lock'; // الرقم السري (متشفّر) — منفصل عن النسخة الاحتياطية
  const PIN_LEN = 4;
  const VIEWS = ['home', 'tx', 'gold', 'stocks', 'debts', 'ai', 'rewards', 'settings'];
  const WEALTH = ['gold', 'stocks', 'debts'];
  const TITLES = { home: APP, tx: 'السجل', gold: 'ثروتي', stocks: 'ثروتي', debts: 'ثروتي', ai: 'المستشار ✨', rewards: 'مكافآتي 🏆', settings: 'الإعدادات' };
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
    if (S.hide) return `<span class="money hidden-amt"><span class="num">*****</span> <span class="cur">${esc(S.currency)}</span></span>`;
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
      accounts: [{ id: 'cash', name: 'كاش في جيبي', icon: '💵', adj: 0 }, { id: 'bank', name: 'الفيزا / البنك', icon: '💳', adj: 0 }],
      transfers: [],
      lastAcc: { expense: 'cash', income: 'cash' },
      gold: { items: [], prices: { k24: 0, k21: 0, k18: 0, at: 0, source: '', url: '' } },
      stocks: { holdings: [], cash: 0, at: 0, broker: '', notes: [], moves: [] },
      rewards: { init: false, xp: 0, spent: 0, txCount: 0, streak: 0, best: 0, keys: {}, flags: {}, log: [], goals: [] },
    };
  }

  function normalize(d) {
    const out = makeDefaults();
    if (!d || typeof d !== 'object') return out;
    for (const k of ['currency', 'theme', 'budget', 'opening', 'onboarded', 'pinAsked', 'hide']) if (k in d) out[k] = d[k];
    out.hide = !!out.hide;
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
      .map(t => ({ id: String(t.id), type: t.type, amount: r2(t.amount), catId: String(t.catId), date: t.date, note: String(t.note || '').slice(0, 120), tag: String(t.tag || '').trim().slice(0, 30), acc: String(t.acc || 'cash'), at: +t.at || 0 }));
    out.debts = (Array.isArray(d.debts) ? d.debts : [])
      .filter(x => x && x.id && (x.dir === 'lent' || x.dir === 'borrowed') && +x.amount > 0)
      .map(x => ({
        id: String(x.id), dir: x.dir, person: String(x.person || 'من غير اسم').slice(0, 40), amount: r2(x.amount),
        date: okDate(x.date) ? x.date : today(), due: okDate(x.due) ? x.due : '', note: String(x.note || '').slice(0, 120),
        affects: x.affects !== false, acc: String(x.acc || 'cash'), at: +x.at || 0, purpose: String(x.purpose || '').slice(0, 120),
        payments: (Array.isArray(x.payments) ? x.payments : []).filter(p => p && +p.amount > 0)
          .map(p => ({ id: String(p.id || uid()), amount: r2(p.amount), date: okDate(p.date) ? p.date : today(), note: String(p.note || '').slice(0, 80) })),
      }));
    if (Array.isArray(d.accounts) && d.accounts.length) {
      out.accounts = d.accounts.filter(a => a && a.id && a.name).map(a => ({ id: String(a.id), name: String(a.name).slice(0, 24), icon: String(a.icon || '👛').slice(0, 8), adj: r2(a.adj) }));
      if (!out.accounts.length) out.accounts = makeDefaults().accounts;
    }
    const accIds = new Set(out.accounts.map(a => a.id));
    const fixAcc = id => accIds.has(id) ? id : out.accounts[0].id;
    out.transactions.forEach(t => { t.acc = fixAcc(t.acc); });
    out.debts.forEach(x => { x.acc = fixAcc(x.acc); });
    const okEnd = v => typeof v === 'string' && (v.startsWith('inv:') || accIds.has(v));
    out.transfers = (Array.isArray(d.transfers) ? d.transfers : []).filter(t => t && t.id && +t.amount > 0 && okEnd(t.from) && okEnd(t.to) && okDate(t.date))
      .map(t => ({ id: String(t.id), from: t.from, to: t.to, amount: r2(t.amount), date: t.date, note: String(t.note || '').slice(0, 80), at: +t.at || 0 }));
    const la = d.lastAcc && typeof d.lastAcc === 'object' ? d.lastAcc : {};
    out.lastAcc = { expense: fixAcc(la.expense), income: fixAcc(la.income) };
    const rw = d.rewards && typeof d.rewards === 'object' ? d.rewards : {};
    out.rewards = {
      init: !!rw.init, ver: +rw.ver || 1, xp: Math.max(0, Math.round(+rw.xp || 0)), spent: Math.max(0, Math.round(+rw.spent || 0)), txCount: Math.max(0, +rw.txCount || 0),
      streak: +rw.streak || 0, best: +rw.best || 0,
      keys: rw.keys && typeof rw.keys === 'object' ? rw.keys : {}, flags: rw.flags && typeof rw.flags === 'object' ? rw.flags : {},
      log: (Array.isArray(rw.log) ? rw.log : []).filter(e => e && e.label).slice(0, 60),
      goals: (Array.isArray(rw.goals) ? rw.goals : []).filter(g => g && g.id && g.name && +g.cost > 0).map(g => ({ id: String(g.id), name: String(g.name).slice(0, 40), cost: Math.round(+g.cost), done: !!g.done, at: +g.at || 0, doneAt: +g.doneAt || 0 })),
    };
    const g = d.gold && typeof d.gold === 'object' ? d.gold : {};
    const gp = g.prices && typeof g.prices === 'object' ? g.prices : {};
    out.gold = {
      items: (Array.isArray(g.items) ? g.items : []).filter(x => x && x.id && +x.grams > 0).map(x => ({
        id: String(x.id), name: String(x.name || 'دهب').slice(0, 40), karat: [24, 22, 21, 18].includes(+x.karat) ? +x.karat : 21,
        grams: Math.round(+x.grams * 1000) / 1000, cost: Math.max(0, r2(x.cost)), fromCash: !!x.fromCash,
        date: okDate(x.date) ? x.date : today(), note: String(x.note || '').slice(0, 80),
      })),
      prices: { k24: Math.max(0, r2(gp.k24)), k21: Math.max(0, r2(gp.k21)), k18: Math.max(0, r2(gp.k18)), at: +gp.at || 0, source: String(gp.source || '').slice(0, 60), url: String(gp.url || '').slice(0, 500) },
    };
    const st = d.stocks && typeof d.stocks === 'object' ? d.stocks : {};
    const pos = v => Math.max(0, r2(v));
    out.stocks = {
      holdings: (Array.isArray(st.holdings) ? st.holdings : []).filter(x => x && x.id && x.name).map(x => ({
        id: String(x.id), kind: ['stock', 'fund', 'cash', 'other'].includes(x.kind) ? x.kind : 'other', name: String(x.name).slice(0, 40), symbol: String(x.symbol || '').slice(0, 12),
        qty: pos(x.qty), avg: pos(x.avg), price: pos(x.price), value: pos(x.value), cost: pos(x.cost), changePct: isFinite(+x.changePct) ? r2(x.changePct) : 0,
        rate: Math.min(100, pos(x.rate)), at: +x.at || +st.at || 0,
        hist: (Array.isArray(x.hist) ? x.hist : []).filter(v => v && +v.value > 0 && +v.at > 0).map(v => ({ at: +v.at, value: r2(v.value) })).slice(-30),
      })),
      cash: pos(st.cash), at: +st.at || 0, broker: String(st.broker || '').slice(0, 30),
      notes: (Array.isArray(st.notes) ? st.notes : []).map(String).slice(0, 8),
      moves: (Array.isArray(st.moves) ? st.moves : []).filter(m => m && isFinite(+m.amount) && +m.amount !== 0)
        .map(m => ({ id: String(m.id || uid()), amount: r2(m.amount), date: okDate(m.date) ? m.date : today(), note: String(m.note || '').slice(0, 60), tf: m.tf ? String(m.tf) : '' })),
    };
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
    try { if (S.rewards?.init) rewardsTick(); } catch (e) { /* ignore */ }
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { toast('مش قادر أحفظ على الجهاز! خد نسخة احتياطية من الإعدادات'); }
  }

  let S = load();
  const EYE = '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF = '<svg viewBox="0 0 24 24"><path d="M9.9 5.2A9.8 9.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-2.6 3.5M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M3 3l18 18"/></svg>';
  const applyHide = () => document.body.classList.toggle('masked', !!S.hide);
  const UI = { view: 'home', month: curYM(), txType: 'all', txCat: null, txTag: null, wealthTab: 'gold', period: (() => { try { return localStorage.getItem('abuhanan.period') === 'all' ? 'all' : 'month'; } catch (e) { return 'month'; } })(), q: '', debtDir: 'lent', showClosed: false, setCatType: 'expense', editCat: null, newIcon: '🏷️' };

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
    const m = new Map(), tg = new Map();
    for (const t of list) if (t.type === type) {
      const c = catById(t.catId, type);
      m.set(c.id, (m.get(c.id) || 0) + t.amount);
      if (t.tag) {
        if (!tg.has(c.id)) tg.set(c.id, new Map());
        const mm = tg.get(c.id);
        mm.set(t.tag, (mm.get(t.tag) || 0) + t.amount);
      }
    }
    return [...m].map(([id, total]) => ({
      cat: catById(id, type), total: r2(total),
      tags: [...(tg.get(id) || [])].map(([tag, v]) => [tag, r2(v)]).sort((a, b) => b[1] - a[1]),
    })).sort((a, b) => b.total - a.total);
  }
  const amtText = v => S.hide ? '***' : nf.format(r2(v));
  const paidOf = d => r2(d.payments.reduce((a, p) => a + p.amount, 0));
  const remainingOf = d => Math.max(0, r2(d.amount - paidOf(d)));
  function debtTotals() {
    let lent = 0, borrowed = 0;
    for (const d of S.debts) { const r = remainingOf(d); if (d.dir === 'lent') lent += r; else borrowed += r; }
    return { lent: r2(lent), borrowed: r2(borrowed) };
  }
  /* الفلوس اللي معاك = رصيد البداية + الدخل − المصاريف ± حركة الديون */
  /* الفلوس اللي معاك = مجموع كل الحسابات (كاش + فيزا + ...) */
  function cashNow() { return r2(S.accounts.reduce((sum, a) => sum + accBal(a.id), 0)); }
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
  /* حركة الديون اللي دخّلت أو طلّعت فلوس — بتظهر في السجل جنب العمليات */
  function debtEvents(ym) {
    const ev = [];
    for (const d of S.debts) {
      const lent = d.dir === 'lent';
      if (d.affects) ev.push({ debt: d.id, date: d.date, at: d.at || 0, amount: lent ? -d.amount : d.amount, title: lent ? `سلّفت ${d.person}` : `استلفت من ${d.person}`, sub: d.purpose || d.note });
      d.payments.forEach((p, i) => ev.push({ debt: d.id, date: p.date, at: (d.at || 0) + i + 1, amount: lent ? p.amount : -p.amount, title: lent ? `${d.person} رجّعلي` : `سدّدت لـ ${d.person}`, sub: p.note || (lent ? '' : d.purpose ? `عن: ${d.purpose}` : '') }));
    }
    return ym ? ev.filter(e => e.date.startsWith(ym)) : ev;
  }
  function evRow(e, showDate = false) {
    const sub = [showDate ? dayLabel(e.date) : '', esc(e.sub)].filter(Boolean).join(' · ');
    return `<button type="button" class="tx" data-edit-debt="${e.debt}"><span class="ic debt-ic">🤝</span>
      <span class="tx-main"><b>${esc(e.title)} <span class="tagc debt-tag">دين</span></b>${sub ? `<small>${sub}</small>` : ''}</span>
      <span class="tx-amt ${e.amount > 0 ? 'in' : 'out'}">${money(e.amount, true)}</span></button>`;
  }
  const anyRow = (x, showDate) => x.trf ? trfRow(x, showDate) : x.debt ? evRow(x, showDate) : txRow(x, showDate);
  function txRow(t, showDate = false) {
    const c = catById(t.catId, t.type);
    const ac = accById(t.acc);
    const sub = [showDate ? dayLabel(t.date) : '', S.accounts.length > 1 ? `${esc(ac.icon)} ${esc(ac.name)}` : '', esc(t.note)].filter(Boolean).join(' · ');
    return `<button type="button" class="tx" data-tx="${t.id}">${iconBox(c)}
      <span class="tx-main"><b>${esc(c.name)}${t.tag ? ` <span class="tagc">${esc(t.tag)}</span>` : ''}</b>${sub ? `<small>${sub}</small>` : ''}</span>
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
      ${it.tags?.length ? `<span class="tg">${it.tags.slice(0, 4).map(([g, v]) => `${esc(g)} <b>${amtText(v)}</b>`).join(' · ')}${it.tags.length > 4 ? ` · +${it.tags.length - 4}` : ''}</span>` : ''}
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

  /* الفترة: الشهر المختار أو من أول ما بدأت */
  const isAll = () => UI.period === 'all';
  const periodTx = () => isAll() ? S.transactions : monthTx(UI.month);
  const periodName = () => isAll() ? 'من أول ما بدأت' : monthName(UI.month);
  function firstMonth() {
    let m = curYM();
    for (const t of S.transactions) if (t.date.slice(0, 7) < m) m = t.date.slice(0, 7);
    return m;
  }
  function allMonths() {
    const out = [];
    for (let m = firstMonth(), cur = curYM(); m <= cur; m = shiftMonth(m, 1)) out.push(m);
    return out;
  }
  function periodSeg() {
    return `<div class="seg period-seg">${[['month', '📅 شهر بشهر'], ['all', '♾️ من أول ما بدأت']].map(([v, l]) => `<button type="button" data-period="${v}" class="${UI.period === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  }
  function allInsights(inc, exp, expItems) {
    const out = [];
    const months = allMonths().filter(m => monthTx(m).length);
    const n = Math.max(1, months.length);
    const first = S.transactions.reduce((a, t) => (!a || t.date < a ? t.date : a), '');
    if (first) out.push(`🗓️ بتسجّل من <b>${fmtDay(first)}</b> — ${n === 1 ? 'شهر واحد' : n === 2 ? 'شهرين' : `${n} ${n <= 10 ? 'شهور' : 'شهر'}`} فيهم بيانات`);
    if (inc > 0) {
      const r = (inc - exp) / inc;
      out.push(r >= 0 ? `🌱 من ساعة ما بدأت وفّرت <b>${money(inc - exp)}</b> = ${pct(r)} من دخلك` : `⚠️ من ساعة ما بدأت صرفت أكتر من دخلك بـ <b>${money(exp - inc)}</b>`);
    }
    if (months.length > 1) out.push(`📊 في المتوسط كل شهر: دخل <b>${money(inc / n)}</b> ومصاريف <b>${money(exp / n)}</b>`);
    if (expItems.length && exp > 0) out.push(`${esc(expItems[0].cat.icon)} أكتر حاجة صرفت عليها من الأول: <b>${esc(expItems[0].cat.name)}</b> — ${money(expItems[0].total)} (${pct(expItems[0].total / exp)})`);
    if (months.length > 1) {
      const data = months.map(m => ({ m, ...sums(monthTx(m)) }));
      const top = data.slice().sort((a, b) => b.exp - a.exp)[0];
      const best = data.filter(d => d.inc > 0).sort((a, b) => (b.inc - b.exp) / b.inc - (a.inc - a.exp) / a.inc)[0];
      if (top && top.exp > 0) out.push(`📈 أكتر شهر صرفت فيه: <b>${monthLabel(top.m)}</b> — ${money(top.exp)}`);
      if (best) out.push(`🏆 أحسن شهر وفّرت فيه: <b>${monthLabel(best.m)}</b> — ${pct(Math.max(0, (best.inc - best.exp) / best.inc))}`);
    }
    return out;
  }
  function monthsTable() {
    const data = allMonths().map(m => ({ m, ...sums(monthTx(m)) })).filter(d => d.inc || d.exp).reverse();
    if (!data.length) return '';
    return `<section class="card"><div class="card-head"><h3>📋 كل شهر لوحده</h3><small>دوس على أي شهر تفتحه</small></div>
      <div class="mtable"><div class="mrow head"><span>الشهر</span><span>دخل</span><span>مصاريف</span><span>الفرق</span></div>
      ${data.map(d => `<button type="button" class="mrow" data-month="${d.m}"><span>${monthLabel(d.m)}</span><span class="up">${money(d.inc)}</span><span class="down">${money(d.exp)}</span><span class="${d.inc - d.exp >= 0 ? 'up' : 'down'}">${money(d.inc - d.exp, true)}</span></button>`).join('')}</div></section>`;
  }

  function insights(inc, exp, expItems) {
    if (isAll()) return allInsights(inc, exp, expItems);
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
    let months = [];
    if (isAll()) months = allMonths().slice(-24);
    else for (let i = 5; i >= 0; i--) months.push(shiftMonth(UI.month, -i));
    const data = months.map(m => ({ m, ...sums(monthTx(m)) }));
    const max = Math.max(1, ...data.flatMap(d => [d.inc, d.exp]));
    if (data.every(d => !d.inc && !d.exp)) return '';
    return `<section class="card"><div class="card-head"><h3>${isAll() ? 'كل الشهور' : 'آخر 6 شهور'}</h3><small>دخل ومصاريف</small></div>
      <div class="trend ${months.length > 6 ? 'wide' : ''}" style="--n:${months.length}">${data.map(d => `<button type="button" class="tcol ${!isAll() && d.m === UI.month ? 'cur' : ''}" data-month="${d.m}" title="${monthLabel(d.m)}">
        <div class="tbars"><i class="b-in" style="height:${(d.inc / max) * 100}%"></i><i class="b-out" style="height:${(d.exp / max) * 100}%"></i></div>
        <span>${monthName(d.m)}${isAll() && d.m.slice(5) === '01' ? `<br>${d.m.slice(0, 4)}` : ''}</span></button>`).join('')}</div>
      <div class="trend-key"><span class="k-in">دخل</span><span class="k-out">مصاريف</span></div></section>`;
  }

  /* ---------- views ---------- */
  function renderHome() {
    const list = periodTx();
    const { inc, exp } = sums(list);
    const cash = cashNow();
    const { lent, borrowed } = debtTotals();
    const expItems = breakdown(list, 'expense');
    const incItems = breakdown(list, 'income');
    const mName = periodName();
    let h = periodSeg();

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

    const W = wealthTotals();
    const gt = goldTotals(), stt = stocksTotals();
    h += `<section class="hero">
      <div class="hero-top"><div class="hero-label">الفلوس اللي معاك دلوقتي</div><button type="button" class="eye" id="toggle-hide" aria-label="${S.hide ? 'إظهار المبالغ' : 'إخفاء المبالغ'}">${S.hide ? EYE_OFF : EYE}</button></div>
      <div class="hero-amt">${money(cash)}</div>
      ${W.total !== cash ? `<button type="button" class="hero-net" data-view="wealth">💎 إجمالي ثروتك: ${money(W.total)} ‹</button>` : ''}
      <div class="hero-chips">
        <button type="button" data-go="debts" data-dir="lent"><span>ليا برا 🤲</span>${money(lent)}</button>
        <button type="button" data-go="debts" data-dir="borrowed"><span>عليا 🧾</span>${money(borrowed)}</button>
        <button type="button" data-view="gold"><span>الدهب 🟡</span>${S.gold.items.length ? money(gt.value) : '<em>ضيف دهبك</em>'}</button>
        <button type="button" data-view="stocks"><span>الأسهم 📈</span>${S.stocks.holdings.length || S.stocks.cash ? money(stt.value) : '<em>ضيف محفظتك</em>'}</button>
      </div>
      <div class="hero-actions">
        <button type="button" class="btn-in" data-add="income">+ دخل</button>
        <button type="button" class="btn-out" data-add="expense">− مصروف</button>
        <button type="button" class="btn-trf" data-trfopen="1">🔁 تحويل</button>
        <button type="button" class="btn-ai" id="open-smart">✨ سجّل بالكلام — والذكاء الاصطناعي يصنّف</button>
      </div></section>`;

    const diff = r2(inc - exp);
    h += `<section class="card"><div class="card-head"><h3>${isAll() ? '📊 من أول ما بدأت' : `شهر ${mName}`}</h3><small>${opsCount(list.length)}</small></div>
      <div class="stats">
        <div class="stat in"><span>دخلك</span><b>${money(inc)}</b></div>
        <div class="stat out"><span>صرفت</span><b>${money(exp)}</b></div>
        <div class="stat net ${diff < 0 ? 'neg' : ''}"><span>${diff < 0 ? 'زيادة عن دخلك' : 'فاضل / وفّرت'}</span><b>${money(Math.abs(diff))}</b></div>
      </div>${isAll() ? '' : budgetBlock(exp)}</section>`;

    h += accountsCard();
    h += rewardsHomeCard();

    const tips = insights(inc, exp, expItems);
    if (tips.length) h += `<section class="card"><div class="card-head"><h3>ملخص سريع</h3></div><ul class="insights">${tips.map(t => `<li>${t}</li>`).join('')}</ul></section>`;

    h += aiHomeCard();

    h += `<section class="card"><div class="card-head"><h3>فلوسك راحت فين؟</h3><small>${mName}</small></div>
      ${expItems.length
        ? `<div class="donut-wrap">${donut(expItems, exp)}<div class="donut-center"><small>المصاريف</small><b>${money(exp)}</b></div></div>${legend(expItems, exp)}`
        : empty(isAll() ? 'لسه ماسجلتش مصاريف' : 'لسه ماسجلتش مصاريف الشهر ده', '🧾')}</section>`;

    h += `<section class="card"><div class="card-head"><h3>دخلك جه منين؟</h3><small>${mName}</small></div>
      ${incItems.length ? legend(incItems, inc) : empty(isAll() ? 'لسه ماسجلتش دخل' : 'لسه ماسجلتش دخل الشهر ده', '💰')}</section>`;

    h += trend();
    if (isAll()) h += monthsTable();

    const latest = [...S.transactions, ...debtEvents(), ...transferEvents()].sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at).slice(0, 6);
    h += `<section class="card"><div class="card-head"><h3>آخر العمليات</h3>${latest.length ? '<button type="button" class="link" data-go="tx">شوف الكل</button>' : ''}</div>
      ${latest.length ? latest.map(t => anyRow(t, true)).join('') : empty('اضغط على + تحت وسجّل أول عملية', '✍️')}</section>`;

    $('#view-home').innerHTML = h;
  }

  function renderTx() {
    $('#tx-period').innerHTML = periodSeg();
    let list = periodTx();
    const all = sums(list);
    if (UI.txType !== 'all') list = list.filter(t => t.type === UI.txType);
    if (UI.txCat) list = list.filter(t => catById(t.catId, t.type).id === UI.txCat);
    if (UI.txAcc) list = list.filter(t => t.acc === UI.txAcc);
    const catList_ = list;
    if (UI.txCat && UI.txTag) list = list.filter(t => (t.tag || '__none') === UI.txTag);
    const q = UI.q.trim().toLowerCase();
    if (q) list = list.filter(t => t.note.toLowerCase().includes(q) || t.tag.toLowerCase().includes(q) || catById(t.catId, t.type).name.toLowerCase().includes(q) || String(t.amount).includes(q));
    if (UI.txType === 'all' && !UI.txCat) {
      const ym_ = isAll() ? null : UI.month;
      const evs = [...debtEvents(ym_).filter(e => !UI.txAcc || (S.debts.find(d => d.id === e.debt) || {}).acc === UI.txAcc), ...transferEvents(ym_).filter(e => !UI.txAcc || e.from === UI.txAcc || e.to === UI.txAcc)]
        .filter(e => !q || e.title.toLowerCase().includes(q) || (e.sub || '').toLowerCase().includes(q));
      list = list.concat(evs);
    }
    list.sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at);

    $$('#tx-filter button').forEach(b => b.classList.toggle('on', b.dataset.v === UI.txType));
    const fc = UI.txCat ? S.categories.find(c => c.id === UI.txCat) : null;
    const accChip = UI.txAcc ? `<button type="button" class="filter-chip" id="clear-acc">${esc(accById(UI.txAcc).icon)} ${esc(accById(UI.txAcc).name)} — ${money(accBal(UI.txAcc))} <span aria-hidden="true">✕</span></button> ` : '';
    $('#tx-catfilter').innerHTML = accChip + (fc ? `<button type="button" class="filter-chip" id="clear-cat">${esc(fc.icon)} ${esc(fc.name)} <span aria-hidden="true">✕</span></button>`
      + (UI.txTag ? ` <button type="button" class="filter-chip" id="clear-tag">${UI.txTag === '__none' ? 'من غير تفصيل' : esc(UI.txTag)} <span aria-hidden="true">✕</span></button>` : '') : '');
    let tagCard = '';
    if (fc) {
      const m = new Map();
      for (const t of catList_) { const k = t.tag || '__none'; const v = m.get(k) || { total: 0, n: 0 }; v.total += t.amount; v.n++; m.set(k, v); }
      const rows = [...m].sort((a, b) => b[1].total - a[1].total);
      if (rows.length > 1 || (rows[0] && rows[0][0] !== '__none')) {
        const max = rows[0][1].total || 1;
        tagCard = `<section class="card tagcard"><div class="card-head"><h3>${esc(fc.icon)} تفصيل ${esc(fc.name)}</h3><small>${periodName()}</small></div>
          ${rows.map(([k, v]) => `<button type="button" class="tagrow ${UI.txTag === k ? 'on' : ''}" data-tag="${esc(k)}">
            <span class="nm">${k === '__none' ? '<i>من غير تفصيل</i>' : esc(k)}</span><span class="am">${money(v.total)}</span>
            <span class="lbar"><i style="width:${(v.total / max) * 100}%;background:${fc.color}"></i></span><span class="pc">${opsCount(v.n)}</span></button>`).join('')}</section>`;
      }
    }

    const filtered = sums(list.filter(t => !t.debt && !t.trf));
    const isFiltered = UI.txType !== 'all' || UI.txCat || UI.txAcc || q;
    $('#tx-summary').innerHTML = `<div class="sum-row">
      <div class="stat in"><span>${isFiltered ? 'دخل (النتايج)' : `دخل ${periodName()}`}</span><b>${money(isFiltered ? filtered.inc : all.inc)}</b></div>
      <div class="stat out"><span>${isFiltered ? 'مصاريف (النتايج)' : `مصاريف ${periodName()}`}</span><b>${money(isFiltered ? filtered.exp : all.exp)}</b></div></div>${tagCard}`;

    if (!list.length) {
      $('#tx-list').innerHTML = `<div class="card">${empty(isFiltered ? 'مفيش نتايج' : (isAll() ? 'مفيش عمليات لسه' : `مفيش عمليات في ${monthLabel(UI.month)}`), '🔍')}</div>`;
      return;
    }
    const groups = new Map();
    for (const t of list) { if (!groups.has(t.date)) groups.set(t.date, []); groups.get(t.date).push(t); }
    $('#tx-list').innerHTML = [...groups].map(([date, items]) => {
      const s = sums(items.filter(t => !t.debt && !t.trf));
      const tot = [s.exp ? `<span class="out-c">صرفت ${money(s.exp)}</span>` : '', s.inc ? `دخل ${money(s.inc)}` : ''].filter(Boolean).join(' · ');
      return `<div class="day"><div class="day-head"><b>${dayLabel(date)}</b><span>${tot}</span></div><div class="card">${items.map(t => anyRow(t)).join('')}</div></div>`;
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
      ${aiSettingsCard()}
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
      <button type="button" class="btn block" id="app-update" style="margin-top:14px">🔄 حدّث التطبيق لآخر نسخة</button>
      <p class="about">${APP} · v2.2 · شغال من غير نت</p>`;
    $('#install-btn').hidden = !deferredInstall;
  }

  function updateHeader() {
    $('#top-title').textContent = TITLES[UI.view];
    const showMonth = UI.view === 'home' || UI.view === 'tx';
    $('#month-nav').hidden = !showMonth || isAll();
    $('#m-label').textContent = monthLabel(UI.month);
    $('#m-next').disabled = false;
    $('#open-settings').classList.toggle('on', UI.view === 'settings');
  }

  function render() {
    updateHeader();
    if (UI.view === 'home') renderHome();
    else if (UI.view === 'tx') renderTx();
    else if (UI.view === 'gold') renderGold();
    else if (UI.view === 'stocks') renderStocks();
    else if (UI.view === 'debts') { wealthHead(); renderDebts(); }
    else if (UI.view === 'ai') renderAI();
    else if (UI.view === 'rewards') renderRewards();
    else renderSettings();
  }

  function go(view) {
    if (view === 'wealth') view = UI.wealthTab;
    if (!VIEWS.includes(view)) view = 'home';
    const changed = UI.view !== view;
    UI.view = view;
    const isW = WEALTH.includes(view);
    if (isW) UI.wealthTab = view;
    $('#wealth-head').hidden = !isW;
    $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
    $$('.tabbar [data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === view || (b.dataset.view === 'wealth' && isW)));
    render();
    document.body.classList.toggle('on-ai', view === 'ai');
    if (changed) window.scrollTo(0, view === 'ai' ? document.documentElement.scrollHeight : 0);
  }
  function nav(view) {
    if (view === 'wealth') view = UI.wealthTab;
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
  let editTx = null, txType = 'expense', txCat = null, txAcc = 'cash';
  function defaultDate() { return UI.month === curYM() ? today() : `${UI.month}-01`; }
  function paintTxForm() {
    $$('#tx-type button').forEach(b => b.classList.toggle('on', b.dataset.v === txType));
    $('#tx-amount-wrap').classList.toggle('income', txType === 'income');
    if (!editTx) $('#tx-title').textContent = txType === 'income' ? 'دخل جديد' : 'مصروف جديد';
    $('.field-label', $('#form-tx')).textContent = txType === 'income' ? 'جه منين؟' : 'على إيه؟';
    paintTagList();
    $('#tx-acc-label').textContent = txType === 'income' ? 'دخل فين؟' : 'الفلوس طلعت منين؟';
    $('#tx-accs').innerHTML = accChips(txAcc);
    $('#tx-cats').innerHTML = S.categories.filter(c => c.type === txType).map(c =>
      `<button type="button" class="cat ${c.id === txCat ? 'on' : ''}" data-c="${c.id}" style="--c:${c.color}"><span>${esc(c.icon)}</span><small>${esc(c.name)}</small></button>`).join('');
  }
  function paintTagList() {
    $('#tag-list').innerHTML = txCat ? tagsFor(txCat).map(g => `<option value="${esc(g)}">`).join('') : '';
  }
  function openTx(id, type = 'expense') {
    const t = id ? S.transactions.find(x => x.id === id) : null;
    editTx = t;
    txType = t ? t.type : type;
    txCat = t ? catById(t.catId, t.type).id : null;
    txAcc = t ? t.acc : (S.lastAcc[txType] || S.accounts[0].id);
    $('#tx-title').textContent = 'تعديل العملية';
    $('#tx-amount').value = t ? t.amount : '';
    $('#tx-date').value = t ? t.date : defaultDate();
    $('#tx-note').value = t ? t.note : '';
    $('#tx-tag').value = t ? t.tag : '';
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
  function paintDebtPurpose() {
    const b = debtDir === 'borrowed';
    $('#debt-purpose-label').textContent = b ? 'استلفتها عشان إيه؟ صرفتها فين؟' : 'سلّفته عشان إيه؟ (اختياري)';
    $('#debt-purpose').placeholder = b ? 'مثلاً: تصليح العربية 12000 وجهاز 5000' : 'مثلاً: مصاريف علاج';
    $('#debt-spend-wrap').hidden = !(b && $('#debt-affects').checked);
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
    $('#debt-purpose').value = d ? d.purpose : '';
    $('#debt-spend').checked = false;
    $('#debt-affects').checked = d ? d.affects : true;
    $('#debt-acc').innerHTML = accOptions(d ? d.acc : S.accounts[0].id, false);
    $('#debt-del').hidden = !d;
    paintDebtForm();
    paintDebtPurpose();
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
    const rows = [['التاريخ', 'النوع', 'التصنيف', 'التفصيل', 'الحساب', 'المبلغ', 'ملاحظة']];
    [...S.transactions].sort((a, b) => a.date.localeCompare(b.date)).forEach(t => {
      rows.push([t.date, t.type === 'income' ? 'دخل' : 'مصروف', catById(t.catId, t.type).name, t.tag, accById(t.acc).name, t.type === 'income' ? t.amount : -t.amount, t.note]);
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
    aiCtrl?.abort();
    AI = aiDefaults(); saveAI();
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

  /* ---------- المستشار المالي (Google Gemini) ---------- */
  const AI_KEY = 'abuhanan.ai';
  const GEMINI = 'https://generativelanguage.googleapis.com/v1beta';
  const FALLBACK_MODEL = 'gemini-3.8-flash';
  const QUICK = [
    { id: 'analyze', label: '📊 حلّل الشهر ده', prompt: 'حلّلي دخلي ومصاريفي الشهر ده: إيه الكويس، إيه اللي محتاج يتظبط، وادّيني 3 نصايح عملية بالأرقام.' },
    { id: 'save', label: '💡 أوفّر منين؟', prompt: 'بص على مصاريفي في آخر كام شهر وقولي أوفّر منين بالظبط، وكام في الشهر من كل بند.' },
    { id: 'budget', label: '🎯 ميزانية الشهر الجاي', prompt: 'اعملي ميزانية مقترحة للشهر الجاي لكل تصنيف (في جدول) بناءً على دخلي ومصاريفي، ومعاها مبلغ ثابت للتحويش.' },
    { id: 'debts', label: '🤝 رتّبلي الديون', prompt: 'رتّبلي الديون اللي ليا واللي عليا: أبدأ بإيه، وأتصرف إزاي مع كل واحد.' },
    { id: 'compare', label: '📈 قارن بالشهور اللي فاتت', prompt: 'قارن الشهر ده بالشهور اللي فاتت، وقولي إيه اللي اتغيّر ولازم آخد بالي منه.' },
    { id: 'wealth', label: '💎 حلّل ثروتي', prompt: 'حلّلي ثروتي كلها: الكاش والدهب والأسهم والديون. التوزيع ده كويس؟ وأعمل إيه عشان أحميها من الغلا وأنمّيها؟' },
    { id: 'plan', label: '🏦 خطة تحويش', prompt: 'عايز خطة تحويش واقعية: أحوّش كام في الشهر، وأحطهم فين في مصر من غير مخاطرة كبيرة، وإمتى أوصل لهدفي.' },
  ];
  const aiDefaults = () => ({ key: '', model: '', models: [], about: '', chat: [], last: null });
  function loadAI() {
    try {
      const a = JSON.parse(localStorage.getItem(AI_KEY) || 'null');
      if (a && typeof a === 'object') {
        const out = { ...aiDefaults(), ...a };
        out.chat = (Array.isArray(out.chat) ? out.chat : []).filter(m => m && m.text && !m.pending);
        return out;
      }
    } catch (e) { /* ignore */ }
    return aiDefaults();
  }
  function saveAI() {
    try {
      AI.chat = AI.chat.slice(-40);
      localStorage.setItem(AI_KEY, JSON.stringify({ ...AI, chat: AI.chat.filter(m => !m.pending) }));
    } catch (e) { /* ignore */ }
  }
  let AI = loadAI();
  let aiBusy = false, aiCtrl = null, aiRaf = 0, pendingAsk = null;

  /* ملخص الأرقام اللي بيتبعت للمستشار */
  const nn = x => nf.format(r2(x));
  const daysInMonth = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
  function catList(items, total) {
    return items.map(it => `${it.cat.name} ${nn(it.total)}${total ? ` (${pct(it.total / total)})` : ''}${it.tags?.length ? ` [${it.tags.slice(0, 6).map(([g, v]) => `${g} ${nn(v)}`).join('، ')}]` : ''}`).join('، ') || 'مفيش';
  }
  function financeContext() {
    const ym = curYM();
    const L = [];
    L.push(`النهارده: ${today()} — العملة: ${S.currency}`);
    L.push(`الفلوس اللي معاه دلوقتي (كل الحسابات): ${nn(cashNow())} — ${S.accounts.map(a => `${a.name}: ${nn(accBal(a.id))}`).join('، ')}`);
    if (S.transfers.length) L.push(`آخر التحويلات بين حساباته: ${S.transfers.slice(-8).map(t => `${t.date} ${endLabel(t.from)} ← ${endLabel(t.to)} ${nn(t.amount)}`).join('؛ ')}`);
    L.push(`ميزانية المصاريف الشهرية: ${S.budget ? nn(S.budget) : 'مش محددة'}`);
    L.push(`عدد العمليات المتسجلة كلها: ${S.transactions.length}`);
    const cur = monthTx(ym), s = sums(cur);
    L.push(`\n## الشهر الحالي: ${monthLabel(ym)} (عدّى ${daysElapsed(ym)} يوم من ${daysInMonth(ym)})`);
    L.push(`الدخل: ${nn(s.inc)} — المصاريف: ${nn(s.exp)} — الفرق: ${nn(s.inc - s.exp)}`);
    L.push(`الدخل حسب المصدر: ${catList(breakdown(cur, 'income'), s.inc)}`);
    L.push(`المصاريف حسب التصنيف: ${catList(breakdown(cur, 'expense'), s.exp)}`);
    const big = cur.filter(t => t.type === 'expense').sort((a, b) => b.amount - a.amount).slice(0, 12);
    if (big.length) L.push(`أكبر المصاريف: ${big.map(t => `${t.date.slice(5)} ${catById(t.catId, t.type).name} ${nn(t.amount)}${t.note ? ` «${t.note}»` : ''}`).join('؛ ')}`);
    const hist = [];
    for (let i = 1; i <= 6; i++) {
      const m = shiftMonth(ym, -i), mt = monthTx(m);
      if (!mt.length) continue;
      const ms = sums(mt);
      hist.push(`- ${monthLabel(m)}: دخل ${nn(ms.inc)} (${catList(breakdown(mt, 'income'))}) — مصاريف ${nn(ms.exp)} (${catList(breakdown(mt, 'expense'))})`);
    }
    L.push('\n## الشهور اللي فاتت');
    L.push(hist.length ? hist.join('\n') : 'مفيش بيانات للشهور اللي فاتت');
    L.push('\n## الديون');
    const open = S.debts.filter(d => remainingOf(d) > 0);
    if (!open.length) L.push('مفيش ديون مفتوحة');
    for (const d of open) {
      const late = d.due && d.due < today() ? ' (متأخر)' : '';
      L.push(`- ${d.dir === 'lent' ? 'ليه عند' : 'عليه لـ'} ${d.person}: باقي ${nn(remainingOf(d))} من ${nn(d.amount)} — من ${d.date}${d.due ? `، ميعاده ${d.due}${late}` : ''}${d.note ? ` — ${d.note}` : ''}${d.purpose ? ` — السبب: ${d.purpose}` : ''}`);
    }
    const { lent, borrowed } = debtTotals();
    L.push(`الإجمالي: ليه برا ${nn(lent)} — عليه ${nn(borrowed)}`);
    L.push(wealthContext());
    if (AI.about.trim()) L.push(`\n## صاحب التطبيق كاتب عن نفسه وأهدافه\n${AI.about.trim()}`);
    return L.join('\n');
  }
  function systemPrompt() {
    return `إنت «المستشار المالي» جوه تطبيق «${APP}» لتنظيم المصاريف. شغلتك تحلّل أرقام صاحب التطبيق وتديله نصايح عملية ينظّم بيها حياته المالية.

القواعد:
- اتكلم بالعامية المصرية، بأسلوب صاحب فاهم في الفلوس: قصير ومباشر ومن غير مقدمات أو كلام عام.
- اعتمد على الأرقام اللي تحت بس، وماتألّفش أرقام. لو معلومة ناقصة قول كده واقترح إزاي يسجّلها في التطبيق.
- لو التسجيل لسه قليل (أيام أو عمليات قليلة) قول إن التحليل مبدئي.
- كل نصيحة لازم تبقى محددة بأرقام، مثلاً: «قلّل الخروجات من 1,150 لـ 800 = توفير 350 ${S.currency} في الشهر».
- نظّم الرد بعناوين قصيرة (##) ونقاط، وحط الأرقام المهمة بين ** **. استخدم جدول بس لو بتعرض ميزانية أو مقارنة.
- خليك واقعي مع الحياة في مصر (الغلا، الجمعيات، الشهادات البنكية، الدهب...). لو اتكلمت عن استثمار وضّح إنها أفكار عامة مش نصيحة استثمار رسمية.
- الرد مايزيدش عن 250 كلمة إلا لو طلب تفاصيل أكتر.
- في الدهب والأسهم: حلّل التوزيع والمخاطرة والمكسب/الخسارة، ومتديش توصية شراء أو بيع لسهم معيّن كأنها أكيدة.
- لو السؤال مالوش علاقة بالفلوس، رد باختصار ورجّعه للموضوع.

# بيانات صاحب التطبيق المالية (محدّثة دلوقتي)
${financeContext()}`;
  }

  /* الاتصال بـ Gemini */
  class AIError extends Error { constructor(msg, status) { super(msg); this.status = status; } }
  const netError = () => new AIError('مفيش نت، أو مش قادر أوصل لـ Gemini دلوقتي.', 0);
  async function aiFail(res) {
    let j = {};
    try { j = await res.json(); } catch (e) { /* ignore */ }
    const raw = j.error?.message || '';
    const s = res.status;
    if (/api key|api_key/i.test(raw + JSON.stringify(j.error?.details || ''))) return new AIError('المفتاح غلط — اتأكد إنك نسخته كامل من Google AI Studio.', s);
    if (s === 401 || s === 403) return new AIError('المفتاح ده مش مسموح له يستخدم Gemini. اعمل مفتاح جديد من Google AI Studio.', s);
    if (s === 429) return new AIError('وصلت للحد المجاني لـ Gemini دلوقتي. استنى دقيقة وجرّب تاني.', s);
    if (s === 404) return new AIError('الموديل ده مش متاح. غيّره من الإعدادات.', s);
    if (s >= 500) return new AIError('سيرفر Gemini مشغول دلوقتي، جرّب كمان شوية.', s);
    if (/location/i.test(raw)) return new AIError('Gemini مش متاح من مكانك دلوقتي.', s);
    return new AIError(`حصلت مشكلة من Gemini (${s})${raw ? ': ' + raw : ''}`, s);
  }
  async function listModels(key) {
    let res;
    try { res = await fetch(`${GEMINI}/models?pageSize=1000`, { headers: { 'x-goog-api-key': key } }); }
    catch (e) { throw netError(); }
    if (!res.ok) throw await aiFail(res);
    const j = await res.json();
    return (j.models || [])
      .filter(m => (m.supportedGenerationMethods || []).includes('generateContent') && /^models\/gemini/.test(m.name)
        && !/(tts|live|image|audio|embed|omni|banana|genie|robotics|computer|aqa|learnlm|vision)/i.test(m.name))
      .map(m => ({ id: m.name.replace(/^models\//, ''), label: m.displayName || m.name.replace(/^models\//, '') }));
  }
  function bestModel(list) {
    const ids = list.map(m => m.id);
    if (ids.includes('gemini-flash-latest')) return 'gemini-flash-latest';
    const score = id => {
      const v = parseFloat((id.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
      return v * 10 + (/flash/.test(id) ? 100 : 0) - (/lite/.test(id) ? 30 : 0) - (/preview|exp/.test(id) ? 3 : 0);
    };
    return ids.sort((a, b) => score(b) - score(a))[0] || FALLBACK_MODEL;
  }
  async function geminiStream(contents, onText, signal) {
    const body = JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt() }] },
      contents,
      generationConfig: { temperature: 0.6 },
    });
    const call = async model => {
      try {
        return await fetch(`${GEMINI}/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': AI.key }, body, signal,
        });
      } catch (e) { if (e.name === 'AbortError') throw e; throw netError(); }
    };
    let model = AI.model || FALLBACK_MODEL;
    let res = await call(model);
    if (res.status === 404) {
      // الموديل اتشال من Google — نختار أحسن موديل متاح ونجرّب تاني
      try {
        const list = await listModels(AI.key);
        const next = bestModel(list);
        AI.models = list;
        if (next && next !== model) { model = AI.model = next; saveAI(); res = await call(model); }
      } catch (e) { if (e.name === 'AbortError') throw e; }
    }
    if (!res.ok) throw await aiFail(res);
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '', full = '', blocked = '';
    const handle = line => {
      line = line.trim();
      if (!line.startsWith('data:')) return;
      let obj;
      try { obj = JSON.parse(line.slice(5)); } catch (e) { return; }
      if (obj.error) throw new AIError(obj.error.message || 'حصلت مشكلة من Gemini', obj.error.code || 0);
      if (obj.promptFeedback?.blockReason) blocked = obj.promptFeedback.blockReason;
      for (const p of obj.candidates?.[0]?.content?.parts || []) {
        if (p.text && !p.thought) { full += p.text; onText(full); }
      }
    };
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) >= 0) { handle(buf.slice(0, i)); buf = buf.slice(i + 1); }
    }
    if (buf) handle(buf);
    if (!full && blocked) throw new AIError('Gemini رفض يرد على السؤال ده. جرّب تصيغه بطريقة تانية.', 0);
    return full;
  }

  /* تحويل رد المستشار (Markdown) لـ HTML آمن */
  function md(src) {
    const inline = s => s
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/__(.+?)__/g, '<b>$1</b>')
      .replace(/(^|[\s(])\*(?!\s)([^*]+?)\*(?=[\s).,:؛،!?]|$)/g, '$1<i>$2</i>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
    let html = '', list = null, table = null;
    const closeList = () => { if (list) { html += `</${list}>`; list = null; } };
    const closeTable = () => {
      if (!table) return;
      html += `<div class="tbl"><table>${table.map((r, i) => `<tr>${r.map(c => i === 0 ? `<th>${inline(c)}</th>` : `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
      table = null;
    };
    for (const raw of esc(src).split('\n')) {
      const l = raw.trim();
      if (/^\|.*\|$/.test(l)) {
        closeList();
        const cells = l.slice(1, -1).split('|').map(c => c.trim());
        if (!cells.every(c => /^:?-{2,}:?$/.test(c))) (table = table || []).push(cells);
        continue;
      }
      closeTable();
      if (!l) { closeList(); continue; }
      let m;
      if ((m = l.match(/^#{1,6}\s+(.+)$/))) { closeList(); html += `<h4>${inline(m[1])}</h4>`; }
      else if ((m = l.match(/^[-*•]\s+(.+)$/))) { if (list !== 'ul') { closeList(); html += '<ul>'; list = 'ul'; } html += `<li>${inline(m[1])}</li>`; }
      else if ((m = l.match(/^(\d+)[.)]\s+(.+)$/))) { if (list !== 'ol') { closeList(); html += '<ol>'; list = 'ol'; } html += `<li>${inline(m[2])}</li>`; }
      else if (/^([-*_]\s*){3,}$/.test(l)) { closeList(); html += '<hr>'; }
      else { closeList(); html += `<p>${inline(l)}</p>`; }
    }
    closeList(); closeTable();
    return html;
  }

  /* شاشة المستشار */
  function aiSetupCard() {
    return `<section class="card ai-setup">
      <div class="ai-hero">✨</div>
      <h3>وصّل المستشار بـ Gemini</h3>
      <p class="muted">المستشار بيقرا أرقامك ويحلّلها ويديك نصايح عملية. محتاج مفتاح مجاني من Google، بياخد دقيقة:</p>
      <ol>
        <li>افتح <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a> وادخل بحساب الجيميل بتاعك.</li>
        <li>اضغط <b>Create API key</b> وانسخ المفتاح.</li>
        <li>الصقه هنا واضغط «وصّل».</li>
      </ol>
      <div class="welcome-row">
        <input id="ai-key-in" type="password" dir="ltr" placeholder="الصق المفتاح هنا" autocomplete="off" spellcheck="false">
        <button type="button" class="btn primary" id="ai-key-save">وصّل</button>
      </div>
      <p class="hint">🔐 المفتاح بيتحفظ على الجهاز ده بس. لما تسأل المستشار، ملخص أرقامك (المبالغ والتصنيفات والملاحظات والديون) بيتبعت لـ Google Gemini عشان يحللها.</p>
    </section>`;
  }
  function msgHTML(m, i) {
    if (m.role === 'user') return `<div class="msg me"><div class="bubble">${esc(m.text).replace(/\n/g, '<br>')}</div></div>`;
    if (m.error) return `<div class="msg ai err"><div class="bubble">⚠️ ${esc(m.text)} <button type="button" class="link" data-retry="${i}">جرّب تاني</button></div></div>`;
    const body = m.pending && !m.text ? '<span class="typing"><i></i><i></i><i></i></span>' : md(m.text) + (m.pending ? '<span class="caret"></span>' : '');
    return `<div class="msg ai"><div class="bubble md">${body}</div></div>`;
  }
  function renderAI(scrollDown) {
    $('#ai-form').hidden = !AI.key;
    $('#ai-send').classList.toggle('stop', aiBusy);
    $('#ai-send').setAttribute('aria-label', aiBusy ? 'وقّف' : 'ابعت');
    if (!AI.key) { $('#ai-body').innerHTML = aiSetupCard(); return; }
    const chips = QUICK.map(q => `<button type="button" class="chip" data-quick="${q.id}">${q.label}</button>`).join('');
    let h = `<div class="ai-top"><span>✨ ${esc(AI.model || FALLBACK_MODEL)}</span>${AI.chat.length && !aiBusy ? '<button type="button" class="link" id="ai-new">محادثة جديدة</button>' : ''}</div>`;
    if (!AI.chat.length) {
      h += `<section class="card ai-intro"><div class="ai-hero">🤖</div>
        <h3>أهلاً يا ${APP}! أنا مستشارك المالي</h3>
        <p class="muted">بقرا أرقامك اللي في التطبيق وأقولك فلوسك بتروح فين، توفّر منين، وتنظّم ميزانيتك إزاي. اختار سؤال أو اكتب سؤالك تحت.</p>
        <div class="chips grid">${chips}</div></section>`;
    } else {
      h += AI.chat.map(msgHTML).join('');
      if (!aiBusy) h += `<div class="chips scroll">${chips}</div>`;
    }
    $('#ai-body').innerHTML = h;
    if (scrollDown) requestAnimationFrame(() => window.scrollTo(0, document.documentElement.scrollHeight));
  }
  function paintLast() {
    aiRaf = 0;
    if (UI.view !== 'ai') return;
    const els = $$('#ai-body .msg');
    const el = els[els.length - 1];
    const m = AI.chat[AI.chat.length - 1];
    if (!el || !m || m.role !== 'model') return;
    const nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 160;
    $('.bubble', el).innerHTML = md(m.text) + (m.pending ? '<span class="caret"></span>' : '');
    if (nearBottom) window.scrollTo(0, document.documentElement.scrollHeight);
  }
  function buildContents() {
    const out = [];
    for (const m of AI.chat) {
      if (m.pending || m.error || !m.text) continue;
      const role = m.role === 'model' ? 'model' : 'user';
      const last = out[out.length - 1];
      if (last && last.role === role) last.parts[0].text += '\n\n' + m.text;
      else out.push({ role, parts: [{ text: m.text }] });
    }
    const recent = out.slice(-16);
    while (recent.length && recent[0].role !== 'user') recent.shift();
    return recent;
  }
  async function askAI(text) {
    text = String(text || '').trim();
    if (!text || aiBusy) return;
    if (!AI.key) { pendingAsk = text; nav('ai'); return; }
    AI.chat.push({ role: 'user', text, at: Date.now() });
    markFlag('advisor');
    const msg = { role: 'model', text: '', at: Date.now(), pending: true };
    AI.chat.push(msg);
    aiBusy = true;
    aiCtrl = new AbortController();
    saveAI();
    if (UI.view === 'ai') renderAI(true);
    try {
      await geminiStream(buildContents(), full => { msg.text = full; if (!aiRaf) aiRaf = requestAnimationFrame(paintLast); }, aiCtrl.signal);
      if (!msg.text.trim()) { msg.error = true; msg.text = 'مقدرتش أطلع رد. جرّب تاني.'; }
    } catch (e) {
      if (e.name === 'AbortError') { if (!msg.text.trim()) { msg.error = true; msg.text = 'وقّفت الرد.'; } }
      else { msg.error = true; msg.text = e.message || 'حصلت مشكلة.'; }
    } finally {
      delete msg.pending;
      if (!msg.error) AI.last = { text: msg.text, at: Date.now() };
      aiBusy = false;
      aiCtrl = null;
      saveAI();
      if (UI.view === 'ai') renderAI(true);
      else if (UI.view === 'home') renderHome();
    }
  }
  function startAsk(id) {
    const q = QUICK.find(x => x.id === id);
    if (!q) return;
    if (!AI.key) { pendingAsk = q.prompt; return nav('ai'); }
    nav('ai');
    setTimeout(() => askAI(q.prompt), 60);
  }
  async function connectAI(btn) {
    const key = $('#ai-key-in').value.replace(/\s+/g, '');
    if (key.length < 20) return invalid('#ai-key-in', 'الصق المفتاح كامل');
    btn.disabled = true;
    btn.textContent = 'بجرّب...';
    try {
      const list = await listModels(key);
      AI.key = key;
      AI.models = list;
      AI.model = bestModel(list);
      saveAI();
      toast('اتوصّل ✓ المستشار جاهز');
      renderAI();
      if (pendingAsk) { const p = pendingAsk; pendingAsk = null; askAI(p); }
    } catch (err) {
      toast(err.message || 'مقدرتش أتوصّل');
      btn.disabled = false;
      btn.textContent = 'وصّل';
    }
  }
  function aiHomeCard() {
    if (AI.key && AI.last?.text) {
      return `<section class="card ai-card"><div class="card-head"><h3>✨ آخر نصيحة من المستشار</h3><small>${dayLabel(dstr(new Date(AI.last.at)))}</small></div>
        <div class="ai-preview md">${md(AI.last.text)}</div>
        <div class="ai-actions"><button type="button" class="btn primary" data-ai-ask="analyze">حلّل من جديد</button><button type="button" class="btn" data-view="ai">افتح المستشار</button></div></section>`;
    }
    return `<section class="card ai-card"><div class="card-head"><h3>✨ المستشار المالي</h3><small>Gemini</small></div>
      <p class="muted">خلّي الذكاء الاصطناعي يحلّل فلوسك ويقولك توفّر منين وتنظّم ميزانيتك إزاي.</p>
      <button type="button" class="btn primary block" data-ai-ask="analyze" style="margin-top:12px">حلّلي الشهر ده ✨</button></section>`;
  }
  function aiSettingsCard() {
    if (!AI.key) {
      return `<section class="card set"><h3>✨ المستشار (Gemini)</h3>
        <p class="muted">مش متوصّل لسه. وصّله عشان يحلّل فلوسك ويديك نصايح.</p>
        <button type="button" class="btn primary block" data-view="ai" style="margin-top:10px">وصّل Gemini</button></section>`;
    }
    const models = AI.models?.length ? AI.models : [{ id: AI.model || FALLBACK_MODEL, label: AI.model || FALLBACK_MODEL }];
    return `<section class="card set"><h3>✨ المستشار (Gemini)</h3>
      <div class="set-row" style="border-top:0"><span>المفتاح<small dir="ltr">••••${esc(AI.key.slice(-4))}</small></span>
        <button type="button" class="btn danger-ghost" id="ai-key-remove">افصل</button></div>
      <div class="set-row"><span>الموديل</span>
        <select id="ai-model" dir="ltr" style="width:190px">${models.map(m => `<option value="${esc(m.id)}" ${m.id === AI.model ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}</select></div>
      <label class="field" style="margin-top:6px"><span>عرّف المستشار بيك وبأهدافك (اختياري)</span>
        <textarea id="ai-about" rows="3" maxlength="600" placeholder="مثلاً: دخلي بيختلف من شهر لشهر حسب الموسم، وعايز أحوّش 20 ألف قبل الصيف">${esc(AI.about)}</textarea></label>
      <p class="hint" style="margin-top:8px">🔐 المفتاح محفوظ على الجهاز ده بس. لما تسأل المستشار، ملخص أرقامك بيتبعت لـ Google Gemini عشان يحللها.</p>
      ${AI.chat.length ? '<button type="button" class="btn block" id="ai-clear-chat" style="margin-top:10px">🧹 امسح المحادثة</button>' : ''}
    </section>`;
  }
  function autosize(ta) { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 130) + 'px'; }

  /* ---------- الإدخال الذكي بالكلام (Gemini بيصنّف) ---------- */
  const SMART_SCHEMA = {
    type: 'OBJECT',
    properties: {
      items: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            type: { type: 'STRING', enum: ['expense', 'income', 'transfer'] },
            amount: { type: 'NUMBER' },
            category: { type: 'STRING' },
            newCategoryIcon: { type: 'STRING' },
            tag: { type: 'STRING' },
            note: { type: 'STRING' },
            date: { type: 'STRING' },
            currency: { type: 'STRING' },
            account: { type: 'STRING' },
            toAccount: { type: 'STRING' },
          },
          required: ['type', 'amount', 'category'],
        },
      },
      question: { type: 'STRING' },
    },
    required: ['items'],
  };
  const SAME_CURRENCY = /^(|EGP|LE|L\.E|ج\.?م|جنيه|جنية)$/i;
  let smartItems = [], smartDate = null;

  function tagsFor(catId) {
    const m = new Map();
    for (const t of S.transactions) {
      if (!t.tag || catById(t.catId, t.type).id !== catId) continue;
      m.set(t.tag, (m.get(t.tag) || 0) + 1);
    }
    return [...m].sort((a, b) => b[1] - a[1]).map(x => x[0]);
  }
  function smartPrompt() {
    const catsOf = type => S.categories.filter(c => c.type === type).map(c => c.name).join('، ');
    const tagLines = S.categories.map(c => { const tg = tagsFor(c.id).slice(0, 12); return tg.length ? `- ${c.name}: ${tg.join('، ')}` : ''; }).filter(Boolean).join('\n');
    return `إنت بتحوّل كلام صاحب تطبيق مصاريف (بالعامية المصرية) لعمليات مالية منظمة.
النهارده: ${today()} (${DAYS[new Date().getDay()]}). عملة التطبيق: ${S.currency}.

التصنيفات الموجودة:
- مصاريف: ${catsOf('expense')}
- دخل: ${catsOf('income')}
${tagLines ? `\nالتفاصيل اللي اتسجلت قبل كده في كل تصنيف (استخدمها بنفس الكتابة لو نفس الحاجة):\n${tagLines}\n` : ''}
القواعد:
- طلّع كل مبلغ في عملية لوحده.
- type: «expense» لأي فلوس خرجت (شراء، دفع، فاتورة، تحويل لحد، هدية...)، و«income» لأي فلوس دخلت (مرتب، قبضت، عمولة، تيبس، حد حوّلي...).
- category: لازم تكون اسم تصنيف من اللي فوق بنفس الكتابة بالظبط ومن نفس النوع. لو مفيش تصنيف مناسب خالص، اقترح اسم جديد قصير وحط له إيموجي واحد في newCategoryIcon.
- أمثلة: الفلوس والتحويلات للأهل والقرايب (أمي، بابا، أخويا، أختي، مراتي، ولادي...) ← «العيلة». أي أكل أو شرب أو مطعم أو قهوة ← «أكل وشرب».
- tag: تفصيل قصير (كلمة أو اتنين) بيجمّع الحاجات المتشابهة جوه التصنيف:
  • للأشخاص: اسم الشخص لو اتذكر (يوسف)، وإلا صلة القرابة (أمي، بابا).
  • للأكل: الوجبة أو النوع (فطار، غدا، عشا، قهوة، سناكس).
  • للمواصلات: الوسيلة (أوبر، بنزين، ميكروباص). للفواتير: نوعها (كهربا، مية، غاز).
  • للدخل: المصدر (اسم الرحلة أو الشغلانة أو العميل).
- note: الوصف باختصار زي ما قاله (مثلاً «كبدة»، «تحويل فودافون كاش»). سيبه فاضي لو مفيش جديد عن الـ tag.
- date: بصيغة YYYY-MM-DD لو قال يوم معيّن أو «امبارح»، غير كده النهارده.
- الحسابات اللي عنده: ${S.accounts.map(a => a.name).join('، ')}، وكمان محفظة ثاندر${S.stocks.holdings.length ? ` وجواها: ${S.stocks.holdings.map(h => h.name).join('، ')}` : ''}.
- account: اسم الحساب اللي الفلوس طلعت منه (للمصروف) أو دخلت فيه (للدخل) لو اتذكر أو باين (دفعت بالفيزا، من الكاش، فودافون كاش...)، غير كده سيبه فاضي.
- لو الكلام عن نقل فلوس بين حساباته (سحبت من الفيزا كاش، حطيت في الفيزا، حوّلت لكلاودز أو لثاندر، سحبت من ثاندر) يبقى type = «transfer»: account = اللي طلعت منه، toAccount = اللي راحت له (اكتب «ثاندر» أو اسم الصندوق زي ما هو). التحويل مش مصروف ولا دخل، وسيب category فاضي.
- currency: سيبها فاضية لو المبلغ بعملة التطبيق. لو ذكر عملة تانية (يورو، دولار...) اكتب كودها (EUR، USD) وسيب المبلغ زي ما قاله.
- الأرقام العربية (١٢٣) حوّلها لأرقام عادية. «ألف» = 1000، «ميت» = 100، «مية وخمسين» = 150، «ربع» و«نص» حسب الكلام.
- لو مفيش أي مبلغ في الكلام، رجّع items فاضية واكتب في question سؤال قصير.`;
  }
  async function geminiGenerate(bodyObj) {
    const body = JSON.stringify(bodyObj);
    const call = async model => {
      try {
        return await fetch(`${GEMINI}/models/${encodeURIComponent(model)}:generateContent`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': AI.key }, body,
        });
      } catch (e) { throw netError(); }
    };
    let model = AI.model || FALLBACK_MODEL;
    let res = await call(model);
    if (res.status === 404) {
      try {
        const list = await listModels(AI.key);
        const next = bestModel(list);
        AI.models = list;
        if (next && next !== model) { model = AI.model = next; saveAI(); res = await call(model); }
      } catch (e) { /* keep original error */ }
    }
    return res;
  }
  function looseJSON(text) {
    const t = String(text || '').replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
    try { return JSON.parse(t); } catch (e) { /* try to extract */ }
    const m = t.match(/\{[\s\S]*\}/);
    if (m) { try { return JSON.parse(m[0]); } catch (e) { /* ignore */ } }
    throw new AIError('مفهمتش رد Gemini، جرّب تاني.', 0);
  }
  /* بيطلب من Gemini رد JSON. user ممكن يكون نص أو parts (نص + صور) */
  async function geminiJSON(sys, user, schema, opts = {}) {
    const parts = Array.isArray(user) ? user : [{ text: user }];
    const base = { contents: [{ role: 'user', parts }] };
    if (opts.tools) base.tools = opts.tools;
    const withSchema = !!schema && !opts.tools;
    let res = await geminiGenerate({
      ...base, systemInstruction: { parts: [{ text: sys }] },
      generationConfig: withSchema ? { temperature: 0.2, responseMimeType: 'application/json', responseSchema: schema } : { temperature: 0.2 },
    });
    if (res.status === 400 && withSchema) {
      // لو الموديل مش بيدعم الـ schema نجرّب من غيره (إلا لو المشكلة في المفتاح)
      const err = await aiFail(res.clone());
      if (/المفتاح/.test(err.message)) throw err;
      res = await geminiGenerate({
        ...base, systemInstruction: { parts: [{ text: `${sys}\n\nرجّع JSON بس من غير أي كلام تاني${opts.shape ? ` بالشكل ده: ${opts.shape}` : ''}` }] },
        generationConfig: { temperature: 0.2 },
      });
    }
    if (!res.ok) throw await aiFail(res);
    const j = await res.json();
    const text = (j.candidates?.[0]?.content?.parts || []).filter(p => p.text && !p.thought).map(p => p.text).join('');
    let data;
    try { data = looseJSON(text); } catch (e) { if (!opts.raw) throw e; data = text; }
    return opts.meta ? { data, meta: j.candidates?.[0]?.groundingMetadata } : data;
  }
  function guessCat(type, name) {
    name = String(name || '').trim();
    const cats = S.categories.filter(c => c.type === type);
    return cats.find(c => c.name === name) || (name && cats.find(c => c.name.includes(name) || name.includes(c.name))) || null;
  }
  function normalizeSmart(it) {
    if (!it || typeof it !== 'object') return null;
    const type = it.type === 'income' ? 'income' : it.type === 'transfer' ? 'transfer' : 'expense';
    const amount = parseAmount(it.amount);
    if (!(amount > 0)) return null;
    const invEnd = n => { const x = String(n || ''); if (!/ثاندر|thndr|كلاود|صندوق|استثمار|محفظة/i.test(x) && !S.stocks.holdings.some(h => x.includes(h.name))) return null; const h = S.stocks.holdings.find(h => x.includes(h.name) || (h.kind === 'fund' && /كلاود|صندوق/.test(x))); return h ? 'inv:' + h.id : 'inv:cash'; };
    const endOf = n => (matchAcc(n) || {}).id || invEnd(n);
    if (type === 'transfer') {
      const from = endOf(it.account) || S.accounts[0].id, to = endOf(it.toAccount) || S.accounts[0].id;
      return { type, amount, from, to: to === from ? (S.accounts.find(a => a.id !== from) || {}).id || 'inv:cash' : to, note: String(it.note || '').trim().slice(0, 80), tag: '', catKey: '', currency: '',
        date: /^\d{4}-\d{2}-\d{2}$/.test(it.date || '') && it.date !== today() ? it.date : (smartDate || today()) };
    }
    const accGuess = (matchAcc(it.account) || {}).id || S.lastAcc[type] || S.accounts[0].id;
    const name = String(it.category || '').trim().slice(0, 30);
    const cat = guessCat(type, name);
    const other = S.categories.find(c => c.type === type && c.fixed);
    const currency = String(it.currency || '').trim().toUpperCase().slice(0, 5);
    return {
      type, amount,
      catKey: cat ? cat.id : (name ? 'new:' + name : other.id),
      newIcon: String(it.newCategoryIcon || '🏷️').trim().slice(0, 8) || '🏷️',
      tag: String(it.tag || '').trim().slice(0, 30),
      note: String(it.note || '').trim().slice(0, 120),
      date: /^\d{4}-\d{2}-\d{2}$/.test(it.date || '') && it.date !== today() ? it.date : (smartDate || today()),
      currency: SAME_CURRENCY.test(currency) ? '' : currency,
      acc: accGuess,
    };
  }
  function openSmart(prefill = '', auto = false, date = null) {
    smartDate = date;
    if (!AI.key) { toast(prefill ? 'اتسجل ✓ — وصّل Gemini عشان يصنّف المصاريف، أو سجّلها بـ +' : 'وصّل المستشار بـ Gemini الأول (مجاني)'); return nav(prefill ? 'debts' : 'ai'); }
    smartItems = [];
    $('#smart-text').value = typeof prefill === 'string' ? prefill : '';
    paintSmart();
    openDlg('#dlg-smart');
    if (auto && prefill) runSmart(); else setTimeout(() => $('#smart-text').focus(), 80);
  }
  function paintSmart() {
    const has = smartItems.length > 0;
    $('#smart-actions').hidden = !has;
    $('#smart-go').hidden = has;
    if (!has) { $('#smart-out').innerHTML = ''; return; }
    $('#smart-out').innerHTML = `<div class="field-label">راجع قبل ما تسجّل — تقدر تعدّل أي حاجة</div>` + smartItems.map((it, i) => {
      const opts = S.categories.filter(c => c.type === it.type)
        .map(c => `<option value="${c.id}" ${c.id === it.catKey ? 'selected' : ''}>${esc(c.icon)} ${esc(c.name)}</option>`).join('')
        + (it.catKey.startsWith('new:') ? `<option value="${esc(it.catKey)}" selected>${esc(it.newIcon)} ${esc(it.catKey.slice(4))} (تصنيف جديد)</option>` : '');
      const meta = [it.date !== today() ? dayLabel(it.date) : '', esc(it.note)].filter(Boolean).join(' · ');
      if (it.type === 'transfer') {
        return `<div class="sitem trf">
          <div class="srow"><span class="stype trf">🔁 تحويل</span><input class="samt" data-i="${i}" inputmode="decimal" value="${it.amount}" aria-label="المبلغ"><button type="button" class="sdel" data-sdel="${i}" aria-label="شيل">×</button></div>
          <div class="srow"><select class="sfrom" data-i="${i}" aria-label="من">${accOptions(it.from, true)}</select><span>←</span><select class="sto" data-i="${i}" aria-label="لـ">${accOptions(it.to, true)}</select></div>
          ${meta ? `<small class="snote">${meta}</small>` : ''}</div>`;
      }
      return `<div class="sitem ${it.type === 'income' ? 'in' : 'out'}">
        <div class="srow">
          <button type="button" class="stype" data-stype="${i}" title="غيّر النوع">${it.type === 'income' ? '+ دخل' : '− مصروف'}</button>
          <select class="scat" data-i="${i}" aria-label="التصنيف">${opts}</select>
          <button type="button" class="sdel" data-sdel="${i}" aria-label="شيل العملية دي">×</button>
        </div>
        <div class="srow">
          <input class="samt" data-i="${i}" inputmode="decimal" value="${it.amount}" aria-label="المبلغ">
          <input class="stag" data-i="${i}" value="${esc(it.tag)}" maxlength="30" placeholder="التفصيل (أمي، فطار...)" aria-label="التفصيل">
        </div>
        <div class="srow"><span class="muted sacc-l">${it.type === 'income' ? 'دخل في' : 'من'}</span><select class="sacc" data-i="${i}" aria-label="الحساب">${accOptions(it.acc, false)}</select></div>
        ${meta ? `<small class="snote">${meta}</small>` : ''}
        ${it.currency ? `<small class="swarn">⚠️ المبلغ ده بالـ ${esc(it.currency)} — عدّله بالـ ${esc(S.currency)}</small>` : ''}
      </div>`;
    }).join('');
    const n = smartItems.length;
    $('#smart-save').textContent = n === 1 ? 'سجّلها ✓' : `سجّل الـ ${n} ✓`;
  }
  async function runSmart() {
    const text = $('#smart-text').value.trim();
    if (!text) return invalid('#smart-text', 'اكتب اللي صرفته أو اللي دخلك');
    const btn = $('#smart-go');
    btn.disabled = true;
    btn.innerHTML = 'بصنّف <span class="typing light"><i></i><i></i><i></i></span>';
    try {
      const out = await geminiJSON(smartPrompt(), text, SMART_SCHEMA, { shape: '{"items":[{"type":"expense","amount":0,"category":"","newCategoryIcon":"","tag":"","note":"","date":"","currency":""}],"question":""}' });
      smartItems = (Array.isArray(out.items) ? out.items : []).map(normalizeSmart).filter(Boolean).slice(0, 30);
      if (!smartItems.length) toast(out.question || 'مالقيتش مبالغ — اكتب المبلغ جنب كل حاجة');
    } catch (e) {
      toast(e.message || 'حصلت مشكلة');
    } finally {
      btn.disabled = false;
      btn.textContent = '✨ صنّفها';
      paintSmart();
    }
  }
  function addCategory(type, name, icon) {
    const usedColors = new Set(S.categories.filter(c => c.type === type).map(c => c.color));
    const color = [...EXP_COLORS, ...EXTRA_COLORS].find(c => !usedColors.has(c)) || EXTRA_COLORS[S.categories.length % EXTRA_COLORS.length];
    const cat = { id: uid(), type, name, icon: icon || '🏷️', color, fixed: false };
    const idx = S.categories.findIndex(c => c.type === type && c.fixed);
    if (idx >= 0) S.categories.splice(idx, 0, cat); else S.categories.push(cat);
    return cat;
  }
  function saveSmart() {
    if (!smartItems.length) return;
    if (smartItems.some(it => !(it.amount > 0))) return invalid('#smart-out', 'فيه مبلغ ناقص');
    for (const it of smartItems) {
      if (it.type === 'transfer') {
        if (it.from === it.to) continue;
        const t = { id: uid(), from: it.from, to: it.to, amount: r2(it.amount), date: it.date, note: it.note, at: Date.now() };
        S.transfers.push(t); applyTransfer(t, 1);
        continue;
      }
      let catId = it.catKey;
      if (catId.startsWith('new:')) {
        const name = catId.slice(4);
        catId = (S.categories.find(c => c.type === it.type && c.name === name) || addCategory(it.type, name, it.newIcon)).id;
      }
      S.transactions.push({ id: uid(), type: it.type, amount: it.amount, catId, tag: it.tag, note: it.note, date: it.date, acc: it.acc, at: Date.now() });
      S.lastAcc[it.type] = it.acc;
    }
    const n = smartItems.length;
    smartItems = [];
    S.onboarded = true;
    save();
    closeDlg('#dlg-smart');
    render();
    markFlag('smart');
    toast(n === 1 ? 'اتسجلت ✓' : `اتسجل ${opsCount(n)} ✓`);
  }

  /* المايك (لو المتصفح بيدعمه) */
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  function toggleMic() {
    if (!SpeechRec) return;
    if (rec) { rec.stop(); return; }
    const ta = $('#smart-text');
    const base = ta.value.trim() ? ta.value.trim() + ' ' : '';
    rec = new SpeechRec();
    rec.lang = 'ar-EG';
    rec.interimResults = true;
    rec.onresult = e => { let s = ''; for (const r of e.results) s += r[0].transcript; ta.value = base + s; };
    rec.onerror = e => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('اسمح للتطبيق يستخدم المايك');
      else if (e.error !== 'aborted' && e.error !== 'no-speech') toast('المايك مش شغال دلوقتي، اكتب بالكيبورد');
    };
    rec.onend = () => { rec = null; $('#smart-mic').classList.remove('on'); };
    $('#smart-mic').classList.add('on');
    try { rec.start(); } catch (e) { rec = null; $('#smart-mic').classList.remove('on'); }
  }

  /* ---------- ثروتي: الدهب والأسهم ---------- */
  const KARATS = [24, 21, 18];
  const r3 = n => Math.round((+n || 0) * 1000) / 1000;
  const gramsText = g => `${nf.format(r3(g))} جم`;
  function goldPrice(k) {
    const p = S.gold.prices;
    if (p['k' + k] > 0) return p['k' + k];
    if (p.k21 > 0) return r2(p.k21 * k / 21);
    if (p.k24 > 0) return r2(p.k24 * k / 24);
    return 0;
  }
  const goldItemValue = g => r2(g.grams * goldPrice(g.karat));
  function goldTotals() {
    let value = 0, cost = 0, costed = 0;
    const grams = {};
    for (const g of S.gold.items) {
      const v = goldItemValue(g);
      value += v;
      grams[g.karat] = r3((grams[g.karat] || 0) + g.grams);
      if (g.cost > 0) { cost += g.cost; costed += v; }
    }
    return { value: r2(value), cost: r2(cost), costedValue: r2(costed), grams };
  }
  const baseValue = h => h.value > 0 ? h.value : (h.qty > 0 && h.price > 0 ? r2(h.qty * h.price) : 0);
  /* الصناديق والكلاودز بتكسب كل يوم: بنقدّر قيمتها النهارده من العائد السنوي */
  const daysSince = ts => ts ? Math.max(0, (Date.now() - ts) / 86400000) : 0;
  const isAccruing = h => h.rate > 0 && h.kind !== 'stock' && h.at > 0;
  const holdValue = h => { const v = baseValue(h); return isAccruing(h) ? r2(v * Math.pow(1 + h.rate / 100, daysSince(h.at) / 365)) : v; };
  const dailyGain = h => isAccruing(h) ? r2(holdValue(h) * (Math.pow(1 + h.rate / 100, 1 / 365) - 1)) : 0;
  const holdCost = h => h.cost > 0 ? h.cost : (h.qty > 0 && h.avg > 0 ? r2(h.qty * h.avg) : 0);
  function stocksTotals() {
    let value = 0, cost = 0, costed = 0;
    for (const h of S.stocks.holdings) {
      const v = holdValue(h), c = holdCost(h);
      value += v;
      if (c > 0) { cost += c; costed += v; }
    }
    const moved = r2(S.stocks.moves.reduce((a, m) => a + m.amount, 0));
    return { holdings: r2(value), value: r2(value + S.stocks.cash), cost: r2(cost), costedValue: r2(costed), moved };
  }
  function wealthTotals() {
    const cash = cashNow(), gold = goldTotals().value, stocks = stocksTotals().value;
    const { lent, borrowed } = debtTotals();
    return { cash, gold, stocks, lent, borrowed, total: r2(cash + gold + stocks + lent - borrowed) };
  }
  function plBadge(value, cost) {
    if (!(cost > 0)) return '';
    const d = r2(value - cost), p = d / cost;
    return `<span class="pl ${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'} ${pct(Math.abs(p))} (${money(d, true)})</span>`;
  }
  function timeAgo(ts) {
    if (!ts) return '';
    const mins = Math.round((Date.now() - ts) / 60000);
    if (mins < 1) return 'دلوقتي';
    if (mins < 60) return `من ${mins} دقيقة`;
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return `من ${hrs} ساعة`;
    return dayLabel(dstr(new Date(ts)));
  }

  function wealthHead() {
    const w = wealthTotals();
    const parts = [
      ['💵 كاش', w.cash, '#0f766e'], ['🟡 دهب', w.gold, '#eab308'], ['📈 أسهم', w.stocks, '#6366f1'], ['🤲 ليا', w.lent, '#f59e0b'],
    ];
    const pos = parts.filter(p => p[1] > 0);
    const sum = pos.reduce((a, p) => a + p[1], 0) || 1;
    $('#wealth-sum').innerHTML = `<section class="card wealth-card">
      <div class="card-head"><h3>إجمالي ثروتك</h3><small>كاش + دهب + أسهم + ديون</small></div>
      <div class="wealth-total">${money(w.total)}</div>
      ${pos.length ? `<div class="stack">${pos.map(p => `<i style="width:${(p[1] / sum) * 100}%;background:${p[2]}"></i>`).join('')}</div>` : ''}
      <div class="wealth-rows">${parts.map(p => `<span><small>${p[0]}</small>${money(p[1])}</span>`).join('')}<span><small>🧾 عليا</small>${money(-w.borrowed)}</span></div>
    </section>`;
    $$('#wealth-seg button').forEach(b => b.classList.toggle('on', b.dataset.view === UI.view));
  }

  /* --- الدهب --- */
  function renderGold() {
    wealthHead();
    const p = S.gold.prices, t = goldTotals();
    const k21 = goldPrice(21);
    let h = `<section class="card gold-price">
      <div class="card-head"><h3>🟡 سعر الدهب</h3><small>${p.at ? `${esc(p.source || '')} · ${timeAgo(p.at)}` : 'لسه ماتحدّثش'}</small></div>
      <div class="gp-main"><span>جرام عيار 21</span><b>${k21 ? money(k21) : '—'}</b></div>
      <div class="gp-sub">${KARATS.filter(k => k !== 21).map(k => `<span>عيار ${k}: <b>${goldPrice(k) ? money(goldPrice(k)) : '—'}</b></span>`).join('')}</div>
      <div class="gp-actions">
        <button type="button" class="btn primary" id="gold-refresh">🔄 حدّث السعر من النت</button>
        <button type="button" class="btn" id="gold-manual">✏️ بإيدي</button>
      </div>
      <div class="gp-edit" id="gp-edit" hidden>
        <input id="gp-k21" inputmode="decimal" placeholder="سعر جرام 21" value="${p.k21 || ''}">
        <button type="button" class="btn primary" id="gp-save">حفظ</button>
      </div>
      ${UI.goldErr ? `<p class="swarn" style="margin-top:10px">⚠️ ${esc(UI.goldErr)}</p>` : ''}
      ${p.url ? `<a class="gp-src" href="${esc(p.url)}" target="_blank" rel="noopener">المصدر ↗</a>` : ''}
    </section>`;
    if (S.gold.items.length) {
      h += `<section class="card"><div class="card-head"><h3>دهبك</h3><small>${Object.entries(t.grams).sort((a, b) => b[0] - a[0]).map(([k, g]) => `${gramsText(g)} عيار ${k}`).join(' · ')}</small></div>
        <div class="gold-total"><span>قيمته دلوقتي</span><b>${money(t.value)}</b>${plBadge(t.costedValue, t.cost)}</div>
        ${S.gold.items.slice().sort((a, b) => goldItemValue(b) - goldItemValue(a)).map(g => `<button type="button" class="asset" data-gold="${g.id}">
          <span class="ic gold-ic">${g.karat}</span>
          <span class="tx-main"><b>${esc(g.name)}</b><small>${gramsText(g.grams)} · عيار ${g.karat}${g.note ? ' · ' + esc(g.note) : ''}</small></span>
          <span class="asset-amt">${money(goldItemValue(g))}${plBadge(goldItemValue(g), g.cost)}</span></button>`).join('')}
      </section>`;
    } else {
      h += `<div class="card">${empty('ضيف الدهب اللي عندك (دبل، سلاسل، سبايك...) وهنحسبلك قيمته بسعر النهارده', '🟡')}</div>`;
    }
    h += `<button type="button" class="btn primary block" id="gold-add" style="margin-top:14px">+ ضيف دهب</button>`;
    $('#gold-body').innerHTML = h;
  }

  /* سعر الدهب: الأول Gemini + بحث جوجل (سعر الصاغة في مصر)، ولو فشل نحسبه من السعر العالمي × سعر الدولار */
  const numIn = v => parseAmount(String(v ?? '').replace(/[^\d.,٠-٩٫]/g, ''));
  async function goldFromGemini() {
    const { data, meta } = await geminiJSON(
      'إنت بتجيب أسعار الدهب في مصر من النت بدقة. استخدم بحث جوجل، وماتخمّنش أي رقم.',
      `دوّر على سعر جرام الدهب في مصر النهارده (${today()}) بالجنيه المصري — سعر البيع في محلات الصاغة — لعيار 24 و21 و18.
رجّع JSON بس من غير أي كلام تاني، والأرقام من غير فواصل، بالشكل ده: {"k24": 0, "k21": 0, "k18": 0, "source": "اسم الموقع"}`,
      null, { tools: [{ google_search: {} }], meta: true, raw: true });
    let d = data;
    if (!d || typeof d !== 'object') {
      const t = String(data || '');
      const grab = k => (t.match(new RegExp(`"?${k}"?\\s*[:=]\\s*"?([\\d.,٠-٩]+)`)) || [])[1];
      d = { k24: grab('k24'), k21: grab('k21'), k18: grab('k18') };
    }
    const k21 = numIn(d.k21);
    if (!(k21 > 100)) throw new AIError('Gemini مالقاش سعر موثوق', 0);
    const chunk = (meta?.groundingChunks || []).find(c => c.web?.uri);
    return { k21, k24: numIn(d.k24), k18: numIn(d.k18), source: String(d.source || chunk?.web?.title || 'بحث جوجل').slice(0, 60), url: String(chunk?.web?.uri || '').slice(0, 500) };
  }
  async function goldFromSpot() {
    const [g, fx] = await Promise.all([
      fetch('https://api.gold-api.com/price/XAU').then(r => { if (!r.ok) throw new Error(); return r.json(); }),
      fetch('https://open.er-api.com/v6/latest/USD').then(r => { if (!r.ok) throw new Error(); return r.json(); }),
    ]);
    const oz = +g.price, egp = +fx.rates?.EGP;
    if (!(oz > 0 && egp > 0)) throw new Error();
    const k24 = r2(oz * egp / 31.1035);
    return { k24, k21: r2(k24 * 21 / 24), k18: r2(k24 * 18 / 24), source: 'السعر العالمي (تقريبي)', url: 'https://gold-api.com' };
  }
  async function refreshGoldPrice(btn) {
    btn.disabled = true;
    btn.innerHTML = 'بدوّر على السعر <span class="typing light"><i></i><i></i><i></i></span>';
    UI.goldErr = '';
    let res = null, why = '';
    if (AI.key) { try { res = await goldFromGemini(); } catch (e) { why = e.message || ''; } }
    if (!res) { try { res = await goldFromSpot(); } catch (e) { /* ignore */ } }
    if (res) {
      let { k21, k24, k18 } = res;
      if (!(k24 > k21)) k24 = r2(k21 * 24 / 21);
      if (!(k18 > 0 && k18 < k21)) k18 = r2(k21 * 18 / 21);
      S.gold.prices = { k24, k21, k18, at: Date.now(), source: res.source, url: res.url };
      save();
      toast(`جرام 21 دلوقتي ${nf.format(k21)} ${S.currency} ✓`);
    } else {
      UI.goldErr = `مقدرتش أجيب السعر دلوقتي${why ? ` (${why})` : ''}. اتأكد من النت وجرّب تاني، أو اكتبه بإيدك.`;
    }
    render();
  }
  function saveManualGoldPrice() {
    const k21 = parseAmount($('#gp-k21').value);
    if (!(k21 > 0)) return invalid('#gp-k21', 'اكتب سعر جرام 21');
    S.gold.prices = { k21, k24: r2(k21 * 24 / 21), k18: r2(k21 * 18 / 21), at: Date.now(), source: 'يدوي', url: '' };
    save(); render(); toast('السعر اتحفظ ✓');
  }

  let editGold = null, goldKarat = 21;
  function paintGoldForm() {
    $$('#gold-karat button').forEach(b => b.classList.toggle('on', +b.dataset.v === goldKarat));
    const grams = parseAmount($('#gold-grams').value);
    const price = goldPrice(goldKarat);
    $('#gold-preview').innerHTML = grams > 0 && price ? `قيمتها بسعر النهارده ≈ ${money(grams * price)}` : (price ? '' : 'حدّث سعر الدهب عشان نحسب القيمة');
  }
  function openGold(id) {
    const g = id ? S.gold.items.find(x => x.id === id) : null;
    editGold = g;
    goldKarat = g ? g.karat : 21;
    $('#gold-title').textContent = g ? 'تعديل' : 'دهب جديد';
    $('#gold-name').value = g ? g.name : '';
    $('#gold-grams').value = g ? g.grams : '';
    $('#gold-cost').value = g && g.cost ? g.cost : '';
    $('#gold-date').value = g ? g.date : today();
    $('#gold-note').value = g ? g.note : '';
    $('#gold-fromcash').checked = g ? g.fromCash : false;
    $('#gold-del').hidden = !g;
    paintGoldForm();
    openDlg('#dlg-gold');
    if (!g) setTimeout(() => $('#gold-name').focus(), 80);
  }
  function submitGold() {
    const name = $('#gold-name').value.trim().slice(0, 40) || 'دهب';
    const grams = r3(parseAmount($('#gold-grams').value));
    if (!(grams > 0)) return invalid('#gold-grams', 'اكتب الوزن بالجرام');
    const costRaw = $('#gold-cost').value.trim();
    const cost = costRaw ? parseAmount(costRaw) : 0;
    if (costRaw && !(cost >= 0)) return invalid('#gold-cost', 'اكتب رقم صحيح');
    const fromCash = $('#gold-fromcash').checked;
    if (fromCash && !(cost > 0)) return invalid('#gold-cost', 'اكتب اشتريته بكام عشان نخصمه من رصيدك');
    const fields = { name, karat: goldKarat, grams, cost: r2(cost), fromCash, date: $('#gold-date').value || today(), note: $('#gold-note').value.trim().slice(0, 80) };
    const wasEdit = !!editGold;
    if (editGold) Object.assign(editGold, fields);
    else S.gold.items.push({ id: uid(), ...fields });
    save();
    closeDlg('#dlg-gold');
    if (UI.view !== 'gold') nav('gold'); else render();
    toast(wasEdit ? 'اتعدّل ✓' : 'الدهب اتضاف 🟡');
  }

  /* --- الأسهم --- */
  const KIND_LABEL = { stock: 'سهم', fund: 'صندوق', cash: 'كاش', other: 'تاني' };
  function renderStocks() {
    wealthHead();
    const st = S.stocks, t = stocksTotals();
    let h = `<section class="card stocks-sum">
      <div class="card-head"><h3>📈 محفظتك${st.broker ? ' — ' + esc(st.broker) : ''}</h3><small>${st.at ? `اتحدّثت ${timeAgo(st.at)}` : 'لسه ماتحدّثتش'}</small></div>
      <div class="gold-total"><span>القيمة دلوقتي</span><b>${money(t.value)}</b>${plBadge(t.costedValue, t.cost)}</div>
      <div class="st-rows">
        <span><small>في الأسهم والصناديق</small>${money(t.holdings)}</span>
        <span><small>كاش في المحفظة</small>${money(st.cash)}</span>
        ${st.holdings.some(isAccruing) ? `<span><small>بتكسب في اليوم ≈</small><b class="up">${money(st.holdings.reduce((a, h) => a + dailyGain(h), 0), true)}</b></span>` : ''}
        <span><small>صافي اللي حوّلته</small>${money(t.moved)}</span>
        ${t.moved > 0 ? `<span><small>مكسبك من التحويلات</small><b class="${t.value - t.moved >= 0 ? 'up' : 'down'}">${money(t.value - t.moved, true)}</b></span>` : ''}
      </div>
      <div class="gp-actions">
        <button type="button" class="btn primary" id="shots-open">📸 حدّث من سكرين</button>
        <button type="button" class="btn" id="hold-add">+ يدوي</button>
      </div>
      <button type="button" class="btn block move-btn" id="quick-open">✏️ اكتب الأرصدة بإيدك (من ثاندر)</button>
      <button type="button" class="btn block move-btn" data-trfopen="toinv">🔁 حوّلت / سحبت فلوس من ثاندر</button>
      <div class="quick-edit" id="quick-edit" ${UI.quickOpen ? '' : 'hidden'}>
        <p class="hint">اكتب الأرقام زي ما هي في ثاندر دلوقتي واضغط حفظ.</p>
        <label class="qrow"><span>💵 رصيد المحفظة (الكاش)</span><input class="qv" data-q="cash" inputmode="decimal" value="${st.cash || ''}" placeholder="0"></label>
        ${st.holdings.map(x => `<label class="qrow"><span>${x.kind === 'fund' ? '☁️' : '📈'} ${esc(x.name)}${isAccruing(x) ? `<small>تقديري دلوقتي ≈ ${amtText(holdValue(x))}</small>` : ''}</span><input class="qv" data-q="${x.id}" inputmode="decimal" value="${baseValue(x) || ''}" placeholder="القيمة"></label>`).join('')}
        <div class="qrow new"><input id="q-new-name" maxlength="40" placeholder="حاجة جديدة؟ مثلاً: كلاودز طوارئ"><input class="qv" id="q-new-val" inputmode="decimal" placeholder="القيمة"></div>
        <button type="button" class="btn primary block" id="quick-save">حفظ الأرصدة ✓</button>
      </div>
    </section>`;
    if (st.notes.length) {
      h += `<section class="card"><div class="card-head"><h3>📌 الذكاء الاصطناعي لاحظ</h3><small>من آخر سكرين</small></div>
        <ul class="insights">${st.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></section>`;
    }
    if (st.holdings.length) {
      h += `<section class="card"><div class="card-head"><h3>اللي في المحفظة</h3><small>${st.holdings.length}</small></div>
        ${st.holdings.slice().sort((a, b) => holdValue(b) - holdValue(a)).map(x => {
          const v = holdValue(x), c = holdCost(x);
          const est = isAccruing(x) && daysSince(x.at) >= 1;
          const last = x.hist.length ? x.hist[x.hist.length - 1] : null;
          const growth = last ? r2(baseValue(x) - last.value) : 0;
          const extra = [x.rate ? `عائد ${x.rate}% سنوي` : '', isAccruing(x) ? `≈ ${amtText(dailyGain(x))} في اليوم` : '', est ? `آخر سكرين ${amtText(baseValue(x))} (${dayLabel(dstr(new Date(x.at)))})` : '',
            last ? `من السكرين اللي قبله ${growth >= 0 ? '+' : ''}${amtText(growth)} في ${Math.max(1, Math.round((x.at - last.at) / 86400000))} يوم` : ''].filter(Boolean).join(' · ');
          const sub = [KIND_LABEL[x.kind] || '', x.qty ? `${nf.format(x.qty)} ${x.kind === 'fund' ? 'وثيقة' : 'سهم'}` : '', x.avg ? `متوسط ${nf.format(x.avg)}` : '', x.price ? `السعر ${nf.format(x.price)}` : ''].filter(Boolean).join(' · ');
          return `<button type="button" class="asset" data-hold="${x.id}">
            <span class="ic stock-ic">${esc((x.symbol || x.name).slice(0, 4))}</span>
            <span class="tx-main"><b>${esc(x.name)}${x.symbol && x.symbol !== x.name ? ` <span class="tagc" dir="ltr">${esc(x.symbol)}</span>` : ''}</b><small>${sub}</small>${extra ? `<small class="accr">${extra}</small>` : ''}</span>
            <span class="asset-amt">${est ? '<small class="est">≈ النهارده</small>' : ''}${money(v)}${c > 0 ? plBadge(v, c) : (x.changePct ? `<span class="pl ${x.changePct >= 0 ? 'up' : 'down'}">${x.changePct >= 0 ? '▲' : '▼'} ${Math.abs(x.changePct)}%</span>` : '')}</span></button>`;
        }).join('')}
      </section>`;
    } else {
      h += `<div class="card">${empty('صوّر شاشة المحفظة من ثاندر (أو أي تطبيق) والذكاء الاصطناعي هيقرا الأسهم والأرقام ويحطها هنا', '📸')}</div>`;
    }
    if (st.moves.length) {
      h += `<details class="card moves"><summary>💸 التحويلات (${st.moves.length})</summary><ul>
        ${st.moves.slice().sort((a, b) => b.date.localeCompare(a.date)).map(m => `<li><span>${fmtDay(m.date)} · ${m.amount >= 0 ? 'حوّلت للمحفظة' : 'سحبت'}${m.note ? ' · ' + esc(m.note) : ''}</span>${money(Math.abs(m.amount))}<button type="button" data-delmove="${m.id}" aria-label="مسح">×</button></li>`).join('')}
      </ul></details>`;
    }
    $('#stocks-body').innerHTML = h;
  }

  let editHold = null, holdKind = 'stock';
  function openHold(id) {
    const x = id ? S.stocks.holdings.find(y => y.id === id) : null;
    editHold = x;
    holdKind = x ? x.kind : 'stock';
    $('#hold-title').textContent = x ? 'تعديل' : 'إضافة للمحفظة';
    $('#hold-name').value = x ? x.name : '';
    $('#hold-symbol').value = x ? x.symbol : '';
    $('#hold-qty').value = x && x.qty ? x.qty : '';
    $('#hold-avg').value = x && x.avg ? x.avg : '';
    $('#hold-price').value = x && x.price ? x.price : '';
    $('#hold-value').value = x && x.value ? x.value : '';
    $('#hold-rate').value = x && x.rate ? x.rate : '';
    $('#hold-del').hidden = !x;
    $$('#hold-kind button').forEach(b => b.classList.toggle('on', b.dataset.v === holdKind));
    openDlg('#dlg-hold');
  }
  function submitHold() {
    const name = $('#hold-name').value.trim().slice(0, 40);
    if (!name) return invalid('#hold-name', 'اكتب اسم السهم أو الصندوق');
    const num = sel => { const v = $(sel).value.trim(); return v ? parseAmount(v) : 0; };
    const qty = num('#hold-qty'), avg = num('#hold-avg'), price = num('#hold-price');
    let value = num('#hold-value');
    if (qty > 0 && price > 0) value = r2(qty * price);
    if (!(value > 0)) return invalid('#hold-value', 'اكتب القيمة الحالية، أو العدد والسعر');
    const fields = { kind: holdKind, name, symbol: $('#hold-symbol').value.trim().toUpperCase().slice(0, 12), qty: qty || 0, avg: avg || 0, price: price || 0, value, cost: 0, changePct: editHold ? editHold.changePct : 0, rate: Math.min(100, num('#hold-rate') || 0), at: Date.now() };
    if (editHold && baseValue(editHold) && editHold.at && value !== baseValue(editHold)) editHold.hist = [...(editHold.hist || []), { at: editHold.at, value: baseValue(editHold) }].slice(-30);
    if (!editHold) fields.hist = [];
    if (editHold) Object.assign(editHold, fields);
    else S.stocks.holdings.push({ id: uid(), ...fields });
    S.stocks.at = Date.now();
    save(); closeDlg('#dlg-hold'); render(); toast('اتحفظ ✓');
  }

  let moveDir = 1;
  function openMove() {
    moveDir = 1;
    $$('#move-dir button').forEach(b => b.classList.toggle('on', +b.dataset.v === moveDir));
    $('#move-amount').value = '';
    $('#move-date').value = today();
    $('#move-note').value = '';
    openDlg('#dlg-move');
    setTimeout(() => $('#move-amount').focus(), 80);
  }
  function submitMove() {
    const amount = parseAmount($('#move-amount').value);
    if (!(amount > 0)) return invalid('#move-amount', 'اكتب المبلغ');
    S.stocks.moves.push({ id: uid(), amount: r2(amount * moveDir), date: $('#move-date').value || today(), note: $('#move-note').value.trim().slice(0, 60) });
    save(); closeDlg('#dlg-move'); render();
    toast(moveDir > 0 ? 'اتسجل — اتخصم من رصيدك ✓' : 'اتسجل — رجع لرصيدك ✓');
  }

  /* --- قراءة سكرينات المحفظة بالذكاء الاصطناعي --- */
  const SHOTS_SCHEMA = {
    type: 'OBJECT',
    properties: {
      broker: { type: 'STRING' },
      hidden: { type: 'BOOLEAN' },
      total: { type: 'NUMBER' },
      cash: { type: 'NUMBER' },
      holdings: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            kind: { type: 'STRING', enum: ['stock', 'fund', 'cash', 'other'] },
            name: { type: 'STRING' },
            symbol: { type: 'STRING' },
            qty: { type: 'NUMBER' },
            avg: { type: 'NUMBER' },
            price: { type: 'NUMBER' },
            value: { type: 'NUMBER' },
            cost: { type: 'NUMBER' },
            changePct: { type: 'NUMBER' },
            annualRate: { type: 'NUMBER' },
          },
          required: ['kind', 'name'],
        },
      },
      insights: { type: 'ARRAY', items: { type: 'STRING' } },
    },
    required: ['holdings', 'insights'],
  };
  const SHOTS_PROMPT = `دي سكرينات من تطبيق استثمار أو بورصة (زي ثاندر) لمحفظة صاحب تطبيق مصاريف في مصر. طلّع منها كل المعلومات المهمة عن فلوسه.
القواعد:
- holdings: كل سهم أو صندوق أو هدف ادخار (زي «كلاودز») ظاهر. kind: stock للسهم، fund للصناديق والكلاودز، cash للكاش، other لأي حاجة تانية.
  الاسم والرمز زي ما هم مكتوبين. qty = عدد الأسهم/الوثائق، avg = متوسط سعر الشراء، price = السعر الحالي، value = القيمة السوقية الحالية، cost = إجمالي التكلفة لو ظاهر، changePct = نسبة الربح/الخسارة أو التغيّر (رقم، بالسالب لو خسارة).
- لو السكرين بيوضح إجماليات بس (زي قيمة «المحفظة» وقيمة «كلاودز»)، حط كل واحدة كـ holding باسمها. ماتحطّش «إجمالي الثروة» نفسه كـ holding عشان الفلوس ماتتحسبش مرتين.
- total = إجمالي قيمة الحساب لو ظاهر. cash = الكاش أو «القوة الشرائية» المتاحة لو ظاهرة.
- الأرقام زي ما هي بالظبط من غير تقريب، ومتألّفش أي رقم مش ظاهر — سيبه فاضي.
- لو المبالغ مستخبية بنجوم (*****) حط hidden = true.
- broker: اسم التطبيق لو باين.
- annualRate: للصناديق والكلاودز وأي حاجة بتدي عائد يومي، نسبة العائد السنوي % لو ظاهرة (زي 17.82)، غير كده سيبها فاضية.
- insights: من 3 لـ 6 ملاحظات قصيرة بالعامية المصرية تفيد في فهم وتنظيم فلوسه: توزيع المحفظة، أكبر مكسب أو خسارة، أوامر قيد التنفيذ، كاش متاح، أي حاجة تستاهل ينتبه لها. من غير توصيات شراء أو بيع أكيدة.`;
  let shotImgs = [], shotResult = null;
  function fileToJpeg(file, max = 1600) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * s);
        c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const dataUrl = c.toDataURL('image/jpeg', 0.85);
        URL.revokeObjectURL(url);
        resolve({ b64: dataUrl.split(',')[1], thumb: dataUrl });
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('الصورة دي مش مفهومة')); };
      img.src = url;
    });
  }
  function openShots() {
    if (!AI.key) { toast('وصّل المستشار بـ Gemini الأول (مجاني)'); return nav('ai'); }
    shotImgs = [];
    shotResult = null;
    $('#shots-replace').checked = false;
    paintShots();
    openDlg('#dlg-shots');
  }
  function paintShots() {
    $('#shots-thumbs').innerHTML = shotImgs.map((s, i) => `<span class="thumb"><img src="${s.thumb}" alt=""><button type="button" data-delshot="${i}" aria-label="شيل الصورة">×</button></span>`).join('')
      + (shotImgs.length < 4 ? `<label class="thumb add" for="shots-file"><span>📷</span><small>${shotImgs.length ? 'صورة كمان' : 'اختار صور'}</small></label>` : '');
    $('#shots-go').hidden = !!shotResult;
    $('#shots-go').disabled = !shotImgs.length;
    $('#shots-actions').hidden = !shotResult;
    const r = shotResult;
    if (!r) { $('#shots-out').innerHTML = ''; return; }
    let h = '';
    if (r.holdings.some(x => !baseValue(x))) h += `<p class="swarn">⚠️ ${r.hidden ? 'المبالغ مستخبية بنجوم (*****) في السكرين. في ثاندر دوس على زرار العين جنب «إجمالي الثروة» وصوّر تاني،' : 'فيه قيم مش ظاهرة في الصور.'} أو اكتب القيمة بإيدك في الخانة اللي تحت كل واحدة.</p>`;
    h += `<div class="field-label">لقيت ده${r.broker ? ' في ' + esc(r.broker) : ''} — راجعه قبل الحفظ</div>`;
    if (r.total > 0 || r.cash > 0) h += `<div class="st-rows">${r.total > 0 ? `<span><small>إجمالي الحساب</small>${money(r.total)}</span>` : ''}${r.cash > 0 ? `<span><small>كاش / قوة شرائية</small>${money(r.cash)}</span>` : ''}</div>`;
    h += r.holdings.map((x, i) => `<div class="sitem in"><div class="srow"><b class="grow">${esc(x.name)}${x.symbol ? ` <span class="tagc" dir="ltr">${esc(x.symbol)}</span>` : ''}</b>
        <span class="muted">${KIND_LABEL[x.kind] || ''}</span><button type="button" class="sdel" data-delhold-r="${i}" aria-label="شيل">×</button></div>
        <small class="snote">${[x.qty ? `${nf.format(x.qty)} سهم` : '', x.avg ? `متوسط ${nf.format(x.avg)}` : '', x.price ? `السعر ${nf.format(x.price)}` : '', x.changePct ? `${x.changePct > 0 ? '+' : ''}${x.changePct}%` : ''].filter(Boolean).join(' · ')}</small>
        <div class="srow"><input class="hval ${baseValue(x) ? '' : 'need'}" data-i="${i}" inputmode="decimal" value="${baseValue(x) || ''}" placeholder="القيمة كام؟" aria-label="القيمة">
          ${x.kind !== 'stock' ? `<input class="hrate" data-i="${i}" inputmode="decimal" value="${x.rate || ''}" placeholder="العائد السنوي %" aria-label="العائد السنوي">` : ''}</div></div>`).join('');
    if (r.insights.length) h += `<div class="field-label">📌 لاحظت</div><ul class="insights">${r.insights.map(n => `<li>${esc(n)}</li>`).join('')}</ul>`;
    $('#shots-out').innerHTML = h;
  }
  async function addShotFiles(files) {
    for (const f of [...files].slice(0, 4 - shotImgs.length)) {
      if (!f.type.startsWith('image/')) continue;
      try { shotImgs.push(await fileToJpeg(f)); } catch (e) { toast(e.message); }
    }
    shotResult = null;
    paintShots();
  }
  function cleanHolding(x) {
    const n = v => { const a = parseAmount(String(v ?? '')); return a > 0 ? a : 0; };
    const ch = parseFloat(String(x.changePct ?? '').replace(/[^\d.\-]/g, ''));
    return {
      kind: ['stock', 'fund', 'cash', 'other'].includes(x.kind) ? x.kind : 'other',
      name: String(x.name || '').trim().slice(0, 40), symbol: String(x.symbol || '').trim().toUpperCase().slice(0, 12),
      qty: n(x.qty), avg: n(x.avg), price: n(x.price), value: n(x.value), cost: n(x.cost), changePct: isFinite(ch) ? Math.round(ch * 100) / 100 : 0,
      rate: Math.min(100, n(x.annualRate)),
    };
  }
  async function runShots() {
    if (!shotImgs.length) return;
    const btn = $('#shots-go');
    btn.disabled = true;
    btn.innerHTML = 'بقرا الصور <span class="typing light"><i></i><i></i><i></i></span>';
    try {
      const parts = [{ text: 'دي السكرينات:' }, ...shotImgs.map(s => ({ inline_data: { mime_type: 'image/jpeg', data: s.b64 } }))];
      const out = await geminiJSON(SHOTS_PROMPT, parts, SHOTS_SCHEMA, { shape: '{"broker":"","hidden":false,"total":0,"cash":0,"holdings":[{"kind":"stock","name":"","symbol":"","qty":0,"avg":0,"price":0,"value":0,"cost":0,"changePct":0}],"insights":[""]}' });
      const holdings = (Array.isArray(out.holdings) ? out.holdings : []).map(cleanHolding).filter(x => x.name).slice(0, 60);
      const insights = (Array.isArray(out.insights) ? out.insights : []).map(s => String(s).trim()).filter(Boolean).slice(0, 8);
      const num = v => { const a = parseAmount(String(v ?? '')); return a > 0 ? a : 0; };
      if (!holdings.length && !insights.length) throw new AIError('مالقيتش بيانات محفظة في الصور دي. جرّب سكرين أوضح لصفحة المحفظة.', 0);
      shotResult = { broker: String(out.broker || '').slice(0, 30), hidden: !!out.hidden, total: num(out.total), cash: num(out.cash), holdings, insights };
    } catch (e) {
      $('#shots-out').innerHTML = `<p class="swarn">⚠️ ${esc(e.message || 'حصلت مشكلة')}</p>`;
      btn.disabled = false;
      btn.textContent = '✨ حلّل الصور';
      return;
    } finally {
      btn.disabled = false;
      btn.textContent = '✨ حلّل الصور';
      paintShots();
    }
  }
  function saveShots() {
    const r = shotResult;
    if (!r) return;
    if (!r.holdings.length && !(r.cash > 0)) return toast('مفيش حاجة تتحفظ');
    if (r.holdings.some(x => !baseValue(x))) return invalid('#shots-out', 'اكتب قيمة كل واحدة الأول (أو شيلها بـ ×)');
    const st = S.stocks;
    const keep = new Set();
    for (const x of r.holdings) {
      const ex = st.holdings.find(y => (x.symbol && y.symbol === x.symbol) || y.name === x.name);
      if (ex) {
        if (x.value && baseValue(ex) && ex.at) ex.hist = [...(ex.hist || []), { at: ex.at, value: baseValue(ex) }].slice(-30);
        ex.kind = x.kind; ex.name = x.name;
        for (const k of ['symbol', 'qty', 'avg', 'price', 'value', 'cost', 'changePct', 'rate']) if (x[k]) ex[k] = x[k];
        ex.at = Date.now();
        if (x.value && !x.price) ex.price = 0;
        keep.add(ex.id);
      } else {
        const id = uid();
        st.holdings.push({ id, ...x, at: Date.now(), hist: [] });
        keep.add(id);
      }
    }
    if ($('#shots-replace').checked) st.holdings = st.holdings.filter(y => keep.has(y.id));
    if (r.cash > 0) st.cash = r.cash;
    if (r.broker) st.broker = r.broker;
    if (r.insights.length) st.notes = r.insights;
    st.at = Date.now();
    shotImgs = []; shotResult = null;
    save();
    closeDlg('#dlg-shots');
    if (UI.view !== 'stocks') nav('stocks'); else render();
    toast('المحفظة اتحدّثت 📈');
  }

  /* --- للمستشار --- */
  function wealthContext() {
    const L = [];
    const g = goldTotals(), p = S.gold.prices;
    L.push('\n## الدهب');
    L.push(`سعر جرام 21: ${goldPrice(21) ? nn(goldPrice(21)) : 'مش متحدّث'}${p.at ? ` (اتحدّث ${dstr(new Date(p.at))}، ${p.source})` : ''}`);
    if (S.gold.items.length) {
      L.push(S.gold.items.map(x => `- ${x.name}: عيار ${x.karat}، ${r3(x.grams)} جم = ${nn(goldItemValue(x))}${x.cost ? ` (اشتراه بـ ${nn(x.cost)} في ${x.date})` : ''}`).join('\n'));
      L.push(`إجمالي الدهب: ${nn(g.value)}${g.cost ? ` — اتشرى بـ ${nn(g.cost)}` : ''}`);
    } else L.push('مفيش دهب متسجّل');
    const st = S.stocks, t = stocksTotals();
    L.push(`\n## الأسهم والاستثمار${st.broker ? ` (${st.broker})` : ''}${st.at ? ` — آخر تحديث ${dstr(new Date(st.at))}` : ''}`);
    if (st.holdings.length) {
      L.push(st.holdings.map(x => `- ${x.name}${x.symbol ? ` (${x.symbol})` : ''} [${KIND_LABEL[x.kind]}]: ${x.qty ? `${x.qty} × ` : ''}${x.price ? `سعر ${x.price}` : ''}${x.avg ? `، متوسط ${x.avg}` : ''} = ${nn(holdValue(x))}${x.changePct ? ` (${x.changePct}%)` : ''}${x.rate ? ` — عائد ${x.rate}% سنوي، بيكسب ≈ ${nn(dailyGain(x))} في اليوم` : ''}`).join('\n'));
    } else L.push('مفيش أسهم متسجّلة');
    L.push(`كاش في المحفظة: ${nn(st.cash)} — إجمالي المحفظة: ${nn(t.value)} — صافي التحويلات ليها من رصيده: ${nn(t.moved)}`);
    if (st.notes.length) L.push(`ملاحظات من آخر سكرين: ${st.notes.join('؛ ')}`);
    const w = wealthTotals();
    L.push(`\n## إجمالي الثروة: ${nn(w.total)} (كاش ${nn(w.cash)}، دهب ${nn(w.gold)}، أسهم ${nn(w.stocks)}، ليه برا ${nn(w.lent)}، عليه ${nn(w.borrowed)})`);
    return L.join('\n');
  }

  /* ---------- 🏆 المكافآت: نقاط + مستويات + أوسمة + تحديات + مكافآت لنفسك ---------- */
  const LEVELS = ['🌱 مبتدئ', '📒 بيسجّل', '🧮 منظّم', '🧠 فاهم في الفلوس', '💪 مسيطر', '🦅 صقر الفلوس', '💎 محترف', '👑 ملك الميزانية', '🏆 أسطورة', '🌟 أبو حنان الأعظم'];
  const lvlNeed = L => 50 * (L - 1) * L; // النقط المطلوبة للمستوى L
  function levelOf(xp) {
    let L = 1;
    while (L < LEVELS.length && xp >= lvlNeed(L + 1)) L++;
    return { L, name: LEVELS[L - 1], from: lvlNeed(L), to: L < LEVELS.length ? lvlNeed(L + 1) : null };
  }
  const BADGES = [
    { id: 'first_tx', icon: '✍️', name: 'أول خطوة', desc: 'سجّلت أول عملية', xp: 0, test: () => S.transactions.length >= 1 },
    { id: 'tx_50', icon: '📒', name: 'نَفَس طويل', desc: '50 عملية متسجلة', xp: 0, test: () => S.transactions.length >= 50 },
    { id: 'tx_200', icon: '📚', name: 'أرشيف كامل', desc: '200 عملية متسجلة', xp: 0, test: () => S.transactions.length >= 200 },
    { id: 'streak_3', icon: '🔥', name: 'ولّعت', desc: '3 أيام ورا بعض بتسجّل', xp: 0, test: () => R().best >= 3 },
    { id: 'streak_7', icon: '🔥', name: 'أسبوع نار', desc: '7 أيام ورا بعض', xp: 0, test: () => R().best >= 7 },
    { id: 'streak_30', icon: '☄️', name: 'شهر من غير ما تفوّت', desc: '30 يوم ورا بعض', xp: 0, test: () => R().best >= 30 },
    { id: 'smart', icon: '✨', name: 'بتكلم الذكاء', desc: 'سجّلت بالكلام لأول مرة', xp: 0, test: () => R().flags.smart },
    { id: 'tagger', icon: '🏷️', name: 'دقيق', desc: '10 عمليات ليها تفصيل', xp: 0, test: () => S.transactions.filter(t => t.tag).length >= 10 },
    { id: 'budget', icon: '🎯', name: 'عندك هدف', desc: 'حددت ميزانية للشهر', xp: 0, test: () => S.budget > 0 },
    { id: 'under_budget', icon: '🛡️', name: 'ملتزم', desc: 'قفلت شهر تحت الميزانية', xp: 0, test: () => Object.keys(R().keys).some(k => k.startsWith('budget_')) },
    { id: 'saver', icon: '🐷', name: 'حوّاش', desc: 'وفّرت 20% من دخلك في شهر', xp: 0, test: () => Object.keys(R().keys).some(k => k.startsWith('save20_')) },
    { id: 'debt_free', icon: '🕊️', name: 'خالص', desc: 'سدّدت كل اللي عليك', xp: 80, test: () => S.debts.some(d => d.dir === 'borrowed') && !S.debts.some(d => d.dir === 'borrowed' && remainingOf(d) > 0) },
    { id: 'collector', icon: '🤲', name: 'حقك رجع', desc: 'حد رجّعلك سلفة كاملة', xp: 40, test: () => S.debts.some(d => d.dir === 'lent' && remainingOf(d) <= 0) },
    { id: 'gold', icon: '🟡', name: 'دهبك في الحفظ', desc: 'سجّلت دهبك', xp: 0, test: () => S.gold.items.length > 0 },
    { id: 'investor', icon: '📈', name: 'مستثمر', desc: 'سجّلت محفظتك', xp: 0, test: () => S.stocks.holdings.length > 0 },
    { id: 'advisor', icon: '🤖', name: 'بتسأل', desc: 'سألت المستشار المالي', xp: 0, test: () => R().flags.advisor },
    { id: 'backup', icon: '💾', name: 'حريص', desc: 'خدت نسخة احتياطية', xp: 0, test: () => R().flags.backup },
    { id: 'pin', icon: '🔒', name: 'خزنة', desc: 'قفلت التطبيق برقم سري', xp: 0, test: () => !!LOCK },
  ];
  const R = () => S.rewards;
  let rewardQueue = [], celebrateTimer = 0;
  function activeDays() {
    const set = new Set();
    for (const t of S.transactions) if (t.at > 1e12) set.add(dstr(new Date(t.at)));
    for (const d of S.debts) if (d.at > 1e12) set.add(dstr(new Date(d.at)));
    for (const t of S.transfers) if (t.at > 1e12) set.add(dstr(new Date(t.at)));
    return set;
  }
  function streakNow(days = activeDays()) {
    const d = new Date();
    if (!days.has(dstr(d))) d.setDate(d.getDate() - 1); // لو لسه ماسجلتش النهارده، السلسلة لسه ماتقطعتش
    let n = 0;
    while (days.has(dstr(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function bestStreak(days) {
    const arr = [...days].sort();
    let best = 0, run = 0, prev = null;
    for (const s of arr) {
      const cur = parseDate(s);
      run = prev && (cur - prev) / 86400000 === 1 ? run + 1 : 1;
      best = Math.max(best, run);
      prev = cur;
    }
    return best;
  }
  function weekStart(d = new Date()) { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 1) % 7)); return dstr(x); } // الأسبوع بيبدأ السبت
  function gain(key, xp, label, kind = 'xp') {
    const r = R();
    if (key && r.keys[key]) return false;
    if (key) r.keys[key] = Date.now();
    if (xp) r.xp += xp;
    r.log.unshift({ at: Date.now(), xp, label });
    r.log = r.log.slice(0, 60);
    rewardQueue.push({ xp, label, kind });
    return true;
  }
  /* بيتنده بعد أي حفظ: بيحسب النقط الجديدة والأوسمة */
  function rewardsTick() {
    const r = R();
    const before = levelOf(r.xp).L;
    // 💰 النقط على الفلوس الحقيقية بس: نقطة لكل 100 جنيه دخل أو تحويش، مش على المصاريف
    const P = v => Math.max(1, Math.round(v / 100));
    let incN = 0, incXp = 0;
    for (const t of S.transactions) {
      if (t.type !== 'income' || r.keys['inc_' + t.id]) continue;
      r.keys['inc_' + t.id] = Date.now(); incN++; incXp += P(t.amount);
    }
    if (incXp) { r.xp += incXp; r.log.unshift({ at: Date.now(), xp: incXp, label: incN === 1 ? 'دخل جديد 💰' : `${incN} دخل جديد 💰` }); rewardQueue.push({ xp: incXp, label: 'دخل', kind: 'xp' }); }
    for (const t of S.transfers) {
      if (!isInv(t.to) || isInv(t.from) || r.keys['sav_' + t.id]) continue;
      gain('sav_' + t.id, P(t.amount), `حوّشت ${nf.format(t.amount)} في ${endLabel(t.to)} 🐷`, 'xp');
    }
    const days = activeDays();
    r.streak = streakNow(days);
    r.best = Math.max(r.best, bestStreak(days), r.streak);
    // الأسابيع اللي خلصت: دخلك كان أكتر من مصاريفك
    for (let i = 1; i <= 8; i++) {
      const ws = weekStart(new Date(Date.now() - i * 7 * 86400000)), we = weekStart(new Date(Date.now() - (i - 1) * 7 * 86400000));
      if (r.keys['wk_' + ws]) continue;
      const w = sums(S.transactions.filter(t => t.date >= ws && t.date < we));
      if (w.inc > 0 && w.inc > w.exp) gain('wk_' + ws, 50, `أسبوع ${fmtDay(ws)}: دخلك كان أكتر من مصاريفك 💪`, 'challenge');
    }
    // الشهور اللي خلصت: اللي وفّرته فعلاً + تحت الميزانية + وفّرت 20%
    const cur = curYM();
    const months = new Set(S.transactions.map(t => t.date.slice(0, 7)));
    for (const ym of months) {
      if (ym >= cur) continue;
      const s = sums(monthTx(ym));
      if (s.inc - s.exp > 0) gain('saved_' + ym, P(s.inc - s.exp), `وفّرت ${nf.format(r2(s.inc - s.exp))} في ${monthLabel(ym)} 🐷`, 'challenge');
      if (S.budget > 0 && s.exp > 0 && s.exp <= S.budget) gain('budget_' + ym, 100, `قفلت ${monthLabel(ym)} تحت الميزانية 🛡️`, 'challenge');
      if (s.inc > 0 && (s.inc - s.exp) / s.inc >= 0.2) gain('save20_' + ym, 100, `وفّرت ${pct((s.inc - s.exp) / s.inc)} في ${monthLabel(ym)} 🐷`, 'challenge');
    }
    for (const b of BADGES) {
      if (r.keys['badge_' + b.id]) continue;
      let ok = false;
      try { ok = b.test(); } catch (e) { ok = false; }
      if (ok) { r.keys['badge_' + b.id] = Date.now(); r.xp += b.xp; r.log.unshift({ at: Date.now(), xp: b.xp, label: `وسام ${b.name} ${b.icon}` }); rewardQueue.push({ xp: b.xp, label: `${b.icon} وسام جديد: ${b.name}`, kind: 'badge' }); }
    }
    const after = levelOf(r.xp);
    if (after.L > before) rewardQueue.push({ xp: 0, label: `مستوى جديد! ${after.name}`, kind: 'level' });
    r.log = r.log.slice(0, 60);
    if (rewardQueue.length) { clearTimeout(celebrateTimer); celebrateTimer = setTimeout(celebrate, 350); }
  }
  function markFlag(name) { if (!R().flags[name]) { R().flags[name] = true; save(); } }
  function celebrate() {
    const q = rewardQueue;
    rewardQueue = [];
    if (!q.length || UI.firstRun) return;
    const xp = q.reduce((a, e) => a + e.xp, 0);
    const big = q.find(e => e.kind === 'level') || q.find(e => e.kind === 'badge') || q.find(e => e.kind === 'challenge');
    if (big) {
      confetti();
      showReward(big.kind === 'level' ? '🎉' : big.kind === 'badge' ? '🏅' : '💪', big.label, xp ? `+${xp} نقطة` : '');
    } else if (xp) {
      toast(`+${xp} نقطة 💰`);
    }
    if (UI.view === 'home' || UI.view === 'rewards') render();
  }
  function showReward(icon, title, sub) {
    let el = $('#reward-pop');
    if (!el) { el = document.createElement('div'); el.id = 'reward-pop'; el.className = 'reward-pop'; document.body.appendChild(el); }
    el.innerHTML = `<span class="rp-icon">${icon}</span><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 3200);
  }
  function confetti() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = document.createElement('canvas');
    c.className = 'confetti';
    const W = c.width = innerWidth * devicePixelRatio, H = c.height = innerHeight * devicePixelRatio;
    document.body.appendChild(c);
    const ctx = c.getContext('2d');
    const colors = ['#14b8a6', '#fbbf24', '#f43f5e', '#6366f1', '#22c55e', '#f97316'];
    const ps = Array.from({ length: 140 }, () => ({
      x: W / 2 + (Math.random() - .5) * W * .3, y: H * .35, vx: (Math.random() - .5) * 18 * devicePixelRatio, vy: (-Math.random() * 16 - 6) * devicePixelRatio,
      s: (5 + Math.random() * 6) * devicePixelRatio, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: colors[(Math.random() * colors.length) | 0],
    }));
    const t0 = performance.now();
    (function frame(t) {
      const k = (t - t0) / 1800;
      ctx.clearRect(0, 0, W, H);
      for (const p of ps) {
        p.vy += .45 * devicePixelRatio; p.x += p.vx; p.y += p.vy; p.vx *= .99; p.r += p.vr;
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - k); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore();
      }
      if (k < 1) requestAnimationFrame(frame); else c.remove();
    })(t0);
  }

  function rewardsHomeCard() {
    const r = R(), lv = levelOf(r.xp);
    const prog = lv.to ? (r.xp - lv.from) / (lv.to - lv.from) : 1;
    const today = activeDays().has(today_());
    return `<button type="button" class="card rw-home" data-view="rewards">
      <div class="rw-top"><span class="rw-lvl">${lv.name}</span><span class="rw-streak ${r.streak ? 'on' : ''}">🔥 ${r.streak} ${r.streak === 1 ? 'يوم' : 'أيام'}</span></div>
      <div class="bar rw-bar"><i style="width:${Math.min(100, prog * 100)}%"></i></div>
      <div class="rw-sub"><span>⭐ ${nf.format(r.xp)} نقطة${lv.to ? ` — فاضل ${nf.format(lv.to - r.xp)} للمستوى الجاي` : ''}</span><span>💰 النقط على الدخل والتحويش بس</span></div>
    </button>`;
  }
  const today_ = () => today();
  function renderRewards() {
    const r = R(), lv = levelOf(r.xp);
    const prog = lv.to ? (r.xp - lv.from) / (lv.to - lv.from) : 1;
    const days = activeDays();
    const ws = weekStart();
    const weekDays = [...days].filter(d => d >= ws).length;
    const avail = r.xp - r.spent;
    const ym = curYM(), s = sums(monthTx(ym));
    const earned = BADGES.filter(b => r.keys['badge_' + b.id]).length;
    let h = `<section class="card rw-hero">
      <div class="rw-big">${lv.name.split(' ')[0]}</div>
      <h3>${lv.name.split(' ').slice(1).join(' ')} — مستوى ${lv.L}</h3>
      <div class="bar rw-bar"><i style="width:${Math.min(100, prog * 100)}%"></i></div>
      <p class="muted">⭐ ${nf.format(r.xp)} نقطة${lv.to ? ` · فاضل ${nf.format(lv.to - r.xp)} لـ ${LEVELS[lv.L]}` : ' · وصلت لأعلى مستوى!'}</p>
      <div class="rw-stats"><span><b>🔥 ${r.streak}</b><small>أيام ورا بعض</small></span><span><b>🏅 ${earned}/${BADGES.length}</b><small>وسام</small></span><span><b>🎁 ${nf.format(Math.max(0, avail))}</b><small>نقطة تصرفها</small></span></div>
    </section>`;
    // تحديات
    const we = sums(S.transactions.filter(t => t.date >= ws));
    const chal = [
      { icon: '📅', name: 'خلّي دخلك أكتر من مصاريفك الأسبوع ده', xp: 50, done: false, p: we.inc > 0 ? Math.min(1, we.inc / Math.max(1, we.exp)) : 0, txt: we.inc || we.exp ? `دخل ${amtText(we.inc)} · مصاريف ${amtText(we.exp)}` : 'لسه مفيش حاجة الأسبوع ده', bad: we.exp > we.inc && we.inc > 0 },
      { icon: '💰', name: `وفّر من دخل ${monthName(ym)}`, xp: Math.max(0, Math.round((s.inc - s.exp) / 100)), done: false, p: s.inc > 0 ? Math.max(0, Math.min(1, (s.inc - s.exp) / s.inc)) : 0, txt: s.inc > 0 ? (s.inc >= s.exp ? `موفّر ${amtText(s.inc - s.exp)} لحد دلوقتي — بتنزل نقطها آخر الشهر` : 'مصاريفك عدّت دخلك الشهر ده 😕') : 'سجّل دخلك الأول', bad: s.exp > s.inc && s.inc > 0 },
      S.budget > 0
        ? { icon: '🛡️', name: `خليك تحت ميزانية ${monthName(ym)}`, xp: 100, done: false, p: Math.min(1, s.exp / S.budget), txt: s.exp <= S.budget ? `صرفت ${amtText(s.exp)} من ${amtText(S.budget)} — كمّل كده` : 'عدّيت الميزانية الشهر ده 😕', bad: s.exp > S.budget }
        : { icon: '🎯', name: 'حدد ميزانية للشهر', xp: 100, done: false, p: 0, txt: 'من الإعدادات ⚙️ — وقفّل الشهر تحتها' },
      { icon: '🐷', name: `وفّر 20% من دخل ${monthName(ym)}`, xp: 100, done: false, p: s.inc > 0 ? Math.max(0, Math.min(1, ((s.inc - s.exp) / s.inc) / 0.2)) : 0, txt: s.inc > 0 ? `موفّر ${pct(Math.max(0, (s.inc - s.exp) / s.inc))} لحد دلوقتي` : 'سجّل دخلك الأول' },
    ];
    h += `<section class="card"><div class="card-head"><h3>💪 التحديات</h3><small>النقط بتنزل لما تخلص</small></div>
      ${chal.map(c => `<div class="chal ${c.done ? 'done' : ''} ${c.bad ? 'bad' : ''}"${c.go ? ` data-view="${c.go}" role="button"` : ''}>
        <span class="chal-ic">${c.done ? '✅' : c.icon}</span>
        <div class="grow"><div class="chal-top"><b>${esc(c.name)}</b><span class="chal-xp">+${c.xp}</span></div>
        <div class="bar"><i style="width:${(c.done ? 1 : c.p) * 100}%"></i></div><small>${c.done ? 'خلّصته 🎉' : esc(c.txt)}</small></div></div>`).join('')}
    </section>`;
    // مكافآت لنفسك
    const goals = r.goals.filter(g => !g.done), doneGoals = r.goals.filter(g => g.done);
    h += `<section class="card"><div class="card-head"><h3>🎁 كافئ نفسك</h3><small>اصرف نقطك على حاجة بتحبها</small></div>
      ${goals.length ? goals.map(g => {
        const ok = avail >= g.cost;
        return `<div class="goal ${ok ? 'ready' : ''}"><div class="grow"><b>${esc(g.name)}</b>
          <div class="bar"><i style="width:${Math.min(100, (avail / g.cost) * 100)}%"></i></div>
          <small>${ok ? 'تستاهلها! 🎉' : `فاضل ${nf.format(g.cost - avail)} نقطة`}</small></div>
          <div class="goal-act">${ok ? `<button type="button" class="btn primary" data-redeem="${g.id}">خدها 🎁</button>` : `<span class="goal-cost">${nf.format(g.cost)} ⭐</span>`}
          <button type="button" class="sdel" data-delgoal="${g.id}" aria-label="شيل">×</button></div></div>`;
      }).join('') : `<p class="muted">حط حاجة نفسك فيها، ولما تجمع نقطها تكافئ نفسك بيها بضمير مرتاح 😎</p>`}
      <div class="goal-add">
        <input id="goal-name" maxlength="40" placeholder="مثلاً: عشا برا 🍕">
        <input id="goal-cost" inputmode="numeric" placeholder="نقط" maxlength="6">
        <button type="button" class="btn primary" id="goal-save">ضيف</button>
      </div>
      <div class="chips grid goal-ideas">${[['☕ قهوة حلوة', 100], ['🍕 عشا برا', 300], ['🎬 خروجة', 500], ['🎁 حاجة نفسي فيها', 1000]].map(([n, c]) => `<button type="button" class="chip" data-goalidea="${n}|${c}">${n} · ${c}</button>`).join('')}</div>
      ${doneGoals.length ? `<p class="hint" style="margin-top:8px">خدت قبل كده: ${doneGoals.slice(-5).map(g => esc(g.name)).join('، ')}</p>` : ''}
    </section>`;
    // الأوسمة
    h += `<section class="card"><div class="card-head"><h3>🏅 الأوسمة</h3><small>${earned} من ${BADGES.length}</small></div>
      <div class="badges">${BADGES.map(b => { const on = !!r.keys['badge_' + b.id]; return `<div class="badge ${on ? 'on' : ''}"><span>${on ? b.icon : '🔒'}</span><b>${esc(b.name)}</b><small>${esc(b.desc)}</small></div>`; }).join('')}</div></section>`;
    // إزاي تكسب نقط
    h += `<section class="card"><div class="card-head"><h3>⭐ إزاي تكسب نقط</h3></div><ul class="insights">
      <li>💰 كل 100 جنيه دخل: <b>+1</b> نقطة</li><li>🐷 كل 100 جنيه تحوّشها في ثاندر/كلاودز: <b>+1</b></li>
      <li>📆 آخر كل شهر: نقطة لكل 100 جنيه وفّرتها فعلاً + <b>100</b> لو تحت الميزانية + <b>100</b> لو وفّرت 20%</li>
      <li>📅 كل أسبوع دخلك فيه أكتر من مصاريفك: <b>+50</b></li><li>🚫 المصاريف مالهاش نقط — النقط على اللي بتكسبه وتحوّشه بس 😉</li></ul></section>`;
    if (r.log.length) {
      h += `<details class="card moves"><summary>📜 آخر النقط اللي كسبتها</summary><ul>${r.log.slice(0, 25).map(e => `<li><span>${dayLabel(dstr(new Date(e.at)))} · ${esc(e.label)}</span><b class="${e.xp < 0 ? 'down' : 'up'}">${e.xp > 0 ? '+' : ''}${e.xp}</b></li>`).join('')}</ul></details>`;
    }
    $('#view-rewards').innerHTML = h;
  }
  function addGoal(name, cost) {
    name = String(name || '').trim().slice(0, 40);
    cost = Math.round(parseAmount(String(cost)));
    if (!name) return invalid('#goal-name', 'اكتب المكافأة');
    if (!(cost > 0)) return invalid('#goal-cost', 'كام نقطة؟');
    R().goals.push({ id: uid(), name, cost, done: false, at: Date.now() });
    save(); render(); toast('المكافأة اتضافت 🎁 يلا جمّع نقطها');
  }
  async function redeemGoal(id) {
    const r = R(), g = r.goals.find(x => x.id === id);
    if (!g || r.xp - r.spent < g.cost) return;
    if (!(await ask(`تصرف ${nf.format(g.cost)} نقطة على «${g.name}»؟`, 'أيوه، أستاهلها 🎉', false))) return;
    r.spent += g.cost; g.done = true; g.doneAt = Date.now();
    r.log.unshift({ at: Date.now(), xp: -g.cost, label: `صرفت على ${g.name} 🎁` });
    save(); render(); confetti(); showReward('🎁', `استمتع بـ ${g.name}!`, 'إنت تستاهل — كمّل كده 💪');
  }

  /* ---------- 💼 الحسابات (كاش / فيزا / ...) والتحويلات بينها وبين ثاندر ---------- */
  const DEF_ACC = 'cash';
  const accById = id => S.accounts.find(a => a.id === id) || S.accounts[0];
  const isInv = id => typeof id === 'string' && id.startsWith('inv:');
  function endLabel(id) {
    if (isInv(id)) {
      if (id === 'inv:cash') return `📈 ${S.stocks.broker || 'ثاندر'} — رصيد المحفظة`;
      const h = S.stocks.holdings.find(x => 'inv:' + x.id === id);
      return h ? `${h.kind === 'fund' ? '☁️' : '📈'} ${h.name}` : '📈 استثمار';
    }
    const a = accById(id);
    return `${a.icon} ${a.name}`;
  }
  function accBal(id) {
    const a = S.accounts.find(x => x.id === id);
    if (!a) return 0;
    const def = S.accounts[0].id;
    let b = (id === def ? S.opening : 0) + (a.adj || 0);
    for (const t of S.transactions) if ((t.acc || def) === id) b += t.type === 'income' ? t.amount : -t.amount;
    for (const d of S.debts) {
      if ((d.acc || def) !== id) continue;
      const paid = paidOf(d);
      if (d.dir === 'lent') b += (d.affects ? -d.amount : 0) + paid;
      else b += (d.affects ? d.amount : 0) - paid;
    }
    if (id === def) {
      for (const g of S.gold.items) if (g.fromCash && g.cost > 0) b -= g.cost;
      for (const m of S.stocks.moves) if (!m.tf) b -= m.amount;
    }
    for (const t of S.transfers) {
      if (t.from === id) b -= t.amount;
      if (t.to === id) b += t.amount;
    }
    return r2(b);
  }
  function accOptions(sel, withInv) {
    let o = S.accounts.map(a => `<option value="${a.id}" ${a.id === sel ? 'selected' : ''}>${esc(a.icon)} ${esc(a.name)}</option>`).join('');
    if (withInv) {
      o += `<optgroup label="الاستثمار">`;
      o += `<option value="inv:cash" ${sel === 'inv:cash' ? 'selected' : ''}>${esc(endLabel('inv:cash'))}</option>`;
      o += S.stocks.holdings.map(h => `<option value="inv:${h.id}" ${sel === 'inv:' + h.id ? 'selected' : ''}>${esc(endLabel('inv:' + h.id))}</option>`).join('');
      o += `</optgroup>`;
    }
    return o;
  }
  function accChips(sel) {
    return S.accounts.map(a => `<button type="button" class="acc-chip ${a.id === sel ? 'on' : ''}" data-acc="${a.id}"><span>${esc(a.icon)}</span><b>${esc(a.name)}</b><small>${money(accBal(a.id))}</small></button>`).join('');
  }
  function matchAcc(name) {
    const n = String(name || '').trim();
    if (!n) return null;
    const norm = s => s.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
    const nn_ = norm(n);
    if (/ثاندر|thndr|كلاود/.test(nn_)) return null;
    return S.accounts.find(a => norm(a.name) === nn_) || S.accounts.find(a => norm(a.name).includes(nn_) || nn_.includes(norm(a.name)))
      || (/فيزا|بنك|كارت|visa|بطاق|حساب|انستا/.test(nn_) ? S.accounts.find(a => a.id === 'bank') : null)
      || (/كاش|جيب|نقد|فلوس معايا/.test(nn_) ? S.accounts.find(a => a.id === 'cash') : null) || null;
  }

  /* التحويل: بيأثر على الحسابات، ولو فيه ثاندر بيحدّث رصيده */
  function invAdjust(id, delta) {
    if (id === 'inv:cash') { S.stocks.cash = Math.max(0, r2(S.stocks.cash + delta)); return; }
    const h = S.stocks.holdings.find(x => 'inv:' + x.id === id);
    if (!h) return;
    const cur = holdValue(h);
    h.value = Math.max(0, r2(cur + delta)); h.price = 0; h.at = Date.now();
  }
  function applyTransfer(t, sign = 1) {
    if (isInv(t.from)) invAdjust(t.from, -t.amount * sign);
    if (isInv(t.to)) invAdjust(t.to, t.amount * sign);
    const toInv = isInv(t.to) && !isInv(t.from), fromInv = isInv(t.from) && !isInv(t.to);
    if (sign > 0 && (toInv || fromInv)) S.stocks.moves.push({ id: uid(), amount: toInv ? t.amount : -t.amount, date: t.date, note: t.note || 'تحويل', tf: t.id });
    if (sign < 0) S.stocks.moves = S.stocks.moves.filter(m => m.tf !== t.id);
  }
  function transferEvents(ym) {
    const ev = S.transfers.map(t => ({ trf: t.id, date: t.date, at: t.at || 0, amount: t.amount, title: `${endLabel(t.from)} ← ${endLabel(t.to)}`, sub: t.note, from: t.from, to: t.to }));
    return ym ? ev.filter(e => e.date.startsWith(ym)) : ev;
  }
  function trfRow(e, showDate = false) {
    const sub = [showDate ? dayLabel(e.date) : '', esc(e.sub)].filter(Boolean).join(' · ');
    return `<button type="button" class="tx" data-trf="${e.trf}"><span class="ic trf-ic">🔁</span>
      <span class="tx-main"><b>تحويل <span class="tagc trf-tag">${esc(endLabel(e.from))} ← ${esc(endLabel(e.to))}</span></b>${sub ? `<small>${sub}</small>` : ''}</span>
      <span class="tx-amt">${money(e.amount)}</span></button>`;
  }

  let editTrf = null;
  const TRF_PRESETS = [
    ['🏧 سحبت كاش من الفيزا', 'bank', 'cash'],
    ['💳 حطيت كاش في الفيزا', 'cash', 'bank'],
    ['☁️ حوّلت لكلاودز', 'bank', 'fund'],
    ['📈 سحبت من ثاندر', 'inv:cash', 'bank'],
  ];
  function openTransfer(id, preset) {
    const t = id ? S.transfers.find(x => x.id === id) : null;
    editTrf = t;
    const fund = S.stocks.holdings.find(h => h.kind === 'fund');
    const resolve = v => v === 'fund' ? (fund ? 'inv:' + fund.id : 'inv:cash') : (S.accounts.some(a => a.id === v) || isInv(v) ? v : S.accounts[0].id);
    const from = t ? t.from : resolve(preset?.[0] || 'bank');
    const to = t ? t.to : resolve(preset?.[1] || 'cash');
    $('#trf-title').textContent = t ? 'تعديل التحويل' : '🔁 تحويل فلوس';
    $('#trf-from').innerHTML = accOptions(from, true);
    $('#trf-to').innerHTML = accOptions(to, true);
    $('#trf-amount').value = t ? t.amount : '';
    $('#trf-fee').value = '';
    $('#trf-date').value = t ? t.date : today();
    $('#trf-note').value = t ? t.note : '';
    $('#trf-del').hidden = !t;
    $('#trf-presets').innerHTML = t ? '' : TRF_PRESETS.map((p, i) => `<button type="button" class="chip" data-trfp="${i}">${p[0]}</button>`).join('');
    paintTrf();
    openDlg('#dlg-transfer');
    if (!t) setTimeout(() => $('#trf-amount').focus(), 80);
  }
  function paintTrf() {
    const from = $('#trf-from').value;
    $('#trf-fee-wrap').hidden = isInv(from) || !!editTrf;
    $('#trf-bal').textContent = isInv(from) ? '' : `رصيد ${accById(from).name} دلوقتي: ${S.hide ? '***' : nf.format(accBal(from))} ${S.currency}`;
  }
  function submitTransfer() {
    const from = $('#trf-from').value, to = $('#trf-to').value;
    const amount = parseAmount($('#trf-amount').value);
    if (from === to) return invalid('#trf-to', 'اختار مكان تاني تحوّل له');
    if (!(amount > 0)) return invalid('#trf-amount-wrap', 'اكتب المبلغ');
    const feeRaw = $('#trf-fee').value.trim(), fee = feeRaw ? parseAmount(feeRaw) : 0;
    if (feeRaw && !(fee >= 0)) return invalid('#trf-fee', 'اكتب رقم صحيح');
    const date = $('#trf-date').value || today(), note = $('#trf-note').value.trim().slice(0, 80);
    const wasEdit = !!editTrf;
    if (editTrf) { applyTransfer(editTrf, -1); Object.assign(editTrf, { from, to, amount, date, note }); applyTransfer(editTrf, 1); }
    else {
      const t = { id: uid(), from, to, amount: r2(amount), date, note, at: Date.now() };
      S.transfers.push(t);
      applyTransfer(t, 1);
      if (fee > 0 && !isInv(from)) {
        const other = S.categories.find(c => c.type === 'expense' && c.fixed);
        S.transactions.push({ id: uid(), type: 'expense', amount: r2(fee), catId: other.id, tag: 'رسوم تحويل', note: `${endLabel(from)} ← ${endLabel(to)}`, date, acc: from, at: Date.now() });
      }
    }
    S.onboarded = true;
    save(); closeDlg('#dlg-transfer'); render();
    toast(wasEdit ? 'اتعدّل ✓' : `اتحوّل ${S.hide ? '' : nf.format(amount) + ' '}✓`);
  }
  async function deleteTransfer() {
    if (!editTrf || !(await ask('تمسح التحويل ده؟ (هيرجع كل رصيد زي ما كان)'))) return;
    applyTransfer(editTrf, -1);
    S.transfers = S.transfers.filter(t => t.id !== editTrf.id);
    save(); closeDlg('#dlg-transfer'); render(); toast('اتمسح');
  }

  /* ظبط الأرصدة + حسابات جديدة */
  function openAccounts() {
    $('#acc-list').innerHTML = S.accounts.map(a => {
      const used = S.transactions.some(t => t.acc === a.id) || S.transfers.some(t => t.from === a.id || t.to === a.id) || S.debts.some(d => d.acc === a.id);
      return `<div class="qrow"><span>${esc(a.icon)} ${esc(a.name)}<small>محسوب دلوقتي: ${S.hide ? '***' : nf.format(accBal(a.id))}</small></span>
        <input class="qv acc-real" data-a="${a.id}" inputmode="decimal" value="${accBal(a.id)}">
        ${a.id === S.accounts[0].id || used ? '<span class="sdel"></span>' : `<button type="button" class="sdel" data-delacc="${a.id}" aria-label="مسح">×</button>`}</div>`;
    }).join('');
    $('#acc-new-name').value = '';
    $('#acc-new-icon').value = '👛';
    openDlg('#dlg-accounts');
  }
  function saveAccounts() {
    let changed = 0;
    for (const inp of $$('#acc-list .acc-real')) {
      const v = parseAmount(inp.value || '0');
      if (isNaN(v)) return invalid('#acc-list', 'فيه رقم مش مظبوط');
      const a = S.accounts.find(x => x.id === inp.dataset.a);
      const diff = r2(v - accBal(a.id));
      if (diff) { a.adj = r2((a.adj || 0) + diff); changed++; }
    }
    const name = $('#acc-new-name').value.trim().slice(0, 24);
    if (name) {
      if (S.accounts.some(a => a.name === name)) return invalid('#acc-new-name', 'الحساب ده موجود');
      S.accounts.push({ id: uid(), name, icon: ($('#acc-new-icon').value.trim() || '👛').slice(0, 8), adj: 0 });
      changed++;
    }
    S.onboarded = true;
    save(); closeDlg('#dlg-accounts'); render();
    toast(changed ? 'الأرصدة اتظبطت ✓' : 'مفيش تغيير');
  }
  function accountsCard() {
    const invTotal = stocksTotals().value;
    return `<section class="card acc-card"><div class="card-head"><h3>💼 فلوسك فين؟</h3><button type="button" class="link" id="acc-open">✏️ ظبط الأرصدة</button></div>
      <div class="acc-rows">${S.accounts.map(a => `<button type="button" class="acc-row" data-accview="${a.id}"><span class="acc-ic">${esc(a.icon)}</span><span class="grow">${esc(a.name)}</span>${money(accBal(a.id))}</button>`).join('')}
      ${invTotal || S.stocks.holdings.length ? `<button type="button" class="acc-row" data-view="stocks"><span class="acc-ic">📈</span><span class="grow">${esc(S.stocks.broker || 'ثاندر')} (استثمار)</span>${money(invTotal)}</button>` : ''}</div>
      <button type="button" class="btn block trf-btn" data-trfopen="1">🔁 حوّل فلوس من مكان لمكان</button>
    </section>`;
  }

  /* ---------- events ---------- */
  document.addEventListener('click', async e => {
    const t = e.target.closest('button, a');
    if (!t) return;
    const ds = t.dataset;

    if (ds.k) return padKey(ds.k);
    if (ds.aiAsk) return startAsk(ds.aiAsk);
    if (ds.quick) { const q = QUICK.find(x => x.id === ds.quick); return q && askAI(q.prompt); }
    if (ds.redeem) return redeemGoal(ds.redeem);
    if (ds.delgoal) { if (!(await ask('تشيل المكافأة دي؟'))) return; R().goals = R().goals.filter(g => g.id !== ds.delgoal); save(); return render(); }
    if (ds.goalidea) { const [n, c] = ds.goalidea.split('|'); $('#goal-name').value = n; $('#goal-cost').value = c; return; }
    if (ds.acc && t.closest('#tx-accs')) { txAcc = ds.acc; $$('#tx-accs .acc-chip').forEach(b => b.classList.toggle('on', b.dataset.acc === txAcc)); return; }
    if (ds.accview) { UI.txAcc = ds.accview; UI.txCat = null; UI.txTag = null; UI.txType = 'all'; return nav('tx'); }
    if (ds.trfopen) return openTransfer(null, ds.trfopen === 'toinv' ? ['bank', 'inv:cash'] : null);
    if (ds.trfp) { const pr = TRF_PRESETS[+ds.trfp]; const fund = S.stocks.holdings.find(h => h.kind === 'fund'); const res = v => v === 'fund' ? (fund ? 'inv:' + fund.id : 'inv:cash') : v; $('#trf-from').value = res(pr[1]); $('#trf-to').value = res(pr[2]); paintTrf(); return $('#trf-amount').focus(); }
    if (ds.trf) return openTransfer(ds.trf);
    if (ds.delacc) {
      if (!(await ask('تمسح الحساب ده؟'))) return;
      const a = S.accounts.find(x => x.id === ds.delacc);
      if (a && a.adj) S.accounts[0].adj = r2((S.accounts[0].adj || 0) + a.adj);
      S.accounts = S.accounts.filter(x => x.id !== ds.delacc);
      save(); render(); return openAccounts();
    }
    if (ds.gold) return openGold(ds.gold);
    if (ds.hold) return openHold(ds.hold);
    if (ds.delshot) { shotImgs.splice(+ds.delshot, 1); shotResult = null; return paintShots(); }
    if (ds.delholdR) { shotResult.holdings.splice(+ds.delholdR, 1); return paintShots(); }
    if (ds.delmove) {
      if (!(await ask('تمسح التحويل ده؟'))) return;
      S.stocks.moves = S.stocks.moves.filter(m => m.id !== ds.delmove);
      save(); return render();
    }
    if (t.closest('#gold-karat')) { goldKarat = +ds.v; return paintGoldForm(); }
    if (t.closest('#hold-kind')) { holdKind = ds.v; return $$('#hold-kind button').forEach(b => b.classList.toggle('on', b.dataset.v === holdKind)); }
    if (t.closest('#move-dir')) { moveDir = +ds.v; return $$('#move-dir button').forEach(b => b.classList.toggle('on', +b.dataset.v === moveDir)); }
    if (ds.stype) {
      const it = smartItems[+ds.stype];
      it.type = it.type === 'income' ? 'expense' : 'income';
      const g = it.catKey.startsWith('new:') ? null : guessCat(it.type, (S.categories.find(c => c.id === it.catKey) || {}).name);
      it.catKey = (g || S.categories.find(c => c.type === it.type && c.fixed)).id;
      return paintSmart();
    }
    if (ds.sdel) { smartItems.splice(+ds.sdel, 1); return paintSmart(); }
    if (ds.tag && t.closest('.tagcard')) { UI.txTag = UI.txTag === ds.tag ? null : ds.tag; return renderTx(); }
    if (ds.retry) {
      const i = +ds.retry, prev = AI.chat[i - 1];
      if (aiBusy || !prev || prev.role !== 'user') return;
      AI.chat.splice(i - 1, 2);
      return askAI(prev.text);
    }
    if (ds.view) return nav(ds.view);
    if (t.id === 'fab') return UI.view === 'debts' ? openDebt(null, UI.debtDir) : UI.view === 'gold' ? openGold() : UI.view === 'stocks' ? openShots() : openTx(null, 'expense');
    if (ds.add) return openTx(null, ds.add);
    if (ds.go) { if (ds.dir) UI.debtDir = ds.dir; return nav(ds.go); }
    if (ds.tx) return openTx(ds.tx);
    if (ds.cat && t.closest('.legend')) { UI.txCat = ds.cat; UI.txTag = null; UI.txType = 'all'; return nav('tx'); }
    if (ds.month) { UI.month = ds.month; UI.period = 'month'; try { localStorage.setItem('abuhanan.period', 'month'); } catch (e) { /* ignore */ } window.scrollTo(0, 0); return render(); }
    if (ds.period) { UI.period = ds.period; try { localStorage.setItem('abuhanan.period', UI.period); } catch (e) { /* ignore */ } return render(); }
    if ('close' in ds) return t.closest('dialog').close();

    switch (t.id) {
      case 'm-prev': UI.month = shiftMonth(UI.month, -1); return render();
      case 'm-next': UI.month = shiftMonth(UI.month, 1); return render();
      case 'm-label': UI.month = curYM(); return render();
      case 'clear-cat': UI.txCat = null; UI.txTag = null; return renderTx();
      case 'clear-tag': UI.txTag = null; return renderTx();
      case 'open-smart': return openSmart();
      case 'gold-refresh': return refreshGoldPrice(t);
      case 'gold-manual': { const e = $('#gp-edit'); e.hidden = !e.hidden; if (!e.hidden) $('#gp-k21').focus(); return; }
      case 'gp-save': return saveManualGoldPrice();
      case 'acc-open': return openAccounts();
      case 'acc-save': return saveAccounts();
      case 'trf-del': return deleteTransfer();
      case 'trf-swap': { const f = $('#trf-from').value; $('#trf-from').value = $('#trf-to').value; $('#trf-to').value = f; return paintTrf(); }
      case 'clear-acc': UI.txAcc = null; return renderTx();
      case 'goal-save': return addGoal($('#goal-name').value, $('#goal-cost').value);
      case 'app-update': {
        t.disabled = true; t.textContent = 'بحدّث...';
        try {
          const regs = await navigator.serviceWorker?.getRegistrations?.() || [];
          await Promise.all(regs.map(r => r.unregister()));
          const keys = await caches?.keys?.() || [];
          await Promise.all(keys.map(k => caches.delete(k)));
        } catch (e) { /* ignore */ }
        try { sessionStorage.setItem('abuhanan.updated', '1'); } catch (e) { /* ignore */ }
        location.reload();
        return;
      }
      case 'gold-add': return openGold();
      case 'gold-del': {
        if (!editGold || !(await ask(`تمسح «${editGold.name}»؟`))) return;
        S.gold.items = S.gold.items.filter(x => x.id !== editGold.id);
        save(); closeDlg('#dlg-gold'); render(); return toast('اتمسح');
      }
      case 'shots-open': return openShots();
      case 'hold-add': return openHold();
      case 'hold-del': {
        if (!editHold || !(await ask(`تمسح «${editHold.name}» من المحفظة؟`))) return;
        S.stocks.holdings = S.stocks.holdings.filter(x => x.id !== editHold.id);
        save(); closeDlg('#dlg-hold'); render(); return toast('اتمسح');
      }
      case 'move-add': return openMove();
      case 'quick-open': UI.quickOpen = !UI.quickOpen; renderStocks(); if (UI.quickOpen) $('#quick-edit .qv')?.focus(); return;
      case 'quick-save': {
        const st = S.stocks, now = Date.now();
        let changed = 0;
        for (const inp of $$('#quick-edit .qv[data-q]')) {
          const raw = inp.value.trim(), v = raw ? parseAmount(raw) : 0;
          if (raw && !(v >= 0)) return invalid('#quick-edit', 'فيه رقم مش مظبوط');
          if (inp.dataset.q === 'cash') { if (r2(v) !== st.cash) { st.cash = r2(v); changed++; } continue; }
          const h = st.holdings.find(x => x.id === inp.dataset.q);
          if (!h || !raw || r2(v) === baseValue(h)) continue;
          if (baseValue(h) && h.at) h.hist = [...(h.hist || []), { at: h.at, value: baseValue(h) }].slice(-30);
          h.value = r2(v); h.price = 0; h.at = now; changed++;
        }
        const newName = $('#q-new-name').value.trim(), newVal = parseAmount($('#q-new-val').value);
        if (newName && newVal > 0) { st.holdings.push({ id: uid(), kind: /كلاود|صندوق|ادخار/.test(newName) ? 'fund' : 'other', name: newName.slice(0, 40), symbol: '', qty: 0, avg: 0, price: 0, value: r2(newVal), cost: 0, changePct: 0, rate: 0, at: now, hist: [] }); changed++; }
        if (!changed) return toast('مفيش أرقام اتغيّرت');
        st.at = now; UI.quickOpen = false;
        save(); render(); return toast('الأرصدة اتحدّثت 📈');
      }
      case 'shots-save': return saveShots();
      case 'shots-redo': shotResult = null; return paintShots();
      case 'tx-smart': closeDlg('#dlg-tx'); return openSmart();
      case 'smart-mic': return toggleMic();
      case 'smart-redo': smartItems = []; paintSmart(); return $('#smart-text').focus();
      case 'smart-save': return saveSmart();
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
        markFlag('backup');
        download(`abu-hanan-backup-${today()}.json`, JSON.stringify(S, null, 1), 'application/json');
        return toast('النسخة اتحفظت ✓ ابعتها لنفسك على الواتساب أو الإيميل');
      case 'imp-json': return $('#imp-file').click();
      case 'exp-csv': return exportCSV();
      case 'wipe': {
        if (!(await ask('هتمسح كل العمليات والديون والإعدادات ومحادثة المستشار. متأكد؟ (خد نسخة احتياطية الأول)'))) return;
        S = makeDefaults(); save(); applyTheme(); UI.month = curYM();
        AI.chat = []; AI.last = null; saveAI();
        render(); return toast('اتمسح كل حاجة');
      }
      case 'pin-set': return setupPin();
      case 'pin-later': S.pinAsked = true; save(); return render();
      case 'pin-change': return verifyPin('اكتب الرقم الحالي', setupPin);
      case 'pin-off': return verifyPin('اكتب الرقم الحالي عشان تشيل القفل', () => {
        LOCK = null; saveLock(); hidePad(); render(); toast('القفل اتشال 🔓');
      });
      case 'pin-lock-now': return lockNow();
      case 'lock-cancel': hidePad(); return render();
      case 'ai-key-save': return connectAI(t);
      case 'ai-key-remove':
        if (!(await ask('تفصل المستشار وتمسح المفتاح من الجهاز؟', 'أيوه، افصل'))) return;
        aiCtrl?.abort();
        AI.key = ''; AI.models = []; AI.model = ''; saveAI();
        render(); return toast('المستشار اتفصل');
      case 'ai-new':
      case 'ai-clear-chat':
        if (aiBusy) return;
        AI.chat = []; saveAI(); render(); return toast('بدأنا محادثة جديدة');
      case 'toggle-hide': S.hide = !S.hide; save(); applyHide(); render(); return toast(S.hide ? 'المبالغ اتخفت 🙈' : 'المبالغ ظاهرة 👀');
      case 'cat-save': return saveCategory();
      case 'cat-cancel': UI.editCat = null; return renderSettings();
      case 'install-btn':
        if (deferredInstall) { deferredInstall.prompt(); deferredInstall = null; t.hidden = true; }
        return;
    }

    if (t.closest('#tx-type')) { txType = ds.v; if (!editTx || editTx.type !== txType) txCat = null; else txCat = catById(editTx.catId, txType).id; return paintTxForm(); }
    if (ds.c && t.closest('#tx-cats')) { txCat = ds.c; $$('#tx-cats .cat').forEach(b => b.classList.toggle('on', b.dataset.c === txCat)); paintTagList(); return; }
    if (t.closest('#debt-dir')) { debtDir = ds.v; paintDebtForm(); return paintDebtPurpose(); }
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
      addCategory(UI.setCatType, name, icon);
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
    else if (t.id === 'debt-affects') paintDebtPurpose();
    else if (t.id === 'shots-file') { addShotFiles(t.files); t.value = ''; }
    else if (t.id === 'ai-model') { AI.model = t.value; saveAI(); toast('الموديل اتغيّر ✓'); }
    else if (t.classList.contains('scat')) { smartItems[+t.dataset.i].catKey = t.value; }
    else if (t.classList.contains('sacc')) { smartItems[+t.dataset.i].acc = t.value; }
    else if (t.classList.contains('sfrom')) { smartItems[+t.dataset.i].from = t.value; }
    else if (t.classList.contains('sto')) { smartItems[+t.dataset.i].to = t.value; }
    else if (t.id === 'trf-from') paintTrf();
    else if (t.id === 'ai-about') { AI.about = t.value.trim().slice(0, 600); saveAI(); toast('اتحفظ ✓ المستشار هياخده في اعتباره'); }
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
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.id === 'ai-input') { e.preventDefault(); $('#ai-form').requestSubmit(); return; }
    if (e.key === 'Enter' && e.target.id === 'opening-in') { e.preventDefault(); $('#opening-save').click(); }
    if (e.key === 'Enter' && (e.target.id === 'cat-name' || e.target.id === 'cat-icon')) { e.preventDefault(); saveCategory(); }
  });

  $('#ai-form').addEventListener('submit', e => {
    e.preventDefault();
    if (aiBusy) { aiCtrl?.abort(); return; }
    const ta = $('#ai-input');
    const v = ta.value;
    if (!v.trim()) return;
    ta.value = '';
    autosize(ta);
    askAI(v);
  });
  $('#ai-input').addEventListener('input', e => autosize(e.target));
  $('#smart-out').addEventListener('input', e => {
    const t = e.target, it = smartItems[+t.dataset.i];
    if (!it) return;
    if (t.classList.contains('samt')) { it.amount = parseAmount(t.value); it.currency = ''; }
    else if (t.classList.contains('stag')) it.tag = t.value.trim().slice(0, 30);
  });
  $('#form-smart').addEventListener('submit', e => { e.preventDefault(); runSmart(); });
  $('#form-gold').addEventListener('submit', e => { e.preventDefault(); submitGold(); });
  $('#form-transfer').addEventListener('submit', e => { e.preventDefault(); submitTransfer(); });
  $('#form-hold').addEventListener('submit', e => { e.preventDefault(); submitHold(); });
  $('#form-move').addEventListener('submit', e => { e.preventDefault(); submitMove(); });
  $('#form-shots').addEventListener('submit', e => { e.preventDefault(); runShots(); });
  $('#shots-out').addEventListener('input', e => {
    const t = e.target, x = shotResult?.holdings[+t.dataset.i];
    if (!x) return;
    const v = parseAmount(t.value);
    if (t.classList.contains('hval')) { x.value = v > 0 ? v : 0; x.qty = x.qty && x.price ? x.qty : x.qty; if (v > 0) { x.price = 0; t.classList.remove('need'); } }
    else if (t.classList.contains('hrate')) x.rate = v > 0 ? Math.min(100, v) : 0;
  });
  $('#gold-grams').addEventListener('input', paintGoldForm);
  $('#dlg-smart').addEventListener('close', () => { if (rec) rec.stop(); });
  if (!SpeechRec) $('#smart-mic').hidden = true;

  $('#form-tx').addEventListener('submit', e => {
    e.preventDefault();
    const amount = parseAmount($('#tx-amount').value);
    if (!(amount > 0)) return invalid('#tx-amount-wrap', 'اكتب المبلغ');
    if (!txCat) return invalid('#tx-cats', txType === 'income' ? 'اختار الدخل جه منين' : 'اختار صرفت على إيه');
    const date = $('#tx-date').value || today();
    const note = $('#tx-note').value.trim().slice(0, 120);
    const tag = $('#tx-tag').value.trim().slice(0, 30);
    const wasEdit = !!editTx;
    if (editTx) Object.assign(editTx, { type: txType, amount, catId: txCat, date, note, tag, acc: txAcc });
    else S.transactions.push({ id: uid(), type: txType, amount, catId: txCat, date, note, tag, acc: txAcc, at: Date.now() });
    S.lastAcc[txType] = txAcc;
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
      purpose: $('#debt-purpose').value.trim().slice(0, 120),
      affects: $('#debt-affects').checked,
      acc: $('#debt-acc').value || S.accounts[0].id,
    };
    const spendNow = debtDir === 'borrowed' && fields.affects && $('#debt-spend').checked;
    if (spendNow && !fields.purpose) return invalid('#debt-purpose', 'اكتب صرفتها على إيه');
    const wasEdit = !!editDebt;
    if (editDebt) Object.assign(editDebt, fields);
    else S.debts.push({ id: uid(), ...fields, payments: [], at: Date.now() });
    S.onboarded = true;
    UI.debtDir = debtDir;
    save();
    closeDlg('#dlg-debt');
    if (spendNow) { render(); return openSmart(/[0-9٠-٩]/.test(fields.purpose) ? fields.purpose : `${fields.purpose} ${amount}`, true, fields.date); }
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
      try { sessionStorage.setItem('abuhanan.updated', '1'); } catch (e) { /* ignore */ }
      location.reload();
    });
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then(reg => reg.update()).catch(() => {});
    });
  }

  /* ---------- start ---------- */
  applyTheme();
  applyHide();
  go(location.hash.slice(1) || 'home');
  if (S.rewards.init && S.rewards.ver !== 2) {
    // النظام الجديد: نعيد حساب النقط على الدخل والتحويش بس
    Object.assign(S.rewards, { init: false, xp: 0, keys: {}, log: [] });
  }
  if (!S.rewards.init) {
    S.rewards.ver = 2;
    // أول مرة: بنحسب نقط كل اللي اتسجل قبل كده كهدية ترحيب
    // الشهور القديمة أوي ماتتحسبش عشان المستويات تفضل ليها طعم
    for (const t of S.transactions) { const ym = t.date.slice(0, 7); if (ym < shiftMonth(curYM(), -2)) { S.rewards.keys['budget_' + ym] = S.rewards.keys['budget_' + ym] || 1; S.rewards.keys['save20_' + ym] = S.rewards.keys['save20_' + ym] || 1; S.rewards.keys['saved_' + ym] = S.rewards.keys['saved_' + ym] || 1; } }
    rewardsTick();
    const gained = rewardQueue.reduce((a, e) => a + e.xp, 0);
    rewardQueue = [];
    S.rewards.init = true;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
    if (gained > 0) setTimeout(() => { confetti(); showReward('🏆', `خدت ${nf.format(gained)} نقطة على دخلك وتحويشك`, `النقط بقت على الفلوس الحقيقية بس — إنت دلوقتي ${levelOf(S.rewards.xp).name}`); }, 900);
    render();
  } else {
    rewardsTick();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
  }
  if (LOCK) lockNow();
  try { if (sessionStorage.getItem('abuhanan.updated')) { sessionStorage.removeItem('abuhanan.updated'); setTimeout(() => toast('التطبيق اتحدّث لآخر نسخة ✓'), 400); } } catch (e) { /* ignore */ }
})();
