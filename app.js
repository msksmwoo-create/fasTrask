/* Qadam English — приложение языкового центра.
   Режимы: ДЕМО (config.js пустой — данные выдуманные, хранятся в браузере)
           и БОЕВОЙ (config.js заполнен — данные в Supabase, см. ТЕХДОКУМЕНТАЦИЯ.md). */
(() => {
const CFG = window.QADAM_CONFIG || {};
const LIVE = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY && window.supabase);
const sb = LIVE ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY) : null;

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dk = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const TODAY = dk(new Date());
const pd = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return dk(d); };
const MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const WD = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'], WDL = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
const fday = s => { const d = pd(s); return `${d.getDate()} ${MON[d.getMonth()]}`; };
const money = n => (+n || 0).toLocaleString('ru-RU').replace(/,/g, ' ') + ' ₸';
const digits = s => String(s || '').replace(/\D/g, '');
const wa = (p, t) => `https://wa.me/${digits(p)}?text=${encodeURIComponent(t)}`;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LEVELS = ['Starter', 'A1', 'A2', 'B1', 'B2', 'C1'];
const APP_URL = location.href.split('#')[0].split('?')[0];
const code8 = () => Array.from({ length: 8 }, () => '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 32)]).join('');
// логин сотрудника → служебный email для Supabase Auth (человек видит только логин)
const toEmail = l => { l = String(l || '').trim().toLowerCase(); return l.includes('@') ? l : `${l}@${CFG.STAFF_DOMAIN || 'staff.qadam.kz'}`; };
const TR = { а: 'a', ә: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', қ: 'k', л: 'l', м: 'm', н: 'n', ң: 'n', о: 'o', ө: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ұ: 'u', ү: 'u', ф: 'f', х: 'h', һ: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'y', і: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya' };
const suggestLogin = name => { const w = String(name || '').toLowerCase().split(/\s+/)[0] || 'user'; const t = [...w].map(c => TR[c] ?? (/[a-z0-9]/.test(c) ? c : '')).join('') || 'user'; return t + (10 + Math.floor(Math.random() * 90)); };
const genPass = () => String(100000 + Math.floor(Math.random() * 900000));
const uid = () => 'tmp' + Math.random().toString(36).slice(2, 10);
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
let tt; function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('show'), 2600); }
const busy = on => { $('loading').hidden = !on; };
const PLANE = '<svg width="30" height="30" viewBox="0 0 40 40" aria-hidden="true"><path d="M9 21l22-10-8 20-4-8z" fill="var(--blue)"/><path d="M19 23l12-12" stroke="#14163a" stroke-width="2"/></svg>';

// ---------- звук (выключен по умолчанию) ----------
let AC = null, SND = false;
function tone(f, t0, dur = .25, vol = .06, type = 'sine') { if (!SND || !AC) return; const t = AC.currentTime + t0, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .05); }
const sfx = { tap: () => tone(660, 0, .08, .04, 'triangle'), ok: () => { tone(880, 0, .3); tone(1320, .07, .35, .04); }, bad: () => tone(200, 0, .2, .06, 'square'), win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i * .09, .5, .05)) };
$('snd').onclick = () => { SND = !SND; if (SND && !AC) AC = new (window.AudioContext || window.webkitAudioContext)(); $('snd').setAttribute('aria-pressed', SND); $('sw').style.display = SND ? 'none' : ''; if (SND) sfx.ok(); };

// ---------- конфетти ----------
const fx = $('fx'), fctx = fx.getContext('2d'); let parts = [], fxOn = false;
function confetti(n = 120) { if (RM) return; fx.width = innerWidth; fx.height = innerHeight; const cols = ['#c6f432', getComputedStyle(document.documentElement).getPropertyValue('--blue').trim() || '#3b4cf5', '#ff6b5b', '#ffffff', '#ffc93c'];
  for (let i = 0; i < n; i++) parts.push({ x: innerWidth / 2, y: innerHeight * .45, vx: (Math.random() - .5) * 16, vy: -Math.random() * 15 - 4, r: Math.random() * 6.3, vr: (Math.random() - .5) * .4, w: 6 + Math.random() * 6, h: 4 + Math.random() * 4, c: cols[i % cols.length], life: 110 + Math.random() * 40 });
  sfx.win(); if (!fxOn) { fxOn = true; requestAnimationFrame(fxStep); } }
function fxStep() { fctx.clearRect(0, 0, fx.width, fx.height); parts = parts.filter(p => p.life > 0);
  for (const p of parts) { p.vy += .42; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life--; fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(p.r); fctx.globalAlpha = Math.min(1, p.life / 30); fctx.fillStyle = p.c; fctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); fctx.restore(); }
  if (parts.length) requestAnimationFrame(fxStep); else { fxOn = false; fctx.clearRect(0, 0, fx.width, fx.height); } }

// ---------- бренд центра ----------
let BRAND = Object.assign({ name: 'Qadam English', logo: '', color: '#3b4cf5' }, CFG.BRAND || {}, store.get('qe-brand') || {});
function applyBrand(b) {
  if (b) BRAND = Object.assign({}, BRAND, Object.fromEntries(Object.entries(b).filter(([, v]) => v !== undefined && v !== null)));
  store.set('qe-brand', BRAND);
  document.documentElement.style.setProperty('--blue', BRAND.color || '#3b4cf5');
  document.querySelector('meta[name=theme-color]').setAttribute('content', BRAND.color || '#3b4cf5');
  document.title = `${BRAND.name} — приложение`;
  const lg = BRAND.logo ? `<img src="${esc(BRAND.logo)}" alt="">` : PLANE;
  $('tlogo').innerHTML = lg; $('ilogo').innerHTML = lg; $('ilogo').hidden = !BRAND.logo;
}

// ---------- данные в памяти ----------
// D — всё, что видит текущий пользователь. Экран читает только D; изменения сразу меняют D и уходят в базу через API.
let D = null;
const G = id => D.groups.find(g => g.id === id), Sd = id => D.students.find(s => s.id === id);
const T = id => (D.staff.find(t => t.id === id) || {}).name || '—';
const glessons = gid => D.lessons.filter(l => l.group === gid).sort((a, b) => b.day.localeCompare(a.day));
const presentLoaded = s => D.lessons.filter(l => l.group === s.group && l.att[s.id] === true).length;
const used = s => (s.usedBase || 0) + presentLoaded(s);
const left = s => s.bought - used(s);
const words = s => D.lessons.filter(l => l.group === s.group && l.hwd[s.id]).reduce((a, l) => a + (l.words || []).length, 0);
const streak = s => { let n = 0; for (const l of glessons(s.group)) { if (l.day > TODAY) continue; if (l.hwd[s.id]) n++; else if (l.att[s.id] !== false) break; } return n; };
function nextLesson(g) { if (!g) return null; for (let n = 0; n < 8; n++) { const d = addDays(TODAY, n), w = pd(d).getDay(); if ((g.days || []).includes(w)) { if (n === 0) { const [h, m] = String(g.time).split(':').map(Number); const now = new Date(); if (now.getHours() * 60 + now.getMinutes() > h * 60 + (m || 0)) continue; } return d; } } return null; }
const atRisk = s => { const ls = glessons(s.group).filter(l => l.day <= TODAY).slice(0, 2); return (ls.length === 2 && ls.every(l => l.att[s.id] === false)) || left(s) <= 0; };
const finishLoad = () => { D.students.forEach(s => { s.usedBase = (s.usedServer ?? presentLoaded(s)) - presentLoaded(s); }); };

// из формата базы → в формат экрана
const fromDb = {
  group: g => ({ id: g.id, name: g.name, level: g.level, days: g.days || [], time: g.time, teacher: g.teacher_id, price: g.price, lessons: g.lessons }),
  student: s => ({ id: s.id, login: s.login || '', group: s.group_id, name: s.name, parent: s.parent_name || '', phone: s.phone || '', code: s.code, bought: s.bought, lp: +s.progress || 0, usedServer: s.used }),
  lesson: l => { const att = {}, hwd = {}, com = {}; Object.entries(l.marks || {}).forEach(([sid, [p, h, c]]) => { if (p !== null) att[sid] = p; if (h) hwd[sid] = true; if (c) com[sid] = c; }); return { id: l.id, group: l.group_id, day: l.day, topic: l.topic, hw: l.hw, words: l.words || [], att, hwd, com }; },
  pay: p => ({ id: p.id, sid: p.student_id, day: p.day, amount: p.amount, lessons: p.lessons })
};

// ---------- ДЕМО: выдуманный центр в браузере ----------
const DKEY = 'qadam-english-live-demo-v3' + (CFG.DEMO_EMPTY ? '-empty' : '');
const BANK = [
  ['Animals', [['cat', 'кошка'], ['dog', 'собака'], ['horse', 'лошадь'], ['bird', 'птица'], ['fish', 'рыба'], ['rabbit', 'кролик']]],
  ['Family', [['mother', 'мама'], ['father', 'папа'], ['sister', 'сестра'], ['brother', 'брат'], ['grandma', 'бабушка'], ['family', 'семья']]],
  ['Food', [['apple', 'яблоко'], ['bread', 'хлеб'], ['milk', 'молоко'], ['soup', 'суп'], ['cheese', 'сыр'], ['juice', 'сок']]],
  ['My day', [['wake up', 'просыпаться'], ['breakfast', 'завтрак'], ['school', 'школа'], ['homework', 'домашка'], ['sleep', 'спать'], ['evening', 'вечер']]],
  ['Weather', [['sunny', 'солнечно'], ['rainy', 'дождливо'], ['snow', 'снег'], ['cold', 'холодно'], ['warm', 'тепло'], ['wind', 'ветер']]],
  ['Clothes', [['jacket', 'куртка'], ['shoes', 'обувь'], ['hat', 'шапка'], ['dress', 'платье'], ['scarf', 'шарф'], ['gloves', 'перчатки']]],
  ['City', [['street', 'улица'], ['shop', 'магазин'], ['park', 'парк'], ['bus', 'автобус'], ['bridge', 'мост'], ['library', 'библиотека']]],
  ['Hobbies', [['football', 'футбол'], ['drawing', 'рисование'], ['music', 'музыка'], ['dance', 'танцы'], ['reading', 'чтение'], ['swimming', 'плавание']]]];
function seed() {
  const B = CFG.BRAND || {};
  const center = { id: 'c1', name: B.name || 'Qadam English', logo: B.logo || '', color: B.color || '#3b4cf5', kaspi: '+7 700 000 00 00', join_code: '' };
  const staff = [{ id: 'o1', name: 'Директор', role: 'owner', login: 'admin', pass: '1234' }, { id: 't1', name: 'Алия', role: 'teacher', login: 'aliya', pass: '1234' }, { id: 't2', name: 'Данияр', role: 'teacher', login: 'daniyar', pass: '1234' }, { id: 't3', name: 'Мадина', role: 'teacher', login: 'madina', pass: '1234' }];
  const groups = [
    { id: 'g1', name: 'Kids Starter', level: 'Starter', days: [1, 3, 5], time: '15:00', teacher: 't1', price: 24000, lessons: 12 },
    { id: 'g2', name: 'Kids A1', level: 'A1', days: [2, 4], time: '16:30', teacher: 't2', price: 22000, lessons: 8 },
    { id: 'g3', name: 'Teens A2', level: 'A2', days: [1, 3, 5], time: '18:00', teacher: 't1', price: 28000, lessons: 12 },
    { id: 'g4', name: 'IELTS B1', level: 'B1', days: [2, 4, 6], time: '19:00', teacher: 't3', price: 35000, lessons: 12 }];
  const nm = { g1: ['Айлин С.', 'Тимур Б.', 'Ева К.', 'Алихан Ж.', 'Сафия Н.'], g2: ['Амир Т.', 'Аружан К.', 'Мирас О.', 'Дана Е.', 'Арсен М.'], g3: ['Томирис Р.', 'Ислам Н.', 'Камила Д.', 'Санжар К.', 'Айша Б.'], g4: ['Нурсултан А.', 'Алина П.', 'Даниал О.', 'Жанель С.', 'Максим П.'] };
  const par = ['Асель', 'Ержан', 'Ольга', 'Гульнара', 'Бауыржан', 'Динара', 'Айжан', 'Мадина', 'Жанар', 'Сабина', 'Нурлан', 'Карлыгаш', 'Айгуль', 'Елена', 'Аскар', 'Сауле', 'Дана', 'Марат', 'Айдос', 'Ирина'];
  let i = 0, r = 11; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280; const students = [];
  for (const g of groups) for (const n of nm[g.id]) { students.push({ id: 's' + i, group: g.id, name: n, parent: par[i], phone: '7700000' + pad(i + 10) + '00', code: code8(), login: i === 5 ? 'amir' : 'student' + (i + 1), pass: '1234', bought: g.lessons * 2, lp: +(0.15 + rnd() * .7).toFixed(2) }); i++; }
  const lessons = []; let bi = 0;
  for (const g of groups) { for (let back = 24; back >= 1; back--) { const day = addDays(TODAY, -back); if (!g.days.includes(pd(day).getDay())) continue;
      const [topic, ws] = BANK[bi++ % BANK.length]; const att = {}, hwd = {}, com = {};
      for (const s of students.filter(x => x.group === g.id)) { const risky = s.id === 's3' || s.id === 's12'; att[s.id] = risky && back < 9 ? false : rnd() > .1; if (att[s.id] && rnd() > .25) hwd[s.id] = true;
        if (att[s.id] && rnd() > .78) com[s.id] = ['Отлично отвечал на уроке!', 'Хорошо выучил слова, молодец.', 'Нужно повторить новые слова дома.', 'Активно говорил в парах.'][Math.floor(rnd() * 4)]; }
      if (g.id === 'g2' && back < 4) com.s5 = 'Амир сегодня впервые рассказал о своей семье целыми предложениями!';
      lessons.push({ id: 'l' + bi, group: g.id, day, topic, hw: `Учебник стр. ${20 + bi}, упр. ${bi % 6 + 1}. Выучить 6 новых слов.`, words: ws, att, hwd, com }); } }
  const pays = students.map((s, k) => ({ id: 'p' + k, sid: s.id, day: addDays(TODAY, -(k % 20) - 1), amount: groups.find(g => g.id === s.group).price, lessons: groups.find(g => g.id === s.group).lessons }));
  students.forEach(s => { if (s.id === 's3') s.bought = lessons.filter(l => l.group === s.group && l.att[s.id]).length; });
  const ann = [{ id: 'a1', text: 'Дорогие родители! С 30 декабря по 3 января у нас каникулы. Занятия возобновятся 4 января. С наступающим! 🎄', created_at: new Date(Date.now() - 864e5).toISOString() }];
  if (CFG.DEMO_EMPTY) return { center, staff, groups, students: [], lessons: [], pays: [], ann: [] }; // чистый центр: учеников добавляют сами
  return { center, staff, groups, students, lessons, pays, ann };
}
let DB = null; // демо-«сервер»
// сохраняем чуть позже, когда экран уже изменил данные
let dsT = 0; const dsave = () => { if (LIVE) return; clearTimeout(dsT); dsT = setTimeout(() => store.set(DKEY, DB), 0); };
const demoDB = () => (DB = DB || store.get(DKEY) || seed());

// ---------- API: одинаковые функции для демо и для Supabase ----------
const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
const DemoAPI = {
  async brand() { const c = demoDB().center; return { name: c.name, logo: c.logo, color: c.color }; },
  async studentLogin(login, pass) { const s = demoDB().students.find(x => (x.login || '').toLowerCase() === login.trim().toLowerCase() && x.pass === pass); return s ? s.code : null; },
  async signIn(login, pass) { const p = demoDB().staff.find(x => (x.login || '').toLowerCase() === login.trim().toLowerCase() && x.pass === pass); if (!p) throw new Error('Invalid login'); store.set('qe-demo-me', p.id); },
  async signOut() { store.del('qe-demo-me'); }, async session() { return store.get('qe-demo-me'); },
  async studentLoad(code) { const db = demoDB(), s = db.students.find(x => x.code === code.trim().toUpperCase()); if (!s) return null;
    return { center: db.center, staff: db.staff, groups: db.groups.filter(g => g.id === s.group), students: [s], lessons: db.lessons.filter(l => l.group === s.group), pays: db.pays.filter(p => p.sid === s.id), ann: db.ann, sid: s.id }; },
  async staffLoad() { const db = demoDB(); const me = db.staff.find(p => p.id === store.get('qe-demo-me')); if (!me) throw new Error('Войдите заново'); return { ...db, me: { id: me.id, name: me.name, role: me.role } }; },
  async addTeacher(t) { t.id = 't' + Date.now(); demoDB().staff.push(t); dsave(); },
  async resetPassword() { throw new Error('В демо письма не отправляются'); }, async newPassword() {},
  async setStaffEmail(p, e) { const x = demoDB().staff.find(y => y.id === p.id); if (x) x.login = e; dsave(); },
  async setStaffPassword(p, pass) { const x = demoDB().staff.find(y => y.id === p.id); if (x) x.pass = pass; dsave(); },
  async setStudentLogin(s, login, pass) { if (demoDB().students.some(x => x !== s && (x.login || '').toLowerCase() === login.toLowerCase())) throw new Error('Логин уже занят'); s.login = login.toLowerCase(); if (pass) s.pass = pass; dsave(); },
  async setHw() { dsave(); }, async saveLesson(l) { if (String(l.id).startsWith('tmp')) l.id = 'l' + Date.now(); dsave(); }, async mark() { dsave(); },
  async addStudent() { dsave(); }, async updStudent() { dsave(); }, async archStudent() { dsave(); },
  async addGroup() { dsave(); }, async updGroup() { dsave(); }, async delGroup() { dsave(); },
  async pay() { dsave(); }, async updCenter() { dsave(); }, async setStaff() { dsave(); },
  async addAnn() { dsave(); }, async delAnn() { dsave(); }
};
const since = () => addDays(TODAY, -180);
const LiveAPI = {
  async brand() { return ok(await sb.rpc('public_brand')); },
  async studentLoad(code) { const f = ok(await sb.rpc('student_feed', { p_code: code.trim().toUpperCase() })); if (!f) return null;
    const s = f.student, g = f.group;
    const groups = g ? [{ id: g.id, name: g.name, level: g.level, days: g.days || [], time: g.time, teacher: 'tch', price: g.price, lessons: g.lessons }] : [];
    const lessons = (f.lessons || []).map(l => ({ id: l.id, group: s.group_id, day: l.day, topic: l.topic, hw: l.hw, words: l.words || [], att: l.present === null ? {} : { [s.id]: l.present }, hwd: l.hw_done ? { [s.id]: true } : {}, com: l.comment ? { [s.id]: l.comment } : {} }));
    return { center: f.center, staff: [{ id: 'tch', name: g ? g.teacher || '—' : '—' }], groups, students: [{ id: s.id, group: s.group_id, name: s.name, parent: s.parent_name || '', code: s.code, bought: s.bought, lp: +s.progress || 0, usedServer: f.used }],
      lessons, pays: (f.payments || []).map((p, i) => ({ id: 'p' + i, sid: s.id, day: p.day, amount: p.amount, lessons: p.lessons })), ann: (f.announcements || []).map((a, i) => ({ id: 'a' + i, ...a })), sid: s.id }; },
  async studentLogin(login, pass) { return ok(await sb.rpc('student_login', { p_login: login, p_pass: pass })); },
  async session() { const { data } = await sb.auth.getSession(); return data.session; },
  async signIn(login, pw) { ok(await sb.auth.signInWithPassword({ email: toEmail(login), password: pw })); },
  async signUp(name, login, pw) { const r = ok(await sb.auth.signUp({ email: toEmail(login), password: pw, options: { data: { full_name: name.trim() } } })); if (!r.session) throw new Error('Подтвердите почту по ссылке из письма, затем войдите'); },
  async signOut() { await sb.auth.signOut(); },
  async profile() { const { data: { user } } = await sb.auth.getUser(); if (!user) return null; return ok(await sb.from('profiles').select('*').eq('id', user.id).single()); },
  async createCenter(name) { ok(await sb.rpc('create_center', { p_name: name })); },
  async joinCenter(code) { ok(await sb.rpc('join_center', { p_code: code })); },
  async staffLoad() { const x = ok(await sb.rpc('center_data', { p_since: since() }));
    return { center: x.center, me: x.me, staff: x.staff, groups: x.groups.map(fromDb.group), students: x.students.map(fromDb.student), lessons: x.lessons.map(fromDb.lesson), pays: x.payments.map(fromDb.pay), ann: x.announcements }; },
  async setHw(code, lid, done) { ok(await sb.rpc('student_set_hw', { p_code: code, p_lesson: lid, p_done: done })); },
  async saveLesson(l) { const r = ok(await sb.from('lessons').upsert({ center_id: D.center.id, group_id: l.group, day: l.day, topic: l.topic || '', hw: l.hw || '', words: l.words || [] }, { onConflict: 'group_id,day' }).select('id').single()); l.id = r.id; },
  async mark(l, sid, patch) { ok(await sb.from('marks').upsert({ lesson_id: l.id, student_id: sid, center_id: D.center.id, ...patch }, { onConflict: 'lesson_id,student_id' })); },
  async addStudent(s) { const r = ok(await sb.from('students').insert({ center_id: D.center.id, group_id: s.group, name: s.name, parent_name: s.parent, phone: s.phone, code: s.code }).select('id').single()); s.id = r.id; },
  async updStudent(s) { ok(await sb.from('students').update({ group_id: s.group, name: s.name, parent_name: s.parent, phone: s.phone, progress: s.lp }).eq('id', s.id)); },
  async archStudent(s) { ok(await sb.from('students').update({ active: false }).eq('id', s.id)); },
  async addGroup(g) { const r = ok(await sb.from('groups').insert({ center_id: D.center.id, name: g.name, level: g.level, days: g.days, time: g.time, teacher_id: g.teacher || null, price: g.price, lessons: g.lessons }).select('id').single()); g.id = r.id; },
  async updGroup(g) { ok(await sb.from('groups').update({ name: g.name, level: g.level, days: g.days, time: g.time, teacher_id: g.teacher || null, price: g.price, lessons: g.lessons }).eq('id', g.id)); },
  async delGroup(g) { ok(await sb.from('groups').delete().eq('id', g.id)); },
  async pay(p) { const r = ok(await sb.from('payments').insert({ center_id: D.center.id, student_id: p.sid, day: p.day, amount: p.amount, lessons: p.lessons }).select('id').single()); p.id = r.id; },
  async updCenter(c) { ok(await sb.from('centers').update({ name: c.name, logo: c.logo || null, color: c.color, kaspi: c.kaspi }).eq('id', c.id)); },
  // новый преподаватель: отдельный клиент, чтобы владелец не вышел из своего аккаунта
  async addTeacher(t) { const tmp = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'qe-tmp' } });
    const r = ok(await tmp.auth.signUp({ email: toEmail(t.login), password: t.pass, options: { data: { full_name: t.name } } })); if (!r.user) throw new Error('Не удалось создать аккаунт');
    ok(await sb.rpc('owner_attach_teacher', { p_user: r.user.id, p_name: t.name, p_login: t.login })); t.id = r.user.id; },
  async resetPassword(email) { ok(await sb.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: APP_URL })); },
  async newPassword(p) { ok(await sb.auth.updateUser({ password: p })); },
  async setStaffEmail(p, e) { ok(await sb.rpc('owner_set_staff_email', { p_user: p.id, p_email: e })); },
  async setStaffPassword(p, pass) { ok(await sb.rpc('owner_set_staff_password', { p_user: p.id, p_pass: pass })); },
  async setStudentLogin(s, login, pass) { ok(await sb.rpc('owner_set_student_login', { p_student: s.id, p_login: login, p_pass: pass || '' })); s.login = login.toLowerCase(); },
  async setStaff(p, patch) { ok(await sb.from('profiles').update(patch).eq('id', p.id)); },
  async addAnn(a) { const r = ok(await sb.from('announcements').insert({ center_id: D.center.id, text: a.text }).select('id,created_at').single()); a.id = r.id; a.created_at = r.created_at; },
  async delAnn(a) { ok(await sb.from('announcements').delete().eq('id', a.id)); }
};
const API = LIVE ? LiveAPI : DemoAPI;
// безопасный вызов: ошибка не ломает экран, а показывается сообщением
async function save(fn, okMsg) { try { await fn(); if (okMsg) toast(okMsg); return true; } catch (e) { console.error(e); toast('Не сохранилось: ' + (e.message || 'нет связи')); sfx.bad(); return false; } }

// ---------- каркас ----------
const S = { mode: null, tab: null, sid: null, gid: null, ldate: null, box: 'main', code: '', edit: null, gedit: null };
const ICON = { home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', hw: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 13l2 2 4-4"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>', pay: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M7 15h4"/>', les: '<path d="M4 6l8-3 8 3-8 3z"/><path d="M8 8v5c0 1.5 2 3 4 3s4-1.5 4-3V8"/>', kids: '<circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c.5-4 3-6 6-6s5.5 2 6 6M15 14c3 0 5 2 5.5 5"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>' };
const TABS = { student: [['home', 'Главная', 'home'], ['hw', 'Домашка', 'hw'], ['sched', 'Расписание', 'cal'], ['pay', 'Абонемент', 'pay']], teacher: [['lesson', 'Урок', 'les'], ['kids', 'Ученики', 'kids']], owner: [['dash', 'Сводка', 'chart'], ['lesson', 'Уроки', 'les'], ['kids', 'Ученики', 'kids'], ['pay', 'Оплаты', 'pay'], ['more', 'Центр', 'more']] };
function top(t, s) { $('ttl').textContent = t; $('sub').textContent = s; }
let afterFns = [];
const V = { student: {}, teacher: {}, owner: {} };
function render(anim = true) {
  if (!S.mode) { showIntro(); return; }
  $('intro').hidden = true; $('top').hidden = false;
  if (S.mode === 'gate') { $('tabs').hidden = true; $('app').innerHTML = `<div class="view ${anim && !RM ? 'enter' : ''}">${gateView()}</div>`; return; }
  $('tabs').hidden = false;
  const list = TABS[S.mode]; if (!list.find(t => t[0] === S.tab)) S.tab = list[0][0];
  $('tabs').innerHTML = list.map(([id, l, ic]) => `<a href="#${id}" ${id === S.tab ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[ic]}</svg>${l}</a>`).join('');
  const html = V[S.mode][S.tab]();
  $('app').innerHTML = `${LIVE ? '' : '<div class="banner">Демо-режим: выдуманные ученики, данные только на этом устройстве.</div>'}<div class="view ${anim && !RM ? 'enter' : ''}">${html}</div>`;
  $('app').querySelectorAll('.view [data-st]').forEach((e, i) => e.style.setProperty('--i', i));
  const f = afterFns; afterFns = []; f.forEach(fn => fn());
  runCounters();
}
function countUp(el, to, dur = 1100, suf = '') { if (RM) { el.textContent = to + suf; return; } const t0 = performance.now(); const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e).toLocaleString('ru-RU').replace(/,/g, ' ') + suf; if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
function runCounters() { document.querySelectorAll('[data-count]:not(.done)').forEach(e => { e.classList.add('done'); countUp(e, +e.dataset.count, 1100, e.dataset.suf || ''); }); }

// ---------- экран входа ----------
const WORDS = [['hello', 'сәлем'], ['friend', 'дос'], ['book', 'кітап'], ['sun', 'күн'], ['apple', 'алма'], ['school', 'мектеп'], ['dream', 'арман'], ['family', 'отбасы'], ['music', 'музыка'], ['travel', 'саяхат'], ['smile', 'күлкі'], ['learn', 'үйрену']];
let introStarted = false;
function introBox() {
  if (S.box === 'setup') return `<b>Первый запуск: аккаунт владельца</b><form id="fsetup"><input id="sc" placeholder="Название центра" required aria-label="Название центра"><input id="sn" autocomplete="name" placeholder="Ваше имя" required aria-label="Ваше имя"><input id="sl" type="email" autocomplete="email" autocapitalize="none" placeholder="Ваш Gmail — для входа и восстановления" required aria-label="Gmail"><input id="sp" type="password" autocomplete="new-password" minlength="6" placeholder="Пароль, от 6 символов" required aria-label="Пароль"><button class="btn lime">Создать центр</button></form>`;
  if (S.box === 'forgot') return `<b>Восстановить пароль</b><p class="small" style="margin:4px 0 8px;opacity:.85">Для владельца и сотрудников с привязанным Gmail. Ученикам новый пароль выдаёт владелец.</p><form id="fforgot"><input id="fe" type="email" autocomplete="email" autocapitalize="none" placeholder="Ваш Gmail" required aria-label="Gmail"><button class="btn lime">Прислать ссылку на почту</button></form><button type="button" class="lnk" data-a="box" data-v="main">← Назад ко входу</button>`;
  if (S.box === 'newpass') return `<b>Новый пароль</b><form id="fnewpass"><input id="np" type="password" autocomplete="new-password" minlength="6" placeholder="Новый пароль, от 6 символов" required aria-label="Новый пароль"><button class="btn lime">Сохранить и войти</button></form>`;
  return `<b>Вход</b><form id="flogin"><input id="le" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Логин или Gmail" required aria-label="Логин или Gmail"><input id="lp" type="password" autocomplete="current-password" placeholder="Пароль" required aria-label="Пароль"><button class="btn lime">Войти</button></form>
    ${LIVE ? '<button type="button" class="lnk" data-a="box" data-v="forgot">Забыли пароль?</button>' : `<p class="small" style="margin:10px 0 0;opacity:.85">Демо: владелец admin / 1234${demoDB().staff.some(p => p.login === 'aliya') ? ' · преподаватель aliya / 1234' : ''}${demoDB().students.some(x => x.login === 'amir') ? ' · ученик amir / 1234' : ''}</p>`}`;
}
function showIntro() {
  $('intro').hidden = false; $('top').hidden = true; $('tabs').hidden = true; $('app').innerHTML = '';
  $('ibox').innerHTML = introBox();
  $('itl').setAttribute('aria-label', BRAND.name);
  if (introStarted) return; introStarted = true;
  const LITE = matchMedia('(pointer:coarse)').matches || innerWidth < 760; // телефон — облегчённая анимация
  const layers = [$('w0'), $('w1'), $('w2')], cols = [['#ffffff', 'var(--blue)'], ['#c6f432', '#14163a'], ['#ff6b5b', '#ffffff']]; let k = 0;
  const cards = [];
  layers.forEach((L, li) => { L.innerHTML = ''; for (let i = 0; i < (LITE ? 3 : 6); i++) { const w = WORDS[k++ % WORDS.length], c = cols[(i + li) % 3], el = document.createElement('div'); el.className = 'wc'; el.style.background = c[0]; el.style.color = c[1];
      el.style.fontSize = (14 + li * 6) + 'px'; el.innerHTML = `${w[0]}<small>${w[1]}</small>`; L.appendChild(el);
      cards.push({ el, li, x: Math.random() * 90 + 2, y: (li === 2 ? 44 : 41) + Math.random() * (li === 2 ? 14 : 20), z: [-420, -160, 120][li], ph: Math.random() * 6.28, sp: .2 + Math.random() * .3 }); } });
  if (!LITE) { layers[0].style.filter = 'blur(2.5px)'; layers[1].style.filter = 'blur(.6px)'; } else layers[0].style.opacity = '.55';
  const ws = BRAND.name.split(' '); $('itl').innerHTML = ws.map(w => [...w].map(ch => `<span class="l">${esc(ch)}</span>`).join('')).join('<br>');
  const letters = [...$('itl').querySelectorAll('.l')];
  let mx = 0, my = 0, tmx = 0, tmy = 0, fr = 0; if (!LITE) addEventListener('pointermove', e => { tmx = e.clientX / innerWidth - .5; tmy = e.clientY / innerHeight - .5; }, { passive: true });
  const t0 = performance.now(), plane = $('plane'); let landed = false;
  const step = now => { if (LITE && landed && (fr++ % 2)) { if (!$('intro').hidden) requestAnimationFrame(step); else introStarted = false; return; } // после посадки самолётика на телефоне — 30 кадров/с
    const t = (now - t0) / 1000; mx += (tmx - mx) * .05; my += (tmy - my) * .05;
    $('cam').style.transform = `rotateY(${mx * 10 + Math.sin(t * .25) * 3}deg) rotateX(${-my * 8 + Math.cos(t * .2) * 2}deg) translateZ(${Math.sin(t * .3) * 30}px)`;
    for (const c of cards) { const dx = Math.sin(t * c.sp + c.ph) * 18, dy = Math.cos(t * c.sp * .8 + c.ph) * 12; c.el.style.transform = `translate3d(calc(${c.x}vw + ${dx}px), calc(${c.y}vh + ${dy}px), ${c.z}px) rotate(${Math.sin(t * .4 + c.ph) * 6}deg)`; }
    const h = $('itl').getBoundingClientRect(); const k2 = RM ? 1 : Math.min(1, t / 1.6), e = 1 - Math.pow(1 - k2, 3);
    const sx = -60, sy = innerHeight * .7, ex = h.left + Math.min(h.width, 320) - 10, ey = h.top - 34, cx = innerWidth * .55, cy = innerHeight * .05;
    const px = (1 - e) ** 2 * sx + 2 * (1 - e) * e * cx + e * e * ex, py = (1 - e) ** 2 * sy + 2 * (1 - e) * e * cy + e * e * ey;
    const dxp = 2 * (1 - e) * (cx - sx) + 2 * e * (ex - cx), dyp = 2 * (1 - e) * (cy - sy) + 2 * e * (ey - cy), ang = Math.atan2(dyp, dxp) * 180 / Math.PI + 25;
    const bob = k2 >= 1 ? Math.sin(t * 2) * 4 : 0;
    plane.style.transform = `translate3d(${px}px, ${py + bob}px, 0) rotate(${k2 >= 1 ? 8 + Math.sin(t * 1.5) * 4 : ang}deg)`;
    if (!LITE) plane.style.filter = k2 < 1 && !RM ? `drop-shadow(0 10px 14px rgba(0,0,0,.3)) blur(${(1 - e) * 1.6}px)` : 'drop-shadow(0 10px 14px rgba(0,0,0,.3))';
    if (k2 >= 1 && !landed) { landed = true; letters.forEach((l, i) => setTimeout(() => l.classList.add('on'), RM ? 0 : i * 45)); setTimeout(() => $('ip').classList.add('on'), RM ? 0 : 500); setTimeout(() => $('ibot').classList.add('on'), RM ? 0 : 700); }
    if (!$('intro').hidden) requestAnimationFrame(step); else introStarted = false; };
  requestAnimationFrame(step);
}

// ---------- сотрудник без центра / ждёт подтверждения ----------
let PROFILE = null;
function gateView() {
  top(PROFILE ? PROFILE.full_name || 'Сотрудник' : 'Сотрудник', BRAND.name);
  return `<section class="card center-msg" data-st><h3 style="margin:0 0 8px">Аккаунт не привязан к центру</h3><p class="muted" style="margin:0">Логин и пароль выдаёт владелец центра. Нажмите «Выйти» и войдите с выданными данными.</p></section>`;
}

// ---------- ученик / родитель ----------
const me = () => Sd(S.sid);
const CHECK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"><path d="M5 12l5 5L20 7"/></svg>';
V.student.home = () => {
  const s = me(), g = G(s.group);
  if (!g) { top(s.name, D.center.name); return `<section class="card center-msg" data-st><h3 style="margin:0 0 6px">Группа ещё не назначена</h3><p class="muted" style="margin:0">Администратор центра скоро добавит вас в группу.</p></section>`; }
  const ls = glessons(g.id).filter(l => l.day <= TODAY), li = Math.max(0, LEVELS.indexOf(g.level)), prog = (li + s.lp) / (LEVELS.length - 1);
  top(s.name, `${g.name} · ${D.center.name}`);
  const last = ls.find(l => l.com[s.id]); const nx = nextLesson(g);
  const month = ls.filter(l => l.day.slice(0, 7) === TODAY.slice(0, 7) && l.att[s.id] !== undefined), was = month.filter(l => l.att[s.id]).length;
  const todo = ls.find(l => l.hw && !l.hwd[s.id]); const w = words(s), st = streak(s);
  afterFns.push(() => { drawPath(prog, li); const ring = document.querySelector('.ring .fg'); if (ring) requestAnimationFrame(() => ring.style.strokeDashoffset = 264 * (1 - Math.min(1, w / 300))); });
  return `${(D.ann || []).slice(0, 2).map(a => `<section class="card ann" data-st><div class="muted small" style="font-weight:800">Объявление · ${fday(String(a.created_at).slice(0, 10))}</div><p style="margin:4px 0 0;font-weight:700;white-space:pre-wrap">${esc(a.text)}</p></section>`).join('')}
  <section class="card path" data-st><div class="ph"><div><div class="small" style="opacity:.8;font-weight:800">Путь к ${LEVELS[LEVELS.length - 1]}</div><h3>Сейчас: ${esc(g.level)}</h3></div><span class="pct"><span data-count="${Math.round(s.lp * 100)}" data-suf="%">0%</span></span></div>
   <svg class="map" viewBox="0 0 340 170" role="img" aria-label="Уровень ${esc(g.level)}, пройдено ${Math.round(s.lp * 100)}% уровня">
    <path id="road" d="M20 140 C70 140 70 96 120 96 S170 48 220 56 S300 20 320 24" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="14" stroke-linecap="round"/>
    <path id="roadfg" d="M20 140 C70 140 70 96 120 96 S170 48 220 56 S300 20 320 24" fill="none" stroke="#c6f432" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 1000"/>
    <g id="mstones"></g>
    <g id="pl"><path d="M-14 0L14-9 9 13 3 4z" fill="#fff"/><path d="M3 4L14-9-3 2z" fill="#dfe3ff"/></g></svg>
   ${nx ? `<p style="margin:6px 0 0;font-weight:800">Следующий урок: ${WD[pd(nx).getDay()]}, ${fday(nx)} в ${esc(g.time)}</p>` : ''}</section>
  <div class="duo"><div class="card" data-st><svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle class="bgc" cx="50" cy="50" r="42"/><circle class="fg" cx="50" cy="50" r="42" stroke-dasharray="264" stroke-dashoffset="264"/></svg><div><div class="big" data-count="${w}">0</div><div class="muted small" style="font-weight:800">слов выучено</div></div></div>
   <div class="card" data-st><svg class="flame" viewBox="0 0 46 58" aria-hidden="true"><path d="M23 2C26 14 40 20 40 36a17 17 0 0 1-34 0C6 26 14 22 16 12c3 6 6 8 7 8 0-6-2-12 0-18z" fill="#ff6b5b"/><path d="M23 26c2 6 9 8 9 15a9 9 0 0 1-18 0c0-5 4-7 5-11 1 3 3 4 4 4z" fill="#ffc93c"/></svg><div><div class="big" data-count="${st}">0</div><div class="muted small" style="font-weight:800">домашек подряд</div></div></div></div>
  <div class="stat" data-st><div><b data-count="${was}">0</b><span>уроков в этом месяце</span></div><div><b data-count="${month.length - was}">0</b><span>пропусков</span></div><div><b data-count="${Math.max(0, left(s))}">0</b><span>осталось по абонементу</span></div></div>
  ${last ? `<section class="card" data-st><div class="muted small" style="font-weight:800">${fday(last.day)} · преподаватель ${esc(T(g.teacher))}</div><p style="margin:6px 0 0;font-size:18px;font-weight:700">«${esc(last.com[s.id])}»</p></section>` : ''}
  ${todo ? `<section class="card row" data-st><div class="grow"><b>Домашка к уроку ${fday(todo.day)}</b><div class="muted small">${esc(todo.topic)} · ${esc(todo.hw)}</div></div><a class="btn lime" href="#hw">Открыть</a></section>` : ''}`;
};
function drawPath(prog, li) {
  const road = $('road'), fg = $('roadfg'), pl = $('pl'); if (!road) return; const L = road.getTotalLength();
  $('mstones').innerHTML = LEVELS.map((lv, i) => { const p = road.getPointAtLength(L * i / (LEVELS.length - 1)); const done = i <= li;
    return `<circle cx="${p.x}" cy="${p.y}" r="9" fill="${done ? '#c6f432' : 'rgba(0,0,0,.25)'}" stroke="#fff" stroke-width="3"/><text class="lvl ${done ? '' : 'dim'}" x="${p.x}" y="${p.y + (i % 2 ? -18 : 28)}" text-anchor="middle">${lv}</text>`; }).join('');
  const target = Math.min(1, prog), t0 = performance.now(), dur = RM ? 1 : 1800;
  const step = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3), d = L * target * e; fg.setAttribute('stroke-dasharray', `${d} 1000`);
    const p = road.getPointAtLength(Math.max(.01, d)), q = road.getPointAtLength(Math.min(L, d + 2)); const ang = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
    pl.setAttribute('transform', `translate(${p.x} ${p.y - 4 + (k >= 1 ? 0 : -Math.sin(k * Math.PI) * 10)}) rotate(${ang})`);
    if (k < 1) requestAnimationFrame(step); else if (!RM) bob(pl, p, ang); };
  requestAnimationFrame(step);
}
function bob(pl, p, ang) { const t0 = performance.now(); const f = now => { if (!document.body.contains(pl)) return; const t = (now - t0) / 1000; pl.setAttribute('transform', `translate(${p.x} ${p.y - 4 + Math.sin(t * 2.2) * 2.5}) rotate(${ang + Math.sin(t * 1.6) * 4})`); requestAnimationFrame(f); }; requestAnimationFrame(f); }
V.student.hw = () => {
  const s = me(), g = G(s.group); top('Домашка', s.name); if (!g) return '<p class="muted">Группа ещё не назначена.</p>';
  const ls = glessons(g.id).filter(l => l.day <= TODAY && (l.hw || (l.words || []).length)).slice(0, 10);
  const done = ls.filter(l => l.hwd[s.id]).length;
  if (!ls.length) return `<section class="card center-msg" data-st><p class="muted" style="margin:0">Домашних заданий пока нет — они появятся после урока.</p></section>`;
  return `<div class="stat" data-st><div><b data-count="${done}">0</b><span>сделано</span></div><div><b data-count="${ls.length - done}">0</b><span>осталось</span></div><div><b data-count="${words(s)}">0</b><span>слов всего</span></div></div>
  ${ls.map(l => `<section class="card" data-st><div class="hw"><button class="cbx" role="checkbox" aria-checked="${!!l.hwd[s.id]}" aria-label="Домашка к ${fday(l.day)} выполнена" data-a="hwdone" data-v="${l.id}">${CHECK}</button>
    <div class="grow"><div class="muted small" style="font-weight:800">${WD[pd(l.day).getDay()]}, ${fday(l.day)}${l.topic ? ' · ' + esc(l.topic) : ''}</div><p style="margin:4px 0 0;font-weight:700">${esc(l.hw || 'Повторить слова урока')}</p>
    ${(l.words || []).length ? `<div class="wchips">${l.words.map(w => `<span title="${esc(w[1])}">${esc(w[0])}</span>`).join('')}</div>` : ''}</div></div></section>`).join('')}`;
};
V.student.sched = () => { const s = me(), g = G(s.group); top('Расписание', g ? g.name : s.name); if (!g) return '<p class="muted">Группа ещё не назначена.</p>';
  const next = []; for (let n = 0; n < 21 && next.length < 6; n++) { const d = addDays(TODAY, n); if (g.days.includes(pd(d).getDay())) next.push(d); }
  return `<section class="card" data-st><h3 style="margin:0 0 6px;font-size:18px">${esc(g.name)} · ${esc(g.level)}</h3><p class="muted" style="margin:0;font-weight:800">${g.days.map(d => WD[d]).join(', ')} · ${esc(g.time)} · преподаватель ${esc(T(g.teacher))}</p></section>
  ${next.map((d, i) => `<section class="card row" data-st style="${i === 0 ? 'border:2px solid var(--blue)' : ''}"><div style="min-width:64px;text-align:center"><div class="disp" style="font-size:26px;font-weight:800;line-height:1">${pd(d).getDate()}</div><div class="muted small" style="font-weight:800">${MON[pd(d).getMonth()].slice(0, 3)}</div></div><div class="grow"><b>${WDL[pd(d).getDay()]}${d === TODAY ? ' · сегодня' : ''}</b><div class="muted">${esc(g.time)} · ${esc(g.name)}</div></div>${i === 0 ? '<span class="tag wait">ближайший</span>' : ''}</section>`).join('')}`; };
V.student.pay = () => { const s = me(), g = G(s.group), l = left(s); top('Абонемент', s.name); const ps = D.pays.filter(p => p.sid === s.id).sort((a, b) => b.day.localeCompare(a.day));
  afterFns.push(() => { const r = document.querySelector('.ring .fg'); if (r && g) requestAnimationFrame(() => r.style.strokeDashoffset = 264 * (1 - Math.max(0, Math.min(1, l / (g.lessons || 1))))); });
  return `<section class="card row" data-st><svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle class="bgc" cx="50" cy="50" r="42"/><circle class="fg" cx="50" cy="50" r="42" stroke-dasharray="264" stroke-dashoffset="264" style="stroke:${l <= 1 ? 'var(--coral)' : 'var(--blue)'}"/></svg>
   <div class="grow"><div class="big" data-count="${Math.max(0, l)}">0</div><div class="muted" style="font-weight:800">${l <= 0 ? 'занятий осталось — пора продлить' : 'занятий осталось'}</div></div></section>
  ${g ? `<section class="card" data-st><b>Абонемент: ${money(g.price)} за ${g.lessons} занятий</b>${D.center.kaspi ? `<p class="muted" style="margin:6px 0 0">Kaspi перевод по номеру <b style="color:var(--ink)">${esc(D.center.kaspi)}</b>, в комментарии — имя ученика.</p>` : ''}</section>` : ''}
  ${ps.map(p => `<section class="card row" data-st><div class="grow"><b>${fday(p.day)}</b><div class="muted small">${p.lessons} занятий</div></div><b>${money(p.amount)}</b><span class="tag ok">оплачено</span></section>`).join('')}`; };

// ---------- преподаватель / владелец: урок ----------
const isOwner = () => S.mode === 'owner';
const myGroups = () => isOwner() ? D.groups : D.groups.filter(g => g.teacher === D.me.id);
function lessonView() {
  const owner = isOwner(), gs = myGroups();
  top(owner ? 'Уроки' : 'Мой урок', owner ? D.center.name : `${D.me.name} · ${D.center.name}`);
  if (!gs.length) return `<section class="card center-msg" data-st><p class="muted" style="margin:0">${owner ? 'Сначала создайте группу во вкладке «Центр».' : 'Владелец ещё не назначил вам группы. Когда назначит — нажмите «Выйти» и войдите снова.'}</p></section>`;
  if (!S.gid || !gs.find(g => g.id === S.gid)) S.gid = gs[0].id;
  const g = G(S.gid), ls = glessons(g.id), kids = D.students.filter(s => s.group === g.id);
  const dates = [...new Set([TODAY, ...ls.filter(l => l.day <= TODAY).slice(0, 4).map(l => l.day)])].sort().reverse();
  if (!S.ldate || !dates.includes(S.ldate)) S.ldate = dates[0];
  const l = D.lessons.find(x => x.group === g.id && x.day === S.ldate);
  const here = l ? kids.filter(s => l.att[s.id]).length : 0;
  return `<div class="chips" style="margin-bottom:10px" data-st>${gs.map(x => `<button class="chip" data-a="grp" data-v="${x.id}" aria-pressed="${x.id === g.id}">${esc(x.name)}</button>`).join('')}</div>
  <div class="chips" style="margin-bottom:12px" data-st>${dates.map(d => `<button class="chip" data-a="ldate" data-v="${d}" aria-pressed="${d === S.ldate}">${d === TODAY ? 'Сегодня' : fday(d)}</button>`).join('')}</div>
  <section class="card" data-st><div class="row" style="margin-bottom:10px"><b class="grow">1. Кто на уроке · ${here}/${kids.length}</b>${kids.length ? '<button class="btn gh" style="min-height:40px" data-a="allin">Все пришли</button>' : ''}</div>
   ${kids.length ? `<div class="att">${kids.map(s => { const a = l ? l.att[s.id] : undefined; return `<button class="st ${a === true ? 'on' : a === false ? 'off' : ''}" data-a="mark" data-v="${s.id}" aria-pressed="${a === true}"><b>${esc(s.name)}</b><small>${a === false ? 'не пришёл' : 'осталось ' + Math.max(0, left(s))}</small></button>`; }).join('')}</div>
   <p class="muted small" style="margin:10px 0 0">Нажмите на ученика: пришёл → не пришёл. «Пришёл» сам списывает занятие с абонемента.</p>` : '<p class="muted" style="margin:0">В группе пока нет учеников.</p>'}</section>
  <form class="card" id="flesson" data-st><b>2. Тема, домашка и слова</b>
   <label for="ltop">Тема урока</label><input id="ltop" value="${esc(l ? l.topic : '')}" placeholder="Например: Food">
   <label for="lhw">Домашнее задание</label><textarea id="lhw" placeholder="Учебник стр. 24, упр. 3">${esc(l ? l.hw : '')}</textarea>
   <label for="lw">Слова урока — по одному в строке: «apple — яблоко»</label><textarea id="lw" style="min-height:110px">${esc(l ? (l.words || []).map(w => `${w[0]} — ${w[1]}`).join('\n') : '')}</textarea>
   <button class="btn pri block" style="margin-top:10px">Сохранить урок</button></form>
  ${l ? `<section class="card" data-st><b>3. Домашка и комментарии</b><div class="list" style="margin-top:8px">${kids.filter(s => l.att[s.id]).map(s => `<div><div class="row"><button class="cbx" role="checkbox" aria-checked="${!!l.hwd[s.id]}" aria-label="Домашка сделана: ${esc(s.name)}" data-a="thw" data-v="${s.id}">${CHECK}</button><b class="grow">${esc(s.name)}</b>
     ${s.phone ? `<a class="btn wa" style="min-height:40px" target="_blank" rel="noopener" href="${esc(wa(s.phone, `Здравствуйте${s.parent ? ', ' + s.parent : ''}! ${D.center.name}: ${s.name} сегодня на уроке${l.topic ? ' «' + l.topic + '»' : ''}.${l.hw ? ' Домашка: ' + l.hw : ''}${l.com[s.id] ? '\nПреподаватель: ' + l.com[s.id] : ''}\nВсё — в приложении: ${APP_URL}`))}">Родителю</a>` : ''}</div>
     <input style="margin-top:8px" data-a="tcom" data-v="${s.id}" value="${esc(l.com[s.id] || '')}" placeholder="Комментарий для родителя (по желанию)" aria-label="Комментарий: ${esc(s.name)}"></div>`).join('') || '<p class="muted">Отметьте, кто пришёл.</p>'}</div></section>` : ''}`;
}
V.teacher.lesson = lessonView; V.owner.lesson = lessonView;

// ---------- ученики ----------
function studentForm(s) {
  const gs = D.groups; const isNew = !s;
  return `<form class="card" id="fkid" data-st data-v="${s ? s.id : ''}"><b>${isNew ? 'Добавить ученика' : 'Ученик: ' + esc(s.name)}</b>
   ${isOwner() ? `<label for="kn">Имя ученика</label><input id="kn" required value="${esc(s ? s.name : '')}">
   <label for="kg">Группа</label><select id="kg">${gs.map(g => `<option value="${g.id}" ${s && s.group === g.id ? 'selected' : ''}>${esc(g.name)} · ${esc(g.level)}</option>`).join('')}</select>
   <div class="two"><div><label for="kp">Родитель</label><input id="kp" value="${esc(s ? s.parent : '')}"></div><div><label for="kt">WhatsApp</label><input id="kt" inputmode="tel" placeholder="+7 7__ ___ __ __" value="${esc(s ? s.phone : '')}"></div></div>
   <div class="two"><div><label for="kl">Логин</label><input id="kl" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(s ? s.login || '' : '')}" placeholder="появится по имени"></div><div><label for="kw">${isNew ? 'Пароль' : 'Новый пароль'}</label><input id="kw" ${isNew ? 'required' : ''} autocapitalize="none" value="${esc(isNew ? genPass() : S.newpass || '')}" placeholder="${isNew ? '' : 'не меняется'}"></div></div>` : ''}
   ${s ? `<label for="klp">Прогресс внутри уровня: <span id="klpv">${Math.round(s.lp * 100)}%</span></label><input id="klp" type="range" min="0" max="100" step="5" value="${Math.round(s.lp * 100)}">` : ''}
   <div class="row" style="margin-top:12px"><button class="btn pri grow">${isNew ? 'Добавить' : 'Сохранить'}</button>${s ? '<button type="button" class="btn gh" data-a="editcancel">Отмена</button>' : ''}</div>
   ${s && isOwner() ? `<button type="button" class="btn gh block" style="margin-top:8px;color:var(--bad)" data-a="arch" data-v="${s.id}">Убрать в архив (ушёл из центра)</button>` : ''}</form>`;
}
function credCard() {
  const c = S.cred; if (!c) return '';
  const msg = c.kind === 'teacher' ? `Здравствуйте, ${c.name}! Ваш доступ преподавателя в приложение ${D.center.name}: ${APP_URL}\nЛогин: ${c.login}\nПароль: ${c.pass}`
    : `Здравствуйте${c.parent ? ', ' + c.parent : ''}! Это ${D.center.name}. Доступ к приложению (${c.name}): ${APP_URL}\nЛогин: ${c.login}\nПароль: ${c.pass}\nОткройте ссылку и добавьте приложение на главный экран телефона.`;
  return `<section class="card" data-st style="border:2px solid var(--lime)"><b>${c.title || 'Доступ создан'}: ${esc(c.name)}</b>
   <div class="two" style="margin-top:8px"><div><div class="muted small">Логин</div><div class="code">${esc(c.login)}</div></div><div><div class="muted small">Пароль</div><div class="code">${esc(c.pass)}</div></div></div>
   <p class="muted small" style="margin:8px 0 0">Отправьте сейчас — пароль больше не будет показан. Забыли? Задайте новый через «${c.kind === 'teacher' ? 'Пароль' : 'Доступ'}».</p>
   <div class="row" style="margin-top:10px"><a class="btn wa grow" target="_blank" rel="noopener" href="${esc(c.phone ? wa(c.phone, msg) : 'https://wa.me/?text=' + encodeURIComponent(msg))}">Отправить в WhatsApp</a><button class="btn gh" data-a="credok">Готово</button></div></section>`;
}
function kidsView() {
  const owner = isOwner(), gs = myGroups(); top('Ученики', owner ? `${D.students.length} учеников · ${D.center.name}` : D.me.name);
  const ed = S.edit && Sd(S.edit);
  if (owner && !D.groups.length) return `<section class="card center-msg" data-st><p class="muted" style="margin:0">Сначала создайте группу во вкладке «Центр», потом добавляйте учеников.</p></section>`;
  const loose = owner ? D.students.filter(s => !G(s.group)) : [];
  const row = s => `<div class="row"><div class="grow"><b>${esc(s.name)}</b> ${atRisk(s) ? '<span class="tag no">может уйти</span>' : ''}<div class="muted small">${words(s)} слов · уровень ${Math.round(s.lp * 100)}% · осталось ${Math.max(0, left(s))}${owner ? ` · логин <b style="color:var(--ink)">${esc(s.login || '—')}</b>` : ''}</div></div>
    ${owner ? `<button class="btn wa" style="min-height:40px" data-a="access" data-v="${s.id}">Доступ</button>` : ''}
    <button class="btn gh" style="min-height:40px" data-a="edit" data-v="${s.id}">Изм.</button></div>`;
  return `${credCard()}${ed ? studentForm(ed) : owner ? studentForm(null) : ''}
  ${gs.map(g => `<section class="card" data-st><b>${esc(g.name)} · ${esc(g.level)}</b><div class="muted small" style="font-weight:800">${g.days.map(d => WD[d]).join(', ')} · ${esc(g.time)} · ${esc(T(g.teacher))}</div><div class="list" style="margin-top:10px">${D.students.filter(s => s.group === g.id).map(row).join('') || '<p class="muted" style="margin:0">Пока нет учеников.</p>'}</div></section>`).join('')}
  ${loose.length ? `<section class="card" data-st><b>Без группы</b><div class="list" style="margin-top:10px">${loose.map(row).join('')}</div></section>` : ''}`;
}
V.teacher.kids = kidsView; V.owner.kids = kidsView;

// ---------- владелец: сводка, оплаты ----------
V.owner.dash = () => {
  top('Сводка', D.center.name); const st = D.students, risk = st.filter(atRisk);
  const from = addDays(TODAY, -14), recent = D.lessons.filter(l => l.day >= from && l.day <= TODAY);
  const attOf = ls => { let a = 0, n = 0; ls.forEach(l => Object.values(l.att).forEach(v => { n++; if (v) a++; })); return n ? Math.round(a / n * 100) : 0; };
  const rev = D.pays.filter(p => String(p.day).slice(0, 7) === TODAY.slice(0, 7)).reduce((a, p) => a + p.amount, 0);
  afterFns.push(() => requestAnimationFrame(() => document.querySelectorAll('.bt i').forEach((e, i) => setTimeout(() => e.style.width = e.dataset.w + '%', RM ? 0 : i * 120))));
  return `  <div class="stat" data-st><div><b data-count="${st.length}">0</b><span>учеников</span></div><div><b data-count="${attOf(recent)}" data-suf="%">0%</b><span>посещаемость, 2 недели</span></div><div><b style="font-size:19px"><span data-count="${rev}">0</span> ₸</b><span>оплачено в этом месяце</span></div></div>
  ${risk.length ? `<section class="card risk" data-st><b>Могут уйти · ${risk.length}</b><p class="muted small" style="margin:4px 0 8px">Пропустили 2 урока подряд или закончился абонемент.</p><div class="list">${risk.map(s => `<div class="row"><div class="grow"><b>${esc(s.name)}</b><div class="muted small">${esc((G(s.group) || {}).name || 'без группы')} · ${left(s) <= 0 ? 'абонемент закончился' : '2 пропуска подряд'}</div></div>${s.phone ? `<a class="btn wa" style="min-height:40px" target="_blank" rel="noopener" href="${esc(wa(s.phone, `Здравствуйте${s.parent ? ', ' + s.parent : ''}! Это ${D.center.name}. Скучаем по ${s.name} на уроках — всё ли в порядке? Если удобно, подберём другое время.`))}">Написать</a>` : ''}</div>`).join('')}</div></section>` : ''}
  ${D.groups.length ? `<section class="card bars" data-st><b>Посещаемость по группам</b>${D.groups.map(g => { const v = attOf(recent.filter(l => l.group === g.id)); return `<div class="br"><div>${esc(g.name)} <span class="muted small">· ${esc(T(g.teacher))}</span><div class="bt"><i data-w="${v}"></i></div></div><em>${v}%</em></div>`; }).join('')}</section>` : `<section class="card center-msg" data-st><b>Начнём!</b><p class="muted" style="margin:6px 0 12px">Создайте группы, пригласите преподавателей и добавьте учеников.</p><a class="btn pri" href="#more">Открыть «Центр»</a></section>`}`;
};
V.owner.pay = () => {
  top('Оплаты', D.center.name); const ord = D.students.slice().sort((a, b) => left(a) - left(b));
  if (!ord.length) return `<section class="card center-msg" data-st><p class="muted" style="margin:0">Учеников пока нет.</p></section>`;
  return `<p class="muted small" data-st style="margin:0 0 10px">Сначала те, у кого заканчивается абонемент. «+ Продлить» записывает оплату по цене группы и добавляет занятия.</p>${ord.map(s => { const g = G(s.group) || { price: 0, lessons: 8, name: 'без группы' }, l = left(s);
    return `<section class="card row" data-st><div class="grow"><b>${esc(s.name)}</b><div class="muted small">${esc(g.name)} · ${money(g.price)} / ${g.lessons} зан.</div></div>
    <span class="tag ${l <= 0 ? 'no' : l <= 2 ? 'wait' : 'ok'}">${l <= 0 ? 'закончился' : 'осталось ' + l}</span>
    ${l <= 2 && s.phone ? `<a class="btn gh" style="min-height:40px" target="_blank" rel="noopener" href="${esc(wa(s.phone, `Здравствуйте${s.parent ? ', ' + s.parent : ''}! ${D.center.name}: у ${s.name} ${l <= 0 ? 'закончился абонемент' : 'осталось ' + l + ' занятия'}. Продление — ${money(g.price)} за ${g.lessons} занятий${D.center.kaspi ? ', Kaspi ' + D.center.kaspi : ''}. Спасибо!`))}">Напомнить</a>` : ''}
    <button class="btn lime" style="min-height:40px" data-a="renew" data-v="${s.id}">+ Продлить</button></section>`; }).join('')}`;
};

// ---------- владелец: центр (бренд, сотрудники, группы, объявления) ----------
V.owner.more = () => {
  top('Центр', D.center.name); const c = D.center, ge = S.gedit && G(S.gedit);
  const teachers = D.staff.filter(p => p.role === 'teacher' || p.role === 'owner');
  return `${credCard()}<form class="card" id="fbrand" data-st><b>Оформление центра</b>
   <div class="row" style="margin-top:10px"><div class="lgprev" id="lgprev">${c.logo ? `<img src="${esc(c.logo)}" alt="Логотип">` : PLANE}</div><div class="grow"><label for="clogo" style="margin-top:0">Логотип (картинка)</label><input id="clogo" type="file" accept="image/*"></div></div>
   <label for="cname">Название</label><input id="cname" required value="${esc(c.name)}">
   <div class="two"><div><label for="ccolor">Фирменный цвет</label><input id="ccolor" type="color" value="${esc(c.color || '#3b4cf5')}"></div><div><label for="ckaspi">Kaspi для оплаты</label><input id="ckaspi" inputmode="tel" value="${esc(c.kaspi || '')}"></div></div>
   <button class="btn pri block" style="margin-top:12px">Сохранить оформление</button></form>
  <section class="card" data-st><b>Сотрудники</b>
   <div class="list" style="margin-top:8px">${D.staff.map(p => `<div class="row"><div class="grow"><b>${esc(p.name || 'Без имени')}</b><div class="muted small">${p.role === 'owner' ? 'владелец' : 'преподаватель · групп: ' + D.groups.filter(g => g.teacher === p.id).length}${p.login ? ' · логин <b style="color:var(--ink)">' + esc(p.login) + '</b>' : ''}</div></div>
     <button class="btn gh" style="min-height:40px" data-a="sem" data-v="${p.id}">Почта</button><button class="btn gh" style="min-height:40px" data-a="spw" data-v="${p.id}">Пароль</button>${p.role !== 'owner' ? `<button class="btn gh" style="min-height:40px" data-a="kick" data-v="${p.id}">Убрать</button>` : ''}</div>
     ${S.sem === p.id ? `<form class="row" id="fsem" data-v="${p.id}" style="margin-top:8px"><input id="semv" type="email" required autocapitalize="none" placeholder="gmail для входа и восстановления" aria-label="Почта: ${esc(p.name)}" value="${esc((p.login || '').includes('@') ? p.login : '')}" style="flex:2 1 180px"><button class="btn pri" style="flex:1 1 100px">Сохранить</button><button type="button" class="btn gh" data-a="semcancel">Отмена</button></form>` : ''}
     ${S.spw === p.id ? `<form class="row" id="fspw" data-v="${p.id}" style="margin-top:8px"><input id="spwv" required minlength="6" autocapitalize="none" aria-label="Новый пароль: ${esc(p.name)}" value="${genPass()}" style="flex:2 1 140px"><button class="btn pri" style="flex:1 1 100px">Сохранить</button><button type="button" class="btn gh" data-a="spwcancel">Отмена</button></form>` : ''}`).join('')}</div></section>
  <form class="card" id="fteacher" data-st><b>Добавить преподавателя</b><p class="muted small" style="margin:4px 0 0">Вы задаёте логин и пароль — преподаватель входит с ними.</p>
   <label for="tn">Имя</label><input id="tn" required placeholder="Например, Алия">
   <div class="two"><div><label for="tl">Логин</label><input id="tl" required autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="aliya"></div><div><label for="tw">Пароль</label><input id="tw" required minlength="6" autocapitalize="none" value="${genPass()}"></div></div>
   <button class="btn pri block" style="margin-top:12px">Создать доступ</button></form>
  <form class="card" id="fgroup" data-st data-v="${ge ? ge.id : ''}"><b>${ge ? 'Группа: ' + esc(ge.name) : 'Новая группа'}</b>
   <div class="two"><div><label for="gn">Название</label><input id="gn" required value="${esc(ge ? ge.name : '')}" placeholder="Kids A1"></div><div><label for="gl">Уровень</label><select id="gl">${LEVELS.map(l => `<option ${ge && ge.level === l ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
   <label>Дни занятий</label><div class="days">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label><input type="checkbox" name="gd" value="${d}" ${ge && ge.days.includes(d) ? 'checked' : ''}>${WD[d]}</label>`).join('')}</div>
   <div class="two"><div><label for="gt">Время</label><input id="gt" type="time" required value="${esc(ge ? ge.time : '15:00')}"></div><div><label for="gtc">Преподаватель</label><select id="gtc"><option value="">— нет —</option>${teachers.map(p => `<option value="${p.id}" ${ge && ge.teacher === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div></div>
   <div class="two"><div><label for="gp">Цена, ₸</label><input id="gp" type="number" min="0" step="500" value="${ge ? ge.price : 20000}"></div><div><label for="gc">Занятий</label><input id="gc" type="number" min="1" value="${ge ? ge.lessons : 8}"></div></div>
   <div class="row" style="margin-top:12px"><button class="btn pri grow">${ge ? 'Сохранить группу' : 'Создать группу'}</button>${ge ? '<button type="button" class="btn gh" data-a="gcancel">Отмена</button>' : ''}</div>
   ${ge ? `<button type="button" class="btn gh block" style="margin-top:8px;color:var(--bad)" data-a="gdel" data-v="${ge.id}">Удалить группу</button>` : ''}</form>
  ${D.groups.length ? `<section class="card" data-st><b>Группы · ${D.groups.length}</b><div class="list" style="margin-top:8px">${D.groups.map(g => `<div class="row"><div class="grow"><b>${esc(g.name)}</b> <span class="muted small">${esc(g.level)}</span><div class="muted small">${g.days.map(d => WD[d]).join(', ') || 'дни не выбраны'} · ${esc(g.time)} · ${esc(T(g.teacher))} · учеников ${D.students.filter(s => s.group === g.id).length}</div></div><button class="btn gh" style="min-height:40px" data-a="gedit" data-v="${g.id}">Изм.</button></div>`).join('')}</div></section>` : ''}
  <form class="card" id="fann" data-st><b>Объявление всем ученикам</b><p class="muted small" style="margin:4px 0 0">Появится наверху главного экрана у учеников и родителей.</p><textarea id="atext" required style="margin-top:8px" placeholder="Например: 31 декабря занятий нет"></textarea><button class="btn pri block" style="margin-top:10px">Опубликовать</button>
   ${(D.ann || []).length ? `<div class="list" style="margin-top:12px">${D.ann.map(a => `<div class="row"><div class="grow"><div class="muted small">${fday(String(a.created_at).slice(0, 10))}</div><span style="white-space:pre-wrap">${esc(a.text)}</span></div><button type="button" class="btn gh" style="min-height:40px" data-a="adel" data-v="${a.id}">Удалить</button></div>`).join('')}</div>` : ''}</form>
  <section class="card" data-st><b>Установка на телефон</b><p class="muted" style="margin:6px 0 0">Ссылка приложения: <b style="color:var(--ink);overflow-wrap:anywhere">${esc(APP_URL)}</b><br>iPhone: открыть в Safari → «Поделиться» → «На экран Домой».<br>Android: открыть в Chrome → меню ⋮ → «Добавить на главный экран».</p></section>`;
};

// ---------- загрузка ----------
async function enterStudent(code, quiet) {
  busy(true);
  try { const x = await API.studentLoad(code); if (!x) { if (!quiet) { toast('Код не найден. Проверьте у администратора'); sfx.bad(); } store.del('qe-code'); return false; }
    D = x; finishLoad(); applyBrand({ name: x.center.name, logo: x.center.logo || '', color: x.center.color });
    store.set('qe-code', code.trim().toUpperCase()); S.code = code.trim().toUpperCase(); S.mode = 'student'; S.sid = x.sid; S.tab = location.hash.slice(1) || 'home'; render(); return true;
  } catch (e) { toast('Нет связи с сервером. Попробуйте ещё раз'); return false; } finally { busy(false); }
}
async function enterStaff() {
  let role;
  busy(true);
  try {
    if (LIVE) { PROFILE = await API.profile(); if (!PROFILE) { S.mode = null; render(); return; }
      if (!PROFILE.center_id || PROFILE.role === 'pending') { S.mode = 'gate'; render(); return; }
      role = PROFILE.role; }
    D = await API.staffLoad(); finishLoad(); role = D.me.role;
    applyBrand({ name: D.center.name, logo: D.center.logo || '', color: D.center.color });
    S.mode = role === 'owner' ? 'owner' : 'teacher'; S.tab = location.hash.slice(1) || null; render();
  } catch (e) { console.error(e); toast('Ошибка загрузки: ' + e.message); if (LIVE) { try { await API.signOut(); } catch (x) {} } else store.del('qe-demo-me'); S.mode = null; render(); } finally { busy(false); }
}
// гарантирует, что урок есть в базе (нужно перед отметками)
async function ensureLesson(l) { if (String(l.id).startsWith('tmp')) await API.saveLesson(l); }
function getLesson(create) { let l = D.lessons.find(x => x.group === S.gid && x.day === S.ldate); if (!l && create) { l = { id: uid(), group: S.gid, day: S.ldate, topic: '', hw: '', words: [], att: {}, hwd: {}, com: {} }; D.lessons.push(l); } return l; }

// ---------- нажатия ----------
function pop(el) { if (!el || RM) return; el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 220); }
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, v = b.dataset.v;
  if (b.tagName === 'A' || b.tagName === 'INPUT') return;
  sfx.tap();
  switch (a) {
    case 'box': S.box = v; $('ibox').innerHTML = introBox(); break;
    case 'reload': enterStaff(); break;
    case 'hwdone': { const l = D.lessons.find(x => x.id === v), s = me(); const nv = !l.hwd[s.id]; if (nv) l.hwd[s.id] = true; else delete l.hwd[s.id];
      b.setAttribute('aria-checked', nv); if (nv) sfx.ok();
      const okk = await save(() => API.setHw(S.code, l.id, nv)); if (!okk) { if (nv) delete l.hwd[s.id]; else l.hwd[s.id] = true; }
      const ls = glessons(s.group).filter(x => x.day <= TODAY && x.hw).slice(0, 10); if (nv && okk && ls.length && ls.every(x => x.hwd[s.id])) confetti();
      setTimeout(() => render(false), 450); break; }
    case 'grp': S.gid = v; S.ldate = null; render(false); break;
    case 'ldate': S.ldate = v; render(false); break;
    case 'mark': case 'allin': { const l = getLesson(true); const kids = D.students.filter(s => s.group === S.gid);
      const ch = a === 'allin' ? kids.filter(s => l.att[s.id] === undefined).map(s => [s.id, true]) : [[v, l.att[v] === true ? false : true]];
      ch.forEach(([sid, val]) => l.att[sid] = val); render(false); if (a === 'mark') pop(document.querySelector(`.st[data-v="${v}"]`));
      await save(async () => { await ensureLesson(l); for (const [sid, val] of ch) await API.mark(l, sid, { present: val }); }); break; }
    case 'thw': { const l = getLesson(false); if (!l) break; const nv = !l.hwd[v]; if (nv) l.hwd[v] = true; else delete l.hwd[v]; b.setAttribute('aria-checked', nv); if (nv) sfx.ok();
      await save(async () => { await ensureLesson(l); await API.mark(l, v, { hw_done: nv }); }); break; }
    case 'renew': { const s = Sd(v), g = G(s.group); if (!g) { toast('Сначала назначьте ученику группу'); break; }
      const p = { id: uid(), sid: s.id, day: TODAY, amount: g.price, lessons: g.lessons };
      if (await save(() => API.pay(p), `${s.name}: +${g.lessons} занятий`)) { s.bought += g.lessons; D.pays.unshift(p); sfx.ok(); render(false); } break; }
    case 'edit': S.edit = v; render(false); scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); break;
    case 'editcancel': S.edit = null; S.newpass = ''; render(false); break;
    case 'arch': { const s = Sd(v); if (!confirmBtn(b, 'Точно убрать в архив?')) break;
      if (await save(() => API.archStudent(s), `${s.name} — в архиве`)) { D.students = D.students.filter(x => x.id !== v); if (!LIVE) DB.students = DB.students.filter(x => x.id !== v), dsave(); S.edit = null; render(false); } break; }
    case 'gedit': S.gedit = v; render(false); document.getElementById('fgroup').scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); break;
    case 'gcancel': S.gedit = null; render(false); break;
    case 'gdel': { const g = G(v); if (D.students.some(s => s.group === v)) { toast('В группе есть ученики — сначала переведите их'); break; } if (!confirmBtn(b, 'Нажмите ещё раз, чтобы удалить')) break;
      if (await save(() => API.delGroup(g), 'Группа удалена')) { D.groups.splice(D.groups.indexOf(g), 1); D.lessons = D.lessons.filter(l => l.group !== v); if (!LIVE) { DB.groups = D.groups; DB.lessons = D.lessons; dsave(); } S.gedit = null; render(false); } break; }
    case 'access': S.edit = v; S.newpass = genPass(); S.cred = null; render(false); scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); break;
    case 'credok': S.cred = null; render(false); break;
    case 'spw': S.spw = v; S.cred = null; render(false); setTimeout(() => { const f = $('fspw'); if (f) f.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' }); }, 50); break;
    case 'spwcancel': S.spw = null; render(false); break;
    case 'sem': S.sem = v; S.spw = null; render(false); setTimeout(() => { const f = $('fsem'); if (f) f.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' }); }, 50); break;
    case 'semcancel': S.sem = null; render(false); break;
    case 'kick': { const p = D.staff.find(x => x.id === v); if (!confirmBtn(b, 'Точно?')) break;
      if (await save(() => API.setStaff(p, { role: 'pending', center_id: null }), `${p.name} убран(а)`)) { D.staff.splice(D.staff.indexOf(p), 1); D.groups.forEach(g => { if (g.teacher === v) g.teacher = null; }); if (!LIVE) dsave(); render(false); } break; }
    case 'adel': { const x = D.ann.find(y => y.id === v); if (await save(() => API.delAnn(x), 'Удалено')) { D.ann.splice(D.ann.indexOf(x), 1); if (!LIVE) dsave(); render(false); } break; }
  }
});
// опасные действия — нажать дважды
function confirmBtn(b, txt) { if (b.dataset.sure) return true; b.dataset.sure = 1; const old = b.textContent; b.textContent = txt; setTimeout(() => { if (document.body.contains(b)) { delete b.dataset.sure; b.textContent = old; } }, 3000); return false; }

document.addEventListener('change', async e => { const t = e.target;
  if (t.dataset.a === 'tcom') { const l = getLesson(false); if (!l) return; const sid = t.dataset.v; l.com[sid] = t.value.trim(); await save(async () => { await ensureLesson(l); await API.mark(l, sid, { comment: l.com[sid] }); }, 'Комментарий сохранён'); }
  if (t.id === 'clogo' && t.files[0]) { const url = await shrinkImage(t.files[0]); if (url) { t.dataset.url = url; $('lgprev').innerHTML = `<img src="${url}" alt="Логотип">`; } }
});
document.addEventListener('input', e => { const t = e.target; if (t.id === 'klp') $('klpv').textContent = t.value + '%';
  // логин ученика подставляется сам по имени, пока владелец его не поменял руками
  if (t.id === 'kn' && $('kl') && !$('kl').dataset.touched && !document.getElementById('fkid').dataset.v) $('kl').value = t.value.trim() ? suggestLogin(t.value) : '';
  if (t.id === 'kl') t.dataset.touched = 1;
  if (t.id === 'tn' && $('tl') && !$('tl').dataset.touched) $('tl').value = t.value.trim() ? suggestLogin(t.value).replace(/\d+$/, '') : '';
  if (t.id === 'tl') t.dataset.touched = 1; });
// логотип → квадрат 256×256, чтобы не раздувать базу
function shrinkImage(file) { return new Promise(res => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256);
  const k = Math.min(232 / im.width, 232 / im.height), w = im.width * k, h = im.height * k; x.drawImage(im, (256 - w) / 2, (256 - h) / 2, w, h); res(c.toDataURL('image/png')); }; im.onerror = () => { toast('Не удалось открыть картинку'); res(null); }; im.src = r.result; }; r.readAsDataURL(file); }); }

// ---------- формы ----------
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target; const btn = f.querySelector('button:not([type=button])'); if (btn) btn.disabled = true;
  try {
  if (f.id === 'flogin') { const L = $('le').value.trim(), P = $('lp').value; busy(true);
    try { if (!L.includes('@')) { const code = await API.studentLogin(L, P); if (code) { busy(false); await enterStudent(code); return; } }
      await API.signIn(L, P); } catch (err) { busy(false); sfx.bad(); toast(/invalid|credentials|login/i.test(err.message) ? 'Неверный логин или пароль' : 'Нет связи: ' + err.message); return; }
    busy(false); await enterStaff(); }
  if (f.id === 'fsetup') { busy(true); try { await API.signUp($('sn').value, $('sl').value, $('sp').value); await API.createCenter($('sc').value); } catch (err) { busy(false); toast(err.message); return; } busy(false); S.box = 'main'; await enterStaff(); S.tab = 'more'; render(); }
  if (f.id === 'flesson') { const l = getLesson(true); l.topic = $('ltop').value.trim(); l.hw = $('lhw').value.trim();
    l.words = $('lw').value.split('\n').map(x => x.trim()).filter(Boolean).map(x => { const m = x.split(/\s+[—–-]\s+|\s*[—–]\s*/); return [m[0] || x, m.slice(1).join(' — ') || '']; });
    if (await save(() => API.saveLesson(l), 'Урок сохранён — ученики видят домашку и слова')) { sfx.ok(); render(false); } }
  if (f.id === 'fkid') { const id = f.dataset.v, s = id ? Sd(id) : null;
    if (s) { const bak = { ...s }; let login = '', pass = '';
      if (isOwner()) { s.name = $('kn').value.trim(); s.group = $('kg').value; s.parent = $('kp').value.trim(); s.phone = digits($('kt').value); login = $('kl').value.trim().toLowerCase(); pass = $('kw').value.trim(); }
      s.lp = (+$('klp').value) / 100;
      let okk = await save(() => API.updStudent(s));
      if (okk && isOwner() && (login !== (bak.login || '') || pass)) okk = await save(() => API.setStudentLogin(s, login, pass));
      if (okk) { toast('Сохранено'); S.edit = null; S.newpass = ''; if (pass) S.cred = { kind: 'student', title: 'Новый пароль', name: s.name, parent: s.parent, phone: s.phone, login: s.login, pass }; render(false); } else Object.assign(s, bak); }
    else { const login = $('kl').value.trim().toLowerCase() || suggestLogin($('kn').value), pass = $('kw').value.trim();
      const n = { id: uid(), group: $('kg').value, name: $('kn').value.trim(), parent: $('kp').value.trim(), phone: digits($('kt').value), code: code8(), bought: 0, lp: 0, usedBase: 0 };
      if (D.students.some(x => (x.login || '') === login)) { toast('Логин уже занят'); return; }
      let okk = await save(() => API.addStudent(n)); if (!okk && LIVE) { n.code = code8(); okk = await save(() => API.addStudent(n)); }
      if (okk) { D.students.push(n); if (await save(() => API.setStudentLogin(n, login, pass))) { S.cred = { kind: 'student', name: n.name, parent: n.parent, phone: n.phone, login: n.login, pass }; sfx.ok(); } render(false); scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); } } }
  if (f.id === 'fforgot') { busy(true); try { await API.resetPassword($('fe').value); $('ibox').innerHTML = `<b>Письмо отправлено</b><p style="margin:6px 0 10px">Откройте почту ${esc($('fe').value)}, нажмите ссылку в письме — откроется приложение, там задайте новый пароль. Нет письма — проверьте «Спам».</p><button type="button" class="lnk" data-a="box" data-v="main">← Ко входу</button>`; } catch (err) { toast(/not authorized|smtp|sending/i.test(err.message) ? 'Почта ещё не настроена в Supabase (SMTP). Обратитесь к разработчику' : err.message); } finally { busy(false); } }
  if (f.id === 'fnewpass') { const p = $('np').value; if (p.length < 6) { toast('Пароль — от 6 символов'); return; } busy(true); try { await API.newPassword(p); } catch (err) { busy(false); toast('Ссылка устарела — запросите новую: ' + err.message); S.box = 'forgot'; render(); return; } busy(false); toast('Пароль изменён'); S.box = 'main'; await enterStaff(); }
  if (f.id === 'fsem') { const p = D.staff.find(x => x.id === f.dataset.v), e = $('semv').value.trim().toLowerCase();
    if (await save(() => API.setStaffEmail(p, e), 'Почта сохранена — теперь можно входить по ней и восстанавливать пароль')) { p.login = e; S.sem = null; render(false); } }
  if (f.id === 'fspw') { const p = D.staff.find(x => x.id === f.dataset.v), pass = $('spwv').value.trim();
    if (pass.length < 6) { toast('Пароль — от 6 символов'); return; }
    if (await save(() => API.setStaffPassword(p, pass), 'Пароль изменён')) { if (!LIVE) p.pass = pass; S.spw = null; S.cred = { kind: 'teacher', title: 'Новый пароль', name: p.name, login: p.login || '', pass }; sfx.ok(); render(false); scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); } }
  if (f.id === 'fteacher') { const t = { name: $('tn').value.trim(), login: $('tl').value.trim().toLowerCase(), pass: $('tw').value.trim(), role: 'teacher' };
    if (D.staff.some(p => (p.login || '') === t.login)) { toast('Логин уже занят'); return; }
    if (await save(() => API.addTeacher(t))) { D.staff.push({ id: t.id, name: t.name, role: 'teacher', login: t.login, ...(LIVE ? {} : { pass: t.pass }) }); if (!LIVE) dsave(); S.cred = { kind: 'teacher', name: t.name, login: t.login, pass: t.pass }; sfx.ok(); render(false); scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); } }
  if (f.id === 'fgroup') { const id = f.dataset.v; const data = { name: $('gn').value.trim(), level: $('gl').value, days: [...f.querySelectorAll('[name=gd]:checked')].map(x => +x.value), time: $('gt').value, teacher: $('gtc').value || null, price: +$('gp').value || 0, lessons: +$('gc').value || 1 };
    if (id) { const g = G(id), bak = { ...g }; Object.assign(g, data); if (await save(() => API.updGroup(g), 'Группа сохранена')) { S.gedit = null; render(false); } else Object.assign(g, bak); }
    else { const g = { id: uid(), ...data }; if (await save(() => API.addGroup(g), 'Группа создана')) { D.groups.push(g); render(false); } } }
  if (f.id === 'fbrand') { const c = D.center, bak = { ...c }; c.name = $('cname').value.trim(); c.color = $('ccolor').value; c.kaspi = $('ckaspi').value.trim(); if ($('clogo').dataset.url) c.logo = $('clogo').dataset.url;
    if (await save(() => API.updCenter(c), 'Оформление сохранено')) { applyBrand({ name: c.name, logo: c.logo || '', color: c.color }); render(false); } else Object.assign(c, bak); }
  if (f.id === 'fann') { const x = { id: uid(), text: $('atext').value.trim(), created_at: new Date().toISOString() }; if (!x.text) return;
    if (await save(() => API.addAnn(x), 'Объявление опубликовано')) { D.ann.unshift(x); render(false); } }
  } finally { if (btn && document.body.contains(btn)) btn.disabled = false; }
});
$('out').onclick = async () => { if (S.mode === 'student') store.del('qe-code'); else await API.signOut(); S.cred = null; S.mode = null; S.tab = null; S.box = 'main'; S.edit = S.gedit = null; D = null; location.hash = ''; render(); };
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (S.mode && S.mode !== 'gate' && h && h !== S.tab) { S.tab = h; render(); } });

// ---------- старт ----------
(async () => {
  applyBrand();
  if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) navigator.serviceWorker.register('sw.js').catch(() => {});
  // переход по ссылке из письма «восстановить пароль» → сразу форма нового пароля
  const RECOVERY = LIVE && /type=recovery/.test(location.hash);
  if (LIVE) sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') { S.mode = null; S.box = 'newpass'; render(); } });
  if (RECOVERY) { S.box = 'newpass'; render(); try { await sb.auth.getSession(); history.replaceState(null, '', APP_URL); } catch (e) {} return; }
  // экран входа показываем сразу, бренд из базы подтягиваем параллельно
  const brandP = API.brand().then(b => { if (b && b.setup) { S.box = 'setup'; if (!S.mode && !$('intro').hidden) $('ibox').innerHTML = introBox(); } else if (b && !D) applyBrand(b); }).catch(() => {});
  if (!LIVE) await brandP;
  const code = store.get('qe-code');
  if (code && await enterStudent(code, true)) return;
  try { if (await API.session()) { await enterStaff(); return; } } catch (e) {}
  render();
})();
})();
