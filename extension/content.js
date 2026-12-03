(() => {
  if (document.getElementById('puffer-helper-host')) return;
  const host = document.createElement('div'); host.id = 'puffer-helper-host';
  host.style.cssText = 'position:fixed;right:16px;top:90px;z-index:2147483646;max-width:calc(100vw - 24px)';
  const root = host.attachShadow({mode: 'open'});
  // Styled after Puffer Party: VT323 (already loaded by the page), square double-ring
  // panels, wide-tracked uppercase labels and a cyan ring for the active item.
  root.innerHTML = `<style>
    :host{color-scheme:dark;--ink:#e8f1ff;--drift:#7d93b8;--dim:#5d739c;--abyss:#060d1a;--rim:#1b3050;--cyan:#4de3ff;--key:rgba(11,21,38,.9);--hair:#7d93b838;--warn:#ff9f43}
    *{box-sizing:border-box;margin:0}
    section{width:300px;max-width:calc(100vw - 24px);font:18px/1.15 VT323,"VT323 Fallback",ui-monospace,monospace;color:var(--ink);background:rgba(8,15,28,.9);backdrop-filter:blur(6px);box-shadow:0 0 0 2px var(--abyss),0 0 0 4px var(--rim),0 0 40px rgba(0,0,0,.45);-webkit-font-smoothing:none}
    header{display:flex;align-items:center;gap:10px;padding:12px 14px 10px;cursor:move;touch-action:none;user-select:none}
    h2{font:inherit;font-size:16px;letter-spacing:3.3px;color:var(--ink)}
    h2 span{color:var(--cyan);text-shadow:0 0 10px rgba(77,227,255,.5)}
    .rule{flex:1;height:0;border-top:2px dashed var(--hair)}
    button{font:inherit;color:inherit;cursor:pointer;border:0;background:none;padding:0}
    button:focus-visible{outline:2px solid var(--cyan);outline-offset:2px}
    #min{width:26px;height:22px;font-size:18px;line-height:20px;color:var(--drift);background:var(--key);box-shadow:0 0 0 2px var(--abyss),0 0 0 3px var(--rim)}
    #min:hover{color:var(--ink)}
    main{padding:2px 14px 14px}
    section.fold main{display:none}
    section.fold header{padding-bottom:12px}
    .label{display:block;font-size:12px;letter-spacing:2.9px;color:var(--drift);text-transform:uppercase;margin-bottom:4px}
    #prompt{font-size:22px;line-height:1.05;letter-spacing:.5px;overflow-wrap:anywhere;margin-bottom:14px}
    #prompt.idle{font-size:18px;color:var(--dim)}
    #choices{display:grid;gap:10px;padding:4px}
    .pick,.slot{display:flex;align-items:center;gap:10px;width:100%;min-height:40px;text-align:left;padding:7px 8px 6px 10px;background:var(--key);box-shadow:0 0 0 2px var(--abyss),0 0 0 4px var(--rim);transition:box-shadow .12s}
    .pick:hover,.pick:focus-visible{outline:0;box-shadow:0 0 0 2px var(--abyss),0 0 0 4px var(--cyan),0 0 16px rgba(77,227,255,.35)}
    .pick:active{transform:translateY(1px)}
    .pick.filled{box-shadow:0 0 0 2px var(--abyss),0 0 0 4px var(--cyan),0 0 16px rgba(77,227,255,.35)}
    .num{flex:none;width:22px;height:22px;display:grid;place-items:center;font-size:16px;color:var(--abyss);background:var(--cyan)}
    .body{flex:1;min-width:0}
    .pick b{display:block;font-weight:400;font-size:21px;line-height:1;letter-spacing:.6px;overflow-wrap:break-word}
    .pick small:empty{display:none}
    .pick small{display:block;font-size:14px;line-height:1.1;color:var(--dim);margin-top:3px;letter-spacing:.3px}
    .slot{align-items:center;justify-content:center;font-size:14px;letter-spacing:2.9px;color:var(--dim);text-transform:uppercase;background:transparent;box-shadow:inset 0 0 0 2px var(--hair)}
    section.busy .slot{animation:pulse 1.1s steps(2) infinite}
    @keyframes pulse{50%{color:var(--cyan)}}
    #status{display:flex;align-items:center;gap:8px;min-height:18px;font-size:14px;letter-spacing:.5px;color:var(--drift);margin:14px 0 12px}
    #status::before{content:"";flex:none;width:6px;height:6px;background:var(--dim)}
    section.busy #status::before{background:var(--cyan);animation:blink .6s steps(2) infinite}
    section.failed #status{color:var(--warn)}
    section.failed #status::before{background:var(--warn)}
    @keyframes blink{50%{opacity:0}}
    footer{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:8px}
    footer button{padding:7px 4px 5px;font-size:15px;letter-spacing:1.4px;text-transform:uppercase;color:var(--drift);background:rgba(11,21,38,.85);border:1px solid var(--rim)}
    footer button:hover:not(:disabled){color:var(--ink);border-color:var(--drift)}
    #next{color:var(--cyan);border-color:var(--cyan);box-shadow:0 0 12px rgba(77,227,255,.2)}
    #next:hover:not(:disabled){color:var(--ink);background:rgba(77,227,255,.12)}
    footer button:disabled{opacity:.4;cursor:default;box-shadow:none}
    #pick.on{color:var(--cyan);border-color:var(--cyan)}
    .pick.typing{box-shadow:0 0 0 2px var(--abyss),0 0 0 4px var(--cyan),0 0 16px rgba(77,227,255,.35);animation:pulse 1.1s steps(2) infinite}
    .tier{flex:none;font-size:12px;line-height:1;letter-spacing:1.4px;text-transform:uppercase;white-space:nowrap;padding:3px 5px 2px;color:var(--t);box-shadow:inset 0 0 0 1px var(--t)}
    /* The game's own tier colours: one in a krillion yellow, deep cut purple, rare red, schooler blue. */
    .tier.krillion{--t:#ffd84d;text-shadow:0 0 8px rgba(255,216,77,.5)}.tier.deepcut{--t:#b98cff}.tier.rare{--t:#ff6b6b}.tier.schooler{--t:#5aa9ff}.tier.tooclever{--t:var(--drift)}.tier.plankton{--t:var(--dim)}
    .skip{flex:none;width:20px;height:20px;display:grid;place-items:center;font-size:18px;line-height:1;color:var(--dim);margin-right:-2px}
    .skip:hover{color:var(--warn)}
    .pick:not(:hover):not(:focus-visible) .skip{opacity:.45}
    .fine{font-size:14px;line-height:1.2;color:var(--drift);margin-top:12px;padding-top:10px;border-top:2px dashed var(--hair)}
    @media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
    </style><section><header><h2>KRILL<span>IFY</span></h2><div class="rule"></div><button id="min" aria-label="Minimize" title="Minimize">−</button></header><main><span class="label">Category</span><p id="prompt" class="idle">Waiting for a prompt…</p><span class="label">Deep cuts</span><div id="choices" aria-live="polite"></div><p id="status" role="status">Checking settings…</p><footer><button id="next">Next</button><button id="pick" title="Click the prompt text on the page">Pick</button><button id="settings">Settings</button></footer><p class="fine">Click or press Alt+number to play an answer. In solo games you press Enter. × skips one.</p></main></section>`;
  document.documentElement.append(host);
  const $ = selector => root.querySelector(selector);
  let current = '', generation = 0, busy = false, enabled = false, picking = false, custom = null;
  let lastStatus = 0, failure = false, lastSubmit = '', lastReplace = true, statusTrouble = false, statusOk = false;
  let game = '', lifecycle = null, roomPath = '';
  // Settings the panel follows: how many cards, how answers are typed, and auto-typing.
  let slots = 3, typingSpeed = 'natural', autoType = false, autoSubmit = false, autoArmed = true, typingJob = null;
  // Solo modes: Daily Dive at "/", Unlimited, and the themed packs.
  const soloPath = () => /^\/(?:$|unlimited(?:\/|$)|packs\/|(?:lexicon|movies|sports|geography|music)(?:\/|$))/.test(location.pathname);
  const partyPath = () => /^\/party(?:\/|$)/.test(location.pathname);
  // The current solo puzzle's questions, from the game's own data when the page loaded them.
  let soloPuzzle = null, soloScan = 0, soloPrompt = '';
  const usedInRoom = new Set();
  // The raw text of every used answer this game, for short-form matching (see sameThing).
  const usedText = new Set();
  const bubbleVersions = new WeakMap();
  let replacementTimer;
  let liveRoom = null;
  // The feed tags every accepted answer, and every answer rejected as not on the game's list
  // ("miss"), with its category's text. Answers from a category this tab never saw arrive with
  // an empty prompt and aren't recorded.
  let feedGame = '', syncedGame = '';
  // What you last submitted with the feed connected, to pair with the game's name for it.
  let pendingSubmit = null;
  const feedSeen = new Set();
  const feedRejects = r => Array.isArray(r.rejects) ? r.rejects.slice(0, 500) : [];
  function recordFeed(r) {
    if (r.game !== feedGame) { feedSeen.clear(); feedGame = r.game; }
    const items = [
      ...r.answers.map(x => ({answer: x?.answer, tier: typeof x?.tier === 'string' ? x.tier : '', prompt: x?.prompt})),
      ...feedRejects(r).filter(x => x?.why === 'miss').map(x => ({answer: x.text, tier: 'miss', prompt: x.prompt}))
    ];
    const byPrompt = new Map();
    for (const x of items) {
      if (typeof x.answer !== 'string' || x.answer.length > 120 || !answerKey(x.answer)) continue;
      if (typeof x.prompt !== 'string' || !x.prompt.trim() || x.prompt.length > 500) continue;
      const id = (x.tier === 'miss' ? 'x|' : 'o|') + answerKey(x.prompt) + '|' + answerKey(x.answer);
      if (feedSeen.has(id)) continue;
      feedSeen.add(id);
      if (!byPrompt.has(x.prompt)) byPrompt.set(x.prompt, []);
      byPrompt.get(x.prompt).push({answer: x.answer, tier: x.tier});
    }
    for (const [prompt, answers] of byPrompt) send({type: 'record', prompt: prompt.trim(), answers});
  }
  const feedLive = () => !!liveRoom && liveRoom.game.split(':')[0].toLowerCase() === location.pathname.split('/')[2]?.toLowerCase();
  window.addEventListener('message', event => {
    if (event.source !== window || event.origin !== location.origin || event.data?.channel !== 'krillify-game-v1') return;
    if (event.data.disconnected) { liveRoom = null; return; }
    const r = event.data.room;
    if (!r || typeof r.game !== 'string' || !/^[a-z0-9:._/-]{1,140}$/i.test(r.game) || !['lobby','countdown','round','over'].includes(r.phase) || typeof r.prompt !== 'string' || r.prompt.length > 500 || !Array.isArray(r.answers)) return;
    liveRoom = r; syncGame(); recordFeed(r);
    // Accepted answers and rejected attempts ("already said" or "not on the list") are both
    // out of play for the rest of this game.
    const played = [...r.answers.slice(0, 2500).map(x => x?.answer), ...feedRejects(r).map(x => x?.text)];
    const fresh = played.filter(x => typeof x === 'string' && x.length <= 120 && answerKey(x) && !usedInRoom.has(answerKey(x)));
    // Krillion may accept your answer under a different name ("Korean steamed eggs" for
    // "Gyeran-jjim"). When your own accepted answer arrives shortly after you submitted, what you
    // submitted is used too, and if it was a card the game's name is saved as its alias.
    const mineNew = r.answers.filter(x => x?.mine === true && typeof x.answer === 'string' && fresh.includes(x.answer));
    if (pendingSubmit && mineNew.length === 1 && pendingSubmit.game === game && Date.now() - pendingSubmit.at < 5000) {
      const said = pendingSubmit, got = mineNew[0];
      pendingSubmit = null;
      if (!sameThing(said.text, got.answer)) {
        markUsed(said.text);
        if (said.fromBank && typeof got.prompt === 'string' && got.prompt.trim()) send({type: 'record', prompt: got.prompt.trim(), answers: [{answer: got.answer, tier: typeof got.tier === 'string' ? got.tier : '', aliases: [said.text]}]});
      }
    }
    for (const answer of fresh) markUsed(answer);
    const removed = dropUsed();
    if (fresh.length) {
      const scope = game;
      send({type:'remember', game:scope, answers:fresh}).then(() => { if (removed && game === scope) refill(); });
    }
    scan();
  });
  // Answer sheets give a score from 1 to 100; turn it into the game's rarity tiers (approximate).
  const tierFromScore = score => !Number.isFinite(score) ? 'accepted' : score >= 90 ? 'krillion' : score >= 70 ? 'deepcut' : score >= 45 ? 'rare' : score >= 20 ? 'schooler' : 'plankton';
  window.addEventListener('message', event => {
    if (event.source !== window || event.origin !== location.origin || event.data?.channel !== 'krillify-solo-v1' || !soloPath()) return;
    const {puzzle, result, reveal} = event.data;
    if (puzzle && typeof puzzle.scope === 'string' && /^[a-z0-9:._/-]{1,80}$/i.test(puzzle.scope) && Array.isArray(puzzle.prompts)) {
      soloPuzzle = {scope: puzzle.scope, prompts: puzzle.prompts.filter(p => typeof p?.text === 'string').map(p => p.text).slice(0, 40)};
      syncGame(); return;
    }
    if (result && typeof result.answer === 'string' && result.answer.length <= 120) {
      const prompt = typeof result.prompt === 'string' && result.prompt.trim() ? result.prompt.trim() : current;
      if (prompt) send({type: 'record', prompt, answers: [{answer: result.answer, tier: result.accepted ? (result.tier || 'accepted') : result.miss ? 'miss' : ''}].filter(x => x.tier)});
      // Whatever the verdict, this answer is spent for this question.
      markUsed(result.answer); autoArmed = true;
      const removed = dropUsed();
      if (game) { const scope = game; send({type: 'remember', game: scope, answers: [result.answer]}).then(() => { if (removed && game === scope) refill(); }); }
      $('#status').textContent = result.accepted ? `Accepted${result.tier ? ' · ' + result.tier : ''}. Saved for next time.` : 'Not accepted. Try another card.';
      return;
    }
    if (reveal && Array.isArray(reveal.sheets)) {
      // The game showed its answer sheet after you played: keep it, so the same question in a
      // later Puffer Party or dive starts with real answers and tiers.
      for (const sheet of reveal.sheets.slice(0, 40)) {
        if (typeof sheet?.prompt !== 'string' || !Array.isArray(sheet.answers)) continue;
        const answers = sheet.answers.filter(a => typeof a?.answer === 'string').slice(0, 250).map(a => ({answer: a.answer, tier: tierFromScore(a.score)}));
        if (answers.length) send({type: 'record', prompt: sheet.prompt, answers});
      }
    }
  });
  const answerKey = value => String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  window.postMessage({channel:'krillify-request-state'}, location.origin);
  const cards = () => [...$('#choices').querySelectorAll('.pick')];
  const skipped = new Set();
  function renumber() {
    cards().forEach((button, index) => { button.querySelector('.num').textContent = index + 1; });
    for (const slot of $('#choices').querySelectorAll('.slot')) slot.remove();
    if (!current || !enabled) return;
    for (let i = cards().length; i < slots; i++) {
      const slot = document.createElement('div'); slot.className = 'slot';
      slot.textContent = busy ? 'Diving…' : 'Empty';
      $('#choices').append(slot);
    }
  }
  // Remove only the cards that were used; the rest stay where they are.
  function dropUsed() {
    let removed = false;
    for (const button of cards()) if (isUsed(button.answerTexts)) { button.remove(); removed = true; }
    if (removed) renumber();
    return removed;
  }
  const refill = () => { if (current && enabled && game && cards().length < slots) suggest({replace: false}); };
  // Copy of answerWords/sameThing in core.js (content scripts can't import modules); change both
  // together. Krillion often accepts and reports a short form ("Hiball" for "Hiball Energy"), so
  // two answers match when one, spaces ignored, equals the first whole words of the other.
  const answerWords = value => {
    const words = String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    while (words.length > 1 && ['the', 'a', 'an'].includes(words[0])) words.shift();
    return words;
  };
  const leads = (short, long) => {
    const target = short.join('');
    if (target.length < 3) return false;
    let joined = '';
    for (const word of long) { joined += word; if (joined === target) return true; if (joined.length >= target.length) return false; }
    return false;
  };
  const sameThing = (a, b) => { const x = answerWords(a), y = answerWords(b); return leads(x, y) || leads(y, x); };
  function markUsed(text) { usedInRoom.add(answerKey(text)); usedText.add(text); }
  const isUsed = texts => texts.some(value => usedInRoom.has(answerKey(value)) || [...usedText].some(used => sameThing(used, value)));
  const alreadyUsed = item => isUsed([item.answer, ...(item.aliases || [])]);
  function trackAcceptedAnswers() {
    if (!game || lifecycle?.stage !== 'round') return;
    const answers = [];
    for (const bubble of document.querySelectorAll('.pf-root .pf-seat .pf-say')) {
      const text = bubble.textContent.trim();
      const stamp = bubble.className + ':' + text;
      if (bubbleVersions.get(bubble) === stamp) continue;
      bubbleVersions.set(bubble, stamp);
      // Accepted pass bubbles are "ok"; restored accepted answers are "rest".
      if (!bubble.matches('.ok, .rest') || !text || text.length > 120) continue;
      const key = answerKey(text);
      if (!key || usedInRoom.has(key)) continue;
      markUsed(text); answers.push(text);
    }
    if (!answers.length) return;
    const scope = game;
    const removed = dropUsed();
    const saved = send({type:'remember', game:scope, answers});
    if (removed) {
      $('#status').textContent = 'An answer was used in this game. Filling its slot…';
      clearTimeout(replacementTimer);
      replacementTimer = setTimeout(async () => {
        await saved;
        if (game === scope) refill();
      }, 150);
    }
  }
  function syncGame() {
    const room = location.pathname;
    if (soloPath()) {
      // One used list per puzzle: the dive's date or the pack's puzzle number when the game told
      // us, else the page and today's date.
      const today = new Date().toISOString().slice(0, 10);
      const next = 'solo:' + (soloPuzzle?.scope || (room.replace(/[^a-z0-9/-]/gi, '') || '/') + ':' + today + (new URLSearchParams(location.search).get('game')?.replace(/\D/g, '') || ''));
      lifecycle = {id: next, stage: 'round', category: 0};
      if (next === game) return false;
      game = next; usedInRoom.clear(); usedText.clear(); lastSubmit = ''; ++generation; busy = false; current = ''; $('#choices').replaceChildren(); return true;
    }
    if (!/^\/party\/[^/]+/.test(room)) return false;
    if (liveRoom && liveRoom.game.split(':')[0].toLowerCase() === room.split('/')[2]?.toLowerCase()) {
      const next = room + ':server:' + liveRoom.game;
      lifecycle = {id:'server:' + liveRoom.game, stage:liveRoom.phase, category:0};
      if (next === game) return false;
      if (game) for (const bubble of document.querySelectorAll('.pf-root .pf-seat .pf-say')) bubbleVersions.set(bubble, bubble.className + ':' + bubble.textContent.trim());
      game = next; usedInRoom.clear(); usedText.clear(); lastSubmit = ''; ++generation; busy = false; current = ''; $('#choices').replaceChildren(); return true;
    }
    const gameRoot = document.querySelector('.pf-root');
    if (!gameRoot || gameRoot.hasAttribute('data-loading')) return false;
    if (room !== roomPath) {
      roomPath = room;
      try { lifecycle = JSON.parse(sessionStorage.getItem('puffer-helper:' + room) || 'null'); } catch { lifecycle = null; }
    }
    const label = document.querySelector('.pf-root .pf-hud-label')?.textContent.trim() || '';
    const stage = /GAME OVER/i.test(label) ? 'over' : /GET READY/i.test(label) ? 'countdown' : /LOBBY/i.test(label) || gameRoot.dataset.mode === 'lobby' ? 'lobby' : /CATEGORY/i.test(label) || detect() ? 'round' : '';
    if (!stage) return false;
    const category = Number(label.match(/CATEGORY\s+(\d+)/i)?.[1] || 0);
    const newGame = !lifecycle ||
      (stage === 'lobby' && ['round', 'over', 'countdown'].includes(lifecycle.stage)) ||
      (stage === 'countdown' && ['round', 'over'].includes(lifecycle.stage)) ||
      (stage === 'round' && lifecycle.stage === 'over') ||
      (stage === 'round' && category > 0 && lifecycle.category > category) ||
      (stage === 'lobby' && lifecycle.stage === 'lobby' && label && lifecycle.label && label !== lifecycle.label);
    if (newGame) lifecycle = {id: crypto.randomUUID(), stage, category, label};
    else lifecycle = {...lifecycle, stage, label, category: category || lifecycle.category};
    try { sessionStorage.setItem('puffer-helper:' + room, JSON.stringify(lifecycle)); } catch {}
    const next = room + ':' + lifecycle.id;
    if (next === game) return false;
    if (game) {
      // Ignore lingering bubbles from the preceding game until they change.
      for (const bubble of document.querySelectorAll('.pf-root .pf-seat .pf-say')) bubbleVersions.set(bubble, bubble.className + ':' + bubble.textContent.trim());
    }
    usedInRoom.clear(); usedText.clear(); clearTimeout(replacementTimer);
    game = next; lastSubmit = ''; ++generation; busy = false; current = ''; $('#choices').replaceChildren();
    return true;
  }
  async function send(data) {
    let timer;
    try {
      return await Promise.race([
        chrome.runtime.sendMessage(data),
        new Promise(resolve => { timer = setTimeout(() => resolve({timedOut: true, error: 'Krillify is taking too long to respond. Click Retry. If it keeps happening, reload the extension and refresh Krillion.'}), data.type === 'suggest' ? 50000 : 6000); })
      ]);
    }
    catch { return {error: 'Extension reloaded. Refresh the game page.'}; }
    finally { clearTimeout(timer); }
  }
  function visible(el) { return !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'; }
  // Solo pages: the visible text that is one of this puzzle's questions, or, before the puzzle is
  // known, the most prominent visible text that reads like a question. Pick overrides both.
  const questionLike = text => text.length >= 8 && text.length <= 200 &&
    !/answer and pass|how to play|room code|quick play|sign in|leaderboard|share/i.test(text) &&
    (/^(?:name|list|give|which|what|think of|identify|say)\b/i.test(text) || /\?$/.test(text));
  function soloDetect() {
    if (custom && custom.isConnected && visible(custom)) return custom.textContent.trim();
    if (Date.now() - soloScan < 500) return soloPrompt;
    soloScan = Date.now();
    const wanted = new Map((soloPuzzle?.prompts || []).map(text => [answerKey(text), text]));
    let best = null, bestSize = 0;
    for (const el of document.body?.querySelectorAll('h1,h2,h3,h4,p,div,span,label,strong') || []) {
      if (el.childElementCount > 4 || host.contains(el)) continue;
      const text = el.textContent.replace(/\s+/g, ' ').trim();
      if (text.length < 4 || text.length > 250) continue;
      const match = wanted.size ? wanted.get(answerKey(text)) : questionLike(text) ? text : '';
      if (!match || !visible(el)) continue;
      const size = parseFloat(getComputedStyle(el).fontSize) || 0;
      if (size > bestSize) { best = match; bestSize = size; }
    }
    return soloPrompt = best || '';
  }
  function detect() {
    if (soloPath()) return soloDetect();
    if (!partyPath()) return '';
    if (liveRoom && liveRoom.game.split(':')[0].toLowerCase() === location.pathname.split('/')[2]?.toLowerCase()) return liveRoom.phase === 'round' ? liveRoom.prompt.trim() : '';
    if (custom && custom.isConnected && visible(custom)) return custom.textContent.trim();
    const nodes = [...document.querySelectorAll('.pf-root .ds-card .prompt')];
    return nodes.reverse().find(el => visible(el) && !/^new category$/i.test(el.textContent.trim()))?.textContent.trim() || '';
  }
  function gameInput() {
    if (soloPath()) {
      // The answer box: a visible text field that isn't search, chat, a name or a room code.
      return [...document.querySelectorAll('input:not([type]), input[type="text"], input[type="search"], textarea')]
        .find(el => !host.contains(el) && visible(el) && !el.disabled && !el.readOnly &&
          !/search|chat|name|code|email|password/i.test([el.placeholder, el.getAttribute('aria-label'), el.name, el.id, el.type === 'search' ? 'search' : ''].join(' ')));
    }
    return [...document.querySelectorAll('.pf-root input.ds-input, .pf-root input[type="text"]')]
      .find(el => visible(el) && !el.disabled && !/chat|name|code/i.test([el.placeholder, el.getAttribute('aria-label')].join(' ')));
  }
  function updateButtons() {
    $('#next').disabled = !current || busy || !enabled; $('#next').textContent = failure ? 'Retry' : `Next ${slots}`;
    $('section').classList.toggle('busy', busy); $('section').classList.toggle('failed', failure);
    renumber();
  }
  function makeCard(item) {
    const button = document.createElement('button'); button.className = 'pick';
    button.answer = item.answer;
    button.answerTexts = [item.answer, ...(item.aliases || [])];
    button.answerKeys = button.answerTexts.map(answerKey);
    const num = document.createElement('span'); num.className = 'num';
    const body = document.createElement('span'); body.className = 'body';
    const title = document.createElement('b'); title.textContent = item.answer;
    const tierNames = {krillion: 'krillion', deepcut: 'deep cut', rare: 'rare', tooclever: 'too clever', schooler: 'schooler', plankton: 'plankton'};
    let tier = null;
    if (tierNames[item.tier]) { tier = document.createElement('span'); tier.className = 'tier ' + item.tier; tier.textContent = tierNames[item.tier]; }
    // Skip: drop this card for the current prompt without counting it as used.
    const skip = document.createElement('span'); skip.className = 'skip'; skip.textContent = '×';
    skip.setAttribute('role', 'button'); skip.title = 'Skip this answer'; skip.setAttribute('aria-label', 'Skip ' + item.answer);
    skip.addEventListener('click', event => {
      event.stopPropagation();
      for (const text of [item.answer, ...(item.aliases || [])]) skipped.add(text);
      button.remove(); renumber(); refill();
    });
    const note = document.createElement('small'); note.textContent = item.note;
    body.append(title, note); button.append(...[num, body, tier, skip].filter(Boolean));
    button.item = item;
    button.addEventListener('click', () => fill(button));
    return button;
  }
  // Put a card's answer in the game box, typed a character at a time like a person would, or all
  // at once with typing set to instant. In Puffer Party it then presses the game's Send button, on
  // your turn only. In solo modes you submit. Typing stops if the prompt or turn changes, the box
  // goes away, someone plays that answer, or you type in the box yourself.
  const speeds = {
    fast: {key: [35, 75], start: [180, 380], finish: [150, 330], space: [75, 125]},
    natural: {key: [75, 145], start: [380, 750], finish: [300, 650], space: [150, 280]},
    slow: {key: [130, 230], start: [500, 950], finish: [450, 850], space: [230, 440]}
  };
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  const between = ([low, high]) => low + Math.random() * (high - low);
  function setValue(input, value, data) {
    const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(input, value);
    input.dispatchEvent(data === undefined ? new Event('input', {bubbles: true}) : new InputEvent('input', {bubbles: true, inputType: 'insertText', data}));
  }
  const sendButton = input => input.closest('.ds-dock-inner')?.querySelector('button[aria-label="Send answer"]')
    || document.querySelector('.pf-root button[aria-label="Send answer"]');
  // submit: press Send when done (Puffer Party only). Auto-type passes the auto-submit setting.
  async function fill(button, {submit = true} = {}) {
    const item = button.item, answer = item.answer;
    if (alreadyUsed(item)) { button.remove(); renumber(); $('#status').textContent = 'That answer was already used. Choose another.'; refill(); return; }
    const input = gameInput();
    if (!input) { $('#status').textContent = 'Answer box isn’t available yet. Wait for your turn.'; return; }
    const party = partyPath();
    if (party && !myTurn(input)) { $('#status').textContent = 'Wait until it’s your turn to send an answer.'; return; }
    const job = typingJob = {}, prompt = current, timing = speeds[typingSpeed];
    // Compare the box loosely: a game may change case as you type.
    const ok = expected => typingJob === job && current === prompt && input.isConnected && !input.disabled && gameInput() === input &&
      input.value.toLowerCase() === expected.toLowerCase() && (!party || myTurn(input)) && !alreadyUsed(item);
    const stop = () => { if (typingJob === job) $('#status').textContent = 'Typing stopped: the turn or prompt changed, or the box was edited.'; };
    for (const other of cards()) { other.classList.toggle('filled', other === button); other.classList.toggle('typing', other === button && !!timing); }
    input.focus();
    try {
      const before = input.value;
      if (timing) {
        $('#status').textContent = `Typing “${answer}”…`;
        await pause(between(timing.start));
        if (!ok(before)) return stop();
        let typed = '';
        setValue(input, '');
        const letters = Array.from(answer);
        for (let i = 0; i < letters.length; i++) {
          if (!ok(typed)) return stop();
          typed += letters[i]; setValue(input, typed, letters[i]);
          if (i < letters.length - 1) await pause(between(letters[i] === ' ' ? timing.space : timing.key));
        }
        if (party && submit) await pause(between(timing.finish));
      } else {
        if (!ok(before)) return stop();
        setValue(input, answer);
        if (party && submit) await pause(0); // Let the game render its Send state.
      }
      if (!ok(answer)) return stop();
      if (!party || !submit) { $('#status').textContent = 'Typed. Press Enter in the game to submit.'; return; }
      const send = sendButton(input);
      if (!visible(send) || send.disabled) { $('#status').textContent = 'Typed, but the game’s Send button isn’t available. Press Enter to submit.'; return; }
      // The click listener below records the answer, like a Send you clicked yourself.
      send.click();
      $('#status').textContent = `Sent “${answer}”.`;
    } finally {
      button.classList.remove('typing');
      if (typingJob === job) typingJob = null;
    }
  }
  // replace: swap the whole bank (new prompt, Next 3). Otherwise only fill the empty slots
  // and leave the cards already shown untouched.
  async function suggest({replace = true, skipShown = false} = {}) {
    if (!current || !enabled || !game) return;
    const keep = replace ? [] : cards();
    const need = slots - keep.length;
    if (need <= 0) return;
    const version = ++generation, prompt = current;
    lastReplace = replace;
    busy = true; failure = false; updateButtons();
    $('#status').textContent = replace ? 'Finding obscure answers…' : 'Filling the empty slot…';
    const avoid = (replace ? (skipShown ? cards() : []) : keep).flatMap(button => button.answerTexts);
    let result;
    const request = {type: 'suggest', game, prompt, want: need, topUp: !replace, excluded: [...avoid, ...skipped, ...usedInRoom, ...usedText]};
    try {
      result = await send(request);
      if (result?.timedOut && version === generation) result = await send(request);
    } catch { result = {error: 'Could not load suggestions. Click Retry.'}; }
    if (version !== generation) return;
    busy = false;
    if (result?.error || !Array.isArray(result?.answers)) {
      failure = true; $('#status').textContent = result?.error || 'No response. Retry.'; updateButtons(); return;
    }
    // Skip anything used, or another form of an answer already on screen or earlier in this batch.
    const onScreen = (replace ? [] : cards()).flatMap(button => button.answerTexts);
    const available = [];
    for (const item of result.answers) {
      const texts = [item.answer, ...(item.aliases || [])];
      if (alreadyUsed(item) || texts.some(text => onScreen.some(shown => sameThing(shown, text)))) continue;
      available.push(item); onScreen.push(...texts);
    }
    if (replace) $('#choices').replaceChildren();
    for (const item of available.slice(0, Math.max(0, slots - cards().length))) $('#choices').append(makeCard(item));
    renumber();
    const count = cards().length;
    $('#status').textContent = `${result.source || 'Cached suggestions'} · ${count} left`;
    updateButtons();
    if (count < slots && (available.length < result.answers.length || result.more)) {
      // An answer was used while this request ran, or the cache was short: top up the free slots.
      clearTimeout(replacementTimer);
      replacementTimer = setTimeout(() => { if (!busy && current === prompt) refill(); }, 150);
    }
  }
  async function scan() {
    syncGame();
    if (lifecycle?.stage === 'over' && game && syncedGame !== game) { syncedGame = game; send({type: 'sync'}); }
    trackAcceptedAnswers();
    if (Date.now() - lastStatus > 2500) {
      lastStatus = Date.now();
      const status = await send({type: 'status', game});
      if (status?.error) {
        if (!statusOk && !busy && !cards().length && !failure) { $('#status').textContent = status.error; statusTrouble = true; }
        return;
      }
      if (statusTrouble) { statusTrouble = false; $('#status').textContent = current ? '' : 'Ready. Open a room to begin.'; }
      const wasEnabled = enabled; enabled = !!status?.enabled;
      typingSpeed = typeof status?.typing === 'string' ? status.typing : 'natural'; autoType = !!status?.autoType; autoSubmit = !!status?.autoSubmit;
      const wanted = Number.isInteger(status?.count) ? Math.min(8, Math.max(1, status.count)) : 3;
      if (wanted !== slots) {
        slots = wanted;
        while (cards().length > slots) cards().at(-1).remove();
        updateButtons(); refill();
      }
      if (!statusOk) { statusOk = true; if (enabled && !current) $('#status').textContent = 'Ready. Open a room to begin.'; }
      if (!enabled) {
        if (wasEnabled) { ++generation; busy = false; $('#choices').replaceChildren(); }
        $('#status').textContent = status?.error || 'Paused — open Settings to enable.'; updateButtons();
      } else if (!wasEnabled && current) suggest();
    }
    const prompt = detect();
    if (prompt !== current) {
      if (busy) send({type: 'cancel'});
      typingJob = null; autoArmed = true; skipped.clear();
      ++generation; busy = false; current = prompt; failure = false; $('#choices').replaceChildren();
      $('#prompt').textContent = prompt || 'Waiting for a prompt…'; $('#prompt').classList.toggle('idle', !prompt);
      if (prompt && enabled) suggest();
      else if (enabled) $('#status').textContent = 'Ready. Open a room to begin.';
      updateButtons();
    }
    host.style.display = partyPath() || soloPath() ? '' : 'none';
    // Auto-type: when your answer box opens (your turn in Puffer Party, or a new question in a
    // solo game), type the top card. Re-armed when the box closes, the prompt changes or an
    // answer is submitted. With auto-submit on it also sends it in Puffer Party, once per turn: a
    // rejected answer leaves the turn with you, and it waits for the next turn instead of retrying.
    const input = enabled && current ? gameInput() : null;
    if (!input || (partyPath() && !myTurn(input))) autoArmed = true;
    else if (autoType && autoArmed && !typingJob && !busy && cards().length && !input.value.trim() && myTurn(input)) { autoArmed = false; fill(cards()[0], {submit: autoSubmit}); }
  }
  $('#next').onclick = () => failure && !lastReplace ? refill() : suggest({skipShown: !failure});
  $('#settings').onclick = () => send({type: 'settings'});
  $('#min').onclick = () => { const collapsed = $('section').classList.toggle('fold'); $('#min').textContent = collapsed ? '+' : '−'; };
  $('#pick').onclick = () => { picking = !picking; $('#pick').classList.toggle('on', picking); $('#status').textContent = picking ? 'Click the prompt text on the game page.' : 'Pick cancelled.'; };
  document.addEventListener('click', event => {
    if (!picking || event.composedPath().includes(host)) return;
    event.preventDefault(); event.stopImmediatePropagation(); custom = event.target; picking = false; $('#pick').classList.remove('on'); current = ''; scan();
  }, true);
  // Without the game feed, fall back to treating Enter in the answer box as a submission. With
  // it, wait for the game's verdict: it ignores Enter when it isn't your turn, and the feed
  // reports both accepted and rejected answers.
  const rememberInput = () => {
    if (!(autoSubmit && partyPath())) autoArmed = true;
    typingJob = null;
    if (feedLive()) {
      const said = gameInput()?.value?.trim();
      if (said && said.length <= 120) pendingSubmit = {text: said, at: Date.now(), game, fromBank: cards().some(button => button.answerTexts.some(text => sameThing(text, said)))};
      return;
    }
    const input = gameInput(), answer = input?.value?.trim();
    if (!answer || !game || answer === lastSubmit) return;
    lastSubmit = answer;
    const scope = game, saved = send({type: 'remember', game, answers: [answer]});
    // Submitting a bank answer removes just that card and fills its slot. A typed answer
    // that isn't in the bank leaves the bank alone.
    markUsed(answer);
    const card = cards().find(button => button.answerTexts.some(text => sameThing(text, answer)));
    if (!card) return;
    card.remove(); renumber();
    saved.then(() => { if (game === scope) refill(); });
  };
  document.addEventListener('keydown', event => { if (event.key === 'Enter' && event.target === gameInput()) rememberInput(); }, true);
  document.addEventListener('submit', event => { if (event.target.contains(gameInput())) rememberInput(); }, true);
  document.addEventListener('click', event => {
    if (event.target.closest?.('.pf-root button[aria-label="Send answer"]')) rememberInput();
  }, true);
  // In Puffer Party the box says "Your puffer — type!" on your turn. Other players see what you
  // type, so auto-type waits for your turn there.
  const myTurn = input => !partyPath() || (!liveRoom || liveRoom.phase === 'round') && (!input.placeholder || /your puffer/i.test(input.placeholder));
  // Alt+1 to Alt+8 type that card, from anywhere on the page.
  document.addEventListener('keydown', event => {
    if (!event.altKey || event.ctrlKey || event.metaKey || !/^Digit[1-8]$/.test(event.code)) return;
    const button = cards()[Number(event.code.slice(5)) - 1];
    if (!button || host.style.display === 'none') return;
    event.preventDefault(); event.stopPropagation(); fill(button);
  }, true);
  // Drag the panel away from game controls.
  $('header').addEventListener('pointerdown', event => {
    if (event.target.closest('button')) return;
    const rect = host.getBoundingClientRect(), dx = event.clientX - rect.left, dy = event.clientY - rect.top;
    $('header').setPointerCapture(event.pointerId);
    const move = e => { host.style.right = 'auto'; host.style.left = Math.max(0, Math.min(innerWidth - rect.width, e.clientX - dx)) + 'px'; host.style.top = Math.max(0, Math.min(innerHeight - 45, e.clientY - dy)) + 'px'; };
    const stop = () => { $('header').removeEventListener('pointermove', move); $('header').removeEventListener('pointerup', stop); $('header').removeEventListener('pointercancel', stop); };
    $('header').addEventListener('pointermove', move); $('header').addEventListener('pointerup', stop); $('header').addEventListener('pointercancel', stop);
  });
  // Polling avoids rerunning on the game's continuously animated DOM; 200 ms detection delay.
  const answersObserver = new MutationObserver(records => {
    if (records.some(record => {
      const target = record.target instanceof Element ? record.target : record.target.parentElement;
      return target && (target.closest('.pf-say') || [...record.addedNodes].some(node => node instanceof Element && (node.matches('.pf-say, .pf-seat') || node.querySelector('.pf-say'))));
    })) {
      syncGame(); trackAcceptedAnswers();
    }
  });
  answersObserver.observe(document.documentElement, {subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class']});
  setInterval(scan, 200); scan();
})();
