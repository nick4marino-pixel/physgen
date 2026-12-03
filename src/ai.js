/* ---------- AI assistant: Claude (inside claude.ai, no key) or the teacher's own Gemini / Claude API key ---------- */
/* Only question text is ever sent. Student names, answers and grades never are. */
let aiSampleP = null;
const aiSample = () => {
  if (!aiSampleP) aiSampleP = (window.claude && typeof window.claude.use === 'function') ? Promise.race([window.claude.use('sample').catch(() => null), new Promise(r => setTimeout(() => r(null), 11000))]) : Promise.resolve(null);
  return aiSampleP;
};
const aiCfg = () => Object.assign({provider:'auto', key:'', model:''}, S.meta.ai || {});
const AI_MODELS = {gemini:'gemini-2.5-flash', claude:'claude-sonnet-5-5'};
async function aiRoute(){
  const c = aiCfg();
  if (c.provider === 'off') return null;
  if (c.provider === 'auto' || c.provider === 'claude-app'){ const s = await aiSample(); if (s) return {kind:'claude-app', s}; if (c.provider === 'claude-app') return null; }
  if ((c.provider === 'gemini' || c.provider === 'claude') && c.key) return {kind:c.provider, key:c.key, model:c.model || AI_MODELS[c.provider]};
  if (c.provider === 'auto' && c.key && c.keyProvider) return {kind:c.keyProvider, key:c.key, model:c.model || AI_MODELS[c.keyProvider]};
  return null;
}
const aiName = r => r.kind === 'gemini' ? 'Gemini' : 'Claude';
async function aiAsk(prompt, {signal, onText} = {}){
  const r = await aiRoute();
  if (!r) throw Object.assign(new Error('AI isn’t set up yet.'), {code:'setup'});
  if (r.kind === 'claude-app'){
    try { const out = await r.s(prompt, {modelTier:'default', signal, onText}); return out.text; }
    catch (e){ if (e && e.code === 'not_granted') throw new Error('Claude access was not allowed. You can allow it next time you’re asked.'); if (e && e.code === 'rate_limited') throw new Error('Claude is busy. Wait a minute and try again.'); throw new Error((e && e.message) || 'Claude did not answer'); }
  }
  if (r.kind === 'claude'){
    const res = await fetch('https://api.anthropic.com/v1/messages', {method:'POST', signal, headers:{'content-type':'application/json', 'x-api-key':r.key, 'anthropic-version':'2023-06-01', 'anthropic-dangerous-direct-browser-access':'true'},
      body:JSON.stringify({model:r.model, max_tokens:12000, messages:[{role:'user', content:prompt}]})});
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(res.status === 401 ? 'Claude rejected the API key. Check it in Settings → AI assistant.' : (d.error && d.error.message) || 'Claude API error ' + res.status);
    return (d.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  }
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(r.model)}:generateContent`, {method:'POST', signal, headers:{'content-type':'application/json', 'x-goog-api-key':r.key},
    body:JSON.stringify({contents:[{role:'user', parts:[{text:prompt}]}], generationConfig:{responseMimeType:'application/json', temperature:0.7}})});
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(res.status === 400 && /API key/i.test(JSON.stringify(d)) ? 'Gemini rejected the API key. Check it in Settings → AI assistant.' : (d.error && d.error.message) || 'Gemini error ' + res.status);
  return ((d.candidates || [])[0]?.content?.parts || []).map(p => p.text || '').join('');
}
function aiJSON(text){
  let t = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  try { return JSON.parse(t); } catch {}
  const a = t.indexOf('['), o = t.indexOf('{'); const st = a >= 0 && (a < o || o < 0) ? a : o; const en = Math.max(t.lastIndexOf(']'), t.lastIndexOf('}'));
  if (st >= 0 && en > st) return JSON.parse(t.slice(st, en + 1));
  throw new Error('The AI’s answer wasn’t in the expected format. Try again.');
}

const AI_FORMAT = `PhysGen question format (JSON). Every question has: "title" (short, under 8 words), "topic", "type", "points" (number), "level" ("mild", "medium" or "spicy" for difficulty), "standards" (comma-separated PA STEELS codes or ""), "stem" (the question text), "explanation" (one or two sentences for the answer key).
Text may use {name} to insert a variable's value and {=expression} for a computed value. Use Unicode for units and symbols (m/s², Ω, θ, ·). Never use LaTeX.
Types and their extra fields:
- "numerical": randomized calculation. "vars": [{"name","min","max","step","decimals","unit"}] (names are short identifiers like m, v1, theta; never "e" or "pi"); optional "constraint" (an expression that must be true, like "v2 > v1"); "parts": [{"label":"a","prompt","expr","units","decimals","tol":2,"tolType":"%"}]. "expr" is the answer formula using the variable names, + - * / ^, parentheses, and functions sqrt, sin, cos, tan (radians), sind, cosd, tand (degrees), asind, acosd, atand, ln, log, abs, min, max, round; constants pi and g is NOT built in (write 9.8). A later part can use an earlier answer as ans_a, ans_b. The stem must mention every variable with its unit, e.g. "A {m} kg cart moves at {v} m/s." Choose ranges that give sensible physical answers.
- "multiple-choice": "options": [{"text","correct":true|false,"why"}], exactly one correct, 4 options, wrong options built from common student mistakes, "why" explains each.
- "multi-select": like multiple-choice but two or more correct.
- "true-false": "stem" is a statement, "answer": true|false, "explainFalse": false.
- "short-answer": "modelAnswer" (what a full-credit answer says), "lines" (4–8).
- "fill-blank": "stem" with each answer wrapped in [[double brackets]], e.g. "The SI unit of force is the [[newton]]."
Class levels (optional): "hint" is a short nudge shown only to classes whose level shows hints (name the idea or equation to use, don't give the answer). A numerical part may have "levels": a list from @@LEVELKEYS@@ naming the classes that see it (leave it out for all). Use this for a Regular-only first step like "List the known values" or an AP-only extension like deriving a symbolic expression or analyzing a limiting case. "courseLevels" on a question limits the whole question the same way.`;
const aiFormat = () => AI_FORMAT.replace('@@LEVELKEYS@@', COURSE_LEVELS.map(([k]) => `"${k}" (${(levelOf({courseLevel:k, levelSet:S.config.levelSet}) || {}).name || k})`).join(', '));
function aiExamples(){
  try { const lib = draftLibrary(); const pick = [...(lib['3.2.9-12.I'] || []), ...(lib['3.2.9-12.J'] || []).slice(0, 1)];
    return JSON.stringify(pick.slice(0, 3).map(q => Object.assign({level:'', standards:'', explanation:''}, q))); } catch { return '[]'; }
}
function aiCheck(q){
  const flags = [];
  try { const inst = instantiate(q, mulberry32(11)); (inst.errors || []).slice(0, 3).forEach(e => flags.push(e)); } catch (e){ flags.push(e.message); }
  return flags;
}
function aiToItems(arr, src){
  const list = Array.isArray(arr) ? arr : (arr && (arr.questions || arr.items)) || [];
  return list.filter(x => x && typeof x === 'object' && x.stem).map(x => { const q = normalizeQuestion(Object.assign({}, x, {id:undefined}));
    q.aiMade = true; return {q, flags:aiCheck(q), numbered:true, looks:true, file:src}; });
}
async function aiBusy(title, run){
  // A small modal with a stop button while the AI works
  const ctl = new AbortController(); let done = false;
  const p = modal({title, body:`<p class="help" style="font-size:14px;margin:0" id="ai-stat" role="status">Working… this usually takes 10 to 40 seconds.</p><pre id="ai-live" class="help mono" style="max-height:180px;overflow:auto;white-space:pre-wrap;margin:8px 0 0;font-size:11.5px"></pre>`,
    actions:[{label:'Stop', value:'stop'}]}).then(v => { if (!done){ ctl.abort(); } return v; });
  try {
    const out = await run(ctl.signal, t => { const el = $('#ai-live'); if (el){ el.textContent = t.slice(-1200); el.scrollTop = el.scrollHeight; } });
    done = true; const b = $('.mbox [data-mi="0"]'); if (b) b.click(); await p; return out;
  } catch (e){ done = true; const b = $('.mbox [data-mi="0"]'); if (b) b.click(); await p; if (e.name === 'AbortError') return null; throw e; }
}
async function aiReady(){
  const r = await aiRoute(); if (r) return r;
  const g = await aiSetupDialog(true); if (!g) return null; return aiRoute();
}

/* --- Write new questions --- */
async function aiWriteDialog(){
  const r0 = await aiReady(); if (!r0) return;
  const stds = STEELS.filter(s => /^3\.2\.9-12|^3\.3\.9-12\.D/.test(s[0]));
  const topics = [...new Set(S.bank.map(q => q.topic))];
  const last = Object.assign({n:5, types:['numerical', 'multiple-choice'], level:'medium'}, S.ui.aiLast || {});
  const types = [['numerical', 'Calculations (randomized)'], ['multiple-choice', 'Multiple choice'], ['true-false', 'True / false'], ['short-answer', 'Short answer'], ['fill-blank', 'Fill in the blank'], ['multi-select', 'Multiple select']];
  const r = await modal({title:'Write questions with AI', wide:true,
    body:`<p class="help" style="font-size:14px;margin-top:0">Using ${aiName(r0)}${r0.kind === 'claude-app' ? ' through your Claude account' : ' with your API key'}. You’ll check every question before it’s added.</p>
    <div class="grid gap-3">
      <label class="fld"><span class="fld-l">What should the questions cover?</span><textarea class="inp" id="ai-what" rows="3" placeholder="e.g. Conservation of momentum in 1-D collisions, including carts that stick together">${esc(last.what || '')}</textarea></label>
      <div class="grid grid-cols-2 gap-2">
        <label class="fld"><span class="fld-l">Standard (optional)</span><select class="inp" id="ai-std"><option value="">None</option>${stds.map(s => `<option value="${esc(s[0])}"${last.std === s[0] ? ' selected' : ''}>${esc(s[0])}: ${esc(s[3].slice(0, 70))}…</option>`).join('')}</select></label>
        <label class="fld"><span class="fld-l">Topic in your bank</span><input class="inp" id="ai-topic" list="ai-topics" value="${esc(last.topic || '')}" placeholder="e.g. Momentum"><datalist id="ai-topics">${topics.map(t => `<option value="${esc(t)}">`).join('')}</datalist></label>
        <label class="fld"><span class="fld-l">How many</span><input class="inp" type="number" id="ai-n" min="1" max="15" value="${+last.n || 5}"></label>
        <label class="fld"><span class="fld-l">Difficulty</span><select class="inp" id="ai-level">${[['mixed', 'Mixed'], ['mild', 'Mild (recall, one step)'], ['medium', 'Medium (two steps)'], ['spicy', 'Spicy (multi-step, reasoning)']].map(([v, l]) => `<option value="${v}"${last.level === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      </div>
      <fieldset class="fld"><legend class="fld-l">Question types</legend><div class="flex flex-wrap gap-3">${types.map(([v, l]) => `<label class="tog"><input type="checkbox" data-ai-type="${v}"${last.types.includes(v) ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>
      <label class="fld"><span class="fld-l">Anything else? (optional)</span><input class="inp" id="ai-extra" value="${esc(last.extra || '')}" placeholder="e.g. Use sports examples. Avoid trig. Grade 10 reading level."></label>
    </div>`,
    actions:[{label:'Cancel', value:null}, {label:'Write questions', kind:'primary', run:root => {
      const o = {what:$('#ai-what', root).value.trim(), std:$('#ai-std', root).value, topic:$('#ai-topic', root).value.trim(), n:Math.max(1, Math.min(15, +$('#ai-n', root).value || 5)), level:$('#ai-level', root).value, extra:$('#ai-extra', root).value.trim(), types:$$('[data-ai-type]', root).filter(c => c.checked).map(c => c.dataset.aiType)};
      if (!o.what && !o.std){ toast('Describe what the questions should cover, or pick a standard', 'error'); return false; }
      if (!o.types.length){ toast('Pick at least one question type', 'error'); return false; }
      return o; }}]});
  if (!r) return;
  S.ui.aiLast = r; saveSoon();
  const std = r.std ? STEELS.find(s => s[0] === r.std) : null;
  const avoid = S.bank.filter(q => !r.topic || q.topic === r.topic).slice(0, 25).map(q => '- ' + q.title).join('\n');
  const prompt = `You are helping a 10th-grade physics teacher in Pennsylvania write exam questions.
Write ${r.n} new questions about: ${r.what || (std && std[3])}.
${std ? `Align them to PA STEELS standard ${std[0]}: "${std[3]}". Put "${std[0]}" in "standards".` : ''}
Use only these types, spread across them: ${r.types.join(', ')}.
Difficulty: ${r.level === 'mixed' ? 'a mix of mild, medium and spicy' : r.level}.
Topic field: "${r.topic || 'use a short physics topic name'}".
${r.extra ? 'Teacher’s notes: ' + r.extra : ''}
${avoid ? 'The bank already has these; don’t repeat them:\n' + avoid : ''}
Physics must be correct. Numbers must give realistic answers. Prefer "numerical" questions with variables so every version of the test gets different numbers.

${aiFormat()}

Examples of well-formed questions:
${aiExamples()}

Answer with ONLY a JSON array of ${r.n} question objects. No other text.`;
  let items;
  try { items = await aiBusy('Writing questions…', async (signal, live) => aiToItems(aiJSON(await aiAsk(prompt, {signal, onText:x => live(x.text)})), (aiName(r0)) + ': ' + (r.topic || r.what.slice(0, 40)))); }
  catch (e){ if (e.code === 'setup') return aiSetupDialog(); toast(e.message, 'error'); return; }
  if (!items) return;
  if (!items.length){ toast('The AI didn’t return any questions. Try again or reword the request.', 'error'); return; }
  if (r.topic) items.forEach(it => { it.q.topic = r.topic; });
  return docImportReview(items);
}

/* --- Improve one question --- */
const AI_FIX = [
  ['answers', 'Fill in missing answers and answer formulas', q => q.type !== 'short-answer' || !q.modelAnswer],
  ['vars', 'Turn the numbers into variables so each version is different', q => q.type === 'numerical'],
  ['distractors', 'Write wrong choices from common mistakes, with explanations', q => /multiple/.test(q.type)],
  ['explain', 'Write a worked explanation for the answer key', () => true],
  ['levels', 'Add a hint and a guided first step for Regular, and a challenge part for AP', () => true],
  ['wording', 'Tighten the wording for 10th graders', () => true]];
async function aiFixDialog(){
  const q = curQ(); if (!q) return; const r0 = await aiReady(); if (!r0) return;
  const errs = aiCheck(q);
  const r = await modal({title:'Improve this question with AI', body:`<p class="help" style="font-size:14px;margin-top:0">“${esc(q.title)}” goes to ${aiName(r0)}. You’ll see the result before anything changes, and Undo works afterward.</p>
    ${errs.length ? `<p class="help" style="margin-top:0">Problems PhysGen sees now: <span class="imp-flag">${esc(errs.join(' · '))}</span></p>` : ''}
    <div class="grid gap-2">${AI_FIX.map(([k, l, ok]) => `<label class="tog"><input type="checkbox" data-fix="${k}"${ok(q) && (k === 'answers' ? errs.length : k === 'distractors' ? (q.options || []).some(o => !o.text.trim() || !o.why) : k === 'explain' ? !q.explanation : false) ? ' checked' : ''}${ok(q) ? '' : ' disabled'}><span>${l}</span></label>`).join('')}
    <label class="fld"><span class="fld-l">Or tell it what to change</span><input class="inp" id="fix-extra" placeholder="e.g. Add a part (c) asking for the time"></label></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Ask AI', kind:'primary', run:root => { const k = $$('[data-fix]', root).filter(c => c.checked).map(c => c.dataset.fix), extra = $('#fix-extra', root).value.trim(); if (!k.length && !extra){ toast('Pick something to change', 'error'); return false; } return {k, extra}; }}]});
  if (!r) return;
  const send = Object.assign({}, q); delete send.id; if (send.image && send.image.src && send.image.src.startsWith('data:')) send.image = Object.assign({}, send.image, {src:'(picture)'});
  const asks = r.k.map(k => '- ' + AI_FIX.find(f => f[0] === k)[1]).join('\n');
  const prompt = `You are helping a 10th-grade physics teacher improve one exam question.
Make these changes:
${asks}${r.extra ? '\n- ' + r.extra : ''}
Keep everything else the same, including the question type unless asked otherwise. Physics must be correct.
${errs.length ? 'PhysGen currently reports these problems: ' + errs.join('; ') : ''}

${aiFormat()}

The question now:
${JSON.stringify(send)}

Answer with ONLY the full revised question as one JSON object, plus a field "changes" with one short sentence saying what you changed.`;
  let out;
  try { out = await aiBusy('Improving the question…', async (signal, live) => aiJSON(await aiAsk(prompt, {signal, onText:x => live(x.text)}))); }
  catch (e){ toast(e.message, 'error'); return; }
  if (!out) return; if (Array.isArray(out)) out = out[0];
  const changes = String(out.changes || ''); delete out.changes;
  const nq = normalizeQuestion(Object.assign({}, q, out, {id:q.id, image:q.image}));
  const nerr = aiCheck(nq);
  const prev = inst => { try { const i = instantiate(inst, mulberry32(5)); return `<div class="paper mini" style="--pf:Georgia;--ps:1;--plh:1.4;padding:10px"><div>${i.stemHtml || ''}</div>${(i.parts || []).map(p => `<div>(${esc(p.label)}) ${p.promptHtml || ''} <b>→ ${esc(p.plain || '')} ${esc(p.units || '')}</b></div>`).join('')}${(nq.options || []).length ? `<ol class="imp-opts">${nq.options.map(o => `<li${o.correct ? ' class="ok"' : ''}>${esc(o.text)}</li>`).join('')}</ol>` : ''}</div>`; } catch { return ''; } };
  const ok = await modal({title:'Use the AI’s version?', wide:true, body:`${changes ? `<p style="margin-top:0"><b>${esc(changes)}</b></p>` : ''}<p class="help">One sample version, with answers:</p>${prev(nq)}${nerr.length ? `<p class="help"><span class="imp-flag">Still needs: ${esc(nerr.join(' · '))}</span></p>` : '<p class="help">PhysGen checked it and found no problems.</p>'}`,
    actions:[{label:'Keep mine', value:false}, {label:'Use this version', kind:'primary', value:true}]});
  if (!ok) return;
  Object.keys(q).forEach(k => delete q[k]); Object.assign(q, nq);
  afterBankChange(true); toast('Question updated. Undo brings back the old version.', 'success');
}

/* --- settings --- */
async function aiSetupDialog(fromFeature){
  const c = aiCfg(); const s = await aiSample();
  const r = await modal({title:'AI assistant', wide:true, body:`${fromFeature ? '<p style="margin-top:0"><b>Choose how PhysGen reaches an AI first.</b></p>' : ''}
    <p class="help" style="font-size:14px;margin-top:0">AI can write new questions and fix up imported ones. Only question text is sent. Student names, answers and grades never leave this browser. Check your district’s AI policy before using it.</p>
    <div class="grid gap-3">
      <label class="tog" style="align-items:flex-start"><input type="radio" name="ai-p" value="auto"${c.provider === 'auto' ? ' checked' : ''}><span><b>Claude through your Claude account</b><span class="help" style="display:block">${s ? 'Available here. No key needed; Claude asks permission the first time.' : 'Only works when PhysGen is opened inside claude.ai. Not available on this page.'}</span></span></label>
      <label class="tog" style="align-items:flex-start"><input type="radio" name="ai-p" value="gemini"${c.provider === 'gemini' ? ' checked' : ''}><span><b>Google Gemini with your API key</b><span class="help" style="display:block">Free tier available. Get a key at aistudio.google.com → Get API key.</span></span></label>
      <label class="tog" style="align-items:flex-start"><input type="radio" name="ai-p" value="claude"${c.provider === 'claude' ? ' checked' : ''}><span><b>Claude with your API key</b><span class="help" style="display:block">Pay as you go, usually a few cents per batch. Get a key at console.anthropic.com.</span></span></label>
      <label class="tog" style="align-items:flex-start"><input type="radio" name="ai-p" value="off"${c.provider === 'off' ? ' checked' : ''}><span><b>Off</b><span class="help" style="display:block">Hide AI features.</span></span></label>
      <div class="grid grid-cols-2 gap-2" id="ai-keyrow"><label class="fld"><span class="fld-l">API key</span><input class="inp mono" id="ai-key" type="password" autocomplete="off" value="${esc(c.key)}" placeholder="Paste your key"></label>
        <label class="fld"><span class="fld-l">Model (optional)</span><input class="inp mono" id="ai-model" value="${esc(c.model)}" placeholder="Default"></label>
        <p class="help col-span-2 m-0">The key is saved only in this browser. Backups leave it out, so it isn’t shared if you send a backup to someone.</p></div>
    </div>`,
    onOpen:root => { const sync = () => { const v = ($('[name=ai-p]:checked', root) || {}).value; $('#ai-keyrow', root).style.display = v === 'gemini' || v === 'claude' ? '' : 'none'; const m = $('#ai-model', root); m.placeholder = AI_MODELS[v] || 'Default'; }; $$('[name=ai-p]', root).forEach(x => x.onchange = sync); sync(); },
    actions:[{label:'Cancel', value:null}, {label:'Save', kind:'primary', run:root => {
      const provider = ($('[name=ai-p]:checked', root) || {}).value || 'auto', key = $('#ai-key', root).value.trim(), model = $('#ai-model', root).value.trim();
      if ((provider === 'gemini' || provider === 'claude') && !key){ toast('Paste your API key', 'error'); return false; }
      if (provider === 'auto' && !s && !key){ toast('Claude through your account isn’t available on this page. Choose Gemini or Claude with a key.', 'error'); return false; }
      return {provider, key, model, keyProvider:provider === 'gemini' || provider === 'claude' ? provider : c.keyProvider}; }}]});
  if (!r) return null;
  S.meta.ai = r; saveSoon(); applyAiVisibility(); toast(r.provider === 'off' ? 'AI features hidden' : 'AI assistant saved', 'success'); return r;
}
function applyAiVisibility(){ document.body.classList.toggle('ai-off', aiCfg().provider === 'off'); }
ACT['ai-write'] = () => aiWriteDialog();
ACT['ai-fix'] = () => aiFixDialog();
ACT['ai-setup'] = () => aiSetupDialog();
