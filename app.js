/* Rus tilini 0 dan o'rganish — shaxsiy rus tili kursi. Darslar brauzerda ishlaydi; window.SERVER berilsa, Telegram orqali kirish yoqiladi. */
(() => {
'use strict';
const D = window.DARSLAR, H = window.HARFLAR, KEY = 'ruscha50', OTISH = 70, N = D.length;
const app = document.getElementById('app'), nav = document.getElementById('nav');
const HW = ["So'z tarjimasi", "So'zni tinglab topish", 'Juftini topish', 'Gap tuzish', 'Tinglab yozish', 'Jonli nutqni tushunish', "Ruscha–o'zbekcha taqqoslash", "O'zbekchadan ruschaga yozish", 'Gapirish'];
const hwN = n => n > 50 ? 9 : 8; // 51-darsdan boshlab gapirish mashqi ham bor
const SK = ["Lug'at", 'Tinglash', 'Gap', 'Yozish', 'Tushunish', 'Gapirish'];

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;

/* ---------- saqlash ---------- */
const bosh = () => ({ l: {}, x: {}, srs: {}, sk: {}, xp: 0, days: [] });
let st = bosh();
try { st = Object.assign(bosh(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
const yoz = (k, o) => { try { o ? localStorage.setItem(k, JSON.stringify(o)) : localStorage.removeItem(k); } catch (e) {} };
const oqi = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const save = () => { yoz(KEY, st); clearTimeout(taym); if (men) taym = setTimeout(sinx, 1500); };

/* ---------- hisob: Telegram kodi bilan kirish, natijani serverda saqlash ---------- */
const SERVER = window.SERVER || '', MEN = 'ruscha50_men', KUT = 'ruscha50_kod';
let men = SERVER ? oqi(MEN) : null, taym = 0, band = false, bilindi = !SERVER; // bilindi: serverdagi natija olib kelindi
const api = async (m, p, b) => {
  const r = await fetch(SERVER + '/api/' + p, { method: m, headers: { ...(b && { 'content-type': 'application/json' }), ...(men && { authorization: 'Bearer ' + men.token }) }, body: b && JSON.stringify(b) });
  return { s: r.status, j: await r.json().catch(() => ({})) };
};
// ikki qurilmadagi natijadan har birining yaxshisi olinadi
const birlash = b => {
  if (!b) return;
  for (const n in b.l || {}) { const x = les(n), y = b.l[n]; (y.w || []).forEach((q, i) => { if (q) x.w[i] = q; }); x.v = x.v || y.v || 0; (y.h || []).forEach((q, i) => { x.h[i] = Math.max(x.h[i] || 0, q || 0); }); }
  for (const n in b.x || {}) { const x = exm(n); for (const k in b.x[n]) x[k] = Math.max(x[k] || 0, b.x[n][k] || 0); }
  for (const k in b.srs || {}) { const x = st.srs[k], y = b.srs[k]; if (!x || y.d > x.d || (y.d === x.d && y.b > x.b)) st.srs[k] = y; }
  for (const k in b.sk || {}) { const y = b.sk[k]; if (y && (!st.sk[k] || y[1] > st.sk[k][1])) st.sk[k] = y; }
  if (b.d && (!st.d || b.d.t > st.d.t)) st.d = b.d;
  st.xp = Math.max(st.xp, b.xp || 0); st.days = [...new Set(st.days.concat(b.days || []))].sort();
};
async function sinx() {
  clearTimeout(taym);
  if (!men) return; if (band) { taym = setTimeout(sinx, 1500); return; }
  band = true; const kimniki = men;
  try {
    for (let i = 0; i < 4; i++) {
      const r = await api('PUT', 'natija', { v: men.v || 0, natija: st });
      if (men !== kimniki) break;
      if (r.s === 401) { men = null; yoz(MEN); route(); break; }
      if (r.s === 409) { birlash(r.j.natija); men.v = r.j.v; yoz(KEY, st); continue; }
      if (r.s === 200) { men.v = r.j.v; yoz(MEN, men); }
      break;
    }
  } catch (e) { /* internet yo'q: natija brauzerda turibdi, keyingi safar yuboriladi */ }
  band = false;
}
async function yangila() { // boshqa qurilmadagi natijani olib keladi
  if (!men || band) return; const kimniki = men;
  try {
    const r = await api('GET', 'natija'); if (men !== kimniki) return;
    if (r.s === 401) { men = null; yoz(MEN); route(); return; }
    if (r.s !== 200) return;
    const birinchi = !bilindi; bilindi = true;
    const yangi = (r.j.javob || 0) !== javob || (birinchi && yangiOdam()); javob = r.j.javob || 0;
    const old = JSON.stringify(st); birlash(r.j.natija); men.v = r.j.v; men.ism = r.j.ism; yoz(MEN, men); yoz(KEY, st);
    if ((JSON.stringify(st) !== old || yangi) && !nav.hidden && !$('video,iframe,textarea')) route();
    if (JSON.stringify(st) !== JSON.stringify(r.j.natija)) sinx();
  } catch (e) {}
}
// nazorat botida "hozir nima qilyapti" deb ko'rinadi
let joyi = '', joyT = 0, javob = 0;
const joyla = j => { if (!men) return; const t = Date.now(); if (j === joyi && t - joyT < 12e4) return; joyi = j; joyT = t; api('POST', 'holat', { joy: j }).catch(() => {}); };
const qayer = () => { const [p, a] = location.hash.slice(1).split('/'); return p === 'dars' ? `${a}-dars` : p === 'sinov' ? `${a}-dars sinovi` : ({ darslar: 'Darslar xaritasi', lugat: "Lug'at", takror: 'Takrorlash', harflar: 'Alifbo', kino: 'Kinolar', yordam: 'Yordam', reyting: 'Reyting', profil: 'Profil', daraja: 'Daraja sinovi' })[p] || 'Asosiy sahifa'; };
setInterval(() => { if (!document.hidden) joyla(joyi || qayer()); }, 6e4);
/* ---------- yordam: savol sayt egasiga boradi, javob shu yerda va Telegram'da ko'rinadi ---------- */
async function yordam() {
  const my = sess;
  app.innerHTML = `<div class="head"><h1>Yordam</h1></div><p class="mut" style="margin-bottom:14px">Savolingizni yozing. Javob shu yerga va Telegram'ingizga keladi.</p><div id="yx" aria-live="polite" style="display:grid;gap:10px"></div><section class="card" style="margin-top:14px"><textarea id="ym" rows="3" maxlength="1500" aria-label="Savolingiz" placeholder="Masalan: 3-dars videosi ochilmayapti" style="width:100%;font:inherit;padding:12px;border:2px solid var(--line);border-radius:14px;resize:vertical"></textarea><p id="yk" role="alert" style="color:var(--no);min-height:22px"></p><button class="btn" id="yb">Yuborish</button></section>`;
  const chiz = x => { $('#yx').innerHTML = x.map(m => `<div class="card" style="padding:12px 16px;max-width:88%;white-space:pre-wrap;overflow-wrap:anywhere;${m.admin ? '' : 'justify-self:end;background:var(--sel)'}"><span class="mut sm">${m.admin ? 'Yordam' : 'Siz'} · ${new Date(m.vaqt).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span><br>${esc(m.matn)}</div>`).join(''); javob = 0; };
  const ol = async (m, b) => {
    try { const r = await api(m, 'yordam', b); if (my !== sess) return false; if (r.s === 200) { chiz(r.j.xabarlar); return true; } if (r.s === 401) { men = null; yoz(MEN); route(); return false; } $('#yk').textContent = r.j.xato || "Xato bo'ldi, qayta urinib ko'ring."; }
    catch (e) { if (my === sess) $('#yk').textContent = "Internetga ulanib bo'lmadi."; }
    return false;
  };
  $('#yb').onclick = async () => { const t = $('#ym').value.trim(), b = $('#yb'); if (!t) { $('#ym').focus(); return; } b.disabled = true; $('#yk').textContent = ''; const ok = await ol('POST', { matn: t }); if (my !== sess) return; b.disabled = false; if (ok) $('#ym').value = ''; };
  ol('GET');
}
/* ---------- reyting: faqat o'zi qo'shilgan o'quvchilar ko'rinadi ---------- */
let rtur = 'h';
async function reyting() {
  const my = sess;
  app.innerHTML = `<div class="head"><h1>Reyting</h1></div><div class="seg"><button class="${rtur === 'h' ? 'on' : ''}">Shu hafta</button><button class="${rtur === 'u' ? 'on' : ''}">Umumiy</button></div><div id="ry" aria-live="polite"><p class="mut">Yuklanmoqda…</p></div>`;
  $$('.seg button').forEach((b, i) => b.onclick = () => { rtur = i ? 'u' : 'h'; route(); });
  const chiz = r => {
    const m = r.men, q = x => `<div class="rq${x.men ? ' men' : ''}"><b class="ro">${x.o <= 3 ? ['🥇', '🥈', '🥉'][x.o - 1] : x.o}</b><span class="av">${esc([...x.ism][0].toUpperCase())}</span><div><strong>${esc(x.ism)}${x.men ? ' (siz)' : ''}</strong><span class="mut sm">${x.dars} dars</span></div><b>⭐ ${x.ball}</b></div>`;
    $('#ry').innerHTML = (r.qatnash ? '' : `<section class="card" style="margin-bottom:14px"><h2>Reytingga qo'shiling</h2><p class="mut" style="margin:6px 0 14px">Boshqa o'quvchilar ismingizni (${esc(m.ism)}), ballingizni va darslaringiz sonini ko'radi. Telefon raqamingiz ko'rinmaydi.</p><button class="btn" data-q="1">Qo'shilish</button></section>`)
      + (r.royxat.length ? `<section class="card rl">${r.royxat.map(q).join('')}${m.o && !r.royxat.some(x => x.men) ? q({ ...m, men: true }) : ''}</section>` : `<section class="card" style="text-align:center;padding:28px 20px"><div style="font-size:54px">🏆</div><h2 style="margin:8px 0">Hali hech kim yo'q</h2><p class="mut">Mashq bajaring va birinchi bo'ling.</p></section>`)
      + `<p class="mut sm" style="margin:14px 4px">${r.qatnash && !m.o ? (rtur === 'h' ? 'Siz bu hafta hali ball olmadingiz. ' : "Sizda hali ball yo'q. ") : ''}Har bir to'g'ri javob ball beradi.${rtur === 'h' ? ' Haftalik reyting dushanba kuni yangidan boshlanadi.' : ''}</p>` + (r.qatnash ? `<button class="btn w" data-q="0">Reytingdan chiqish</button>` : '');
    $$('[data-q]').forEach(b => b.onclick = () => { b.disabled = true; ol('POST', { qatnash: b.dataset.q === '1' }); });
  };
  const ol = async (m, b) => {
    let x = "Xato bo'ldi, qayta urinib ko'ring.";
    try { const r = await api(m, 'reyting?tur=' + rtur, b); if (my !== sess) return; if (r.s === 200) return chiz(r.j); if (r.s === 401) { men = null; yoz(MEN); return route(); } } catch (e) { if (my !== sess) return; x = "Internetga ulanib bo'lmadi."; }
    $('#ry').innerHTML = `<section class="card"><p style="margin-bottom:12px">${x}</p><button class="btn" id="rk">Qayta urinish</button></section>`; $('#rk').onclick = route;
  };
  await sinx(); if (my === sess) ol('GET'); // avval o'z ballari yetib borsin
}
async function chiq() {
  if (!confirm("Hisobdan chiqasizmi? Natijalaringiz hisobingizda saqlanib qoladi.")) return;
  while (band) await new Promise(r => setTimeout(r, 100));
  await sinx(); if (!men) return;
  // natija serverga to'liq yetgani tekshirilmaguncha brauzerdan o'chirilmaydi
  try { const r = await api('GET', 'natija'); if (JSON.stringify(r.j.natija) !== JSON.stringify(st)) throw 0; await api('POST', 'chiqish'); } catch (e) { alert("Internet yo'q. Natija yo'qolmasligi uchun internet borida chiqing."); return; }
  clearTimeout(taym); men = null; bilindi = false; yoz(MEN); yoz(KEY); yoz(MEN + '_id'); st = bosh(); yarimToza(); location.hash = ''; route();
}
function kirish(xabar = '', raqam = '+998 ') {
  nav.hidden = true; app.className = 'full';
  const k = oqi(KUT), bor = k && k.t > Date.now() - 14 * 6e4;
  app.innerHTML = `<div class="res"><div class="em">${bor ? '✉️' : '👋'}</div><h1>${bor ? 'Kodni kiriting' : "Rus tilini 0 dan o'rganish"}</h1>` + (bor
    ? `<p class="mut">1. Botni oching va <b>Start</b> tugmasini bosing.<br>2. Botda <b>Raqamni yuborish</b> tugmasini bosing.<br>3. Bot yuborgan 6 xonali kodni shu yerga yozing.</p><a class="btn" style="text-decoration:none;color:var(--q)" target="_blank" rel="noopener" href="${esc(k.havola)}">Telegram botni ochish</a><input class="inp" id="kod" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" aria-label="6 xonali kod" style="letter-spacing:.3em"><p id="kx" role="alert" style="color:var(--no);min-height:24px">${esc(xabar)}</p><button class="btn w" id="qayta">Boshidan boshlash</button>`
    : `<p class="mut">Ro'yxatdan o'tish uchun telefon raqamingizni yozing. Kirish kodi Telegram'ga keladi.</p><input class="inp" id="tel" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" aria-label="Telefon raqamingiz" value="${esc(raqam)}"><p id="kx" role="alert" style="color:var(--no);min-height:24px">${esc(xabar)}</p><button class="btn" id="bosh">Kod olish</button><p class="mut sm" style="margin-top:16px">Telefon raqamingiz, Telegram'dagi ismingiz va ID raqamingiz, darslardagi natijangiz va faolligingiz saqlanadi. Ularni sayt egasi ko'ra oladi. Reytingda ismingiz faqat o'zingiz qo'shilsangiz ko'rinadi.</p>`) + '</div>';
  if (!bor) {
    $('#tel').onkeydown = e => { if (e.key === 'Enter') $('#bosh').click(); };
    $('#bosh').onclick = async () => {
      const tel = $('#tel').value, d = tel.replace(/\D/g, ''); if (d.length < 9 || (d.startsWith('998') && d.length !== 12)) { $('#kx').textContent = "Raqamni to'liq yozing. Masalan: +998 90 123 45 67"; $('#tel').focus(); return; }
      const b = $('#bosh'); b.disabled = true; $('#kx').textContent = '';
      try { const r = await api('POST', 'boshla', { tel }); if (r.s !== 200) return kirish(r.j.xato || "Xato bo'ldi, qayta urinib ko'ring.", tel); yoz(KUT, { ...r.j, t: Date.now() }); kirish(); }
      catch (e) { kirish("Internetga ulanib bo'lmadi. Qayta urinib ko'ring.", tel); }
    };
    return;
  }
  $('#qayta').onclick = () => { yoz(KUT); kirish(); };
  const inp = $('#kod');
  inp.oninput = async () => {
    inp.value = inp.value.replace(/\D/g, '').slice(0, 6); if (inp.value.length < 6 || inp.disabled) return;
    inp.disabled = true; $('#kx').textContent = '';
    try {
      const r = await api('POST', 'kod', { id: k.id, kod: inp.value });
      if (r.s !== 200) { inp.disabled = false; inp.value = ''; inp.focus(); $('#kx').textContent = r.j.xato || "Xato bo'ldi"; return; }
      // bu brauzerda oldin boshqa odam kirgan bo'lsa, uning natijasi aralashmaydi
      const eski = oqi(MEN + '_id'); if (eski && eski !== r.j.id) { st = bosh(); yoz(KEY, st); yarimToza(); }
      men = { ...r.j, v: 0 }; yoz(MEN, men); yoz(MEN + '_id', men.id); yoz(KUT); joyi = ''; bilindi = false; await yangila(); route();
    } catch (e) { inp.disabled = false; $('#kx').textContent = "Internetga ulanib bo'lmadi. Qayta urinib ko'ring."; inp.value = ''; }
  };
}
const les = n => st.l[n] || (st.l[n] = { w: [], v: 0, h: [] });
const exm = n => st.x[n] || (st.x[n] = {});
const kun = (o = 0) => { const d = new Date(); d.setDate(d.getDate() + o); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const faol = () => { if (!st.days.includes(kun())) st.days.push(kun()); };
const ketma = () => { let i = st.days.includes(kun()) ? 0 : -1, n = 0; while (st.days.includes(kun(i))) { n++; i--; } return n; };

/* ---------- qulflar ---------- */
const JAMI = n => 6 + hwN(n); // 5 lug'at + 1 video + uy vazifasi bloklari
const units = n => { const l = st.l[n]; return l ? l.w.filter(Boolean).length + (l.v ? 1 : 0) + l.h.filter(x => x >= OTISH).length : 0; };
const pct = n => Math.round(units(n) / JAMI(n) * 100);
const lesDone = n => units(n) === JAMI(n);
const exDone = n => { const e = st.x[n]; return !!e && e.t >= OTISH && e.q >= OTISH; };
// daraja sinovi natijasi st.d = {b: qaysi darsdan boshlanadi, t: vaqti}; undan oldingi darslar ham ochiq
// s: 2 — qiyinlashtirilgan sinov; eski oson sinov natijasi hisobga olinmaydi
const boshD = () => (st.d && st.d.s === 2 && st.d.b) || 1;
const lesOpen = n => n <= boshD() || (lesDone(n - 1) && ((n - 1) % 5 !== 0 || exDone(n - 1)));
const exOpen = n => n < boshD() || lesDone(n);

/* ---------- yordamchilar ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const plain = s => s.replace(/\u0301/g, '');
const urgu = s => esc(s).replace(/(.)\u0301/g, '<b class="u">$1</b>');
const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const norm = s => plain(s).toLowerCase().replace(/ё/g, 'е').replace(/[^а-я0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const $ = (q, r = app) => r.querySelector(q), $$ = (q, r = app) => [...r.querySelectorAll(q)];
const I = {
  home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  path: '<circle cx="6" cy="5" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.5 5H15a3.5 3.5 0 0 1 0 7H9a3.5 3.5 0 0 0 0 7h6.5"/>',
  book: '<path d="M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14"/>',
  rep: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/>',
  cup: '<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 5M17 6h3a3 3 0 0 1-3 5M12 15v5M8 20h8"/>',
  help: '<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8 11h8"/>',
  abc: '<path d="M4 18L9 5l5 13M6 14h6M21 18v-7M21 14.5a3 3 0 1 0 0 .1"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  snd: '<path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', ok: '<path d="M5 13l4 4L19 7"/>', next: '<path d="M9 5l7 7-7 7"/>'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const au = new Audio();
const play = (id, r = 1) => { au.pause(); au.src = `audio/${id}.mp3?v=3`; au.defaultPlaybackRate = au.playbackRate = r; au.play().catch(() => {}); };
const sndBtns = id => `<div class="snds"><button class="snd" data-p="${id}">${ic('snd')}Tinglash</button><button class="snd s" data-p="${id}" data-r=".7">Sekin</button></div>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) play(b.dataset.p, +b.dataset.r || 1); const g = e.target.closest('[data-go]'); if (g) location.hash = g.dataset.go; });

/* so'z / gap obyektlari */
const word = (n, i) => ({ id: `w${n}_${i}`, ru: D[n - 1].w[i][0], uz: D[n - 1].w[i][1], tr: D[n - 1].w[i][2], k: `${n}_${i}` });
const words = n => D[n - 1].w.map((_, i) => word(n, i));
const sents = n => D[n - 1].s.map((s, i) => ({ id: `s${n}_${i}`, ru: s[0], uz: s[1] }));
const dlg = n => D[n - 1].d.map((s, i) => ({ id: `d${n}_${i}`, ru: s[1], uz: s[2] }));
const byKey = k => word(...k.split('_').map(Number));
const wrongs = (x, pool, f, n = 3) => { const seen = new Set([x[f]]), o = []; for (const p of mix(pool)) if (!seen.has(p[f])) { seen.add(p[f]); o.push(p[f]); if (o.length === n) break; } return o; };

/* ---------- takrorlash (oraliqli) ---------- */
const ORA = [0, 1, 2, 4, 8, 16, 30];
const srs = (k, ok) => { const c = st.srs[k] || { b: 0 }; c.b = ok ? Math.min(6, c.b + 1) : 0; c.d = kun(ORA[c.b]); st.srs[k] = c; };
const due = () => Object.keys(st.srs).filter(k => st.srs[k].d <= kun());

/* ---------- savol turlari ---------- */
const qRuUz = (w, pool) => ({ t: 'c', sk: 0, k: w.k, ask: "Bu so'z nimani anglatadi?", ru: w.ru, snd: w.id, a: w.uz, o: wrongs(w, pool, 'uz'), ex: w });
const qUzRu = (w, pool) => ({ t: 'c', sk: 0, k: w.k, ask: "Ruscha qanday bo'ladi?", uz: w.uz, a: plain(w.ru), o: wrongs(w, pool, 'ru').map(plain), ex: w });
const qLis = (w, pool, sk = 1, ask = 'Tinglang. Nima deyildi?') => ({ t: 'c', sk, k: w.k, ask, auto: w.id, a: w.uz, o: wrongs(w, pool, 'uz'), ex: w });
const qOrd = s => ({ t: 'o', sk: 2, ask: 'Eshitgan gapni tuzing', uz: s.uz, auto: s.id, a: s.ru, ex: s });
const qTyp = w => ({ t: 't', sk: 3, k: w.k, ask: "Tinglang va so'zni yozing", uz: w.uz, auto: w.id, a: plain(w.ru), ex: w });
const qPair = ws => ({ t: 'm', sk: 0, ask: "So'z va tarjimasini juftlang", ws });
const qWr = w => ({ t: 't', sk: 3, k: w.k, ask: 'Ruschasini yozing', uz: w.uz, a: plain(w.ru), ex: w });
const oldWords = n => mix([].concat(...Array.from({ length: n - 1 }, (_, i) => words(i + 1))));
const parts = u => u.replace(/\(.*?\)/g, '').split(',').map(x => x.trim()).filter(Boolean);
// bir xil ma'noli boshqa o'tilgan so'z yozilsa ham to'g'ri hisoblanadi
const togri = (q, v) => norm(v) === norm(q.a) || (!q.auto && D.some(l => (q.keng || lesOpen(l.n)) && l.w.some(w => norm(w[0]) === norm(v) && parts(w[1]).some(x => parts(q.uz).includes(x)))));
const typable = w => /^[а-яё]{2,11}$/.test(plain(w.ru));

function hwQs(n, b) {
  const W = words(n), S = sents(n), Q = dlg(n);
  if (b === 0) return mix(W).slice(0, 12).map((w, i) => i % 2 ? qUzRu(w, W) : qRuUz(w, W));
  if (b === 1) return mix(W).slice(0, 12).map(w => qLis(w, W));
  if (b === 2) { const m = mix(W); return [0, 5, 10, 15].map(i => qPair(m.slice(i, i + 5))); }
  if (b === 3) return mix(S.concat(Q).filter(s => { const c = s.ru.split(' ').filter(x => x !== '—').length; return c > 2 && c < 8; })).slice(0, 7).map(qOrd);
  if (b === 4) { // yakka so'zlar yetmasa (iboralar darsi), oldingi darslardan to'ldiriladi
    const a = mix(W.filter(typable)).slice(0, 8);
    return a.concat(oldWords(n).filter(typable).slice(0, 8 - a.length)).map(qTyp);
  }
  if (b === 6) { const m = mix(W), o = oldWords(n).slice(0, 10); return [m.slice(0, 5), m.slice(5, 10), o.length ? o.slice(0, 5) : m.slice(10, 15), o.length ? o.slice(5, 10) : m.slice(15, 20)].map(qPair); }
  if (b === 7) { const ok = w => /^[а-яё ]{2,16}$/.test(plain(w.ru)); const o = oldWords(n).filter(ok), a = mix(W.filter(ok)).slice(0, n > 1 ? 7 : 10); return a.concat(o.slice(0, 10 - a.length)).map(qWr); }
  if (b === 8) return mix(S.concat(Q).filter(s => { const c = norm(s.ru).split(' ').length; return c > 1 && c < 10; })).slice(0, 8).map(s => ({ t: 'g', sk: 5, ask: 'Ruscha ayting', uz: s.uz, a: s.ru, ex: s }));
  const old = n > 1 ? mix([].concat(...Array.from({ length: Math.min(4, n - 1) }, (_, i) => sents(n - 1 - i)))).slice(0, 3) : [];
  const P = S.concat(Q);
  return mix(S).concat(Q.slice(0, 5)).concat(old).map(s => qLis(s, P, 4, 'Odam nima dedi?'));
}
function examQs(n, q) {
  const N = [4, 3, 2, 1, 0].map(i => n - i), W = [].concat(...N.map(words)), S = [].concat(...N.map(sents));
  if (q) return mix(D[n - 1].q.map((x, i) => ({ t: 'c', sk: 4, ask: "Savolni tinglang va to'g'ri javobni tanlang", auto: `q${n}_${i}`, a: x[1], o: [x[2], x[3]], ex: { id: `q${n}_${i}`, ru: x[0], uz: x[4] } })));
  const w = mix(W), s = mix(S), ord = s.filter(x => { const c = x.ru.split(' ').length; return c > 2 && c < 8; });
  const o = ord.slice(0, 4);
  return [...w.slice(0, 4).map(x => qRuUz(x, W)), ...w.slice(4, 8).map(x => qUzRu(x, W)), ...w.slice(8, 12).map(x => qLis(x, W)), ...w.slice(12).filter(typable).slice(0, 3).map(qTyp), ...o.map(qOrd), ...s.filter(x => !o.includes(x)).slice(0, 6).map(x => qLis(x, S, 4, 'Odam nima dedi?'))];
}

/* ---------- mashq oynasi ---------- */
let sess = 0;
// yarim qolgan mashqlar: har javobdan keyin yoziladi, qaytib kirganda o'sha savoldan davom etadi
const YK = KEY + '_yarim';
const yarim = () => { try { return JSON.parse(localStorage.getItem(YK)) || {}; } catch (e) { return {}; } };
const yarimYoz = (k, v) => { const o = yarim(); delete o[k]; if (v) o[k] = v; for (const x of Object.keys(o).slice(0, -12)) delete o[x]; try { localStorage.setItem(YK, JSON.stringify(o)); } catch (e) {} };
const yarimToza = () => { try { localStorage.removeItem(YK); } catch (e) {} };
const yarimB = k => { const y = yarim()[k]; return y ? `<span>${y.i}/${y.qs.length} savol</span>` : ''; };
function run(qs, { title, exit, done, retry = false, keyin, key }) { // keyin(ok): daraja sinovi, keyingi savollarni javobga qarab beradi
  const my = ++sess; let i = 0, good = 0; const yangi = qs, y = key && yarim()[key], total = y ? y.total : qs.length; qs = y ? y.qs : qs.slice(); if (y) { i = y.i; good = y.good; } let davom = !!y;
  nav.hidden = true; app.className = 'full'; joyla(`${qayer()}: ${title}`);
  const quit = () => { if (!keyin || i === 0 || confirm("Chiqasizmi? Daraja sinovi yarmida to'xtasa, natijasi saqlanmaydi.")) { sess++; exit(); } };
  const step = () => {
    if (my !== sess) return;
    if (i >= qs.length) { sess++; if (key) yarimYoz(key); if (!keyin) faol(); done(Math.round(good / total * 100), good, total); save(); return; }
    const q = qs[i];
    app.innerHTML = `<div class="head"><button class="back" aria-label="Chiqish">${ic('x')}</button><div class="prog" role="progressbar" aria-label="${esc(title)}" aria-valuenow="${i}" aria-valuemax="${qs.length}"><i style="width:${keyin ? 100 - 100 * .93 ** i : i / qs.length * 100}%"></i></div><span class="mut sm">${keyin ? `${i + 1}-savol` : `${i + 1}/${qs.length}`}</span></div><h1 class="ask">${q.ask}</h1><div id="q"></div><div id="fb" aria-live="polite"></div>`;
    $('.back').onclick = quit; scrollTo(0, 0);
    ({ c: choice, o: order, t: typing, m: match, g: talk })[q.t](q, $('#q'), (ok, note) => end(q, ok, note));
    if (keyin) { $('#fb').innerHTML = '<button class="btn w" id="bm" style="margin-top:14px">Bilmayman</button>'; $('#bm').onclick = () => { $$('.opt').forEach(b => b.disabled = true); end(q, false); }; }
    if (q.auto) play(q.auto);
    if (davom) { davom = false; $('#fb').innerHTML = `<p class="mut" style="margin:18px 0 10px;text-align:center">Qolgan joyingizdan davom etyapsiz.</p><button class="btn w" id="bb">Boshidan boshlash</button>`; $('#bb').onclick = () => { yarimYoz(key); run(yangi, { title, exit, done, retry, key }); }; }
  };
  const end = (q, ok, note) => {
    if (my !== sess) return;
    if (keyin) { const b = $('#bm'); if (!b || b.disabled) return; b.disabled = true; qs.push(...keyin(ok)); setTimeout(() => { if (my === sess) { i++; step(); } }, ok ? 500 : 900); return; }
    if (ok) { good++; st.xp += 5; }
    const s = st.sk[q.sk] || (st.sk[q.sk] = [0, 0]); s[1]++; if (ok) s[0]++;
    if (q.k && (st.srs[q.k] || !ok)) { if (!ok) srs(q.k, false); else if (q.rev) srs(q.k, true); }
    if (!ok && retry) qs.push(Object.assign({}, q, { again: 1 }));
    save(); if (key) yarimYoz(key, { qs, i: i + 1, good, total });
    // to'g'ri javob: yashil ko'rinib, o'zi keyingi savolga o'tadi
    if (ok) { $('#fb').innerHTML = `<div class="fb ok"><strong>To'g'ri!</strong></div>`; setTimeout(() => { if (my === sess) { i++; step(); } }, 600); return; }
    const x = q.ex;
    $('#fb').innerHTML = `<div class="fb no"><strong>${note || 'Xato'}</strong>${x ? `<p><b>${urgu(x.ru)}</b> — ${esc(x.uz)}</p>` : '<p></p>'}<button class="btn" id="nx">Davom etish</button></div>`;
    if (x && !q.auto) play(x.id);
    const b = $('#nx'); b.onclick = () => { i++; step(); }; b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' });
  };
  step();
}
function choice(q, el, end) {
  const o = mix([q.a, ...q.o]);
  el.innerHTML = (q.auto ? sndBtns(q.auto) : `<div class="big"><div class="${q.ru ? 'ru' : 'uz'}">${q.ru ? urgu(q.ru) : esc(q.uz)}</div>${q.snd ? sndBtns(q.snd) : ''}</div>`) + `<div class="opts">${o.map(x => `<button class="opt">${esc(x)}</button>`).join('')}</div>`;
  if (q.snd) play(q.snd);
  $$('.opt', el).forEach((b, i) => b.onclick = () => { const ok = o[i] === q.a; $$('.opt', el).forEach((z, j) => { z.disabled = true; if (o[j] === q.a) z.classList.add('ok'); }); if (!ok) b.classList.add('no'); end(ok); });
}
function order(q, el, end) {
  const t = q.a.split(' ').filter(x => x !== '—'), first = t.map(x => x.replace(/[.,!?:]/g, '')); let bank = mix(first.map((x, i) => i)), pick = [];
  if (bank.every((x, i) => x === i)) bank.reverse();
  el.innerHTML = `${sndBtns(q.auto)}<p class="mut" style="text-align:center">${esc(q.uz)}</p><div class="ans" aria-label="Javob"></div><div class="bank"></div><button class="btn" id="ck" style="margin-top:20px" disabled>Tekshirish</button>`;
  const draw = () => {
    $('.ans', el).innerHTML = pick.map(i => `<button class="chip" data-i="${i}">${esc(first[i])}</button>`).join('');
    $('.bank', el).innerHTML = bank.map(i => `<button class="chip" data-i="${i}" ${pick.includes(i) ? 'disabled' : ''}>${esc(first[i])}</button>`).join('');
    $('#ck').disabled = pick.length < t.length;
    $$('.bank .chip', el).forEach(b => b.onclick = () => { pick.push(+b.dataset.i); draw(); });
    $$('.ans .chip', el).forEach(b => b.onclick = () => { pick = pick.filter(x => x !== +b.dataset.i); draw(); });
  };
  draw();
  $('#ck').onclick = () => { $('#ck').remove(); $$('.chip', el).forEach(b => b.disabled = true); $$('.ans .chip', el).forEach(b => b.style.opacity = 1); end(norm(pick.map(i => first[i]).join(' ')) === norm(first.join(' '))); };
}
function typing(q, el, end) {
  const K = ['йцукенгшщзхъ', 'фывапролджэё', 'ячсмитьбю'];
  el.innerHTML = `${q.auto ? `${sndBtns(q.auto)}<p class="mut" style="text-align:center">${esc(q.uz)}</p>` : `<div class="big"><div class="uz">${esc(q.uz)}</div><button class="snd s" id="hint" style="margin:16px auto 0">Birinchi harfni ko'rsatish</button></div>`}<input class="inp" lang="ru" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="none" aria-label="Javobingiz"><div class="kb">${K.map((r, i) => `<div>${[...r].map(c => `<button data-c="${c}">${c}</button>`).join('')}${i === 2 ? '<button class="wd" data-c=" " aria-label="Bo\'sh joy">␣</button><button class="wd" data-c="del" aria-label="O\'chirish">⌫</button>' : ''}</div>`).join('')}</div><button class="btn" id="ck">Tekshirish</button>`;
  const inp = $('.inp', el); inp.focus({ preventScroll: true }); let over = false;
  $$('.kb button', el).forEach(b => b.onclick = () => { if (over) return; inp.value = b.dataset.c === 'del' ? inp.value.slice(0, -1) : inp.value + b.dataset.c; });
  const hb = $('#hint'); if (hb) hb.onclick = () => { hb.disabled = true; hb.textContent = `${q.a[0]}… (${q.a.replace(/ /g, '').length} ta harf)`; };
  const go = () => { if (over || !inp.value.trim()) return; over = true; inp.disabled = true; $('#ck').remove(); $('.kb', el).remove(); end(togri(q, inp.value), `Xato. Siz yozdingiz: ${esc(inp.value)}`); };
  $('#ck').onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
}
// gapirish: mikrofon bilan yoki o'zini o'zi baholab
const oxshash = (a, b) => { const T = norm(a).split(' '), h = norm(b).split(' '); return T.filter(w => h.includes(w)).length / T.length; };
function talk(q, el, end) {
  let over = false, urin = 0;
  const fin = (ok, note) => { if (over) return; over = true; if (rec) rec.abort(); $$('button', el).forEach(b => b.disabled = true); end(ok, note); };
  el.innerHTML = `<div class="big"><div class="uz">${esc(q.uz)}</div></div><p class="mut" id="ms" role="status" style="text-align:center;margin:16px 0">${SR ? 'Tugmani bosing va ruscha ayting' : "Ovoz chiqarib ruscha ayting, keyin javobni ko'ring"}</p>${SR ? `<button class="btn" id="mc">Gapirish</button>` : ''}<button class="btn w" id="kr" style="margin-top:12px">${SR ? "Mikrofonsiz: aytdim, javobni ko'rsat" : "Aytdim, javobni ko'rsat"}</button>`;
  if (SR) $('#mc').onclick = () => {
    if (rec) { rec.abort(); return; }
    const m = $('#mc'); au.pause(); let got = false; rec = new SR(); rec.lang = 'ru-RU'; rec.maxAlternatives = 3; m.textContent = 'Gapiring…';
    rec.onresult = e => {
      got = true; if (over) return; let b = 0, tx = '';
      for (const a of e.results[0]) { const p = oxshash(q.a, a.transcript); if (p >= b) { b = p; tx = a.transcript; } }
      if (b >= .6) fin(true); else if (++urin >= 3) fin(false, `Eshitildi: ${esc(tx)}`); else $('#ms').textContent = `Eshitildi: ${tx}. Yana ${3 - urin} ta urinish bor.`;
    };
    rec.onerror = e => { got = true; if (!over) $('#ms').textContent = e.error === 'not-allowed' ? 'Mikrofonga ruxsat berilmadi. Pastdagi tugmadan foydalaning.' : e.error === 'network' ? 'Mikrofon uchun internet kerak. Pastdagi tugmadan foydalaning.' : 'Eshitilmadi, yana ayting.'; };
    rec.onend = () => { rec = null; if (over) return; m.textContent = 'Gapirish'; if (!got) $('#ms').textContent = 'Eshitilmadi, yana ayting.'; };
    rec.start();
  };
  $('#kr').onclick = () => {
    if (rec) rec.abort(); play(q.ex.id);
    el.innerHTML = `<div class="big"><div class="ru" style="font-size:28px">${esc(q.a)}</div><div class="tr">${esc(q.uz)}</div>${sndBtns(q.ex.id)}</div><p class="ask" style="text-align:center">Shunday aytdingizmi?</p><div class="two"><button class="btn w" id="yq">Yo'q</button><button class="btn" id="ha">Ha</button></div>`;
    $('#ha').onclick = () => fin(true); $('#yq').onclick = () => fin(false, 'Yana mashq qiling');
  };
}
function match(q, el, end) {
  const L = mix(q.ws), R = mix(q.ws); let a = null, b = null, left = q.ws.length, bad = 0;
  el.innerHTML = `<div class="two"><div>${L.map((w, i) => `<button class="opt" data-l="${i}">${urgu(w.ru)}</button>`).join('')}</div><div>${R.map((w, i) => `<button class="opt" data-rr="${i}">${esc(w.uz)}</button>`).join('')}</div></div>`;
  const tick = () => {
    if (!a || !b) return; const x = L[a.dataset.l], y = R[b.dataset.rr], p = a, s = b; a = b = null; p.classList.remove('sel'); s.classList.remove('sel');
    if (x.uz === y.uz) { [p, s].forEach(z => { z.classList.add('ok', 'gone'); z.disabled = true; }); if (!--left) end(bad < 2, `${bad} ta xato qildingiz`); }
    else { bad++; srs(x.k, false); [p, s].forEach(z => { z.classList.add('no'); setTimeout(() => z.classList.remove('no'), 600); }); }
  };
  $$('[data-l]', el).forEach(z => z.onclick = () => { a && a.classList.remove('sel'); a = z; z.classList.add('sel'); play(L[z.dataset.l].id); tick(); });
  $$('[data-rr]', el).forEach(z => z.onclick = () => { b && b.classList.remove('sel'); b = z; z.classList.add('sel'); tick(); });
}
function result({ em, h, p, pc, btns }) {
  nav.hidden = true; app.className = 'full'; au.pause();
  app.innerHTML = `<div class="res"><div class="em">${em}</div><h1>${h}</h1>${pc != null ? `<div class="pc">${pc}%</div>` : ''}<p class="mut">${p}</p>${btns.map((b, i) => `<button class="btn ${i ? 'w' : ''}">${b[0]}</button>`).join('')}</div>`;
  $$('.btn').forEach((b, i) => b.onclick = btns[i][1]); scrollTo(0, 0);
}
const go = h => { if (location.hash === '#' + h) route(); else location.hash = h; };

/* ---------- lug'at bloki: kartalar, keyin tekshiruv ---------- */
function vocab(n, b) {
  const W = words(n).slice(b * 4, b * 4 + 4), all = words(n), back = () => go('dars/' + n); let i = 0; const my = ++sess;
  nav.hidden = true; app.className = 'full';
  const card = () => {
    if (my !== sess) return; const w = W[i];
    app.innerHTML = `<div class="head"><button class="back" aria-label="Chiqish">${ic('x')}</button><div class="prog"><i style="width:${(i + 1) / 4 * 100}%"></i></div><span class="mut sm">${i + 1}/4</span></div><h1 class="ask">Yangi so'z. Ovoz chiqarib takrorlang</h1><div class="big"><div class="ru">${urgu(w.ru)}</div><div class="tr">[${esc(w.tr)}]</div><div class="uz">${esc(w.uz)}</div>${sndBtns(w.id)}</div><div style="margin-top:20px"><button class="btn" id="nx">${i < 3 ? "Keyingi so'z" : 'Tekshirib koʻrish'}</button></div>${i ? '<button class="btn w" id="pv" style="margin-top:12px">Oldingisi</button>' : ''}`;
    play(w.id); $('.back').onclick = () => { sess++; back(); };
    $('#nx').onclick = () => { if (i < 3) { i++; card(); } else quiz(); };
    if (i) $('#pv').onclick = () => { i--; card(); };
  };
  const quiz = () => run([...mix(W).map(w => qRuUz(w, all)), ...mix(W).map(w => qLis(w, all))], { key: `l${n}_${b}`,
    title: "Lug'at", exit: back, retry: true, done: () => {
      les(n).w[b] = 1; W.forEach(w => { if (!st.srs[w.k]) { st.srs[w.k] = { b: 1, d: kun(1) }; } }); save();
      const nb = les(n).w.length < 5 || [0, 1, 2, 3, 4].some(k => !les(n).w[k]) ? [0, 1, 2, 3, 4].find(k => !les(n).w[k]) : -1;
      result({ em: '⭐', h: "4 ta so'z o'rganildi!", p: nb >= 0 ? "Keyingi blokka o'ting." : "Lug'at tugadi. Endi videoni ko'ring.", btns: [nb >= 0 ? [`${nb + 1}-blokni boshlash`, () => vocab(n, nb)] : ['Videoga oʻtish', back], ['Darsga qaytish', back]] });
    }
  });
  yarim()[`l${n}_${b}`] ? quiz() : card();
}
function homework(n, b) {
  const back = () => go('dars/' + n);
  run(hwQs(n, b), {
    key: `h${n}_${b}`, title: HW[b], exit: back, done: (pc, g, t) => {
      const l = les(n), was = lesDone(n); l.h[b] = Math.max(l.h[b] || 0, pc); save();
      const ok = pc >= OTISH, fin = lesDone(n) && !was;
      if (fin) result({ em: '🏆', h: `${n}-dars tugadi!`, pc, p: n % 5 ? (n < N ? `${n + 1}-dars ochildi.` : '') : "Endi 5 ta dars bo'yicha sinov.", btns: [n % 5 ? [`${n + 1}-darsga o'tish`, () => go('dars/' + (n + 1))] : ['Sinovga oʻtish', () => go('sinov/' + n)], ['Darslar roʻyxati', () => go('darslar')]] });
      else result({ em: ok ? '🎉' : '💪', h: ok ? 'Barakalla!' : 'Yana bir urinib koʻring', pc, p: `${t} tadan ${g} tasi to'g'ri. ${ok ? '' : `O'tish uchun kamida ${OTISH}% kerak.`}`, btns: ok ? [b < hwN(n) - 1 && !(l.h[b + 1] >= OTISH) ? ['Keyingi blok', () => homework(n, b + 1)] : ['Darsga qaytish', back], ['Qayta ishlash', () => homework(n, b)]] : [['Qayta urinish', () => homework(n, b)], ['Darsga qaytish', back]] });
    }
  });
}
function exam(n, q) {
  const back = () => go('sinov/' + n);
  run(examQs(n, q), {
    key: `s${n}_${q ? 1 : 0}`, title: 'Sinov', exit: back, done: (pc, g, t) => {
      const e = exm(n), k = q ? 'q' : 't', was = exDone(n); e[k] = Math.max(e[k] || 0, pc); save(); const ok = pc >= OTISH;
      const fin = exDone(n) && !was;
      result({ em: fin ? '🏆' : ok ? '🎉' : '💪', h: fin ? (n < N ? 'Sinovdan oʻtdingiz!' : 'Kursni tugatdingiz!') : ok ? 'Barakalla!' : 'Yana tayyorlaning', pc, p: `${t} tadan ${g} tasi to'g'ri. ${ok ? (fin && n < N ? `${n + 1}-dars ochildi.` : '') : `O'tish uchun kamida ${OTISH}% kerak.`}`, btns: fin && n < N ? [[`${n + 1}-darsga o'tish`, () => go('dars/' + (n + 1))], ['Sinovga qaytish', back]] : ok ? [['Davom etish', back]] : [['Qayta urinish', () => exam(n, q)], ['Sinovga qaytish', back]] });
    }
  });
}

/* ---------- daraja: sinov va hozirgi o'rni ---------- */
const DAR = [['A0', 'Boshlovchi', 0], ['A1', "Boshlang'ich", 25], ['A2', 'Asosiy', 55], ['B1', "O'rta", 100], ['B1+', 'Suhbatdosh', 150]].filter(x => x[2] <= N); // nechta dars o'tilsa
const DIZOH = ["Endi boshlayapsiz: salomlashish, oila, sonlar va eng kerakli so'zlar.", "Kundalik oddiy gaplarni tushunasiz: do'kon, yo'l, vaqt, ob-havo.", "Tanish mavzularda gaplasha olasiz: ish, uy, safar, telefon.", "Ko'p mavzuda suhbat qurasiz va fikringizni tushuntirasiz.", "Uzoq suhbatni davom ettirasiz: savol berasiz, bahslashasiz, voqea aytasiz."];
const otgan = () => { let n = boshD(); while (n <= N && lesDone(n) && (n % 5 || exDone(n))) n++; return n - 1; };
const daraja = (o = otgan()) => { let i = DAR.length - 1; while (o < DAR[i][2]) i--; const z = DAR[i + 1]; return { i, o, kod: DAR[i][0], nom: DAR[i][1], z, foiz: z ? Math.round((o - DAR[i][2]) / (z[2] - DAR[i][2]) * 100) : 100 }; };
const yangiOdam = () => bilindi && !(st.d && (st.d.s === 2 || st.d.b === 1)) && !st.xp && !D.some(l => units(l.n));
const dars1 = b => { st.d = { b, t: Date.now(), s: 2 }; save(); };
const usul = () => { nav.hidden = true; app.className = 'full'; };
function darajaBosh() {
  const y = yangiOdam(); usul();
  app.innerHTML = `<div class="res"><div class="em">🎯</div><h1>${y ? 'Rus tilini qanchalik bilasiz?' : 'Daraja sinovi'}</h1><p class="mut">Sinov darajangizni aniqlaydi va sizga mos darsni topadi. Ko'p savolda javobni ruscha o'zingiz yozasiz. Bilmasangiz, «Bilmayman»ni bosing. Yaxshi bilsangiz, 10–15 daqiqa vaqt oling.</p><button class="btn" id="db">Sinovni boshlash</button><button class="btn w" id="dn">${y ? "Umuman bilmayman, noldan boshlayman" : 'Orqaga'}</button></div>`;
  $('#db').onclick = darajaSinov;
  $('#dn').onclick = () => { if (y) { dars1(1); if (location.hash.slice(1)) go(''); else route(); } else go('profil'); };
}
// Har bosqich 5 dars. Avval 1, 2, 4, 8, 16-bosqich, keyin o'tgan va o'tmagani orasi ikkiga bo'lib qidiriladi.
// Bosqichda 7 savol, yarmida javobni o'zi yozadi yoki gap tuzadi; ikkinchi xatoda o'tmagan hisoblanadi.
// Oxirida topilgan darajagacha bo'lgan hamma bosqichdan aralash 10 savol: 2 xato bo'lsa daraja tushadi.
function darajaSinov() {
  const Z = N / 5; let past = 0, yuq = Z + 1, g = 1, togri1 = 0, xato = 0, tek = null; const qayta = {};
  const soz = g => mix([].concat(...[1, 2, 3, 4, 5].map(i => words((g - 1) * 5 + i)))), gap = g => mix([].concat(...[1, 2, 3, 4, 5].map(i => sents((g - 1) * 5 + i))));
  const yozma = (w, n) => w.filter(typable).slice(0, n).map(x => ({ ...qWr(x), keng: 1 }));
  const ol = g => {
    const W = soz(g), S = gap(g), y = yozma(W, 3), w = W.filter(x => !y.some(q => q.ex.id === x.id)), o = S.find(x => { const c = x.ru.split(' ').filter(t => t !== '—').length; return c > 2 && c < 9; }), l = S.filter(x => x !== o);
    return [qUzRu(w[0], W), qLis(l[0], S, 4, 'Odam nima dedi?'), y[0], qLis(w[1], W), o ? qOrd(o) : qLis(l[2], S, 4, 'Odam nima dedi?'), y[1], qLis(l[1], S, 4, 'Odam nima dedi?')].filter(Boolean);
  };
  const tekshir = () => Array.from({ length: 10 }, (_, i) => { const b = 1 + Math.floor((i + Math.random()) * past / 10), W = soz(b), S = gap(b), q = i % 2 ? yozma(W, 1)[0] : i % 4 ? qLis(S[0], S, 4, 'Odam nima dedi?') : qUzRu(W[0], W); return { ...(q || qUzRu(W[0], W)), bos: b }; });
  let navbat = ol(1), hoz = navbat.shift(), xb = [];
  const ber1 = () => navbat.length ? [hoz = navbat.shift()] : [];
  const keyin = ok => {
    if (tek) { if (!ok) xb.push(hoz.bos); if (xb.length === 2) { past = Math.min(past - 1, (xb[0] + xb[1]) >> 1); return []; } return ber1(); }
    if (ok) togri1++; else xato++;
    if (xato < 2 && navbat.length) return ber1();
    if (xato === 2 && togri1 > 2 && !qayta[g]) { qayta[g] = 1; xato = togri1 = 0; navbat = ol(g); return ber1(); } // yarmini bilgan bo'lsa, bir marta qayta imkon
    if (xato < 2) past = g; else yuq = g;
    if (yuq - past < 2) { if (!past) return []; tek = true; navbat = tekshir(); return ber1(); }
    g = yuq > Z ? Math.min(Z, g * 2) : (past + yuq) >> 1; xato = togri1 = 0; navbat = ol(g); return ber1();
  };
  run([hoz], { title: 'Daraja sinovi', exit: () => go('daraja'), keyin, done: () => darajaNatija(Math.min(past, Z - 1) * 5 + 1) });
}
function darajaNatija(b) {
  const d = daraja(b - 1), hoz = cur()[1], birinchi = !st.d && !D.some(l => units(l.n)), l = D[b - 1]; usul();
  const past = !birinchi && b < hoz, teng = !birinchi && b === hoz;
  app.innerHTML = `<div class="res"><div class="em">${b > 1 ? '🎉' : '🌱'}</div><p class="mut">Sinov bo'yicha darajangiz</p><div class="pc" style="margin:4px 0">${d.kod}</div><h1>${d.nom}</h1><p class="mut">${DIZOH[d.i]}</p><section class="card go" style="margin:18px 0 4px;text-align:left"><span class="em">${l.e}</span><span><span class="mut sm">Sizga mos dars</span><strong>${b}-dars. ${esc(l.uz)}</strong></span></section>${b > 1 ? `<p class="mut sm">1–${b - 1}-darslar ham ochiq turadi. Ular tugatilgan hisoblanmaydi, bilmagan so'zingiz bo'lsa, kirib o'rganing.</p>` : ''}${past ? `<p class="mut sm">Hozir ${hoz}-darsdasiz. O'sha joyda qolishingiz ham mumkin, natijalaringiz o'chmaydi.</p>` : ''}<button class="btn" id="d1">${b}-darsdan boshlash</button>${birinchi || teng ? '' : `<button class="btn w" id="d2">${hoz}-darsda qolish</button>`}</div>`;
  scrollTo(0, 0);
  $('#d1').onclick = () => { dars1(b); go('dars/' + b); };
  if ($('#d2')) $('#d2').onclick = () => go('profil');
}

/* ---------- profil ---------- */
function profil() {
  const d = daraja(), [k, n] = cur(), ism = men ? men.ism : "O'quvchi", qator = [['🔥', ketma(), 'kun ketma-ket'], ['⭐', st.xp, 'ball'], ['📖', D.filter(l => lesDone(l.n)).length, 'tugatilgan dars'], ['📚', Object.keys(st.srs).length, "o'rganilgan so'z"], ['📝', D.filter(l => l.n % 5 === 0 && exDone(l.n)).length, "o'tilgan sinov"]];
  app.innerHTML = `<div class="head"><h1>Profil</h1></div><section class="card pr"><span class="av big2">${esc([...ism][0] || '?').toUpperCase()}</span><div><h2>${esc(ism)}</h2><p class="mut sm">${k === 'tamom' ? 'Kursni tugatgan' : `Hozir ${n}-dars${k === 'sinov' ? ' sinovida' : 'da'}`}</p></div></section>
  <section class="card step"><h2>Darajam <span class="dk">${d.kod} · ${d.nom}</span></h2><p class="mut" style="margin:8px 0 14px">${DIZOH[d.i]}</p><div class="dr">${DAR.map((x, i) => `<div class="${i < d.i ? 'b' : i === d.i ? 'h' : ''}"><i><u style="width:${i < d.i ? 100 : i === d.i ? d.foiz : 0}%"></u></i><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div><p class="mut sm" style="margin:12px 0 14px">${d.z ? `${d.z[0]} darajasigacha yana ${d.z[2] - d.o} ta dars.` : 'Kursning eng yuqori darajasidasiz.'} Daraja shu kurs bo'yicha taxminiy.</p><button class="btn" data-go="daraja">${st.d && st.d.b > 1 ? "Darajamni qayta tekshirish" : 'Darajamni sinab bilish'}</button></section>
  <section class="st">${qator.map(x => `<div class="card"><span>${x[0]}</span><strong>${x[1]}</strong><span class="mut sm">${x[2]}</span></div>`).join('')}</section>
  <section class="card step"><h2>To'g'ri javoblarim</h2>${SK.map((x, i) => { const q = st.sk[i], p = q && q[1] ? Math.round(q[0] / q[1] * 100) : null; return `<div class="kq"><span>${x}</span><div class="prog"><i style="width:${p || 0}%"></i></div><b>${p == null ? '–' : p + '%'}</b></div>`; }).join('')}</section>
  <section class="card step kor"><h2>Ko'rinish</h2><div class="seg" role="group" aria-label="Ko'rinish">${[['', 'Avtomatik'], ['0', "Yorug'"], ['1', "Qorong'i"]].map(x => `<button data-t="${x[0]}">${x[1]}</button>`).join('')}</div></section>
  ${men ? `<section class="card"><p class="mut sm" style="margin-bottom:12px">Natijalaringiz hisobingizda saqlanadi. Boshqa telefonda ham shu Telegram bilan kiring.</p><button class="btn w" id="chiq">Hisobdan chiqish</button></section>` : ''}`;
  if (men) $('#chiq').onclick = chiq;
  const bel = () => $$('[data-t]').forEach(b => { const on = b.dataset.t === window.TUN(); b.className = on ? 'on' : ''; b.setAttribute('aria-pressed', on); });
  $$('[data-t]').forEach(b => b.onclick = () => { window.TUN(b.dataset.t); bel(); }); bel();
}

/* ---------- sahifalar ---------- */
const cur = () => { for (let n = boshD(); n <= N; n++) { if (!lesDone(n)) return ['dars', n]; if (n % 5 === 0 && !exDone(n)) return ['sinov', n]; } for (let n = 1; n < boshD(); n++) if (!lesDone(n)) return ['dars', n]; return ['tamom', N]; }; // oxirida sinov bilan o'tib ketilgan darslar ham so'raladi
function home() {
  const [k, n] = cur(), d = due().length, done = D.filter(l => lesDone(l.n)).length;
  const nw = Object.keys(st.srs).length;
  app.innerHTML = `<section class="hero"><div class="top"><h1>Salom! Bugun ruscha gaplashamiz</h1></div><div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><span class="pill">🔥 ${ketma()} kun</span><span class="pill">⭐ ${st.xp}</span><span class="pill">${done}/${N} dars</span><button class="pill" data-go="profil">🎯 ${daraja().kod}</button></div><div class="bars">${SK.map((s, i) => { const x = st.sk[i], p = x && x[1] ? Math.round(x[0] / x[1] * 100) : 0; return `<div><div class="bar"><i style="height:${p}%"></i><span>${p}%</span></div>${s}</div>`; }).join('')}</div></section>
  <section class="cards"><button class="card go main" data-go="${k === 'tamom' ? 'darslar' : k + '/' + n}"><span class="em">${k === 'dars' ? D[n - 1].e : k === 'sinov' ? '📝' : '🏆'}</span><span><span class="mut sm">Davom etish</span><strong>${k === 'dars' ? `Урок ${n}. ${esc(D[n - 1].uz)}` : k === 'sinov' ? `Sinov: ${n - 4}–${n}-darslar` : 'Kurs tugadi, tabriklayman!'}</strong><span class="mut sm">${k === 'dars' ? pct(n) + '% bajarildi' : ''}</span></span>${ic('next')}</button>
  <button class="card go blue" data-go="lugat"><span class="em">📚</span><span><strong>Mening lug'atim</strong><span class="mut">${nw ? nw + " ta so'z o'rganildi" : "Hali so'z yo'q"}</span></span>${ic('next')}</button>
  <button class="card go" data-go="takror"><span class="em">🔁</span><span><strong>Takrorlash</strong><span class="mut">${d ? `Bugun ${d} ta so'z kutyapti` : 'Bugunga hammasi takrorlangan'}</span></span>${ic('next')}</button>
  <button class="card go" data-go="harflar"><span class="em">🔤</span><span><strong>Rus alifbosi</strong><span class="mut">33 ta harf, ovozi bilan</span></span>${ic('next')}</button>
  <button class="card go" data-go="kino"><span class="em">🎬</span><span><strong>Ruscha kinolar</strong><span class="mut">Bir marta bosing va tomosha qiling</span></span>${ic('next')}</button>
  ${men ? `<button class="card go" data-go="reyting"><span class="em">🏆</span><span><strong>Reyting</strong><span class="mut">Shu haftaning eng faol o'quvchilari</span></span>${ic('next')}</button>` : ''}
  ${men ? `<button class="card go" data-go="yordam"><span class="em">💬</span><span><strong>Yordam</strong><span class="mut">${javob ? `${javob} ta yangi javob keldi` : "Savolingiz bo'lsa, yozing"}</span></span>${ic('next')}</button>` : ''}
  <div class="card" ${men ? 'hidden' : ''}><strong>Natijalarim nusxasi</strong><p class="mut sm" style="margin:4px 0 12px">Natijalar shu brauzerda saqlanadi. Boshqa kompyuterga o'tsangiz, faylga saqlab, o'sha yerda yuklang.</p><div class="foot"><button class="btn w" id="ex">Faylga saqlash</button><button class="btn w" id="im">Fayldan yuklash</button></div><input type="file" id="fl" accept=".json" hidden></div></section>`;
  $('#ex').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(st)], { type: 'application/json' })); a.download = 'ruscha100-natija.json'; a.click(); };
  $('#im').onclick = () => $('#fl').click();
  $('#fl').onchange = async e => { try { const j = JSON.parse(await e.target.files[0].text()); if (!j.l || !j.srs) throw 0; if (confirm('Hozirgi natijalar fayldagisi bilan almashtiriladi. Davom etamizmi?')) { st = Object.assign(bosh(), j); save(); yarimToza(); home(); } } catch (x) { alert("Bu fayl mos emas. Shu saytdan saqlangan faylni tanlang."); } };
}
function map() {
  const [ck, cn] = cur(); let h = `<div class="head"><h1>Darslar</h1><span class="pill">⭐ ${st.xp}</span></div>`, side = 0;
  for (let s = 0; s < N / 5; s++) {
    const a = s * 5 + 1, z = a + 4, p = Math.round([0, 1, 2, 3, 4].reduce((t, i) => t + pct(a + i), 0) / 5);
    h += `<h2 class="sec"><span>${s + 1}-bo'lim</span><span>${p}%</span></h2><div class="path">`; side = 0;
    for (let n = a; n <= z; n++) {
      const o = lesOpen(n), d = lesDone(n), l = D[n - 1];
      h += row(side++ % 2, d, o, `<button class="tile ${d ? 'done' : o ? 'open' : ''} ${ck === 'dars' && cn === n ? 'now' : ''}" data-n="dars/${n}" data-o="${+o}" aria-label="${n}-dars, ${esc(l.uz)}${o ? '' : ', qulflangan'}"><span class="t">${pct(n)}%<em>${o ? l.e : ic('lock')}</em></span><span>Урок ${n}</span></button>`, l.uz);
    }
    const o = exOpen(z), d = exDone(z);
    h += row(1, d, o, `<button class="tile exam ${d ? 'done' : o ? 'open' : ''} ${ck === 'sinov' && cn === z ? 'now' : ''}" data-n="sinov/${z}" data-o="${+o}"><span class="t">${d ? "O'tildi" : 'Test'}<em>${o ? '📝' : ic('lock')}</em></span><span>Sinov ${s + 1}</span></button>`, `${a}–${z}-darslar: test va savol-javob`) + '</div>';
  }
  app.innerHTML = h + '<p id="msg" role="status" class="card" hidden style="position:fixed;bottom:110px;left:50%;transform:translateX(-50%);z-index:9;background:var(--dk);color:#fff;width:min(420px,92%);text-align:center"></p>';
  let tm; $$('.tile').forEach(t => t.onclick = () => { if (+t.dataset.o) go(t.dataset.n); else { const m = $('#msg'); m.textContent = ck === 'dars' ? `Hali qulflangan. Avval ${cn}-darsni tugating.` : `Hali qulflangan. Avval ${cn / 5}-sinovdan o'ting.`; m.hidden = false; clearTimeout(tm); tm = setTimeout(() => m.hidden = true, 2600); } });
  const nw = $('.now'); if (nw && cn > 2) nw.scrollIntoView({ block: 'center' });
}
const row = (r, d, o, t, cap) => `<div class="row ${r ? 'r' : ''} ${d ? 'done' : ''} ${o ? '' : 'lock'}">${r ? `<span class="cap">${esc(cap)}</span>${t}` : `${t}<span class="cap">${esc(cap)}</span>`}</div>`;
const blkBtn = (i, name, done, open, first, extra = '') => `<button class="${done ? 'd' : ''} ${first ? 'next' : ''}" data-b="${i}" ${open ? '' : 'disabled'}><span class="n">${done ? ic('ok') : i + 1}</span><span>${name}</span>${extra || (open ? ic('next') : ic('lock'))}</button>`;
function lesson(n) {
  if (!lesOpen(n)) return go('darslar');
  const l = D[n - 1], p = les(n), wd = [0, 1, 2, 3, 4].every(i => p.w[i]), nextW = [0, 1, 2, 3, 4].find(i => !p.w[i]), nextH = HW.slice(0, hwN(n)).findIndex((_, i) => !(p.h[i] >= OTISH));
  nav.hidden = true; app.className = 'full dars';
  const line = s => `<div class="line"><button class="ic y" data-p="${s.id}" aria-label="Tinglash">${ic('snd')}</button><div><div class="ru">${esc(s.ru)}</div><div class="mut">${esc(s.uz)}</div><div class="sm" data-res></div></div>${SR ? `<button class="ic" data-mic="${esc(s.ru)}" aria-label="Aytib ko'rish">${ic('mic')}</button>` : ''}</div>`;
  app.innerHTML = `<div class="head" style="justify-content:flex-start"><button class="back" data-go="darslar" aria-label="Darslarga qaytish">${ic('back')}</button><div style="flex:1"><div class="mut sm">Урок ${n} · ${esc(l.ru)}</div><h1>${esc(l.uz)}</h1></div><span class="pill">${pct(n)}%</span></div>
  <section class="card step"><h2>1. Lug'at <span class="mut sm">20 ta so'z</span></h2><div class="blk" id="bw">${[0, 1, 2, 3, 4].map(i => blkBtn(i, esc(l.w.slice(i * 4, i * 4 + 4).map(w => plain(w[0])).join(', ')), p.w[i], p.w[i] || i === nextW, i === nextW, yarimB(`l${n}_${i}`))).join('')}</div></section>
  <section class="card step ${wd ? '' : 'off'}"><h2>2. Video dars ${p.v ? `<span style="color:var(--ok)">${ic('ok')}</span>` : wd ? '' : ic('lock')}</h2>${wd ? `<video controls playsinline preload="metadata" src="video/${n}.mp4?v=3" style="margin-top:12px"></video><p class="mut sm" id="vh" style="margin-top:8px">${p.v ? "Videoni ko'rdingiz. Istagancha qayta ko'rishingiz mumkin." : "Uy vazifasi ochilishi uchun videoni oxirigacha ko'ring."}</p>` : `<p class="mut">Avval lug'atni tugating.</p>`}</section>
  ${wd ? `<section class="card step"><h2>Qoida: ${esc(l.g[0])}</h2><p style="margin-top:8px">${esc(l.g[1])}</p></section>
  <section class="card step"><h2>Gaplar</h2>${sents(n).map(line).join('')}</section><section class="card step"><h2>Suhbat</h2>${dlg(n).map(line).join('')}</section>` : ''}
  <section class="card step ${p.v ? '' : 'off'}"><h2>3. Uy vazifasi <span class="mut sm">${hwN(n)} blok, har biri ${OTISH}%+</span></h2><div class="blk" id="bh">${HW.slice(0, hwN(n)).map((x, i) => blkBtn(i, x, p.h[i] >= OTISH, p.v && (p.h[i] >= OTISH || i === nextH), p.v && i === nextH, yarimB(`h${n}_${i}`) || (p.h[i] ? `<span>${p.h[i]}%</span>` : ''))).join('')}</div>${p.v ? '' : `<p class="mut sm" style="margin-top:10px">Avval videoni ko'ring.</p>`}</section>`;
  $$('#bw button').forEach(b => b.onclick = () => vocab(n, +b.dataset.b));
  $$('#bh button').forEach(b => b.onclick = () => homework(n, +b.dataset.b));
  const v = $('video');
  if (v) {
    let seen = 0, last = 0;
    v.onplay = () => au.pause();
    v.ontimeupdate = () => { const d = v.currentTime - last; if (d > 0 && d < 2) seen += d; last = v.currentTime; if (!p.v && v.duration && seen > v.duration * .85) mark(); };
    v.onerror = () => { const t = $('#vh'); if (t) t.textContent = "Video ochilmadi. «video» papkasi sayt papkasi ichida turganini tekshiring."; };
    const mark = () => { p.v = 1; faol(); save(); const t = $('#vh'); if (!t) return; t.innerHTML = `<button class="btn" style="margin-top:8px">Uy vazifasini ochish</button>`; t.firstChild.onclick = () => { lesson(n); $('#bh').scrollIntoView({ block: 'center' }); }; };
  }
  $$('[data-mic]').forEach(b => b.onclick = () => speak(b));
}
function speak(b) {
  if (rec) { rec.abort(); return; }
  const out = $('[data-res]', b.parentNode); au.pause();
  rec = new SR(); rec.lang = 'ru-RU'; rec.maxAlternatives = 3; b.classList.add('rec'); out.textContent = 'Gapiring…';
  let got = false;
  rec.onresult = e => {
    got = true; const T = norm(b.dataset.mic).split(' '); let best = 0, tx = '';
    for (const a of e.results[0]) { const h = norm(a.transcript).split(' '), s = T.filter(w => h.includes(w)).length / T.length; if (s >= best) { best = s; tx = a.transcript; } }
    const p = Math.round(best * 100); out.innerHTML = `<b style="color:var(--${p >= 70 ? 'ok' : 'no'})">${p}%</b> Eshitildi: ${esc(tx)}`; if (p >= 70) { st.xp += 3; save(); }
  };
  rec.onerror = e => { got = true; out.textContent = e.error === 'not-allowed' ? 'Mikrofonga ruxsat bering.' : e.error === 'network' ? 'Talaffuzni tekshirish uchun internet kerak.' : 'Eshitilmadi, yana urinib koʻring.'; };
  rec.onend = () => { rec = null; b.classList.remove('rec'); if (!got) out.textContent = 'Eshitilmadi, yana urinib koʻring.'; };
  rec.start();
}
function examPage(n) {
  if (!exOpen(n)) return go('darslar');
  const e = exm(n); nav.hidden = true; app.className = 'full';
  app.innerHTML = `<div class="head" style="justify-content:flex-start"><button class="back" data-go="darslar" aria-label="Darslarga qaytish">${ic('back')}</button><div><div class="mut sm">${n - 4}–${n}-darslar</div><h1>Sinov ${n / 5}</h1></div></div><section class="card"><p>Ikkala qismdan kamida ${OTISH}% oling, shunda ${n < N ? 'keyingi darslar ochiladi' : 'kurs tugaydi'}.</p><div class="blk">${blkBtn(0, "Test: so'z, gap, tinglash", e.t >= OTISH, true, !(e.t >= OTISH), yarimB(`s${n}_0`) || (e.t ? e.t + '%' : ''))}${blkBtn(1, "Savol-javob: eshiting va javob bering", e.q >= OTISH, true, e.t >= OTISH && !(e.q >= OTISH), yarimB(`s${n}_1`) || (e.q ? e.q + '%' : ''))}</div></section>${exDone(n) && n < N ? `<div style="margin-top:16px"><button class="btn" data-go="dars/${n + 1}">${n + 1}-darsga o'tish</button></div>` : ''}`;
  $$('.blk button').forEach((b, i) => b.onclick = () => exam(n, i));
}
let tab = 0;
function dict() {
  const op = D.filter(l => lesOpen(l.n));
  app.innerHTML = `<div class="head"><h1>Mening lug'atim</h1></div><div class="seg"><button class="${tab ? '' : 'on'}">So'zlar</button><button class="${tab ? 'on' : ''}">So'zlashuv gaplari</button></div><input class="srch" type="search" placeholder="Ruscha yoki o'zbekcha qidiring" aria-label="Qidirish"><div id="ls"></div>`;
  const draw = () => {
    const q = $('.srch').value.toLowerCase().replace(/[ʻ’‘`]/g, "'").trim();
    const h = op.map(l => { const a = (tab ? sents(l.n).concat(dlg(l.n)) : words(l.n)).filter(w => !q || plain(w.ru).toLowerCase().includes(q) || w.uz.toLowerCase().includes(q)); return a.length ? `<h2 class="sec"><span>${l.e} ${esc(l.uz)}</span></h2><div class="card">${a.map(w => `<div class="line"><button class="ic y" data-p="${w.id}" aria-label="Tinglash">${ic('snd')}</button><div><div class="ru">${urgu(w.ru)}</div>${w.tr ? `<div class="mut sm">[${esc(w.tr)}]</div>` : ''}<div>${esc(w.uz)}</div></div></div>`).join('')}</div>` : ''; }).reverse().join('');
    $('#ls').innerHTML = h || "<p class='card'>Topilmadi. Boshqa so'z yozib ko'ring.</p>";
    if (!q && op.length < N) $('#ls').insertAdjacentHTML('beforeend', `<p class="mut" style="padding:16px 4px">Yangi darslar ochilgan sari lug'at to'ldirib boriladi.</p>`);
  };
  draw(); $('.srch').oninput = draw; $$('.seg button').forEach((b, i) => b.onclick = () => { tab = i; dict(); });
}
function review() {
  const d = due(), all = Object.keys(st.srs);
  app.innerHTML = `<div class="head"><h1>Takrorlash</h1></div><section class="card" style="text-align:center;padding:32px 20px"><div style="font-size:60px">${d.length ? '🔁' : '✅'}</div><h2 style="margin:10px 0">${d.length ? `${d.length} ta so'z takrorlash vaqti keldi` : all.length ? 'Bugunga hammasi takrorlangan' : "Hali so'z yo'q"}</h2><p class="mut" style="margin-bottom:18px">${all.length ? "Xato qilgan so'zlaringiz tezroq, bilganlaringiz kamroq qaytib keladi." : "Birinchi darsdagi lug'atni o'rganing, so'zlar shu yerga tushadi."}</p>${all.length ? `<button class="btn" id="rv">${d.length ? 'Boshlash' : 'Baribir mashq qilish'}</button>` : `<button class="btn" data-go="${cur().join('/')}">Darsga o'tish</button>`}</section>`;
  if (all.length) $('#rv').onclick = () => {
    const pool = all.map(byKey), P = pool.length > 8 ? pool : words(1);
    const ks = mix(d.length ? d : all).slice(0, 20);
    run(ks.map((k, i) => { const w = byKey(k), q = [qRuUz, qLis, qUzRu][i % 3](w, P); q.rev = d.length > 0; return q; }), { title: 'Takrorlash', exit: () => go('takror'), done: (pc, g, t) => result({ em: '🎉', h: 'Takrorlash tugadi', pc, p: `${t} tadan ${g} tasi to'g'ri.`, btns: [['Tayyor', () => go('takror')]] }) });
  };
}
function letters() {
  app.innerHTML = `<div class="head"><h1>Rus alifbosi</h1></div><p class="mut" style="margin-bottom:14px">Harfni bosing: avval nomi, keyin misol so'z aytiladi.</p><div class="grid">${H.map((h, i) => `<button class="let" data-i="${i}"><b>${h[0]}${h[0].toLowerCase()}</b><span>${esc(h[1])}</span><span style="color:var(--ink);font-weight:600;font-size:15px">${h[3]}</span><span>${esc(h[4])}</span></button>`).join('')}</div>`;
  $$('.let').forEach(b => b.onclick = () => { play('h' + b.dataset.i); au.onended = () => { au.onended = null; play('hw' + b.dataset.i); }; });
}

/* ---------- kinolar: egalarining rasmiy YouTube kanalidan ---------- */
function kino() {
  const K = window.KINOLAR || [];
  app.innerHTML = `<div class="head"><h1>Ruscha kinolar</h1></div><div id="kp"></div>${[...new Set(K.map(k => k[3]))].map(t => `<h2 style="margin:18px 0 10px">${esc(t)}</h2><div class="kinolar">${K.filter(k => k[3] === t).map(k => { const [a, z] = k[3] === 'Multfilmlar' ? ['button', ''] : ['a', ` href="https://www.youtube.com/watch?v=${k[0]}" target="_blank" rel="noopener"`]; return `<${a} class="kn"${z} data-k="${k[0]}"><img src="https://i.ytimg.com/vi/${k[0]}/mqdefault.jpg" alt="" loading="lazy"><strong>${esc(k[1])}</strong><span class="mut sm">${esc(k[2])}</span></${a}>`; }).join('')}</div>`).join('')}<p class="mut sm" style="margin-top:18px">Kinolar «Мосфильм»ning, multfilmlar «Союзмультфильм»ning rasmiy YouTube kanalidan ochiladi.</p>`;
  $$('.kn').forEach(b => b.onclick = () => {
    const k = K.find(x => x[0] === b.dataset.k); joyla('Kino: ' + k[1]);
    if (b.tagName === 'A') return; // «Мосфильм» kinolarini boshqa saytga joylashni taqiqlagan: o'z sahifasida ochiladi
    $('#kp').innerHTML = `<iframe class="kp" src="https://www.youtube-nocookie.com/embed/${k[0]}?autoplay=1&playsinline=1&rel=0&hl=ru" title="${esc(k[1])}" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><h2 style="margin:10px 0">${esc(k[1])}</h2>`;
    scrollTo(0, 0);
  });
}

/* ---------- yo'naltirish ---------- */
const NAV = [['', 'home', 'Asosiy', home], ['darslar', 'path', 'Darslar', map], ['lugat', 'book', "Lug'at", dict], ['takror', 'rep', 'Takrorlash', review], ['harflar', 'abc', 'Harflar', letters], ['profil', 'user', 'Profil', profil], ['kino', 'film', 'Kinolar', kino, 1], ['reyting', 'cup', 'Reyting', reyting, 1], ['yordam', 'help', 'Yordam', yordam, 1]]; // 1: menyuda faqat kompyuterda, telefonda asosiy sahifadan ochiladi
function route() {
  sess++; au.pause(); au.onended = null; if (rec) rec.abort();
  if (SERVER && !men) return kirish();
  joyla(qayer());
  const [p, a] = location.hash.slice(1).split('/'), n = Math.min(N, Math.max(1, +a | 0));
  if (p === 'daraja' || ((!p || p === 'darslar') && yangiOdam())) { scrollTo(0, 0); return darajaBosh(); }
  nav.hidden = false; app.className = '';
  nav.innerHTML = `<div class="logo pc"><b>Я</b>Rus tilini 0 dan o'rganish</div>` + NAV.filter(x => men || !['yordam', 'reyting'].includes(x[0])).map(x => `<button data-go="${x[0]}" class="${x[0] === p ? 'on' : ''} ${x[4] ? 'pc' : ''}" ${x[0] === p ? 'aria-current="page"' : ''}>${ic(x[1])}${x[2]}</button>`).join('');
  scrollTo(0, 0);
  if (p === 'dars') lesson(n); else if (p === 'sinov') examPage(Math.max(5, Math.round(n / 5) * 5)); else if (p === 'kino') kino(); else (NAV.find(x => x[0] === p && (men || !['yordam', 'reyting'].includes(p))) || NAV[0])[3]();
}
addEventListener('hashchange', route); route(); yangila();
document.addEventListener('visibilitychange', () => document.hidden ? men && sinx() : yangila());
})();
