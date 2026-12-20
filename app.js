{
const BANK = (window.BANK || []).slice().sort((a, b) => a.grade - b.grade || a.sem - b.sem || (a.track || '').localeCompare(b.track || ''));
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const app = $('#app');
const LEVEL = { 5: 'CEFR A2 · GSE 30–41', 6: 'CEFR A2/B1 · GSE 33–42', 7: 'CEFR A2+/B1 · GSE 34–44', 8: 'CEFR A2+/B1 · GSE 41–50', 9: 'CEFR B1/B1+ · GSE 43–55', 10: 'CEFR B1+', 11: 'CEFR B1+/B2', 12: 'CEFR B2' };
const SEC = { LST: 'الاستماع', RDG: 'القراءة', WRT: 'الكتابة', GRM: 'القواعد', VCB: 'المفردات', GRMVCB: 'القواعد والمفردات' };
const EN = { LST: 'Listening', RDG: 'Reading', WRT: 'Writing', GRM: 'Grammar', VCB: 'Vocabulary', GRMVCB: 'Grammar / Vocabulary' };
const WORDS = { 5: 'FIVE', 6: 'SIX', 7: 'SEVEN', 8: 'EIGHT', 9: 'NINE', 10: 'TEN', 11: 'ELEVEN', 12: 'TWELVE' };
const TYPES = { mcq: 'اختيار من متعدد', tf: 'صح / خطأ', pic: 'مطابقة صور', picq: 'اختيار صورة', match: 'مطابقة', cloze: 'نص بفراغات (اختيار)', short: 'إجابة قصيرة', fill: 'إكمال فراغ / ملاحظات', spell: 'كتابة الكلمة', write: 'كتابة' };
const GCOL = { 5: '#16a05a', 6: '#1c94dc', 7: '#ef5a3c', 8: '#7b5cf0', 9: '#e59a00', 10: '#0e9f9a', 11: '#e0457b', 12: '#0c5a45' };
const TRACK = { core: 'Core · أساسي', elective: 'Elective · اختياري' };
const paperName = p => `الصف ${p.grade} · الفصل ${p.sem === 1 ? 'الأول' : 'الثاني'}${p.track ? ' · ' + TRACK[p.track] : ''}`;
const parts = t => t.parts || [t];
let state = { mode: 'practice', ans: {}, rate: {}, done: false, sc: {} };
let sheetOn = false, curG = 0, dip = false;
const st = part => part._s || part.start || 1;
const TQ = p => p.track ? ` ‘${p.track === 'core' ? 'CORE' : 'ELECTIVE'}’` : '';
const ARW = { 90: 'ساعة ونصف', 120: 'ساعتان', 150: 'ساعتان ونصف', 180: 'ثلاث ساعات' };
const NUMW = n => { const o = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], t = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy']; n = Math.round(n); return n < 20 ? o[n] : t[Math.floor(n / 10)] + (n % 10 ? '-' + o[n % 10] : '') };
const GRPK = s => ({ LST: 'LISTENING', RDG: 'READING', WRT: 'WRITING' })[s] || (curG === 10 ? (s === 'VCB' ? 'VOCABULARY' : 'GRAMMAR') : curG >= 11 ? 'VOCABULARY/GRAMMAR' : 'GRM/VCB');
const ORD = ['', 'One', 'Two'], GW = { 5: 'FIVE', 6: 'SIX', 7: 'SEVEN', 8: 'EIGHT', 9: 'NINE', 10: 'TEN', 11: 'ELEVEN', 12: 'TWELVE' };
const bubR = s => sheetOn ? esc(s).replace(/the bubble/i, m => m + ' <i class="bi" aria-hidden="true"></i>') : esc(s);
let timerId = null;
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } } };
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2200) };
const norm = s => String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
const words = s => (String(s).trim().match(/[A-Za-z0-9'’-]+/g) || []).length;

/* ---------- item versions (5 per item): base item = version 1, window.VAR holds versions 2-5 ---------- */
const VAR = window.VAR || {};
const KW = k => (k || []).map(g => Array.isArray(g) ? g : String(g).split('|'));
const expandItem = (type, v) => {
  if (!Array.isArray(v)) return v;
  switch (type) {
    case 'mcq': return { q: v[0], o: v[1], a: v[2], why: v[3] };
    case 'tf': return { s: v[0], a: v[1], why: v[2] };
    case 'short': return { q: v[0], a: v[1], k: KW(v[2]) };
    case 'fill': return { s: v[0], a: v[1] };
    case 'cloze': return { o: v[0], a: v[1] };
    case 'picq': return { q: v[0], o: v[1].map(([e, l]) => ({ e, l })), a: v[2] };
    case 'spell': return { e: v[0], a: v[1], hint: v[2] || v[1] };
  }
  return v;
};
const views = {};
const verCount = p => { const V = VAR[p.id]; return V ? 1 + Math.max(0, ...Object.values(V).map(x => x.length)) : 1 };
function view(p) {
  if (!p) return p;
  if (views[p.id]) return views[p.id];
  const V = VAR[p.id];
  if (!V) return views[p.id] = p;
  const st = store.get('qb-v-' + p.id) || { m: 'r', k: {} };
  let changed = false;
  const pick = (slot, n) => {
    if (st.m !== 'r') return Math.min(+st.m, n - 1);
    if (st.k[slot] == null || st.k[slot] >= n) { st.k[slot] = Math.floor(Math.random() * n); changed = true }
    return st.k[slot];
  };
  const q = JSON.parse(JSON.stringify(p));
  q.tasks.forEach((t, ti) => parts(t).forEach((pt, pi) => {
    const ps = V[ti + '.' + pi];
    if (ps) { const k = pick(ti + '.' + pi, ps.length + 1); if (k) Object.assign(pt, ps[k - 1]) }
    (pt.items || []).forEach((it, ii) => {
      const iv = V[ti + '.' + pi + '.' + ii];
      if (iv) { const k = pick(ti + '.' + pi + '.' + ii, iv.length + 1); if (k) pt.items[ii] = Object.assign({}, it, expandItem(pt.type, iv[k - 1])) }
    });
  }));
  if (changed) store.set('qb-v-' + p.id, st);
  q.vmode = st.m;
  return views[p.id] = q;
}
const setVersion = (p, m) => { delete views[p.id]; store.set('qb-v-' + p.id, { m, k: {} }); store.set('qb-' + p.id, {}); render() };
/* ---------- rubric for writing (SAH five-level rating scale) ---------- */
const CRIT = g => [
  ['Task fulfilment & content', 'تحقيق المهمة وتغطية جميع النقاط المطلوبة'],
  ['Meaning is clear', 'وضوح المعنى'],
  ['Grammar & vocabulary', 'دقة القواعد وملاءمة المفردات'],
  ['Spelling & punctuation', 'الإملاء وعلامات الترقيم'],
  ['Organisation & layout for the text type', 'التنظيم والشكل المناسب لنوع النص' + (g >= 7 ? ' وأدوات الربط' : '')]
];

/* ---------- official marking notes and rating scales (MoE marking guides) ---------- */
const MARKNOTE = {
  objective: 'One mark each. Responses must be indicated clearly.',
  short: 'One mark each. Complete accuracy in grammar and spelling is not required, but answers must be clearly and convincingly correct. In general, apply the "not more than four words" rule; however, use common sense for slightly longer but obviously correct answers.',
  notes: 'One mark each. Accept notes that give the key information; complete sentences are not required.',
  exact: 'One mark each. Spelling must be correct.'
};
const markNote = part => part.type === 'short' ? (/heading/.test(part.rubric) ? MARKNOTE.notes : MARKNOTE.short) : part.type === 'fill' || part.type === 'spell' ? MARKNOTE.exact : MARKNOTE.objective;
const SCALES = {
  opinion: [
    'Expresses opinions in a lively, convincing way. Supports all points effectively with relevant evidence and detail. Very well-organised, clear and coherent. A varied range of grammar and vocabulary with a very good level of accuracy.',
    'Expresses opinions in a reasonably convincing way. Supports most points with relevant evidence and detail. Generally well-organised, mostly clear and coherent. A fair range of grammar and vocabulary with a good level of accuracy.',
    'Expresses opinions in a somewhat limited way. Inconsistent in supporting points with evidence. Poorly organised, but still reasonably clear. A limited range of grammar and vocabulary with a reasonable level of accuracy.',
    'Expresses opinions, but the result is clearly inadequate. Generally weak in supporting points. Lacks organisation and is sometimes unclear. A very limited range of grammar and vocabulary with frequent errors.',
    'Only a very feeble attempt to express opinions. No relevant support. Incoherent and confusing. Extremely limited grammar and vocabulary with frequent serious errors.'
  ],
  narrative: [
    'Tells the story fully and clearly, in a lively, interesting way, with appropriate detail. Very well-structured and coherent. A varied range of grammar and vocabulary with a very good level of accuracy.',
    'Tells the story clearly and is reasonably engaging. Generally good use of detail. Generally well-structured and mostly coherent. A fair range of grammar and vocabulary with a good level of accuracy.',
    'Conveys the main outline of the story, but only in a limited way. Somewhat limited detail. Language is limited in range and/or contains quite frequent errors.',
    'An attempt is made to tell the story, but important points are missing or unclear. Often poorly structured. A very limited range of language with many errors.',
    'A very feeble attempt to tell the story, with very little relevant content. Incoherent. Extremely limited or seriously distorted language.'
  ],
  general: [
    'Completes the task fully, in a clear and interesting way, covering all the required points. Very well-organised with an appropriate layout for the text type. A varied range of grammar and vocabulary with a very good level of accuracy.',
    'Completes the task well and covers most points. Generally well-organised and mostly clear. A fair range of grammar and vocabulary with a good level of accuracy.',
    'Completes the task in a limited way; some points are missing or unclear. Organisation is only partly effective. Noticeable errors in grammar and vocabulary.',
    'An attempt at the task, but the result is inadequate. Weak organisation makes it hard to follow. Frequent serious errors.',
    'A very feeble attempt with very little relevant content. Confused and disjointed. Extremely limited language.'
  ]
};
const genre = t => /^(Opinion|For and against)/i.test(t.title) ? 'opinion' : /^(Picture story|Narrative)/i.test(t.title) ? 'narrative' : 'general';
const scaleHTML = t => { const g = genre(t), m = t.marks; return `<div class="teach note q"><b>Rating scale (${g === 'opinion' ? 'opinion / argument' : g === 'narrative' ? 'narrative' : 'general task'}) – ${m} marks</b><div class="scroll"><table class="bp scale"><tbody>${SCALES[g].map((d, i) => `<tr><td class="m">${+(m * (5 - i) / 5).toFixed(1)}</td><td>${esc(d)}</td></tr>`).join('')}<tr><td class="m">0</td><td>No attempt at the task: irrelevant, hardly any writing, not in English, or complete nonsense.</td></tr></tbody></table></div><span class="wc">Two markers score independently; the final mark is the average.</span></div>` };

/* ---------- tolerant matching for short answers (spelling need not be perfect) ---------- */
const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length] };
const near = (s, w) => { w = norm(w); if (s.includes(w)) return true; if (w.includes(' ') || w.length < 5 || /\d/.test(w)) return false; const tol = w.length >= 9 ? 2 : 1; return s.trim().split(' ').some(x => Math.abs(x.length - w.length) <= tol && lev(x, w) <= tol || (x.length > w.length && lev(x.slice(0, w.length), w) <= tol && w.length >= 6)) };

/* ---------- speech for listening ---------- */
const speech = window.speechSynthesis;
let voices = [];
const loadVoices = () => { try { voices = (speech?.getVoices() || []).filter(v => /^en/i.test(v.lang)) } catch { } };
loadVoices(); try { speech?.addEventListener?.('voiceschanged', loadVoices) } catch { }
function play(script, btn) {
  if (!speech) { toast('القراءة الصوتية غير متاحة في هذا المتصفح، اضغط «النص المسموع» لقراءة النص'); return }
  if (speech.speaking) { speech.cancel(); btn.textContent = '▶ استمع (مرتين)'; return }
  const lines = String(script).split('\n').filter(Boolean);
  const who = {}; let n = 0;
  const seq = [];
  for (let r = 0; r < 2; r++) {
    lines.forEach(l => {
      const m = l.match(/^([A-Z][A-Za-z .]{0,20}):\s*(.*)$/);
      const sp = m ? m[1] : '_'; if (!(sp in who)) who[sp] = n++;
      seq.push({ t: m ? m[2] : l, v: who[sp] });
    });
    seq.push({ t: '', v: 0, pause: 1 });
  }
  btn.textContent = '■ إيقاف';
  let i = 0;
  const next = () => {
    if (i >= seq.length) { btn.textContent = '▶ استمع (مرتين)'; return }
    const s = seq[i++];
    if (s.pause) { setTimeout(next, i >= seq.length ? 0 : 2500); return }
    const u = new SpeechSynthesisUtterance(s.t);
    u.lang = 'en-GB'; u.rate = 0.9;
    if (voices.length) u.voice = voices[s.v % voices.length];
    u.pitch = s.v % 2 ? 0.8 : 1.1;
    u.onend = next; u.onerror = () => { btn.textContent = '▶ استمع (مرتين)' };
    speech.speak(u);
  };
  next();
}

/* ---------- renderers ---------- */
const passage = (tx, cls = '') => {
  if (!tx) return '';
  if (typeof tx === 'string') tx = { p: tx.split(/\n\n+/) };
  return `<div class="passage q ${cls}">${tx.title ? `<h4>${esc(tx.title)}</h4>` : ''}${tx.p.map((p, i) => `<p>${tx.num ? `<span class="pn">${tx.num[i] ?? ''}</span>` : ''}${esc(p).replace(/\n/g, '<br>')}</p>`).join('')}</div>`;
};
const listenBox = (script, id) => `<div class="listen"><span class="lb">Listening</span><button class="btn" data-play="${id}" type="button">▶ استمع (مرتين)</button><button class="btn ghost" data-trans="${id}" type="button">النص المسموع</button><div class="trans q" id="tr-${id}">${esc(script)}</div></div>`;
const letter = i => 'ABCDEFGHIJ'[i];

function itemHTML(p, part, it, id, n) {
  const a = state.ans[id];
  const sel = (v) => a === v ? 'true' : 'false';
  let body = '';
  const own = (it.script ? listenBox(it.script, id) : '') + (it.text ? passage(it.text) : '');
  switch (part.type) {
    case 'mcq': if (sheetOn && /_{2,}/.test(it.q) && it.o.length === 2) { const [pre, post] = String(it.q).split(/_{2,}/); body = `${own}<p class="stem gram"><span class="n">${n}.</span> ${esc(pre)}<span class="inl">${it.o.map((o, i) => `${i ? ' / ' : ''}<button class="opt ib" type="button" data-id="${id}" data-v="${i}" aria-pressed="${sel(i)}">${esc(o)}</button>`).join('')}</span> ________ ${esc(post || '')}</p>`; break }
      body = `${own}<p class="stem"><span class="n">${n}${sheetOn ? '.' : ''}</span>${esc(String(it.q).replace(/^\d+\.\s*/, ''))}</p><div class="opts ${it.o.join('').length > 60 ? 'col' : ''}">${it.o.map((o, i) => `<button class="opt" type="button" data-id="${id}" data-v="${i}" aria-pressed="${sel(i)}">${sheetOn ? '' : letter(i) + ') '}${esc(o)}</button>`).join('')}</div>`; break;
    case 'picq': body = `${own}<p class="stem"><span class="n">${n}${sheetOn ? '.' : ''}</span>${esc(String(it.q).replace(/^\d+\.\s*/, ''))}</p><div class="opts">${it.o.map((o, i) => `<button class="opt picopt" type="button" data-id="${id}" data-v="${i}" aria-pressed="${sel(i)}"><span class="e" aria-hidden="true">${o.e}</span><span>${letter(i)}) ${esc(o.l)}</span></button>`).join('')}</div>`; break;
    case 'tf': body = `${own}<p class="stem"><span class="n">${n}${sheetOn ? '.' : ''}</span>${esc(it.s)}</p><div class="opts">${[['T', 'True'], ['F', 'False']].map(([v, l]) => `<button class="opt" type="button" data-id="${id}" data-v="${v}" aria-pressed="${sel(v)}">${l}</button>`).join('')}</div>`; break;
    case 'pic': case 'match': { const lg = part.items.some(i => String(i.t || '').length > 16); const vp = sheetOn && part.opts.every(o => o.t && !o.e) && part.items.every(i => i.e); body = `${it.text && !sheetOn ? passage(it.text) : ''}${lg && !/excerpt/i.test(part.rubric || '') ? `<p class="stem gstem">${esc(it.t)}</p>` : ''}<div class="grow"><span class="n">${n}.</span><span class="gl">${sheetOn && it.text ? esc(typeof it.text === 'string' ? it.text : it.text.p.join(' ')) : vp ? '' : lg ? '' : it.t ? esc(it.t) : it.e ? `<span style="font-size:32px" aria-hidden="true">${it.e}</span>` : ''}</span>${part.opts.map(o => `<button class="opt bub" type="button" data-id="${id}" data-v="${o.k}" aria-pressed="${sel(o.k)}" aria-label="${n}: ${esc(o.k)}"></button>`).join('')}</div>`; break; }
    case 'short': body = `${own}<p class="stem"><span class="n">${n}${sheetOn ? '.' : ''}</span>${esc(String(it.q).replace(/^\d+\.\s*/, ''))}</p><input class="tx" id="in-${id}" data-id="${id}" value="${esc(a || '')}" autocomplete="off" aria-label="Answer ${n}">`; break;
    case 'fill': body = `${own}<p class="stem"><span class="n">${n}${sheetOn ? '.' : ''}</span>${esc(it.s).replace('___', `<input class="tx gapin" id="in-${id}" data-id="${id}" value="${esc(a || '')}" autocomplete="off" aria-label="Gap ${n}">`)}</p>`; break;
    case 'spell': body = `<p class="stem"><span class="n">${n}${sheetOn ? '.' : ''}</span><span class="e" style="font-size:44px" aria-hidden="true">${it.e}</span></p><div class="letters" data-spell="${id}">${[...it.a].map((c, i) => `<input id="in-${id}-${i}" maxlength="1" value="${esc((a || '')[i] || '')}" aria-label="letter ${i + 1}" autocomplete="off">`).join('')}</div>`; break;
  }
  const key = keyText(part, it);
  const acc = part.type === 'short' && it.k ? `<br><b>Marking guide:</b> accept any answer that contains ${it.k.map(g => '(' + g.map(esc).join(' / ') + ')').join(' + ')}` : part.type === 'fill' && it.a.length > 1 ? `<br><b>Marking guide:</b> accept any 1 of these.` : '';
  return `<div class="it" id="it-${id}">${body}<div class="fb"><span class="res-l"></span> ${it.why ? `<span>${esc(it.why)}</span>` : ''}</div></div>`;
}
function keyText(part, it) {
  switch (part.type) {
    case 'mcq': return letter(it.a) + ') ' + it.o[it.a];
    case 'picq': return letter(it.a) + ') ' + it.o[it.a].l;
    case 'tf': return it.a === 'T' ? 'True' : 'False';
    case 'pic': case 'match': { const o = part.opts.find(o => o.k === it.a); return it.a + (o && o.t ? ' – ' + o.t : o && o.l ? ' – ' + o.l : '') }
    case 'short': return it.a;
    case 'fill': return it.a.join(' / ');
    case 'spell': return it.a;
  }
  return '';
}
function clozeHTML(part, base) {
  let k = 0;
  if (sheetOn) {
    const s0 = st(part);
    const txt = esc(part.text).replace(/\[(\d+)\]/g, () => `<b class="gn">(${s0 + k++})</b> ________`).replace(/\n/g, '<br>');
    const why = part.items.filter(i => i.why).map(it => `<li>${esc(it.why)}</li>`).join('');
    return `<div class="passage q cloze">${txt}</div><div class="items q t-cl">${part.items.map((it, i) => { const id = `${base}-${i}`, a = state.ans[id]; return `<div class="it" id="it-${id}"><div class="clrow"><span class="n">${s0 + i}.</span><div class="opts">${it.o.map((o, j) => `<button class="opt" type="button" data-id="${id}" data-v="${j}" aria-pressed="${a === j}">${esc(o)}</button>`).join('')}</div></div><div class="fb"><span class="res-l"></span></div></div>` }).join('')}</div>${why ? `<div class="fb q"><ol>${why}</ol></div>` : ''}`;
  }
  const html = esc(part.text).replace(/\[(\d+)\]/g, () => {
    const i = k++, it = part.items[i], id = `${base}-${i}`, a = state.ans[id];
    return `<span class="it" id="it-${id}" style="display:inline;padding:2px 4px;border-radius:8px"><span class="gn">(${i + 1})</span> <select class="gs" data-id="${id}" id="in-${id}" aria-label="Gap ${i + 1}"><option value="">……</option>${it.o.map((o, j) => `<option value="${j}" ${a === j ? 'selected' : ''}>${letter(j)}) ${esc(o)}</option>`).join('')}</select></span>`;
  }).replace(/\n/g, '<br>');
  const key = part.items.map((it, i) => `${i + 1}. ${it.o[it.a]}`).join('   ');
  const why = part.items.filter(i => i.why).map((it, i) => `<li>${esc(it.why)}</li>`).join('');
  return `<div class="passage q cloze">${html}</div>${why ? `<div class="fb q"><ol>${why}</ol></div>` : ''}`;
}
function wPrompt(p, part) {
  const m = part.min, mw = m ? ` Write at least <b>${m} words</b>.` : '', P = s => `<p><i>${s}</i></p>`;
  const task = /email|letter|reply|article|magazine|website|report|review|story that|story about|story with/i.test(part.prompt || '') || part.input;
  let h = '';
  if (part.pics) h = P(`Write a story of at least <b>${m} words</b> based on the following pictures.${part.vocab ? ' You can use the words in the box to help you.' : ''} You can also put in more details to make your story lively and interesting.`) + `<div class="pics wpics">${part.pics.map((x, i) => `<div class="pic"><div class="k">${i + 1}.</div><div class="e" aria-hidden="true">${x.e}</div></div>`).join('')}</div>` + (part.vocab ? `<div class="wbox">${part.vocab.map(v => `<span>${esc(v)}</span>`).join('')}</div>` : '');
  else if (part.data) h = P(m ? `Write a text including all the information in the ${part.chart ? 'chart' : 'table'} below.${mw}` : `Write a paragraph. Use ALL the information in the fact file below.`) + `<p><b>${esc(part.prompt)}</b></p>` + (part.chart ? chartHTML(part.data) : dataTable(part.data));
  else if (task) h = P(`Complete the following task.${mw}`) + (part.input ? passage(part.input) : '') + `<p><b>Task:</b> ${esc(part.prompt)}</p>`;
  else h = P(dip ? `Write at least <b>${m} words</b> on the following topic:` : curG === 11 && p.track === 'core' ? `Write an informative text of at least <b>${m} words</b> on the following topic:` : `Write a text of at least <b>${m} words</b> on the following topic:`) + `<p class="topic">${esc(part.prompt)}</p>`;
  if (part.points) h += P(part.points.every(x => /\?\s*$/.test(x)) ? 'Use these questions to plan your writing:' : 'Include the following points:') + `<ul>${part.points.map(x => `<li><i>${esc(x)}</i></li>`).join('')}</ul>`;
  if (part.vocab && !part.pics) h += P('You can use these words:') + `<div class="wbox">${part.vocab.map(v => `<span>${esc(v)}</span>`).join('')}</div>`;
  if (curG < 10) h += P('Your writing should be <b>clear</b> and <b>organised</b>.');
  return `<div class="wprompt">${h}</div>`;
}
function writeHTML(p, t, part, id) {
  const a = state.ans[id] || '';
  const r = state.rate[id] || {};
  const crit = CRIT(p.grade);
  return `<div class="q">
  ${sheetOn ? wPrompt(p, part) : `${part.input ? passage(part.input) : ''}
  ${part.prompt ? `<div class="passage"><p><b>${esc(part.prompt)}</b></p>${part.points ? `<ul>${part.points.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${part.data ? (part.chart ? chartHTML(part.data) : dataTable(part.data)) : ''}${part.vocab ? `<p><b>Useful words:</b> ${part.vocab.map(esc).join(' · ')}</p>` : ''}${part.pics ? `<div class="pics">${part.pics.map((x, i) => `<div class="pic"><div class="e" aria-hidden="true">${x.e}</div><div class="k">${i + 1}</div><div class="l">${esc(x.l)}</div></div>`).join('')}</div>` : ''}${part.min ? `<p>Write at least <b>${part.min}</b> words.</p>` : ''}</div>` : ''}`}
  <textarea class="tx" id="in-${id}" data-id="${id}" aria-label="Your writing" placeholder="Write your answer here…">${esc(a)}</textarea>
  ${sheetOn && !dip ? `<table class="mk3"><tr><th>Marker A</th><th>Marker B</th><th>Average</th></tr><tr><td></td><td></td><td id="wa-${id}"></td></tr></table>` : ''}
  <div class="wc" id="wc-${id}">${words(a)}${part.min ? ' / ' + part.min : ''} words</div>
  ${part.tips ? `<div class="note" dir="rtl"><b>نصائح:</b> <span dir="ltr">${part.tips.map(esc).join(' · ')}</span></div>` : ''}
  <div class="chk"><button class="btn ghost" type="button" data-model="${id}">نموذج إجابة</button></div>
  <div class="model passage" id="md-${id}"><h4>Model answer (${words(part.model)} words)</h4><p>${esc(part.model)}</p></div>
  <div class="rate" dir="rtl"><p style="margin:12px 0 0"><b>التقييم الذاتي وفق مقياس التقدير الخماسي (1–5)</b> — قيّم كتابتك بعد مقارنتها بالنموذج. الدرجة من ${t.marks}.</p>
  ${crit.map(([en, ar], ci) => `<div class="row"><div><div>${ar}</div><div class="wc">${en}</div></div><div class="lv">${[1, 2, 3, 4, 5].map(v => `<button type="button" data-rate="${id}" data-c="${ci}" data-v="${v}" aria-pressed="${r[ci] === v}" aria-label="${en} ${v}">${v}</button>`).join('')}</div></div>`).join('')}
  <div class="score" id="ws-${id}"></div></div></div>`;
}
const chartHTML = d => {
  const num = s => parseFloat(String(s).replace(/[,%]/g, '')) || 0;
  const rows = d.slice(1).filter(r => !/^total$/i.test(r[0])), heads = d[0].slice(1);
  const cols = heads.map((h, j) => j).filter(j => !/percent/i.test(heads[j]) || heads.length === 1);
  const max = Math.max(...rows.flatMap(r => cols.map(j => num(r[j + 1]))));
  const C = ['#1c94dc', '#e59a00', '#7b5cf0'];
  return `<figure class="chart" dir="ltr"><figcaption>${esc(d[0][0])}</figcaption>${cols.length > 1 ? `<p class="key">${cols.map((j, k) => `<span><i style="background:${C[k]}"></i>${esc(heads[j])}</span>`).join('')}</p>` : ''}
  ${rows.map(r => `<div class="grp"><b>${esc(r[0])}</b>${cols.map((j, k) => `<div class="br"><span style="width:${num(r[j + 1]) / max * 100}%;background:${C[k]}"></span><em>${esc(r[j + 1])}${heads.length > cols.length && k === 0 ? ' (' + esc(r[r.length - 1]) + ')' : ''}</em></div>`).join('')}</div>`).join('')}${d.slice(1).filter(r => /^total$/i.test(r[0])).map(r => `<p class="tot">${esc(r[0])}: ${r.slice(1).map((v, j) => esc(heads[j]) + ' = ' + esc(v)).join(' · ')}</p>`).join('')}</figure>`;
};
const dataTable = d => `<div class="scroll"><table class="bp"><thead><tr>${d[0].map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${d.slice(1).map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

function partHTML(p, t, ti, part, pi) {
  const base = `${p.id}-${ti}-${pi}`;
  let h = `<div class="part" data-part="${base}"><p class="rubric q">${t.parts && part.label ? `<b>${esc(part.label)}:</b> ` : ''}${part.type === 'write' ? (sheetOn ? '' : 'Read the task carefully and write your answer.') : bubR(part.rubric)}${part.ar ? `<span class="ar">${esc(part.ar)}</span>` : ''}</p>`;
  if (part.script) h += listenBox(part.script, base);
  if (part.text && part.type !== 'cloze') h += passage(part.text);
  if (part.type === 'pic' || part.type === 'match') {
    const vp = sheetOn && part.opts.every(o => o.t && !o.e) && part.items.every(i => i.e);
    if (vp) h += `<div class="pics q">${part.items.map((it, ii) => `<div class="pic"><div class="k">${st(part) + ii}.</div><div class="e" aria-hidden="true">${it.e}</div></div>`).join('')}</div>`;
    else if (part.opts.some(o => o.e && !o.t)) h += `<div class="pics q">${part.opts.map(o => `<div class="pic"><div class="e" aria-hidden="true">${o.e}</div><div class="k">${o.k}${sheetOn ? '.' : ''}</div><div class="l">${esc(o.l || '')}</div></div>`).join('')}</div>`;
    else if (/excerpt/i.test(part.rubric || '')) h += `<div class="twocol q"><div class="colA"><div class="ch"><span>No</span><span>A</span></div>${part.items.map((it, ii) => `<div class="cr"><span class="ck">${st(part) + ii}</span><span>${esc(it.t)}</span></div>`).join('')}</div><div class="colB"><div class="ch"><span></span><span>B</span></div>${part.opts.map(o => `<div class="cr"><span class="ck">${esc(o.k)}</span><span>${esc(o.t)}</span></div>`).join('')}</div></div>`;
    else h += `<div class="passage q">${part.opts.map(o => `<p><span class="pn">${o.k}</span>${esc(o.t)}</p>`).join('')}</div>`;
  }
  if (part.type === 'cloze') h += clozeHTML(part, base);
  else if (part.type === 'write') h += writeHTML(p, t, part, base);
  else if (part.type === 'pic' || part.type === 'match') h += (part.items.some(i => i.script) ? `<div class="glisten q">${part.items.map((it, ii) => it.script ? listenBox(it.script, `${base}-${ii}`).replace('<span class="lb">Listening</span>', `<span class="lb">Item ${st(part) + ii}</span>`) : '').join('')}</div>` : '') + `<div class="items grid q${sheetOn && part.items.some(i => i.text) ? ' wide' : ''}" style="--k:${part.opts.length};--sw:${part.items.some(i => String(i.t || '').length > 16) ? 0 : Math.max(0, ...part.items.map(it => String(it.t || (it.e ? 'xx' : '')).length)) * 0.6}em">${sheetOn && part.opts.some(o => o.e) ? '<div class="gcap">Pictures</div>' : ''}<div class="ghead" aria-hidden="true">${sheetOn ? `<span class="ghl">${part.items.some(i => i.text) ? 'Texts' : part.items.some(i => i.script) ? 'Text' : ''}</span>` : ''}<div class="gbox">${part.opts.map(o => `<b>${esc(sheetOn && o.t && !o.e && part.items.every(i => i.e) ? o.t : o.k)}</b>`).join('')}</div></div>${part.items.map((it, ii) => itemHTML(p, part, it, `${base}-${ii}`, st(part) + ii)).join('')}</div>`;
  else h += `${sheetOn && part.type === 'tf' ? '<div class="tfh q"><span>Statements</span><b>True</b><b>False</b></div>' : ''}<div class="items q${sheetOn ? ' t-' + part.type : ''}">${part.items.map((it, ii) => itemHTML(p, part, it, `${base}-${ii}`, st(part) + ii)).join('')}</div>`;
  if (part.type !== 'write') h += `<div class="chk"><button class="btn" type="button" data-check="${base}">تحقّق من الإجابات</button><span class="score" id="sc-${base}"></span><button class="btn ghost" type="button" data-reset="${base}">إعادة</button></div>`;
  return h + '</div>';
}
function heading(t) {
  const n = (String(t.label || '').match(/\((\d)\)/) || [])[1], ps = parts(t), first = st(ps[0]);
  const count = ps.reduce((a, x) => a + (x.items ? x.items.length : 0), 0);
  if (dip) return `${EN[t.sec] || t.sec}${n ? ' ' + n : ''}${count ? ` (Items ${first} – ${first + count - 1})` : ''}`;
  return `${sheetOn ? (t.sec === 'GRMVCB' ? 'GRAMMAR/VOCABULARY' : (EN[t.sec] || t.sec).toUpperCase()) : EN[t.sec] || t.sec}${n ? ' ' + n : ''}${count ? ` (Items ${first}–${first + count - 1})` : ''}`;
}
function taskHTML(p, t, ti) {
  return `<article class="task ${t.sec}" id="${p.id}-t${ti + 1}">${sheetOn ? (dip ? `<div class="rh dip"><span>Diploma, English ${p.track === 'core' ? "'Core'" : "'Elective'"}, Semester ${ORD[p.sem]}</span><span>Practice Test</span></div>` : `<div class="rh"><span>ENGLISH${TQ(p)}, GRADE ${p.grade}, SEMESTER ${ORD[p.sem].toUpperCase()}</span><span>PRACTICE TEST</span></div>`) : ''}<header><span class="sk">${esc(heading(t))}</span><h3>${esc(t.title)}</h3><span class="mk">(${t.marks} marks)</span></header>
  <p class="spec">SAH spec: ${esc(t.spec)}</p>
  ${t.unit ? `<p class="unit"><span>من الكتاب المدرسي</span> <bdi dir="ltr">${esc(t.unit)}</bdi></p>` : ''}
  ${t.intro || (t.parts && t.sec === 'RDG') ? `<p class="rubric q intro">${esc(t.intro || 'Read the text. Then, complete the tasks.')}</p>` : ''}
  ${t.parts && t.script ? listenBox(t.script, `${p.id}-${ti}`) : ''}
  ${t.parts && t.text ? passage(t.text) : ''}
  ${parts(t).map((part, pi) => partHTML(p, t, ti, part, pi)).join('')}
  </article>`;
}

/* ---------- scoring ---------- */
function checkItem(part, it, id) {
  const a = state.ans[id];
  switch (part.type) {
    case 'mcq': case 'picq': case 'cloze': return a === it.a;
    case 'tf': case 'pic': case 'match': return a === it.a;
    case 'short': { const s = ' ' + norm(a) + ' '; return !!a && it.k.every(g => g.some(w => near(s, w))) }
    case 'fill': return !!a && it.a.some(x => norm(x) === norm(a));
    case 'spell': return norm(a) === norm(it.a);
  }
  return false;
}
function scorePart(p, t, part, base, reveal) {
  if (part.type === 'write') {
    const r = state.rate[base] || {}, vals = Object.values(r);
    const sc = vals.length === 5 ? Math.round(vals.reduce((x, y) => x + y, 0) / 25 * t.marks * 2) / 2 : null;
    const el = $(`#ws-${base}`); if (el) el.textContent = sc == null ? 'قيّم المعايير الخمسة لتحصل على درجتك.' : `درجتك التقديرية: ${sc} / ${t.marks}`;
    if (sc != null) { state.sc[base] = sc; const wa = $(`#wa-${base}`); if (wa) wa.textContent = sc; updSheet(p) }
    return { s: sc || 0, m: t.marks, rated: sc != null };
  }
  let s = 0;
  part.items.forEach((it, ii) => {
    const id = `${base}-${ii}`, ok = checkItem(part, it, id), el = $(`#it-${id}`);
    s += ok ? 1 : 0;
    if (reveal && el) {
      el.classList.toggle('ok', ok); el.classList.toggle('bad', !ok); el.classList.add('show');
      const l = el.querySelector('.res-l'); if (l) l.innerHTML = ok ? '<b class="okt">✓ صحيح</b>' : `<b class="not">✗ الإجابة الصحيحة:</b> <span class="q" style="display:inline">${esc(keyText(part, it) || (it.o ? it.o[it.a] : ''))}</span>`;
      el.querySelectorAll('.opt').forEach(b => { const v = b.dataset.v; b.classList.toggle('right', String(v) === String(it.a)) });
    }
  });
  if (reveal) { state.sc[base] = s; updSheet(p); const e = $(`#sc-${base}`); if (e) e.textContent = `${s} / ${part.items.length}`; const pe = document.querySelector(`[data-part="${base}"]`); pe?.querySelector('.fb.q')?.classList.add('show'); pe?.classList.add('show') }
  return { s, m: part.items.length };
}
function updSheet(p) {
  if (!sheetOn) return;
  let tot = 0, any = false, all = true;
  const gs = [...new Set(p.tasks.map(t => GRPK(t.sec)))];
  gs.forEach(g => {
    let s = 0, done = 0, n = 0;
    p.tasks.forEach((t, ti) => { if (GRPK(t.sec) !== g) return; parts(t).forEach((pt, pi) => { n++; const v = state.sc[`${p.id}-${ti}-${pi}`]; if (v != null) { s += v; done++ } }) });
    const k = g.replace('/', ''), full = done === n;
    if (done) { any = true; tot += s }
    if (!full) all = false;
    const ss = $(`#ss-${k}`); if (ss) ss.textContent = full ? s : '';
    const en = $(`#en-${k}`), ew = $(`#ew-${k}`); if (en) en.textContent = full ? s : ''; if (ew) ew.textContent = full ? NUMW(s) : '';
  });
  const en = $('#en-TOTAL'), ew = $('#ew-TOTAL'); if (en) en.textContent = all ? tot : ''; if (ew) ew.textContent = all ? NUMW(tot) : '';
}
function resetPart(base) {
  Object.keys(state.ans).filter(k => k.startsWith(base + '-') || k === base).forEach(k => delete state.ans[k]);
  delete state.rate[base]; save(); const y = scrollY; render(); scrollTo(0, y);
}

/* ---------- views ---------- */
function home(sub) {
  const gs = [...new Set(BANK.map(p => p.grade))];
  const NAMES = { 5: 'الخامس', 6: 'السادس', 7: 'السابع', 8: 'الثامن', 9: 'التاسع', 10: 'العاشر', 11: 'الحادي عشر', 12: 'الثاني عشر' };
  const semName = s => 'الفصل ' + (s === 1 ? 'الأول' : 'الثاني');
  const links = g => BANK.some(p => p.grade === g && p.track)
    ? [1, 2].map(s => `<div class="row2"><span>${semName(s)}</span>${BANK.filter(p => p.grade === g && p.sem === s).map(p => `<a href="#${p.id}">${p.track === 'core' ? 'أساسي' : 'اختياري'}</a>`).join('')}</div>`).join('')
    : BANK.filter(p => p.grade === g).map(p => `<a href="#${p.id}"><span>${semName(p.sem)}</span><small dir="ltr">${p.time} min</small></a>`).join('');
  const ICON = {
    practice: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#16a05a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>',
    exam: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1c94dc" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/></svg>',
    teacher: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#e59a00" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V2.5h6V4M8.5 11h7M8.5 15h4.5"/></svg>' };
  const hero = `<section class="hero band"><div class="wrap"><div>
  <h1>تدرّب على اختبارك النهائي</h1>
  <p class="lead">أوراق اختبار تجريبية مبنية على جدول مواصفات الاختبار النهائي في وثيقة تقويم تعلّم الطلبة (SAH) ووحدات الكتاب المدرسي، مع تصحيح فوري ومفتاح إجابة للمعلم.</p>
  <div class="cta">${sub ? '<a class="chunk" href="#home">تصفّح أوراق الإنجليزية</a>' : `<a class="chunk" href="#grades">اختر صفّك</a><a class="chunk alt" href="#bank">تصفّح كل المهام</a>`}</div>
  <nav class="subj" aria-label="المواد"><a href="#home"${sub ? '' : ' aria-current="page"'}>اللغة الإنجليزية</a><a href="#ar"${sub ? ' aria-current="page"' : ''}>اللغة العربية<small>قريبًا</small></a></nav>
  </div><div><figure class="photo"><img src="img/student.jpg" width="1344" height="756" alt="طالب عُماني يدرس على مكتبه أمام حاسوب محمول ودفتر"><div class="dscore" aria-hidden="true"><b>38</b>/40<small>Grade 9 · Semester 1</small></div></figure></div></div></section>`;
  if (sub) {
    app.innerHTML = hero + `<section class="band"><div class="wrap"><div class="soonbox"><div class="ic" style="width:64px;height:64px;border-radius:20px;background:var(--gold);display:grid;place-items:center;font-size:30px;font-weight:700;color:#3b2a00">ع</div><div><h2 class="sec" style="margin-bottom:6px">اللغة العربية قريبًا</h2><p style="margin:0;color:var(--soft)">ستُضاف أوراق اللغة العربية بالطريقة نفسها: جدول المواصفات، والتدريب، والاختبار التجريبي، ووضع المعلم.</p></div></div></div></section>`;
    return;
  }
  app.innerHTML = hero + `<section class="band" id="grades"><div class="wrap">
  <h2 class="sec">اختر صفّك</h2>
  <div class="grades">${gs.map(g => `<div class="gc" style="--c:${GCOL[g]}"><div class="top"><span class="num">${g}</span><div><h3>الصف ${NAMES[g]}</h3><span class="lvl" dir="ltr">${esc(LEVEL[g] || '')}</span></div></div><div class="ps">${links(g)}</div></div>`).join('')}</div>
  </div></section>
  <section class="band" style="padding-top:0"><div class="wrap"><h2 class="sec">طريقتان لاستخدام كل ورقة</h2>
  <div class="feat">
  <div><span class="ic">${ICON.practice}</span><h3>تدريب</h3><p>أجب عن كل مهمة واضغط «تحقّق» لترى الصحيح والخطأ مع سبب كل إجابة.</p></div>
  <div><span class="ic">${ICON.exam}</span><h3>اختبار تجريبي</h3><p>مؤقّت بزمن الاختبار الرسمي، والنتيجة في النهاية موزّعة على المهارات.</p></div>
  </div></div></section>`;
}
function paper(p, focus) {
  clearInterval(timerId);
  const saved = store.get('qb-' + p.id) || {};
  state.ans = saved.ans || {}; state.rate = saved.rate || {}; state.done = false;
  const secs = [...new Set(p.tasks.map(t => t.sec))];
  const COL = { LST: 'var(--lst)', RDG: 'var(--rdg)', WRT: 'var(--wrt)', GRM: 'var(--grm)', VCB: 'var(--grm)', GRMVCB: 'var(--grm)' };
  const sheet = secs.map(s => [EN[s] || s, p.tasks.filter(t => t.sec === s).reduce((a, t) => a + t.marks, 0), COL[s] || '#ccc']);
  document.body.classList.toggle('ar-subj', p.subject === 'ar');
  sheetOn = p.subject !== 'ar'; curG = p.grade; dip = sheetOn && p.grade === 12; document.body.classList.toggle('sheet', sheetOn); document.body.classList.toggle('dip', dip); state.sc = {};
  { let c = 1, g0 = null; p.tasks.forEach(t => { const g = GRPK(t.sec); if (!dip && g !== g0) { c = 1; g0 = g } parts(t).forEach(x => { if (sheetOn && x.items && x.type !== 'write') { x._s = c; c += x.items.length } else delete x._s }) }) }
  const modesH = `<div class="modes" role="group" aria-label="mode"><button type="button" data-mode="practice">تدريب</button><button type="button" data-mode="exam">اختبار تجريبي</button></div>
  ${verCount(p) > 1 ? `<div class="vers" role="group" aria-label="النموذج"><span>النموذج</span><button type="button" data-ver="r" aria-pressed="${p.vmode === 'r'}">عشوائي</button>${Array.from({ length: verCount(p) }, (_, i) => `<button type="button" data-ver="${i}" aria-pressed="${String(p.vmode) === String(i)}">${i + 1}</button>`).join('')}<button type="button" class="rr" data-reroll="1">نموذج جديد ↻</button></div>` : ''}`;
  const grp = [...new Set(p.tasks.map(t => GRPK(t.sec)))].map(g => [g, p.tasks.filter(t => GRPK(t.sec) === g).reduce((x, t) => x + t.marks, 0)]);
  const hrs = p.time / 60, tm = (Math.floor(hrs) ? Math.floor(hrs) : '') + (p.time % 60 === 30 ? '½' : '') + (hrs <= 1 ? ' hour' : ' hours');
  const coverSheet = `<section class="band sheetcover"><div class="wrap"><div class="sctools">${modesH}</div>
  <div class="page cov" dir="ltr"><h2>ENGLISH LANGUAGE TEST</h2><h2>GRADE ${GW[p.grade]}${TQ(p)}</h2><p class="sem">Semester ${ORD[p.sem]} · Practice Test</p>
  <div class="cbox"><p><span>Write your answers on the Test Paper</span>${p.grade >= 10 ? `<span>Total Marks: ${p.marks}</span>` : ''}</p><p><span>Time: ${tm}</span><span>Items: ${p.tasks.reduce((x, t) => x + parts(t).reduce((y, q) => y + (q.items ? q.items.length : 1), 0), 0)}</span></p></div>
  <div class="scroll"><table class="eltab"><thead><tr><th rowspan="2" colspan="2">ELEMENT</th><th colspan="2">Marks</th><th colspan="2">Signature with Name</th></tr><tr><th>In Numbers</th><th>In Words</th><th>First Marker</th><th>Second Marker</th></tr></thead><tbody>
  ${grp.map(([g, m]) => `<tr><th>${g.length > 12 ? g.replace('/', '/<br>') : g}</th><td class="mx">${m}</td><td id="en-${g.replace('/', '')}"></td><td id="ew-${g.replace('/', '')}"></td><td></td><td></td></tr>`).join('')}
  <tr class="tot"><th>TOTAL</th><td class="mx">${p.marks}</td><td id="en-TOTAL"></td><td id="ew-TOTAL"></td><td></td><td></td></tr></tbody></table></div></div></div></section>`;
  const nItems = p.tasks.reduce((x, t) => x + parts(t).reduce((y, q) => y + (q.items ? q.items.length : 1), 0), 0);
  const dipCover = `<section class="band sheetcover"><div class="wrap"><div class="sctools">${modesH}</div>
  <div class="page cov dipcov" dir="rtl"><h2>اختبار تدريبي على نمط امتحان دبلوم التعليم العام</h2><p class="sem">الفصل الدراسي ${p.sem === 1 ? 'الأول' : 'الثاني'}</p>
  <div class="dbox"><p><b><u>تنبيه:</u></b></p><ul><li>المادة: <bdi dir="ltr">English Language ${p.track === 'core' ? "'Core'" : "'Elective'"}</bdi></li><li>زمن الإجابة: ${ARW[p.time] || p.time + ' دقيقة'}.</li><li>عدد البنود: (${nItems}) بندًا، والدرجة الكلية: ${p.marks} درجة.</li><li>الإجابة في الورقة نفسها.</li></ul></div>
  <div class="dbox"><p><b><u>تعليمات مهمة:</u></b></p><ul><li>يقوم المتقدم بالإجابة عن أسئلة الاختيار من متعدد بتظليل الشكل (<i class="bi"></i>) وفق النموذج الآتي:</li></ul>
  <p class="dex">س – عاصمة سلطنة عمان هي: <span><i class="bi"></i> القاهرة</span><span><i class="bi"></i> الدوحة</span><span><i class="bi on"></i> مسقط</span><span><i class="bi"></i> أبوظبي</span></p>
  <p><b>ملاحظة:</b> تظليل الشكل يكون كاملًا، وعند الخطأ امسح بعناية لإجراء التغيير.</p></div></div></div></section>`;
  app.innerHTML = `${dip ? dipCover : sheetOn ? coverSheet : `<section class="ph band" style="--c:${GCOL[p.grade]}"><div class="wrap cover"><div>
  <div class="head"><span class="num">${p.grade}</span><div><p class="eng" dir="ltr" style="text-align:right">${p.subject === 'ar' ? 'Arabic' : 'English'} language test${p.track ? ' · ' + (p.track === 'core' ? 'Core' : 'Elective') : ''} · Grade ${p.grade} · Semester ${p.sem}</p>
  <h1>${esc(paperName(p))}</h1></div></div>
  <div class="meta"><span><b>${p.time}</b> دقيقة</span><span><b>${p.tasks.length}</b> مهام</span><span dir="ltr">${esc(LEVEL[p.grade] || '')}</span></div>
  ${modesH}
  </div>
  <div class="mix" aria-label="Marks by skill">${sheet.map(([k, m, c]) => `<div class="sk" style="--k:${c}"><i></i><div><span>${k}</span><b>${m}</b></div></div>`).join('')}<div class="tot"><span>Total</span><span>${p.marks} marks</span></div></div>
  </div></section>`}
  <div class="bar"><div class="wrap"><div class="scroll">${p.tasks.map((t, i) => `<a href="#${p.id}-t${i + 1}">${esc(t.label || t.sec)}</a>`).join('')}</div>
  <span class="timer" id="timer"></span><button class="btn" id="finish" type="button" hidden>إنهاء وتصحيح</button>
  </div></div>
  <section class="band"><div class="wrap">
  <div class="res" id="results"></div>
  <details class="bpbox" ${focus || sheetOn ? '' : 'open'}><summary><b>جدول المواصفات (Blueprint) — من وثيقة التقويم (SAH)</b></summary>
  <div class="scroll" style="margin-top:10px"><table class="bp stack"><thead><tr><th>المهارة</th><th>المادة والمهمة</th><th>نوع السؤال</th><th>الدرجة</th></tr></thead><tbody>
  ${p.tasks.map((t, i) => `<tr><td><span class="tag ${t.sec}">${esc(t.label || t.sec)}</span></td><td class="q"><a href="#${p.id}-t${i + 1}">${esc(t.title)}</a><br><span style="color:var(--soft);font-size:14px">${esc(t.spec)}</span></td><td>${parts(t).map(x => TYPES[x.type]).join(' + ')}</td><td class="m">${t.marks}</td></tr>`).join('')}
  </tbody></table></div>
  </details>
  ${p.tasks.map((t, i) => { const h = taskHTML(p, t, i); if (!sheetOn || dip || (i < p.tasks.length - 1 && GRPK(p.tasks[i + 1].sec) === GRPK(t.sec))) return h; const g = GRPK(t.sec), m = grp.find(x => x[0] === g)[1]; return h.replace(/<\/article>\s*$/, `<div class="secsc"><span>${g}<br>SCORE</span><div><b id="ss-${g.replace('/', '')}"></b><b>${m}</b></div></div></article>`) }).join('')}
  <div id="addedBox">${addedSection(addedFor(p))}</div>
  <p class="spec">Sample content written for this bank. Themes follow the grade's coursebook topics; texts are unseen, as the SAH requires.</p>
  </div></section>`;
  setMode(state.mode, p);
  wire(p);
  $$('textarea.tx').forEach(updWC);
  p.tasks.forEach((t, ti) => parts(t).forEach((part, pi) => { if (part.type === 'write') scorePart(p, t, part, `${p.id}-${ti}-${pi}`, false) }));
  if (focus) setTimeout(() => document.getElementById(focus)?.scrollIntoView(), 30); else scrollTo(0, 0);
}
function setMode(m, p) {
  state.mode = m; store.set('qb-mode', m);
  $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
  $$('[data-check],[data-reset]').forEach(b => b.style.display = m === 'exam' ? 'none' : '');
  $('#finish').hidden = m !== 'exam';
  clearInterval(timerId); $('#timer').textContent = '';
  if (m === 'exam') {
    let left = p.time * 60;
    const tick = () => { const mm = Math.floor(left / 60), ss = left % 60; $('#timer').textContent = `${mm}:${String(ss).padStart(2, '0')}`; if (left-- <= 0) { clearInterval(timerId); finish(p) } };
    tick(); timerId = setInterval(tick, 1000);
  }
}
function finish(p) {
  clearInterval(timerId);
  const by = {}; let tot = 0, unrated = 0;
  p.tasks.forEach((t, ti) => parts(t).forEach((part, pi) => {
    const r = scorePart(p, t, part, `${p.id}-${ti}-${pi}`, true);
    if (part.type === 'write' && !r.rated) unrated++;
    const k = t.sec; by[k] = by[k] || { s: 0, m: 0 }; by[k].s += r.s; by[k].m += part.type === 'write' ? t.marks : r.m; tot += r.s;
  }));
  const el = $('#results');
  el.innerHTML = `<div class="passage" style="max-width:none;margin-bottom:24px"><div class="big">${tot} / ${p.marks}</div><p>${Math.round(tot / p.marks * 100)}% ${unrated ? `— لم تُقيَّم ${unrated} مهمة كتابة بعد؛ قيّمها بمقياس التقدير لتكتمل الدرجة.` : ''}</p>
  ${Object.entries(by).map(([k, v]) => `<div class="rbar"><span>${k}</span><span class="tr"><span class="fl" style="display:block;width:${v.m ? v.s / v.m * 100 : 0}%"></span></span><span>${v.s}/${v.m}</span></div>`).join('')}</div>`;
  el.classList.add('on'); el.scrollIntoView();
  $('#timer').textContent = 'انتهى';
}
const save = () => { const p = cur(); if (p) store.set('qb-' + p.id, { ans: state.ans, rate: state.rate }) };
function updWC(ta) {
  const id = ta.dataset.id, p = cur(); if (!p) return;
  const [, ti, pi] = id.slice(p.id.length).split('-');
  const part = parts(p.tasks[+ti])[+pi], w = words(ta.value), e = $(`#wc-${id}`);
  if (e) { e.textContent = part.min ? `${w} / ${part.min} words${w >= part.min ? ' ✓' : ''}` : `${w} words`; e.classList.toggle('met', !!part.min && w >= part.min) }
}
function wire(p) {
  app.onclick = e => {
    if (addedClick(e)) return;
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.mode) { setMode(d.mode, p); return }
    if (d.ver != null) { if (!Object.keys(state.ans).length || confirm('تغيير النموذج يمسح إجاباتك في هذه الورقة. متابعة؟')) setVersion(p, d.ver === 'r' ? 'r' : +d.ver); return }
    if (d.reroll) { if (!Object.keys(state.ans).length || confirm('نموذج جديد يمسح إجاباتك في هذه الورقة. متابعة؟')) setVersion(p, 'r'); return }
    if (d.play) { const t = locate(p, d.play); play(t, b); return }
    if (d.trans) { $(`#tr-${d.trans}`).classList.toggle('on'); return }
    if (d.model) { $(`#md-${d.model}`).classList.toggle('on'); return }
    if (d.check) { const [t, part] = partOf(p, d.check); scorePart(p, t, part, d.check, true); return }
    if (d.reset) { resetPart(d.reset); return }
    if (d.similar) { const t = p.tasks[+d.similar]; store.set('qb-filter', { fs: t.sec, ft: parts(t)[0].type, fg: '', fu: '', fth: '', fq: '' }); location.hash = '#bank'; return }
    if (d.print) { const a = b.closest('.task'); a.classList.add('printing'); document.body.classList.add('print-one'); const done = () => { a.classList.remove('printing'); document.body.classList.remove('print-one'); removeEventListener('afterprint', done) }; addEventListener('afterprint', done); print(); return }
    if (d.rate) { state.rate[d.rate] = state.rate[d.rate] || {}; state.rate[d.rate][d.c] = +d.v; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); const [t, part] = partOf(p, d.rate); scorePart(p, t, part, d.rate, false); save(); return }
    if (d.id) {
      let v = d.v; if (/^\d+$/.test(v)) v = +v;
      state.ans[d.id] = v; b.parentNode.querySelectorAll('.opt').forEach(x => x.setAttribute('aria-pressed', x === b)); save();
    }
  };
  app.oninput = e => {
    if (addedInput(e)) return;
    const el = e.target;
    if (el.closest('[data-spell]')) { const box = el.closest('[data-spell]'); state.ans[box.dataset.spell] = [...box.querySelectorAll('input')].map(i => i.value || ' ').join('').trimEnd(); if (el.value && el.nextElementSibling) el.nextElementSibling.focus(); save(); return }
    if (el.dataset.id) { state.ans[el.dataset.id] = el.tagName === 'SELECT' ? (el.value === '' ? undefined : +el.value) : el.value; if (el.tagName === 'TEXTAREA') updWC(el); save() }
  };
  app.onchange = app.oninput;
  $('#finish').onclick = () => finish(p);
}
function locate(p, id) {
  const [ti, pi, ii] = id.slice(p.id.length + 1).split('-').map(Number);
  const t = p.tasks[ti]; if (pi === undefined || isNaN(pi)) return t.script;
  const part = parts(t)[pi]; if (ii === undefined || isNaN(ii)) return part.script || t.script;
  return part.items[ii].script;
}
function partOf(p, base) { const [ti, pi] = base.slice(p.id.length + 1).split('-').map(Number); const t = p.tasks[ti]; return [t, parts(t)[pi]] }
async function copy(s) { try { await navigator.clipboard.writeText(s); toast('تم النسخ') } catch { toast('تعذّر النسخ') } }
function paperText(p, key) {
  const L = [`ENGLISH ${p.track ? p.track.toUpperCase() + ' ' : ''}— GRADE ${p.grade} — SEMESTER ${p.sem}`, `Time: ${p.time} minutes   Total: ${p.marks} marks`, ''];
  const tx = t => !t ? '' : typeof t === 'string' ? t : (t.title ? t.title + '\n' : '') + t.p.map((x, i) => (t.num ? t.num[i] + ' ' : '') + x).join('\n\n');
  p.tasks.forEach((t, ti) => {
    L.push(`${'='.repeat(10)} ${t.label || t.sec}: ${t.title} (${t.marks} marks)`);
    if (t.script) L.push(key ? `[TRANSCRIPT]\n${t.script}` : '[Audio — read twice]');
    if (t.text) L.push(tx(t.text));
    parts(t).forEach(part => {
      L.push('', (part.label ? part.label + ': ' : '') + part.rubric);
      if (part.script) L.push(key ? `[TRANSCRIPT]\n${part.script}` : '[Audio — read twice]');
      if (part.text && part.type !== 'cloze') L.push(tx(part.text));
      if (part.opts) L.push(part.opts.map(o => `${o.k}) ${o.t || o.l}`).join('\n'));
      if (part.type === 'cloze') { let k = 0; L.push(part.text.replace(/\[\d+\]/g, () => `(${++k}) ______`)); part.items.forEach((it, i) => L.push(`${i + 1}. ${it.o.map((o, j) => letter(j) + ') ' + o).join('   ')}${key ? '   → ' + it.o[it.a] : ''}`)) }
      else if (part.type === 'write') { if (part.input) L.push(tx(part.input)); L.push(part.prompt || ''); (part.points || []).forEach(x => L.push('• ' + x)); if (part.data) L.push(part.data.map(r => r.join(' | ')).join('\n')); if (part.vocab) L.push('Useful words: ' + part.vocab.join(', ')); if (part.pics) L.push(part.pics.map((x, i) => `Picture ${i + 1}: ${x.l}`).join('\n')); L.push(part.min ? `Write at least ${part.min} words.` : 'Include all the information.'); if (key) L.push('[MODEL ANSWER]\n' + part.model) }
      else part.items.forEach((it, i) => {
        const n = st(part) + i;
        if (it.script) L.push(key ? `[${n} transcript] ${it.script}` : `[Audio ${n}]`);
        if (it.text) L.push(tx(it.text));
        const stem = it.q || it.s || it.t || (it.hint ? `Picture: ${it.hint}` : '');
        let line = `${n}. ${stem}`;
        if (it.o) line += '\n   ' + it.o.map((o, j) => letter(j) + ') ' + (o.l || o)).join('   ');
        if (part.type === 'tf') line += '   ( T / F )';
        if (key) line += `\n   → ${keyText(part, it)}`;
        L.push(line);
      });
    });
    L.push('');
  });
  return L.join('\n');
}
function bank() {
  const all = [];
  BANK.forEach(p => p.tasks.forEach((t, i) => all.push({ p, t, i })));
  const themes = [...new Set(all.map(x => x.t.theme).filter(Boolean))].sort();
  const uname = t => t.unit ? t.unit.replace(/ \(.*\)$/, '') : '';
  const units = [...new Set(all.map(x => uname(x.t)).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  app.innerHTML = `<section class="ph band"><div class="wrap"><h1>تصفّح البنك</h1><div class="meta"><span><b>${BANK.length}</b> ورقة</span><span><b>${all.length}</b> مهمة</span><span><b>${all.reduce((a, x) => a + parts(x.t).reduce((b, q) => b + (q.items ? q.items.length : 1), 0), 0)}</b> سؤالًا</span></div></div></section>
  <section class="band"><div class="wrap">
  <div class="filters"><select id="fg" aria-label="grade"><option value="">كل الصفوف</option>${[...new Set(BANK.map(p => p.grade))].map(g => `<option value="${g}">الصف ${g}</option>`).join('')}</select>
  <select id="fs" aria-label="skill"><option value="">كل المهارات</option>${Object.entries(SEC).filter(([k]) => all.some(x => x.t.sec === k)).map(([k, v]) => `<option value="${k}">${v} · ${k}</option>`).join('')}</select>
  <select id="ft" aria-label="type"><option value="">كل الأنواع</option>${Object.entries(TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
  <select id="fu" aria-label="unit"><option value="">كل الوحدات</option>${units.map(u => `<option>${esc(u)}</option>`).join('')}</select>
  <select id="fth" aria-label="theme"><option value="">كل الموضوعات</option>${themes.map(t => `<option>${esc(t)}</option>`).join('')}</select>
  <input id="fq" placeholder="بحث… (search)" aria-label="search"></div>
  <div id="bankAdded"></div><div class="scroll"><table class="bp stack" id="bt"><thead><tr><th>الصف</th><th>المهارة</th><th>المهمة</th><th>الموضوع / الوحدة</th><th>الدرجة</th></tr></thead><tbody></tbody></table></div>
  </div></section>`;
  const f = store.get('qb-filter') || {};
  ['fg', 'fs', 'ft', 'fu', 'fth', 'fq'].forEach(k => { if (f[k]) $('#' + k).value = f[k] });
  const draw = () => {
    const v = k => $('#' + k).value, q = norm(v('fq'));
    store.set('qb-filter', Object.fromEntries(['fg', 'fs', 'ft', 'fu', 'fth', 'fq'].map(k => [k, v(k)])));
    const rows = all.filter(({ p, t }) => (!v('fg') || p.grade == v('fg')) && (!v('fs') || t.sec === v('fs')) && (!v('ft') || parts(t).some(x => x.type === v('ft'))) && (!v('fu') || uname(t) === v('fu')) && (!v('fth') || t.theme === v('fth')) && (!q || norm(JSON.stringify(t)).includes(q)));
    $('#bt tbody').innerHTML = rows.map(({ p, t, i }) => `<tr><td>${p.grade} · ف${p.sem}${p.track ? ' · ' + (p.track === 'core' ? 'أساسي' : 'اختياري') : ''}</td><td><span class="tag ${t.sec}">${esc(t.label || t.sec)}</span></td><td class="q"><a href="#${p.id}-t${i + 1}">${esc(t.title)}</a><br><span style="color:var(--soft);font-size:13px">${parts(t).map(x => TYPES[x.type]).join(' + ')}</span></td><td class="q">${esc(t.theme || '')}${t.unit ? `<br><span style="color:var(--soft);font-size:13px">${esc(t.unit)}</span>` : ''}</td><td class="m">${t.marks}</td></tr>`).join('') || '<tr><td colspan="5">لا توجد نتائج</td></tr>';
  };
  drawBankAdded = () => { const v = k => $('#' + k)?.value, q = norm(v('fq') || ''); const L = ADDED.filter(x => (!v('fg') || x.grade == v('fg')) && (!v('fs') || x.sec === v('fs')) && (!v('ft') || x.type === v('ft')) && (!q || norm(JSON.stringify(x)).includes(q))); const el = $('#bankAdded'); if (el) el.innerHTML = L.length ? `<h2 class="sec addh">أسئلة مضافة (${L.length})</h2>${L.map(x => `<p class="spec" style="direction:rtl;text-align:right">الصف ${x.grade} · الفصل ${x.sem}${x.track ? ' · ' + (x.track === 'core' ? 'أساسي' : 'اختياري') : ''}</p>` + addedTaskHTML(x)).join('')}<h2 class="sec">مهام الأوراق</h2>` : '' };
  const draw2 = () => { draw(); drawBankAdded() };
  app.oninput = app.onchange = e => { if (!addedInput(e)) draw2() }; app.onclick = addedClick; draw2();
}
function about() {
  app.onclick = app.oninput = app.onchange = null;
  const mk = (id, lbl) => { const p = BANK.find(x => x.id === id), m = { LST: 0, GV: 0, RDG: 0, WRT: 0 }; p.tasks.forEach(t => { const k = /GRM|VCB/.test(t.sec) ? 'GV' : t.sec; m[k] += t.marks }); return [lbl, m.LST, m.GV || '—', m.RDG, m.WRT, p.marks] };
  const w = [['g5-s1', 'الخامس'], ['g6-s1', 'السادس'], ['g7-s1', 'السابع'], ['g8-s1', 'الثامن'], ['g9-s1', 'التاسع'], ['g10-s1', 'العاشر'], ['g11-s1-core', 'الحادي عشر · أساسي'], ['g11-s1-elective', 'الحادي عشر · اختياري'], ['g12-s1-core', 'الثاني عشر · أساسي'], ['g12-s1-elective', 'الثاني عشر · اختياري']].map(x => mk(...x));
  app.innerHTML = `<section class="ph band"><div class="wrap"><h1>عن المواصفات</h1><p style="max-width:65ch">كل ورقة في البنك تتبع جدول المواصفات التفصيلي للاختبار النهائي في الملحق الرابع من وثيقة التقويم (SAH) للصفوف 5–10، والملحقين الثالث والرابع من وثيقة الصفوف 11–12.</p></div></section>
  <section class="band"><div class="wrap cols">
  <div><h2 class="sec">ما الذي نلتزم به</h2><ul>
  <li>نفس المهارات وترتيب المهام ونوع المهمة لكل صف وفصل.</li>
  <li>عدد البنود والدرجات كما في المواصفات، بدرجة واحدة لكل بند موضوعي.</li>
  <li>طول النصوص ضمن المدى المحدّد (مثل 100–125 كلمة للصف الخامس، و450–500 للصف الثاني عشر الاختياري).</li>
  <li>عدد الخيارات كما هو محدّد: خياران للقواعد، وثلاثة أو أربعة للمفردات حسب الصف.</li>
  <li>نصوص الاستماع تُقرأ مرتين، والكتابة تُقيَّم بمقياس التقدير الخماسي.</li>
  <li>نصوص غير مرئية وغير منسوخة من الكتاب، بموضوعات قريبة من وحداته.</li></ul>
</div>
  <div style="grid-column:1/-1"><h2 class="sec">توزيع درجات الاختبار النهائي على المهارات</h2><div class="scroll"><table class="bp marks"><thead><tr><th>الصف</th><th>Listening</th><th>Grammar &amp; Vocabulary</th><th>Reading</th><th>Writing</th><th>المجموع</th></tr></thead><tbody>${w.map(r => `<tr>${r.map((c, i) => `<td class="${i ? 'm' : 'q'}" style="${i ? '' : 'white-space:nowrap'}" data-l="${['الصف', 'Listening', 'Grammar & Vocabulary', 'Reading', 'Writing', 'المجموع'][i]}">${i === 5 ? `<b>${c}</b>` : c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="spec" style="text-align:right;direction:rtl">التوزيع واحد في الفصلين الأول والثاني. المصدر: وثيقة تقويم تعلّم الطلبة (SAH)، اللغة الإنجليزية، الصفوف 5–10 و11–12.</p></div>
  </div></section>`;
}
/* ---------- added questions (admin) ---------- */
const ADM = { user: 'auditor', pass: 'auditor1234' };
let ADDED = [], adb = null, adbState = 'loading', drawBankAdded = null, ED = null;
const SECN = { LST: 'Listening', GRM: 'Grammar', VCB: 'Vocabulary', GRMVCB: 'Grammar/Vocabulary', RDG: 'Reading', WRT: 'Writing' };
const TYPN = { mcq: 'اختيار من متعدد', tf: 'صح / خطأ', short: 'إجابة قصيرة', write: 'كتابة' };
const DEFR = {
  mcq: 'For each item, shade in the bubble next to the correct option.',
  tf: 'For each item, shade in the bubble to indicate whether the statement is True/False.',
  short: 'For each item, write a short answer (not more than FOUR WORDS).',
  write: 'Complete the following task.'
};
const AANS = {};
const trackOk = (a, p) => !p.track || a.track === p.track;
const addedFor = p => ADDED.filter(a => a.grade == p.grade && a.sem == p.sem && trackOk(a, p));
function refreshAdded() {
  const p = cur(), box = $('#addedBox');
  if (box && p) box.innerHTML = addedSection(addedFor(p));
  if (drawBankAdded) drawBankAdded();
  if ($('#alist')) drawAdminList();
}
async function initAdded() {
  const local = () => { if (adbState === 'db') return; ADDED = store.get('qb-added') || []; adbState = 'local'; refreshAdded() };
  try {
    if (!window.claude || typeof window.claude.use !== 'function') return local();
    const timer = setTimeout(local, 10000);
    adb = await window.claude.use('db');
    if (!adb) { clearTimeout(timer); return local() }
    adb.collection('added').onSnapshot(s => {
      clearTimeout(timer);
      ADDED = s.docs.map(d => Object.assign({}, d.data(), { id: d.id })).sort((x, y) => (x.created || 0) - (y.created || 0));
      adbState = 'db'; refreshAdded();
    }, () => { clearTimeout(timer); local() });
  } catch { local() }
}
async function saveAdded(obj) {
  const data = Object.assign({}, obj); delete data.id;
  if (adbState === 'db') {
    const id = obj.id || ('q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
    await adb.doc('added/' + id).set(data); return;
  }
  const list = store.get('qb-added') || [];
  if (obj.id) { const i = list.findIndex(x => x.id === obj.id); if (i >= 0) list[i] = obj; else list.push(obj) }
  else list.push(Object.assign(data, { id: 'l' + Date.now().toString(36) }));
  store.set('qb-added', list); ADDED = list; refreshAdded();
}
async function delAdded(id) {
  if (adbState === 'db') { await adb.doc('added/' + id).delete(); return }
  const list = (store.get('qb-added') || []).filter(x => x.id !== id); store.set('qb-added', list); ADDED = list; refreshAdded();
}

/* student view of an added task */
function addedTaskHTML(a) {
  const id = 'ad-' + a.id, its = a.items || [], n = its.length;
  const stem = (it, i) => `<p class="stem"><span class="n">${i + 1}.</span>${esc(it.q)}</p>`;
  const items = its.map((it, i) => {
    const iid = `${id}-${i}`, v = AANS[iid];
    let body;
    if (a.type === 'mcq') body = stem(it, i) + `<div class="opts">${(it.o || []).map((o, j) => `<button class="opt" type="button" data-aid="${iid}" data-v="${j}" aria-pressed="${v === j}">${esc(o)}</button>`).join('')}</div>`;
    else if (a.type === 'tf') body = stem(it, i) + `<div class="opts">${['True', 'False'].map((l, j) => `<button class="opt" type="button" data-aid="${iid}" data-v="${j}" aria-pressed="${v === j}">${l}</button>`).join('')}</div>`;
    else body = stem(it, i) + `<input class="tx" data-aid="${iid}" value="${esc(v || '')}" autocomplete="off" aria-label="Answer ${i + 1}">`;
    return `<div class="it" id="it-${iid}">${body}<div class="fb"><span class="res-l"></span></div></div>`;
  }).join('');
  const src = a.text ? (a.sec === 'LST' ? listenBox(a.text, id) : passage(a.text)) : '';
  const write = a.type === 'write' ? `<div class="wprompt"><p><i>${esc(a.rubric || DEFR.write)}${a.min ? ` Write at least <b>${+a.min} words</b>.` : ''}</i></p><p><b>${esc(a.prompt || '')}</b></p></div>
    <textarea class="tx" data-aid="${id}-w" aria-label="Your writing" placeholder="Write your answer here…">${esc(AANS[id + '-w'] || '')}</textarea>
    ${a.model ? `<div class="chk"><button class="btn ghost" type="button" data-amodel="${a.id}">نموذج إجابة</button></div><div class="model passage" id="amd-${a.id}"><h4>Model answer</h4><p>${esc(a.model)}</p></div>` : ''}` : '';
  return `<article class="task ${esc(a.sec)} added" id="${id}">
  <header><span class="sk">${esc((SECN[a.sec] || a.sec).toUpperCase())}${n ? ` (Items 1–${n})` : ''}</span><h3>${esc(a.title || '')}</h3><span class="mk">${n ? `(${n} mark${n > 1 ? 's' : ''})` : ''}</span></header>
  ${a.type !== 'write' && a.rubric ? `<p class="rubric q">${bubR(a.rubric)}</p>` : ''}
  ${src}${write}
  ${n ? `<div class="items q t-${a.type}">${items}</div><div class="chk"><button class="btn" type="button" data-acheck="${a.id}">تحقّق من الإجابات</button><span class="score" id="asc-${a.id}"></span></div>` : ''}
  </article>`;
}
const addedSection = L => L.length ? `<h2 class="sec addh">أسئلة إضافية للتدريب</h2><p class="spec" style="direction:rtl;text-align:right">أسئلة أُضيفت إلى البنك، وهي خارج درجات الورقة.</p>${L.map(addedTaskHTML).join('')}` : '';
function checkAdded(aid) {
  const a = ADDED.find(x => x.id === aid); if (!a) return;
  let s = 0;
  (a.items || []).forEach((it, i) => {
    const iid = `ad-${a.id}-${i}`, v = AANS[iid], el = $(`#it-${iid}`);
    const ok = a.type === 'short' ? (!!norm(v) && (it.a || []).some(x => norm(x) === norm(v))) : v === it.a;
    s += ok ? 1 : 0;
    if (!el) return;
    el.classList.toggle('ok', ok); el.classList.toggle('bad', !ok); el.classList.add('show');
    const right = a.type === 'mcq' ? (it.o || [])[it.a] : a.type === 'tf' ? (it.a ? 'False' : 'True') : (it.a || [])[0];
    el.querySelector('.res-l').innerHTML = ok ? '<b class="okt">✓ صحيح</b>' : `<b class="not">✗ الإجابة الصحيحة:</b> <span class="q" style="display:inline">${esc(right || '')}</span>`;
    el.querySelectorAll('.opt').forEach(b => b.classList.toggle('right', +b.dataset.v === it.a));
  });
  const sc = $(`#asc-${a.id}`); if (sc) sc.textContent = `${s} / ${(a.items || []).length}`;
}
function addedClick(e) {
  const b = e.target.closest('button'); if (!b) return false;
  const d = b.dataset;
  if (d.aid) { AANS[d.aid] = +d.v; b.parentNode.querySelectorAll('.opt').forEach(x => x.setAttribute('aria-pressed', x === b)); return true }
  if (d.acheck) { checkAdded(d.acheck); return true }
  if (d.amodel) { $(`#amd-${d.amodel}`)?.classList.toggle('on'); return true }
  if (d.play && d.play.startsWith('ad-')) { const a = ADDED.find(x => 'ad-' + x.id === d.play); if (a) play(a.text, b); return true }
  if (d.trans && d.trans.startsWith('ad-')) { $(`#tr-${d.trans}`)?.classList.toggle('on'); return true }
  return false;
}
function addedInput(e) { const el = e.target; if (el.dataset && el.dataset.aid) { AANS[el.dataset.aid] = el.value; return true } return false }

/* admin page */
function admin() {
  app.onclick = app.oninput = app.onchange = null;
  const head = `<section class="ph band"><div class="wrap"><h1>Admin</h1><p>إضافة أسئلة إلى البنك.</p></div></section>`;
  if (sessionStorage.getItem('qb-admin') !== '1') {
    app.innerHTML = head + `<section class="band"><div class="wrap"><form class="adm login" id="lg" autocomplete="on">
    <label>اسم المستخدم<input id="lu" autocomplete="username" dir="ltr" required></label>
    <label>كلمة المرور<input id="lp" type="password" autocomplete="current-password" dir="ltr" required></label>
    <button class="btn" type="submit">دخول</button><p class="err" id="le" role="alert"></p></form></div></section>`;
    $('#lg').onsubmit = e => {
      e.preventDefault();
      if ($('#lu').value.trim() === ADM.user && $('#lp').value === ADM.pass) { sessionStorage.setItem('qb-admin', '1'); admin() }
      else $('#le').textContent = 'اسم المستخدم أو كلمة المرور غير صحيحة.';
    };
    return;
  }
  ED = { id: null, type: 'mcq', items: [blankItem('mcq')] };
  const opt = (v, l) => `<option value="${v}">${l}</option>`;
  app.innerHTML = head + `<section class="band"><div class="wrap">
  <div class="admbar"><span id="astore"></span><button class="btn ghost" type="button" id="alogout">تسجيل الخروج</button></div>
  <form class="adm" id="af">
  <h2 class="sec" id="aftitle">إضافة مهمة جديدة</h2>
  <div class="grid5">
    <label>الصف<select id="ag">${[5, 6, 7, 8, 9, 10, 11, 12].map(g => opt(g, 'الصف ' + g)).join('')}</select></label>
    <label>الفصل<select id="as">${opt(1, 'الأول')}${opt(2, 'الثاني')}</select></label>
    <label id="atrl">المسار<select id="atr">${opt('core', 'أساسي')}${opt('elective', 'اختياري')}</select></label>
    <label>المهارة<select id="asec">${Object.entries(SECN).map(([k, v]) => opt(k, v)).join('')}</select></label>
    <label>نوع الأسئلة<select id="aty">${Object.entries(TYPN).map(([k, v]) => opt(k, v)).join('')}</select></label>
  </div>
  <label>عنوان المهمة (اختياري)<input id="at" dir="ltr"></label>
  <label>التعليمات<textarea id="ar" dir="ltr" rows="2"></textarea></label>
  <label><span id="axl">النص</span> (اختياري)<textarea id="ax" dir="ltr" rows="6"></textarea></label>
  <div id="awrite" hidden>
    <label>موضوع الكتابة<textarea id="awp" dir="ltr" rows="3"></textarea></label>
    <label>الحد الأدنى للكلمات<input id="awm" type="number" min="0" step="5" dir="ltr"></label>
    <label>نموذج إجابة (اختياري)<textarea id="awa" dir="ltr" rows="5"></textarea></label>
  </div>
  <div id="aitemsw"><h3>البنود</h3><div id="aitems"></div><button class="btn ghost" type="button" id="addit">+ إضافة بند</button></div>
  <div class="acts"><button class="btn" type="submit" id="asave">حفظ</button><button class="btn ghost" type="button" id="aclr">مسح النموذج</button></div>
  <p id="amsg" role="status"></p>
  </form>
  <h2 class="sec">الأسئلة المضافة</h2><div id="alist"></div>
  </div></section>`;
  $('#ar').value = DEFR.mcq;
  const syncForm = () => {
    $('#atrl').hidden = +$('#ag').value < 11;
    $('#axl').textContent = $('#asec').value === 'LST' ? 'النص المسموع (يُقرأ للطالب مرتين)' : 'نص القراءة';
    const w = ED.type === 'write'; $('#awrite').hidden = !w; $('#aitemsw').hidden = w;
  };
  ['ag', 'asec'].forEach(k => $('#' + k).onchange = syncForm);
  $('#aty').onchange = () => {
    readItems(); const old = ED.type; ED.type = $('#aty').value;
    if ($('#ar').value.trim() === '' || $('#ar').value === DEFR[old]) $('#ar').value = DEFR[ED.type];
    ED.items = ED.items.map(it => Object.assign(blankItem(ED.type), { q: it.q }));
    drawItems(); syncForm();
  };
  $('#addit').onclick = () => { readItems(); ED.items.push(blankItem(ED.type)); drawItems() };
  $('#aitems').onclick = e => { const b = e.target.closest('[data-rm]'); if (!b) return; readItems(); ED.items.splice(+b.dataset.rm, 1); drawItems() };
  $('#aclr').onclick = () => admin();
  $('#alogout').onclick = () => { sessionStorage.removeItem('qb-admin'); admin() };
  $('#alist').onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const a = ADDED.find(x => x.id === b.dataset.id); if (!a) return;
    if (b.dataset.act === 'del') { if (confirm('حذف هذه المهمة من البنك؟')) { try { await delAdded(a.id); toast('حُذفت المهمة') } catch { toast('تعذّر الحذف. تحقّق من صلاحية التعديل.') } } }
    else if (b.dataset.act === 'edit') loadEdit(a);
  };
  $('#af').onsubmit = async e => {
    e.preventDefault(); readItems();
    const obj = collect(), err = validate(obj);
    if (err) { $('#amsg').textContent = err; $('#amsg').className = 'err'; return }
    $('#asave').disabled = true;
    try { await saveAdded(obj); toast(ED.id ? 'حُفظت التعديلات' : 'أُضيفت المهمة إلى البنك'); admin() }
    catch { $('#amsg').textContent = 'تعذّر الحفظ. يحفظ في البنك المالك ومن لديه صلاحية التعديل فقط.'; $('#amsg').className = 'err'; $('#asave').disabled = false }
  };
  drawItems(); syncForm(); drawAdminList();
}
function blankItem(t) { return t === 'mcq' ? { q: '', o: ['', '', ''], a: null } : t === 'tf' ? { q: '', a: null } : t === 'short' ? { q: '', a: '' } : { q: '' } }
function drawItems() {
  const t = ED.type, L = ED.items;
  $('#aitems').innerHTML = L.map((it, i) => {
    let body = '';
    if (t === 'mcq') body = `<div class="aopts">${it.o.map((o, j) => `<label class="ao"><input type="radio" name="ac${i}" value="${j}" ${it.a === j ? 'checked' : ''} aria-label="الإجابة الصحيحة ${letter(j)}"><span>${letter(j)}</span><input class="aov" data-j="${j}" dir="ltr" value="${esc(o)}" placeholder="Option ${letter(j)}"></label>`).join('')}</div><p class="hint">اختر الدائرة بجانب الخيار الصحيح. اترك الخيار الرابع فارغًا إن لم تحتجه.</p>`;
    else if (t === 'tf') body = `<div class="aopts tf">${['True', 'False'].map((l, j) => `<label class="ao"><input type="radio" name="ac${i}" value="${j}" ${it.a === j ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
    else if (t === 'short') body = `<label>الإجابات المقبولة (افصل بينها بـ /)<input class="aans" dir="ltr" value="${esc(it.a || '')}" placeholder="the library / a library"></label>`;
    return `<div class="aitem" data-i="${i}"><div class="aih"><b>البند ${i + 1}</b>${L.length > 1 ? `<button class="btn ghost" type="button" data-rm="${i}">حذف البند</button>` : ''}</div>
    <label>${t === 'tf' ? 'العبارة' : 'السؤال'}<input class="aq" dir="ltr" value="${esc(it.q)}"></label>${body}</div>`;
  }).join('');
  if (t === 'mcq') $$('#aitems .aopts').forEach((box, i) => { if (ED.items[i].o.length < 4) box.insertAdjacentHTML('beforeend', `<button class="btn ghost" type="button" data-more="${i}">+ خيار رابع</button>`) });
  $$('#aitems [data-more]').forEach(b => b.onclick = () => { readItems(); ED.items[+b.dataset.more].o.push(''); drawItems() });
}
function readItems() {
  $$('#aitems .aitem').forEach(row => {
    const i = +row.dataset.i, it = ED.items[i]; if (!it) return;
    it.q = row.querySelector('.aq').value;
    const r = row.querySelector('input[type=radio]:checked'); if ('a' in it && ED.type !== 'short') it.a = r ? +r.value : null;
    if (ED.type === 'mcq') it.o = [...row.querySelectorAll('.aov')].map(x => x.value);
    if (ED.type === 'short') it.a = row.querySelector('.aans').value;
  });
}
function collect() {
  const g = +$('#ag').value, t = ED.type;
  const o = { grade: g, sem: +$('#as').value, sec: $('#asec').value, type: t, title: $('#at').value.trim(), rubric: $('#ar').value.trim(), text: $('#ax').value.trim(), created: ED.created || Date.now() };
  if (g >= 11) o.track = $('#atr').value;
  if (ED.id) o.id = ED.id;
  if (t === 'write') { o.prompt = $('#awp').value.trim(); o.min = +$('#awm').value || 0; o.model = $('#awa').value.trim(); o.items = [] }
  else o.items = ED.items.map(it => {
    if (t === 'mcq') { const keep = it.o.map((x, j) => [x.trim(), j]).filter(([x]) => x); return { q: it.q.trim(), o: keep.map(([x]) => x), a: keep.findIndex(([, j]) => j === it.a) } }
    if (t === 'tf') return { q: it.q.trim(), a: it.a };
    return { q: it.q.trim(), a: String(it.a || '').split('/').map(x => x.trim()).filter(Boolean) };
  });
  return o;
}
function validate(o) {
  if (o.type === 'write') return o.prompt ? '' : 'اكتب موضوع الكتابة.';
  if (!o.items.length) return 'أضف بندًا واحدًا على الأقل.';
  for (let i = 0; i < o.items.length; i++) {
    const it = o.items[i], n = `البند ${i + 1}: `;
    if (!it.q) return n + 'اكتب السؤال.';
    if (o.type === 'mcq' && it.o.length < 2) return n + 'اكتب خيارين على الأقل.';
    if (o.type === 'mcq' && it.a < 0) return n + 'اختر الإجابة الصحيحة من الخيارات المكتوبة.';
    if (o.type === 'tf' && it.a == null) return n + 'اختر True أو False.';
    if (o.type === 'short' && !it.a.length) return n + 'اكتب إجابة مقبولة واحدة على الأقل.';
    if (o.type === 'short' && it.a.some(x => x.split(/\s+/).length > 4)) return n + 'الإجابة القصيرة أربع كلمات على الأكثر، كما في وثيقة التقويم.';
  }
  return '';
}
function loadEdit(a) {
  ED = { id: a.id, created: a.created, type: a.type, items: a.type === 'write' ? [] : (a.items || []).map(it => a.type === 'mcq' ? { q: it.q, o: it.o.slice(), a: it.a } : a.type === 'tf' ? { q: it.q, a: it.a } : { q: it.q, a: (it.a || []).join(' / ') }) };
  if (!ED.items.length && a.type !== 'write') ED.items = [blankItem(a.type)];
  $('#ag').value = a.grade; $('#as').value = a.sem; if (a.track) $('#atr').value = a.track; $('#asec').value = a.sec; $('#aty').value = a.type;
  $('#at').value = a.title || ''; $('#ar').value = a.rubric || ''; $('#ax').value = a.text || '';
  $('#awp').value = a.prompt || ''; $('#awm').value = a.min || ''; $('#awa').value = a.model || '';
  $('#aftitle').textContent = 'تعديل مهمة'; $('#asave').textContent = 'حفظ التعديلات';
  drawItems(); $('#ag').onchange(); $('#af').scrollIntoView();
  $('#awrite').hidden = a.type !== 'write'; $('#aitemsw').hidden = a.type === 'write';
}
function drawAdminList() {
  const st = $('#astore');
  if (st) st.textContent = adbState === 'db' ? 'الأسئلة تُحفظ في البنك ويراها كل من يفتح الموقع.' : adbState === 'local' ? 'التخزين المشترك غير متاح هنا: الأسئلة تُحفظ على هذا الجهاز فقط.' : 'جارٍ التحميل…';
  const el = $('#alist'); if (!el) return;
  el.innerHTML = ADDED.length ? `<div class="scroll"><table class="bp"><thead><tr><th>الصف</th><th>المهارة</th><th>النوع</th><th>العنوان</th><th>البنود</th><th></th></tr></thead><tbody>${ADDED.map(a => `<tr><td>${a.grade} · ف${a.sem}${a.track ? ' · ' + (a.track === 'core' ? 'أساسي' : 'اختياري') : ''}</td><td>${esc(SECN[a.sec] || a.sec)}</td><td>${esc(TYPN[a.type] || a.type)}</td><td class="q">${esc(a.title || (a.items && a.items[0] ? a.items[0].q : a.prompt) || '')}</td><td>${(a.items || []).length || '—'}</td><td class="acts"><button class="btn ghost" type="button" data-act="edit" data-id="${esc(a.id)}">تعديل</button><button class="btn ghost" type="button" data-act="del" data-id="${esc(a.id)}">حذف</button></td></tr>`).join('')}</tbody></table></div>` : '<p>لا توجد أسئلة مضافة بعد.</p>';
}

const cur = () => { const m = location.hash.slice(1).match(/^(g\d+-s\d(?:-core|-elective)?)/); return m && view(BANK.find(p => p.id === m[1])) };
function render() {
  try { speech?.cancel() } catch { }
  document.body.classList.remove('sheet', 'dip'); sheetOn = false; dip = false; drawBankAdded = null;
  const h = location.hash.slice(1) || 'home';
  $$('header.top nav a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + (h === 'ar' || h === 'grades' ? 'home' : h)));
  const p = cur();
  if (p) { app.onclick = app.oninput = app.onchange = null; paper(p, h !== p.id ? h : null); return }
  clearInterval(timerId);
  document.body.classList.remove('ar-subj');
  if (h === 'bank') bank(); else if (h === 'about') about(); else if (h === 'admin') admin(); else if (h === 'ar') { app.onclick = app.oninput = app.onchange = null; home(true) } else { app.onclick = app.oninput = app.onchange = null; home() }
  if (h === 'grades') document.getElementById('grades')?.scrollIntoView(); else scrollTo(0, 0);
}
state.mode = store.get('qb-mode') === 'exam' ? 'exam' : 'practice';
let last = '';
addEventListener('hashchange', () => { const p = cur(), was = last; last = p ? p.id : location.hash; if (p && was === p.id) { document.getElementById(location.hash.slice(1))?.scrollIntoView(); return } render() });
last = (cur() || {}).id || location.hash;
render();
initAdded();
}
