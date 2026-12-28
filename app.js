import { API, SITEKEY, MODELS, TASKS, KINDS, COMMON, LEVELS } from './config.js';
import { VERSIONS } from './versions.js';
const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const local = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const plus = (s, n) => new Date(Date.parse(s + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const nice = s => new Date(s + 'T00:00:00Z').toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const ageOf = s => Math.round((Date.parse(local()) - Date.parse(s)) / 864e5);
const WORDS = { held: 'Held up', partly: 'Partly held up', missed: 'Missed', unsure: 'Can’t tell yet' };
let cfg = { rules: {} }, entries = [], last = null, seen = [];

async function api(data) {
  if (!API) throw Error('Nothing to show yet. RealMarks isn’t open for entries.');
  let d;
  // Plain text keeps this a simple request, which is what Google Apps Script accepts from another site.
  try { const r = await fetch(API, data ? { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) } : {}); d = await r.json(); }
  catch { throw Error('We couldn’t reach RealMarks. Check your connection and try again.'); }
  if (d.error) throw Error(d.error);
  return d;
}
const tell = (el, t, ok) => { el.textContent = t; el.classList.toggle('ok', !!ok); };

let tsReady;
const turnstile = () => tsReady ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.onload = () => ok(window.turnstile); s.onerror = () => { tsReady = null; no(Error('The check that you’re a person couldn’t load. Turn off any blocker for this site and try again.')); }; document.head.append(s); });
async function person(f, action) {
  if (!API || !SITEKEY) throw Error('RealMarks isn’t open yet, so nothing was sent.');
  const t = await turnstile(), box = document.createElement('div'); f.querySelector('.ts').replaceChildren(box);
  try {
    return await new Promise((ok, no) => {
      const late = setTimeout(() => no(Error('The check that you’re a person took too long. Please try again.')), 120000), end = (g, v) => { clearTimeout(late); g(v); };
      t.render(box, { sitekey: SITEKEY, action, appearance: 'interaction-only', callback: v => end(ok, v), 'error-callback': () => { end(no, Error('The check that you’re a person didn’t pass. Please try again.')); return true; } });
    });
  } finally { box.remove(); }
}

// This browser's own keys. Nothing here names the person.
const KEY = 'realmarks-trial'; let mem = { person: '', invite: '', items: [] }, stored = true;
try { mem = { ...mem, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { stored = false; }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); stored = true; } catch { stored = false; } };
if (!mem.person) { mem.person = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); keep(); }
const hold = x => { mem.items = [...mem.items.filter(i => i.id !== x.id), { id: x.id, key: x.key }]; keep(); };
const link = x => `${location.origin}${location.pathname}#e=${x.id}.${x.key}`;

function trail() {
  let h = ''; const y = x => 57 - 5 * Math.sin(x / 1080 * Math.PI * 1.6);
  for (let i = 0; i < 44; i++) { const x = 46 + i * 23, c = y(x); h += i % 9 === 5 ? `<path d="M${x - 3} ${c - 3}l6 6m0-6l-6 6" stroke="#ffd75e" stroke-width="1.8" stroke-linecap="round"/>` : `<circle cx="${x}" cy="${c}" r="3" fill="#fff"/>`; }
  $('trail').innerHTML = h;
}

const pct = x => Math.round(x * 100);
function stage(s, label) {
  const need = cfg.rules.minOutcomes;
  if (!s.range) return `<p><b>${label}:</b> ${s.clear} of ${need} clear outcomes so far. We show a result at ${need}.</p><div class="track wait" data-w="${Math.min(100, 100 * s.clear / need)}"><i></i></div>`;
  return `<p class="big">${label}: ${s.held} of ${s.clear} uses held up (${pct(s.held / s.clear)}%)</p><div class="track" data-w="${100 * s.held / s.clear}"><i></i></div>
    <p>Likely range: ${pct(s.range[0])}% to ${pct(s.range[1])}%. ${s.partly} partly held up and ${s.missed} missed${s.missed ? ` (${s.high} high stakes, ${s.medium} medium, ${s.low} low)` : ''}.</p>
    <p class="soft">${s.replied} of ${s.due} uses that were due got a reply.${s.lowReply ? ' <b>Low reply:</b> most were never followed up, so treat this with extra care.' : ''}</p>`;
}
async function record() {
  const d = await api(); cfg = d; seen = d.totals; chipSets.version?.(); chipSets.mode?.();
  $('list').innerHTML = d.totals.map(t => `<article class="item"><div><h3>${esc(t.model)}</h3><p class="soft">${esc(t.version || 'Version not given')}</p><p>${esc(t.task)}</p></div><div><p class="soft">${t.logged} ${t.logged === 1 ? 'use' : 'uses'} logged</p>${stage(t.stages[30], 'After 30 days')}${t.stages[180].due ? stage(t.stages[180], 'After 6 months') : ''}</div></article>`).join('')
    || '<div class="item"><p class="big">Nothing to show yet.</p><p>Uses appear here after a person has reviewed them. <a href="#log">Log a use</a></p></div>';
  document.querySelectorAll('.track').forEach(t => { t.firstElementChild.style.width = t.dataset.w + '%'; });
  const s = d.summary; $('extra').innerHTML = s.logged ? `<p class="small">${s.logged} ${s.logged === 1 ? 'use' : 'uses'} logged. ${s.waiting} waiting for a person to review, ${s.late} logged too late to count, ${s.excluded} left out after review.</p>` : '';
}

const openStage = e => e.r30 === 'missed' || (e.r180 && e.r180 !== 'unsure') ? 0 : ageOf(e.used) >= 180 || (e.r30 && e.r30 !== 'unsure') ? 180 : 30;
function mine() {
  const open = entries.filter(openStage).sort((a, b) => plus(a.used, openStage(a)) < plus(b.used, openStage(b)) ? -1 : 1);
  $('outform').hidden = !open.length;
  $('entry').innerHTML = open.map(e => { const s = openStage(e); return `<option value="${esc(e.id)}">${ageOf(e.used) >= s ? 'Due now' : 'Due ' + nice(plus(e.used, s))}: ${esc(e.model)}, ${esc(e.note)}</option>`; }).join('');
  $('mylist').innerHTML = entries.length ? '<h3>Everything you’ve logged</h3>' + entries.map(e => `<div class="item"><div><p>${esc(e.note)}</p><p class="soft">${esc([e.model, e.version].filter(Boolean).join(' '))}${e.mode && e.mode !== 'Not sure' ? `, thinking level: ${esc(e.mode)}` : ''}, used ${nice(e.used)}</p></div><div class="acts"><span>${WORDS[e.r180 || e.r30] || 'Waiting'}${/^yes$/i.test(e.count) ? '' : /^review$/i.test(e.count) ? ', waiting for review' : ', left out after review'}</span><button type="button" class="quiet" data-erase="${esc(e.id)}">Erase</button></div></div>`).join('') + '<p><button type="button" class="quiet" data-erase="all">Erase everything</button></p>' : '<p>You haven’t logged anything in this browser yet.</p>';
}
const busy = async (btn, msg, fn) => { btn.disabled = true; tell(msg, ''); try { await fn(); } catch (e) { tell(msg, e.message); } btn.disabled = false; };
const form = (id, fn) => { const f = $(id); f.onsubmit = ev => { ev.preventDefault(); if (navigator.webdriver || !ev.isTrusted) { tell(f.querySelector('.msg'), 'RealMarks is for people, so this form can’t be filled in by software.'); return; } const bad = [...f.elements].find(x => !x.checkValidity()), m = f.querySelector('.msg'); if (bad) { tell(m, 'Please fill in: ' + (bad.labels[0]?.firstChild.textContent.trim() || 'every field')); bad.focus(); return; } busy(f.querySelector('button:not(.chip)'), m, () => fn(m, f)); }; };

const gate = need => { $('inviteform').hidden = !need; $('logform').hidden = need; };
form('inviteform', async (m, f) => {
  tell(m, 'Checking that you’re a person…', 1); const token = await person(f, 'invite'); tell(m, 'Sending…', 1);
  await api({ action: 'invite', token, email: $('email').value.trim() });
  f.reset(); tell(m, 'Check your email. If that address can get a link, it’s on its way. Look in spam too, then open the link on the device you’ll use.', 1);
});
$('havecode').onclick = () => { gate(false); $('invitebox').hidden = false; $('invite').focus(); };
form('logform', async (m, f) => {
  if (!$('agree').checked) throw Error('Please confirm the statement before you continue.');
  const invite = $('invite').value.trim(), model = $('model').value; tell(m, 'Checking that you’re a person…', 1); const token = await person(f, 'log'); tell(m, 'Saving…', 1);
  last = { ...await api({ action: 'log', token, invite, person: mem.person, model, version: $('version').value, mode: $('mode').value, task: $('task').value, stakes: $('stakes').value, note: $('note').value, checked: $('checked').value, used: $('used').value, agree: true }), model };
  mem.invite = invite; hold(last); tell(m, '');
  f.reset(); $('invite').value = invite; $('invitebox').hidden = true; $('used').value = local(); $('urgent').hidden = true; f.hidden = true; $('done').hidden = false; tell($('donemsg'), stored ? '' : 'This browser won’t remember your entry, so please save a reminder or copy your private link.');
  $('when').textContent = `Come back on ${nice(plus(last.used, 30))}, and again on ${nice(plus(last.used, 180))}.`;
  for (const n of [30, 180]) { $('g' + n).href = gcal(last, n); $('g' + n).hidden = plus(last.used, n) < local(); }
  $('logged').focus(); record().catch(() => {});
});
const gcal = (x, n) => { const c = s => s.replaceAll('-', ''), d = plus(x.used, n); return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: `RealMarks: did ${x.model}’s answer hold up?`, dates: `${c(d)}/${c(plus(d, 1))}`, details: `Open your private link and say what happened:\n${link(x)}\n\nPlease don’t share this link.` }); };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(link(last)); tell($('donemsg'), 'Copied. Keep it somewhere private.', 1); } catch { tell($('donemsg'), link(last), 1); } };
$('again').onclick = () => { $('done').hidden = true; $('logform').hidden = false; $('v-log').querySelector('.chip').focus(); };
$('stakes').onchange = () => { $('urgent').hidden = $('stakes').value !== 'high'; };
$('ics').onclick = () => {
  const c = s => s.replaceAll('-', ''), ev = n => ['BEGIN:VEVENT', `UID:${last.id}-${n}@realmarks`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;VALUE=DATE:${c(plus(last.used, n))}`, `SUMMARY:RealMarks: did ${last.model}'s answer hold up?`, `DESCRIPTION:Your private link: ${link(last)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:RealMarks', 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT'];
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RealMarks//EN', ...ev(30), ...ev(180), 'END:VCALENDAR', ''].join('\r\n')], { type: 'text/calendar' })); a.download = 'realmarks-reminders.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
async function load() {
  if (!mem.items.length) { entries = []; return mine(); }
  tell($('minemsg'), 'Loading…', 1);
  try { entries = (await api({ action: 'mine', items: mem.items })).entries; tell($('minemsg'), ''); mine(); } catch (e) { tell($('minemsg'), e.message); }
}
const keyOf = id => mem.items.find(x => x.id === id);
form('outform', async (m, f) => {
  if (!$('agree2').checked) throw Error('Please confirm the statement before you continue.');
  const e = entries.find(x => x.id === $('entry').value), r = $('result').value;
  tell(m, 'Checking that you’re a person…', 1); const token = await person(f, 'outcome'); tell(m, 'Saving…', 1);
  const d = await api({ action: 'outcome', token, ...keyOf(e.id), result: r, how: $('how2').value, cost: $('cost').value, agree: true });
  e['r' + d.stage] = r; f.reset(); tell(m, ''); mine(); tell($('minemsg'), 'Saved. Thank you for coming back.', 1); $('minemsg').scrollIntoView({ block: 'center' }); record().catch(() => {});
});
$('mylist').onclick = ev => { const b = ev.target.closest('[data-erase]'); if (!b) return; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Erase for good?'; return; }
  busy(b, $('minemsg'), async () => { const ids = b.dataset.erase === 'all' ? entries.map(e => e.id) : [b.dataset.erase];
    for (const id of ids) { await api({ action: 'erase', ...keyOf(id) }); mem.items = mem.items.filter(x => x.id !== id); keep(); entries = entries.filter(e => e.id !== id); }
    mine(); tell($('minemsg'), 'Erased.', 1); record().catch(() => {}); }); };
form('reportform', async (m, f) => { await api({ action: 'report', token: await person(f, 'report'), kind: $('kind').value, contact: $('contact').value, text: $('rtext').value }); f.reset(); tell(m, 'Sent. A person will read it.', 1); });

// Tap-to-fill choices. The field underneath stays the source of truth, and text stays editable.
const chipSets = {};
function chips(id, items, hint) {
  const el = $(id), lab = el.closest('label'), choice = el.tagName === 'SELECT', box = document.createElement('div'), g = document.createElement('div');
  box.className = 'field wide'; lab.before(box); g.className = 'chips'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', lab.firstChild.textContent.trim() + (choice ? '' : ' Suggestions')); box.append(lab, g);
  if (hint) { const p = document.createElement('p'); p.className = 'hint'; p.textContent = hint; g.before(p); }
  if (choice) { el.classList.add('sr'); el.tabIndex = -1; el.setAttribute('aria-hidden', 'true'); el.addEventListener('focus', () => g.querySelector('button')?.focus()); }
  const sync = () => { for (const b of g.children) b.setAttribute('aria-pressed', String(b.value === el.value)); };
  const draw = () => {
    g.replaceChildren(...items().map(x => { const [v, t] = Array.isArray(x) ? x : [x, x], b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.value = v; b.textContent = t;
      b.onclick = () => { el.value = v; for (const n of ['input', 'change']) el.dispatchEvent(new Event(n, { bubbles: true })); if (!choice && el.type !== 'date') { el.focus(); el.setSelectionRange?.(v.length, v.length); } }; return b; }));
    g.hidden = !g.children.length; const p = box.querySelector('.hint'); if (p) p.hidden = g.hidden; sync(); };
  el.addEventListener('input', sync); el.addEventListener('change', sync); el.form.addEventListener('reset', () => setTimeout(draw));
  chipSets[id] = draw; draw();
}
const opts = id => () => [...$(id).options].filter(o => o.value).map(o => [o.value, o.textContent]);
const TAP = 'Tap one to fill it in, then edit it if you need to.';
const HOW = ['I compared it with the original', 'Someone else checked it', 'I used it and it worked', 'I used it and found a mistake'];
const COST = ['No real cost', 'It took extra time', 'I had to redo the work', 'It cost money'];

function route(ev) {
  const priv = location.hash.match(/^#e=([\w-]+)\.(\w+)$/), join = location.hash.match(/^#join=([\w-]+)$/);
  if (priv) { hold({ id: priv[1], key: priv[2] }); history.replaceState(null, '', '#mine'); }
  if (join) { mem.invite = join[1]; $('invite').value = ''; gate(false); keep(); history.replaceState(null, '', '#log'); }
  if (mem.invite && !$('invite').value) { $('invite').value = mem.invite; $('invitebox').hidden = !!join || !!mem.items.length; }
  const h = location.hash.slice(1), v = h === 'start' ? 'log' : ['log', 'mine', 'how'].includes(h) ? h : 'record';
  if (h === 'start') gate(true);   // always shows the email step, even in a browser that already has a link
  for (const n of ['record', 'log', 'mine', 'how']) $('v-' + n).hidden = n !== v;
  document.body.classList.toggle('inner', v !== 'record');
  document.querySelectorAll('nav a').forEach(a => a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (v === 'mine') load();
  if (ev) { scrollTo(0, 0); $('main').focus({ preventScroll: true }); }
}
for (const [i, l] of [['model', MODELS], ['task', Object.keys(TASKS)], ['kind', KINDS]]) $(i).insertAdjacentHTML('beforeend', l.map(x => `<option>${esc(x)}</option>`).join(''));
$('used').value = local(); $('used').max = local();
for (const i of ['model', 'task', 'stakes', 'checked', 'result', 'kind']) chips(i, opts(i));
chips('version', () => { const m = $('model').value; return [...new Set([...((cfg.versions || VERSIONS)[m] || []).map(x => x.name), ...seen.filter(t => t.model === m && t.version).map(t => t.version).slice(-6)])]; }, 'Current versions, from about the last 3 months where there are enough. Tap the one that matches yours, or type it above.');
chips('mode', () => {
  const s = $('mode'), was = s.value, v = $('version').value.trim().toLowerCase(), own = ((cfg.versions || VERSIONS)[$('model').value] || []).find(x => x.name.toLowerCase() === v)?.levels || [];
  const l = [...(own.length ? own : LEVELS), 'Automatic', 'Not listed', 'Not sure'];
  s.innerHTML = '<option value=""></option>' + l.map(x => `<option>${esc(x)}</option>`).join(''); s.value = l.includes(was) ? was : ''; return l;
});
chips('note', () => TASKS[$('task').value] || COMMON.map(c => c[0]), TAP); chips('how2', () => HOW, TAP); chips('cost', () => COST, TAP);
chips('used', () => [[local(), 'Today'], [plus(local(), -1), 'Yesterday'], [plus(local(), -2), '2 days ago']]);
$('model').addEventListener('change', () => { $('version').value = ''; chipSets.version(); chipSets.mode(); }); for (const n of ['input', 'change']) $('version').addEventListener(n, () => chipSets.mode()); $('task').addEventListener('change', () => chipSets.note());
$('note').addEventListener('change', () => { const c = !$('task').value && COMMON.find(c => c[0] === $('note').value); if (c) { $('task').value = c[1]; $('task').dispatchEvent(new Event('change', { bubbles: true })); } });
// A wrong invite code must be correctable even when it came from the link.
new MutationObserver(() => { if (/invite code/.test($('logform').querySelector('.msg').textContent)) $('invitebox').hidden = false; }).observe($('logform').querySelector('.msg'), { childList: true });
addEventListener('hashchange', route); trail(); route();
if (!mem.invite && !$('invite').value) gate(true);
function shut() { $('inviteform').querySelector('button:not(.chip)').disabled = true; $('closed').hidden = false; $('closed').textContent = 'RealMarks isn’t open for new entries yet. You can look around.'; $('logform').querySelector('button:not(.chip)').disabled = true; }
$('funding').textContent = 'RealMarks takes no money from the AI companies it lists. If that ever changes, it will say so here.';
try {
  await record();
  $('runner').textContent = cfg.operator ? `This trial is run by ${cfg.operator}. Contact: ${cfg.contact}` : 'The person running this trial hasn’t been added yet.';
  if (!cfg.open) shut();
} catch (e) { if (!API || !SITEKEY) { shut(); $('reportform').querySelector('button:not(.chip)').disabled = true; $('runner').textContent = 'The person running this trial hasn’t been added yet.'; } $('list').innerHTML = `<p>${esc(e.message)}</p>`; }
