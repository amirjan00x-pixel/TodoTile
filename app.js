'use strict';
{
const $ = i => document.getElementById(i), root = document.documentElement;

let lang = root.lang === 'fa' ? 'fa' : 'en', t = WORDS[lang];
const num = n => lang === 'fa' ? n.toLocaleString('fa-IR', {useGrouping: false}) : String(n);
const pct = x => num(Math.round(x * 100)) + (lang === 'fa' ? '٪' : '%');

/* dates: keys are local Gregorian days; Persian shows its own calendar and a week from Saturday */
const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const date = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const add = (k, n) => { const d = date(k); d.setDate(d.getDate() + n); return key(d); };
const JF = new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', {year: 'numeric', month: 'numeric', day: 'numeric'});
const part = k => {
  if (lang === 'en') { const d = date(k); return {m: d.getMonth() + 1, d: d.getDate()}; }
  const o = {}; for (const p of JF.formatToParts(date(k))) o[p.type] = +p.value; return {m: o.month, d: o.day};
};
const fmts = {};
const fmt = (loc, o, k) => (fmts[loc + JSON.stringify(o)] ||= new Intl.DateTimeFormat(loc, o)).format(date(k));
const P = 'fa-IR-u-ca-persian';
const weekday = k => fmt(lang === 'en' ? 'en-US' : 'fa-IR', {weekday: 'long'}, k);
const dayMonth = k => fmt(lang === 'en' ? 'en-US' : P, {day: 'numeric', month: 'long'}, k);
const fullDate = k => lang === 'en' ? weekday(k) + ', ' + dayMonth(k) : weekday(k) + ' ' + dayMonth(k) + '، ' + fmt('fa-IR-u-ca-gregory', {day: 'numeric', month: 'long'}, k);
const monthName = k => lang === 'en' ? fmt('en-US', {month: 'long', year: 'numeric'}, k) : fmt(P, {month: 'long'}, k) + ' ' + fmt(P, {year: 'numeric'}, k);
const column = k => (date(k).getDay() + (lang === 'fa' ? 1 : 0)) % 7;
const firstOf = k => add(k, 1 - part(k).d);
const weekOf = k => add(k, -column(k));

/* state */
let warning = '';
let today = key(new Date()), sel = today, view = firstOf(today), turn = 0, current = null;

const DAY = /^\d{4}-\d\d-\d\d$/, obj = x => x && typeof x === 'object' ? x : {};
const clean = (id, d) => ({id, name: String(d.name ?? '').slice(0, 60) || t.untitled, created: DAY.test(d.created) ? d.created : today,
  ended: DAY.test(d.ended) ? d.ended : '', order: +d.order || 0, goal: d.goal >= 1 && d.goal < 7 ? Math.floor(d.goal) : 7, days: obj(d.days)});
const docs = () => new Map(Object.entries(store.docs).filter(([, d]) => d && typeof d === 'object'));
/* documents: h… is a habit, n<year-month> holds that month's notes as items[day][id] = {text, at}. */
const habits = (all = docs()) => [...all].filter(([id]) => id[0] === 'h').map(([id, d]) => clean(id, d)).sort((a, b) => a.order - b.order || (a.id < b.id ? -1 : 1));
const noteDoc = k => 'n' + k.slice(0, 7);
function notesOn(all, k) {
  const out = [];
  for (const [id, n] of Object.entries(obj(obj(all.get(noteDoc(k))?.items)[k]))) if (n && typeof n.text === 'string' && n.text) out.push({id, text: n.text, at: +n.at || 0});
  return out.sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
}
/* an empty text is a deleted note, so undo only has to write the text back */
const keepNote = (k, id, note) => put(noteDoc(k), {items: {[k]: {[id]: note}}});

const on = (hs, k) => hs.filter(h => !(h.ended && k >= h.ended) && (h.created <= k || h.days[k]));
/* a day is full when everything due is done; a habit with a weekly goal is due only on the days it is done */
function score(hs, k) {
  const l = on(hs, k), d = l.filter(h => h.days[k]).length, due = l.filter(h => h.days[k] || h.goal === 7).length;
  return {n: l.length, d, r: due ? d / due : 0, full: d > 0 && d === due};
}
const inWeek = (h, k) => { const w = weekOf(k); let n = 0; for (let i = 0; i < 7; i++) if (h.days[add(w, i)]) n++; return n; };
const met = (h, k) => h.goal === 7 ? !!h.days[k] : inWeek(h, k) >= h.goal;
/* today, or this week, never breaks a streak before it is over */
function streak(h, k) { const step = h.goal === 7 ? 1 : 7; if (!met(h, k)) k = add(k, -step); let n = 0; while (met(h, k)) { n++; k = add(k, -step); } return n; }
function best(h) {
  const ks = Object.keys(h.days).filter(k => h.days[k] && DAY.test(k)).sort(), step = h.goal === 7 ? 1 : 7;
  let top = 0, run = 0;
  if (ks.length) for (let k = ks[0]; k <= add(today, step - 1); k = add(k, step)) { run = met(h, k) ? run + 1 : 0; if (run > top) top = run; }
  return top;
}
/* share of what was due between two days, today included; a habit with a weekly goal can still wait for another day, so its today counts once it is ticked */
function share(h, from, to) {
  let n = 0, d = 0;
  for (let k = from; k <= to; k = add(k, 1)) if (on([h], k).length && (k !== today || h.goal === 7 || h.days[k])) { n++; if (h.days[k]) d++; }
  const due = n && Math.max(1, n * h.goal / 7);
  return {due, d: Math.min(d, due)};
}

/* save a change, or say plainly why it was not saved; the answer says whether it was */
function put(id, change) {
  let saved = true;
  try { store.save(id, change); } catch (e) { saved = false; say(store.isFull(e) ? t.full : t.failed); }
  render();
  return saved;
}

/* the big star: every habit owns the same share of petals */
const pt = (r, a) => (r * Math.sin(a)).toFixed(2) + ',' + (-r * Math.cos(a)).toFixed(2);
const petals = n => n < 3 ? 8 : n === 3 ? 12 : n < 8 ? n * 2 : n;
let shape = 0;
function drawStar(hs, list) {
  const n = list.length, m = petals(n), h = Math.PI / m, s = score(hs, sel), box = $('star');
  if (shape !== m) {
    shape = m;
    let x = '<path class="h" d="M' + Array.from({length: m * 2}, (_, i) => i % 2 ? pt(61, i * h) : pt(38, i * h)).join('L') + 'Z"/>';
    for (let i = 0; i < m; i++) { const a = i * 2 * h; x += '<path class="p" d="M' + [pt(47, a), pt(67, a + h * .86), pt(97, a), pt(67, a - h * .86)].join('L') + 'Z"/>'; }
    $('petals').innerHTML = x;
  }
  $('petals').querySelectorAll('.p').forEach((p, i) => p.classList.toggle('on', n > 0 && !!list[i % n].days[sel]));
  if (s.full && !box.classList.contains('full')) turn += 360 / m;
  $('petals').style.transform = 'rotate(' + turn + 'deg)';
  box.classList.toggle('full', s.full);
  $('done').textContent = n ? num(s.d) : '';
  $('of').textContent = n ? t.of(num(n)) : '';
  box.setAttribute('aria-label', n ? t.star(num(s.d), num(n), s.full) : t.noStar);
}

/* rows are patched in place, so nothing under a finger or a cursor is rebuilt */
const rows = new Map();
function makeRow(id) {
  const li = document.createElement('li');
  li.innerHTML = '<label><input type="checkbox"><svg class="box" viewBox="-10 -10 20 20" aria-hidden="true"><use href="#s" class="s"/><path class="k" d="M-3.6 .3 -1.1 2.8 3.8 -2.6"/></svg><span class="who"><b></b><small></small></span></label>'
    + '<button type="button" class="ic more"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18.5" cy="12" r="1.7"/></svg></button>';
  const q = s => li.querySelector(s), r = {li, tick: q('input'), name: q('b'), run: q('small'), more: q('.more')};
  r.tick.id = 't-' + id; r.more.id = 'e-' + id;
  r.tick.onchange = () => put(id, {days: {[sel]: r.tick.checked ? 1 : 0}});
  r.more.onclick = () => openSheet(id);
  rows.set(id, r);
  return r;
}
function drawList(list) {
  const ids = new Set(list.map(h => h.id));
  for (const [id, r] of rows) if (!ids.has(id)) { r.li.remove(); rows.delete(id); }
  list.forEach((h, i) => {
    const r = rows.get(h.id) || makeRow(h.id);
    if ($('list').children[i] !== r.li) $('list').insertBefore(r.li, $('list').children[i] || null);
    r.tick.checked = !!h.days[sel];
    r.name.textContent = h.name;
    const n = streak(h, sel);
    r.run.textContent = h.goal < 7 ? t.week(num(inWeek(h, sel)), num(h.goal)) + (n > 1 ? (lang === 'fa' ? '، ' : ', ') + t.weekRun(num(n)) : '') : n > 1 ? t.dayRun(num(n)) : '';
    r.run.hidden = !r.run.textContent;
    r.more.setAttribute('aria-label', t.editOf(h.name));
    r.more.hidden = sel !== today;
  });
}

let gridOf = '', cells = [];
function drawMonth(hs, all) {
  if (gridOf !== lang + view) {
    gridOf = lang + view; cells = [];
    const g = $('grid'), m = part(view).m;
    g.innerHTML = t.week1.map(c => '<span aria-hidden="true">' + c + '</span>').join('');
    for (let k = view; part(k).m === m; k = add(k, 1)) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'day'; b.id = 'd-' + k;
      b.innerHTML = '<svg viewBox="-10 -10 20 20" aria-hidden="true"><use href="#s" class="b"/><use href="#s" class="f"/><circle class="c" r="2.5"/></svg><em>' + num(part(k).d) + '</em>';
      if (k === view) b.style.gridColumnStart = column(k) + 1;
      b.onclick = () => { saveNotes(); sel = k; render(); };
      g.append(b); cells.push([k, b]);
    }
    $('month').textContent = monthName(view);
  }
  const start = hs.reduce((a, h) => { for (const k of [h.created, ...Object.keys(h.days).filter(x => h.days[x])]) if (k < a) a = k; return a; }, today);
  let full = 0;
  for (const [k, b] of cells) {
    const s = k > today ? {n: 0, d: 0, r: 0} : score(hs, k), notes = k > today ? 0 : notesOn(all, k).length;
    if (s.full) full++;
    b.querySelector('.f').style.transform = 'scale(' + (s.r ? .34 + .66 * s.r : 0) + ')';
    b.classList.toggle('full', !!s.full);
    b.classList.toggle('now', k === today);
    b.classList.toggle('noted', notes > 0);
    b.disabled = k > today || k < start;
    b.setAttribute('aria-pressed', k === sel);
    b.setAttribute('aria-label', dayMonth(k) + (s.n ? (lang === 'fa' ? '، ' : ', ') + t.star(num(s.d), num(s.n), s.full) : '') + (notes ? t.noted(num(notes), notes) : ''));
  }
  $('prev').disabled = view <= firstOf(start);
  $('next').disabled = view >= firstOf(today);

  const end = cells[cells.length - 1][0] < today ? cells[cells.length - 1][0] : today;
  const mine = hs.filter(h => !(h.ended && h.ended <= view) && (h.created <= end || Object.keys(h.days).some(k => h.days[k] && k >= view && k <= end)) && !(h.ended && h.ended <= h.created));
  let due = 0, done = 0;
  $('bars').replaceChildren(...mine.map(h => {
    const x = share(h, view, end), v = x.due ? x.d / x.due : 0, b = best(h), e = document.createElement('div');
    due += x.due; done += x.d;
    e.className = 'stat';
    e.innerHTML = '<p><b></b><span></span></p><div class="track"><i style="width:' + Math.round(v * 100) + '%"></i></div><small></small>';
    e.querySelector('b').textContent = h.name;
    e.querySelector('span').textContent = pct(v);
    e.querySelector('small').textContent = !b ? t.noBest : h.goal < 7 ? t.bestWeek(num(b), b) : t.bestDay(num(b), b);
    return e;
  }));
  $('sum').textContent = t.sum(pct(due ? done / due : 0), num(full), full);
  $('sum').hidden = $('stats').hidden = !mine.length;
}

function render() {
  const all = docs(), hs = habits(all), list = on(hs, sel), live = on(hs, today);
  $('date').textContent = fullDate(sel);
  $('dayname').textContent = sel === today ? t.today : sel === add(today, -1) ? t.yesterday : weekday(sel);
  $('back').hidden = sel === today;
  $('msg').hidden = !!list.length;
  $('msg').textContent = sel === today ? t.empty : t.none;
  $('warn').textContent = warning ? t[warning] : ''; $('warn').hidden = !warning;
  $('form').hidden = sel !== today;
  $('noterow').hidden = !hs.length;
  $('chips').hidden = $('form').hidden || live.length > 2;
  const left = t.ideas.filter(x => !live.some(h => h.name === x));
  if ($('chips').dataset.k !== left.join()) {
    $('chips').dataset.k = left.join();
    $('chips').replaceChildren(...left.map(x => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x; b.onclick = () => create(x); return b; }));
  }
  drawStar(hs, list); drawList(list); drawNotes(notesOn(all, sel)); drawMonth(hs, all); drawSheet(live);
}

/* notes: each is edited where it stands and saved after a pause, or at once on leaving it */
const tidy = x => x.replace(/\s+/g, ' ').trim();
const grow = n => { n.style.height = '44px'; if (n.scrollHeight > 46) n.style.height = n.scrollHeight + 'px'; };
const isEnter = e => e.key === 'Enter' && !e.isComposing && !e.preventDefault();
const noteRows = new Map();
function makeNote(k, id) {
  const li = document.createElement('li');
  li.className = 'row';
  li.innerHTML = '<span class="dot" aria-hidden="true"></span><textarea rows="1" maxlength="280" dir="auto" enterkeyhint="done"></textarea><button type="button" class="ic x"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button>';
  const f = li.querySelector('textarea'), r = {li, f, x: li.querySelector('.x'), text: null, timer: 0, gone: false, unsaved: false};
  r.save = () => { clearTimeout(r.timer); r.timer = 0; const v = tidy(f.value); if (!v || v === r.text) return; const old = r.text; r.text = v; r.unsaved = true; if (keepNote(k, id, {text: v})) r.unsaved = false; else r.text = old; };
  const drop = focus => {
    if (r.gone) return;
    r.gone = true; clearTimeout(r.timer); r.timer = 0;
    const text = r.text;
    fold(li, () => { if (keepNote(k, id, {text: ''})) say(t.noteGone, () => keepNote(k, id, {text}), focus); else { r.gone = false; li.style.cssText = ''; } });
  };
  f.oninput = () => { grow(f); clearTimeout(r.timer); r.timer = setTimeout(r.save, 900); };
  f.onblur = () => { if (tidy(f.value)) { r.save(); render(); } else drop(false); };
  f.onkeydown = e => { if (isEnter(e)) f.blur(); };
  r.x.onclick = () => drop(true);
  noteRows.set(k + id, r);
  return r;
}
function drawNotes(list) {
  const ids = new Set(list.map(n => sel + n.id)), box = $('notes');
  for (const [id, r] of noteRows) if (!ids.has(id)) { noteRows.delete(id); r.li.remove(); }
  list.forEach((n, i) => {
    const r = noteRows.get(sel + n.id) || makeNote(sel, n.id), fresh = box.children[i] !== r.li;
    if (fresh) box.insertBefore(r.li, box.children[i] || null);
    if (document.activeElement !== r.f && !r.timer && !r.gone && !r.unsaved && r.f.value !== n.text) { r.text = r.f.value = n.text; grow(r.f); }
    r.f.setAttribute('aria-label', t.noteName(num(i + 1)));
    r.x.setAttribute('aria-label', t.noteDel(num(i + 1)));
  });
  const note = $('note');
  note.placeholder = list.length ? t.noteMore : sel === today ? t.noteToday : t.noteDay;
  note.setAttribute('aria-label', note.placeholder);
}
const saveNotes = () => { for (const r of noteRows.values()) if (r.timer) r.save(); };
/* a note not added yet stays in its field, and on this device if the page is closed */
function draft(v) {
  if (v !== undefined) $('note').value = v;
  $('addnote').hidden = !tidy($('note').value);
  store.small('draft', $('note').value);
  grow($('note'));
}
function addNote() {
  const v = tidy($('note').value);
  if (!v) return;
  // the words leave the field only once they are saved
  if (keepNote(sel, 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), {text: v, at: Date.now()})) draft('');
  $('note').focus();
}
$('note').oninput = () => draft();
$('note').onkeydown = e => { if (isEnter(e)) addNote(); };
$('noterow').onsubmit = e => { e.preventDefault(); addNote(); };
addEventListener('resize', () => { for (const r of noteRows.values()) grow(r.f); grow($('note')); });

/* the sheet for one habit */
$('goal').innerHTML = [1, 2, 3, 4, 5, 6, 7].map(n => '<label><input type="radio" name="goal" id="g' + n + '" value="' + n + '"><span></span></label>').join('');
const radios = [...$('goal').querySelectorAll('input')];
function openSheet(id) {
  current = id;
  $('rename').value = habits().find(h => h.id === id).name;
  render();
  $('sheet').showModal();
}
function drawSheet(live) {
  const i = live.findIndex(h => h.id === current), h = live[i];
  if (!h) return;
  radios.forEach((r, j) => { r.checked = j + 1 === h.goal; r.nextSibling.textContent = num(j + 1); });
  $('help').textContent = h.goal === 7 ? t.every : t.some(num(h.goal), h.goal);
  $('up').disabled = i === 0; $('down').disabled = i === live.length - 1;
}
radios.forEach(r => { r.onchange = () => put(current, {goal: +r.value}); });
function move(step) {
  const l = on(habits(), today), i = l.findIndex(h => h.id === current), a = l[i], b = l[i + step];
  if (!a || !b) return;
  put(a.id, {order: b.order === a.order ? a.order + step : b.order}); put(b.id, {order: a.order});
}
$('up').onclick = () => move(-1);
$('down').onclick = () => move(1);
$('shut').onclick = () => $('sheet').close();
$('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').close(); };
$('rename').onkeydown = e => { if (e.key === 'Enter') $('sheet').close(); };
$('sheet').onclose = () => {
  const id = current, h = habits().find(x => x.id === id), v = $('rename').value.trim(); current = null;
  if (h && v && v !== h.name) put(id, {name: v});
};
$('del').onclick = () => {
  const id = current, h = habits().find(x => x.id === id), li = rows.get(id)?.li;
  $('rename').value = h.name;
  $('sheet').close();
  fold(li, () => { if (put(id, {ended: today})) say(t.gone(h.name), () => put(id, {ended: ''})); else if (li) li.style.cssText = ''; });
};
/* a deleted row closes up before it goes */
function fold(li, go) {
  const a = matchMedia('(prefers-reduced-motion:reduce)').matches ? null : li?.animate?.([{height: li.offsetHeight + 'px', opacity: 1}, {height: 0, minHeight: 0, opacity: 0}], {duration: 240, easing: 'ease-in'});
  if (a) { li.style.overflow = 'hidden'; li.style.minHeight = 0; a.onfinish = go; } else go();
}

function create(name) {
  const order = habits().reduce((a, h) => Math.max(a, h.order), 0) + 1;
  return put('h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), {name, created: today, ended: '', order, goal: 7, days: {}});
}
let toastTimer;
function say(text, undo, focus = true) {
  $('tmsg').textContent = text; $('undo').hidden = !undo; $('toast').hidden = false;
  $('undo').onclick = () => { $('toast').hidden = true; undo(); };
  if (undo && focus) $('undo').focus({preventScroll: true});
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 9000);
}
$('name').oninput = () => { $('add').hidden = !$('name').value.trim(); };
$('form').onsubmit = e => { e.preventDefault(); const v = $('name').value.trim(); if (v && create(v)) { $('name').value = ''; $('add').hidden = true; } };
$('back').onclick = () => { saveNotes(); sel = today; view = firstOf(today); render(); };
$('prev').onclick = () => { view = firstOf(add(view, -1)); render(); };
$('next').onclick = () => { view = firstOf(add(view, 32)); render(); };

/* language and mode */
const mq = matchMedia('(prefers-color-scheme:dark)');
const isDark = () => root.dataset.mode ? root.dataset.mode === 'dark' : mq.matches;
function drawMode() { const d = isDark(); $('mode').setAttribute('aria-pressed', d); $('moon').toggleAttribute('hidden', d); $('sun').toggleAttribute('hidden', !d); $('bar')?.setAttribute('content', d ? '#10131f' : '#ffffff'); }
function setMode(m) { if (m) root.dataset.mode = m; else delete root.dataset.mode; drawMode(); }
function setLang(l) {
  lang = l; t = WORDS[l]; root.lang = l; root.dir = l === 'fa' ? 'rtl' : 'ltr'; document.title = t.brand;
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t[e.dataset.t]; });
  $('lang').textContent = l === 'fa' ? 'EN' : 'فا'; $('lang').lang = l === 'fa' ? 'en' : 'fa'; $('lang').setAttribute('aria-label', t.lang);
  for (const [id, k] of [['mode', 'mode'], ['prev', 'prev'], ['next', 'next'], ['shut', 'close'], ['name', 'newHabit']]) $(id).setAttribute('aria-label', t[k]);
  $('name').placeholder = t.newHabit;
  view = firstOf(sel);
}
$('lang').onclick = () => { saveNotes(); setLang(lang === 'fa' ? 'en' : 'fa'); store.small('lang', lang); render(); };
$('mode').onclick = () => { const want = isDark() ? 'light' : 'dark', m = (want === 'dark') === mq.matches ? '' : want; setMode(m); store.small('mode', m); };
mq.addEventListener?.('change', drawMode);

const roll = () => { const d = key(new Date()); if (d === today) return; saveNotes(); const was = sel === today; if (was && view === firstOf(today)) view = firstOf(d); today = d; if (was) sel = d; render(); };
setInterval(roll, 20000);
document.addEventListener('visibilitychange', () => { if (document.hidden) return saveNotes(); store.refresh(); render(); roll(); });

store.watch(render); // the same page open in another tab
warning = store.state;
setLang(lang); drawMode(); draft(store.small('draft') || ''); render();
}
