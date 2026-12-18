const $ = id => document.getElementById(id), TOMB = '†';
const H = {sum: k => [...k].reduce((s, c) => s + c.charCodeAt(0), 0), first: k => k.charCodeAt(0),
  poly: k => [...k].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7)};
const WORDS = 'apple bread chair dance eagle flame grape house ivory jelly knife lemon mango night olive piano queen river stone tiger uncle vivid water xenon yacht zebra cloud dream earth frost giant'.split(' ');
class T { // one hash table (chaining or linear probing)
  constructor(n, mode, fn, max) { Object.assign(this, {n, mode, fn, max, cnt: 0, coll: 0}); this.a = Array.from({length: n}, () => mode === 'chain' ? [] : null); }
  h(k) { return H[this.fn](k) % this.n; }
  find(k) { const h = this.h(k); let steps = 0;
    if (this.mode === 'chain') { const i = this.a[h].indexOf(k); return {i: i < 0 ? -1 : h, steps: i < 0 ? this.a[h].length : i + 1, h}; }
    let i = h; for (let m = 0; m < this.n; m++, i = (i + 1) % this.n) { if (this.a[i] === null) break; steps++; if (this.a[i] === k) return {i, steps, h}; }
    return {i: -1, steps, h}; }
  add(k) { const f = this.find(k); if (f.i >= 0) return {dup: true}; const h = f.h, probed = [];
    if (this.mode === 'chain') { if (this.a[h].length) probed.push(h); this.a[h].push(k); this.cnt++; if (probed.length) this.coll++; return {h, slot: h, probed}; }
    let i = h; while (this.a[i] !== null && this.a[i] !== TOMB) { probed.push(i); i = (i + 1) % this.n; }
    this.a[i] = k; this.cnt++; if (probed.length) this.coll++; return {h, slot: i, probed}; }
  del(k) { const f = this.find(k); if (f.i < 0) return false;
    if (this.mode === 'chain') this.a[f.i].splice(this.a[f.i].indexOf(k), 1); else this.a[f.i] = TOMB; this.cnt--; return true; }
  keys() { return this.mode === 'chain' ? this.a.flat() : this.a.filter(x => x !== null && x !== TOMB); }
  grow() { const ks = this.keys(); Object.assign(this, new T(this.n * 2 + 1, this.mode, this.fn, this.max)); ks.forEach(k => this.add(k)); }
}
const chip = (k, cls = '') => `<span style="--h:${(H.sum(String(k ?? '')) * 47) % 360}" class="c ${cls} ${k === TOMB ? 'tomb' : ''}" ${k && k !== TOMB ? `data-k="${k}"` : ''}>${k ?? ''}</span>`;
function render(t, el, hi = -1, probed = []) {
  el.innerHTML = t.a.map((b, i) => `<div class="b"><span class="i">${i}</span>` + (t.mode === 'chain'
    ? (b.length ? b.map((k, j) => chip(k, (j > 0 ? 'hit ' : '') + (i === hi && j === b.length - 1 ? 'new' : ''))).join('→') : chip(''))
    : chip(b, (probed.includes(i) ? 'hit ' : '') + (i === hi ? 'new' : ''))) + '</div>').join(''); }
function describe(k, r, t) { const raw = H[t.fn](k);
  return `hash("${k}") = ${raw}; ${raw} mod ${t.n} = ${r.h}. ` + (r.probed.length ? (t.mode === 'chain'
    ? `Collision: bucket ${r.h} is used, so "${k}" joins the chain.` : `Collision: slots ${r.probed.join(', ')} taken, so it lands in slot ${r.slot}.`) : `Slot ${r.h} was free.`); }

/* ---- Hash lab ---- */
let D, last = {slot: -1, probed: []};
const cfg = () => [+$('size').value, $('mode').value, $('fn').value, +$('max').value];
function stats() {
  const t = D; let longest = 0, bars;
  if (t.mode === 'chain') { bars = t.a.map(b => b.length); longest = Math.max(0, ...bars); }
  else { bars = t.a.map((k, i) => k === null || k === TOMB ? 0 : ((i - t.h(k) + t.n) % t.n) + 1); let run = 0;
    for (let i = 0; i < 2 * t.n; i++) { if (t.a[i % t.n] !== null) { run = Math.min(run + 1, t.n); longest = Math.max(longest, run); } else run = 0; } }
  $('stats').textContent = `Items ${t.cnt} · Slots ${t.n} · Load ${(t.cnt / t.n).toFixed(2)} · Collisions ${t.coll} · Longest ${t.mode === 'chain' ? 'chain' : 'cluster'} ${longest}`;
  const m = Math.max(1, ...bars); $('hist').innerHTML = bars.map(v => `<i style="height:${v / m * 100}%" title="${v}"></i>`).join('');
}
function draw() { render(D, $('tbl'), last.slot, last.probed); stats(); }
const say = m => $('msg').textContent = m;
function addKey(k) { const r = D.add(k); if (r.dup) return `"${k}" is already in the table. `; let m = describe(k, r, D); last = r;
  if (D.cnt / D.n > D.max) { const o = D.n; D.grow(); last = {slot: -1, probed: []}; m += ` Load passed ${D.max}: resized ${o} → ${D.n} slots and rehashed every key.`; } return m; }
function rebuild() { const ks = D ? D.keys() : []; D = new T(...cfg()); ks.forEach(k => { D.add(k); if (D.cnt / D.n > D.max) D.grow(); });
  last = {slot: -1, probed: []}; $('maxv').textContent = D.max; say(ks.length ? `Rebuilt with the new settings: ${ks.length} keys re-hashed.` : 'Empty table. Type a key and press Insert.'); draw(); }
$('ins').onclick = () => { const k = $('key').value.trim(); if (!k) return; say(addKey(k)); $('key').value = ''; $('live').textContent = ''; draw(); };
$('look').onclick = () => { const k = $('key').value.trim(); if (!k) return; const f = D.find(k);
  say(`Bucket ${f.h}: "${k}" ${f.i >= 0 ? 'found' : 'not found'} after checking ${f.steps} item(s).`); };
$('rnd').onclick = () => { const have = D.keys(), pick = WORDS.filter(w => !have.includes(w)).sort(() => Math.random() - .5).slice(0, 10);
  pick.forEach(addKey); say(`Added ${pick.length} random words. Check the collision count and the bars.`); draw(); };
$('rst').onclick = () => { D = new T(...cfg()); last = {slot: -1, probed: []}; say('Table cleared.'); draw(); };
$('key').oninput = e => { const k = e.target.value.trim(); $('live').textContent = k ? `Preview: hash("${k}") = ${H[D.fn](k)}, mod ${D.n} = bucket ${D.h(k)}` : ''; };
$('key').onkeydown = e => { if (e.key === 'Enter') $('ins').click(); };
$('tbl').onclick = e => { const c = e.target.closest('[data-k]'); if (!c) return; D.del(c.dataset.k); last = {slot: -1, probed: []};
  say(`Deleted "${c.dataset.k}".` + (D.mode === 'open' ? ' A † tombstone stays so later probes do not stop too early.' : '')); draw(); };
['mode', 'fn', 'size', 'max'].forEach(id => $(id).onchange = $(id).oninput = rebuild); rebuild();

/* ---- Step-through player (size 7, sum hash) ---- */
const SK = ['cat', 'dog', 'bat', 'rat', 'owl', 'fox']; let sp = 0, timer;
function stepView() {
  const mk = mode => { const t = new T(7, mode, 'sum', 9); let r; SK.slice(0, sp).forEach(k => r = t.add(k)); return [t, r]; };
  const [c, rc] = mk('chain'), [o, ro] = mk('open');
  render(c, $('st1'), rc ? rc.slot : -1); render(o, $('st2'), ro ? ro.slot : -1, ro ? ro.probed : []);
  if (!sp) { $('smsg').textContent = 'Press Next to insert "cat".'; return; }
  const k = SK[sp - 1], codes = [...k].map(x => x.charCodeAt(0));
  $('smsg').textContent = `Step ${sp}/6: "${k}" → ${codes.join(' + ')} = ${H.sum(k)}; ${H.sum(k)} mod 7 = ${rc.h}. ` +
    (rc.probed.length ? `COLLISION. Chaining: appended after the key in bucket ${rc.h}. Probing: slots ${ro.probed.join(', ')} are taken, so it wraps to slot ${ro.slot}.` : `Bucket ${rc.h} is free in both tables.`) + (sp === 6 ? ' Load = 6/7.' : '');
}
const go = d => { sp = Math.max(0, Math.min(6, sp + d)); stepView(); };
$('next').onclick = () => go(1); $('prev').onclick = () => go(-1);
$('sreset').onclick = () => { clearInterval(timer); $('play').textContent = '▶ Play'; sp = 0; stepView(); };
$('play').onclick = () => { if (timer) { clearInterval(timer); timer = 0; $('play').textContent = '▶ Play'; return; }
  if (sp === 6) sp = 0; $('play').textContent = '⏸ Pause'; go(1);
  timer = setInterval(() => { if (sp >= 6) { clearInterval(timer); timer = 0; $('play').textContent = '▶ Play'; } else go(1); }, 1400); };
stepView();

/* ---- Self-check quiz ---- */
const Q = [
 ['What does a hash function return for a key?', ['A bucket index (after mod)', 'The sorted position of the key', 'A random number each time'], 0, 'It maps the key to an index, usually via % table size.'],
 ['Two different keys land in the same bucket. This is called:', ['A resize', 'A collision', 'A load factor'], 1, 'Collisions are unavoidable, so every table needs a strategy for them.'],
 ['In linear probing, a collision at slot 4 makes us:', ['Append to a list at slot 4', 'Try slot 5, then 6, ...', 'Delete the old key'], 1, 'Chaining uses lists; probing walks to the next free slot.'],
 ['Why is the average lookup O(1) but the worst case O(n)?', ['Resizing is slow', 'All keys may collide into one bucket', 'Python is slow'], 1, 'With a bad hash (try First letter in the lab) one bucket holds nearly everything.'],
 ['When the load factor passes its limit, the table:', ['Is resized and keys are rehashed', 'Deletes old keys', 'Switches to sorting'], 0, 'Rehashing is needed because index = hash mod size changes with size.']];
$('quiz').innerHTML = Q.map((q, n) => `<div class="q"><b>${n + 1}. ${q[0]}</b>${q[1].map((o, i) => `<button data-n="${n}" data-i="${i}">${o}</button>`).join('')}<div class="fb" id="fb${n}"></div></div>`).join('');
$('quiz').onclick = e => { const b = e.target.closest('button'); if (!b) return; const n = +b.dataset.n, i = +b.dataset.i, q = Q[n];
  b.parentNode.querySelectorAll('button').forEach(x => x.classList.remove('ok', 'no'));
  b.classList.add(i === q[2] ? 'ok' : 'no'); $('fb' + n).textContent = (i === q[2] ? 'Correct. ' : 'Not quite. ') + q[3]; };
