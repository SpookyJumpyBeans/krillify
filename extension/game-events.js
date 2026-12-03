(() => {
  'use strict';
  // Independent read-only adapter. Never sends game actions or forwards credentials/chat.
  const channel = 'krillify-game-v1';
  const socketType = window.WebSocket;
  const streamType = window.EventSource;
  let owner = null, state = null, identity = '', used = new Map(), rejects = new Map(), titles = new Map(), me = null;
  const publish = () => window.postMessage({channel, room: {
    game: identity, phase: state.phase, prompt: state.category?.text || '',
    category: state.category?.index || 0, answers: [...used.values()].slice(-2500), rejects: [...rejects.values()].slice(-500)
  }}, location.origin);
  function ingest(packet, token, code, snapshot = false) {
    if (owner !== token) return;
    if (snapshot || packet.t === 'snap') state = snapshot ? packet : packet.room;
    else if (packet.t === 'patch' && state) {
      const p = packet.patch;
      if (!p || p.base !== state.version) { state = null; window.postMessage({channel, disconnected:true}, location.origin); return; }
      state = {...state, ...p.set, version:p.v, events:p.eventsAll || [...(state.events || []), ...(p.events || [])]};
      if (Number.isInteger(p.eventsLength) && p.eventsLength >= 0) state.events = p.eventsLength ? state.events.slice(-p.eventsLength) : [];
    } else return;
    if (!state || !Array.isArray(state.events)) return;
    const next = code + ':' + (state.gameId || state.gameNumber || 0);
    if (next !== identity) { identity = next; used.clear(); rejects.clear(); titles.clear(); }
    // The game broadcasts each player's typing preview (first 40 characters). Whoever's preview
    // matches this tab's answer box is this player, so their accepted answers can be marked
    // "mine". Player ids stay inside this script; only the yes/no flag is forwarded.
    try {
      const typed = document.querySelector('.pf-root input.ds-input')?.value?.trim().toLowerCase().slice(0, 40);
      const matches = typed && typed.length >= 3 && Array.isArray(state.players) ? state.players.filter(p => typeof p?.typing === 'string' && p.typing.trim().toLowerCase().slice(0, 40) === typed) : [];
      if (matches.length === 1 && matches[0].id != null) me = matches[0].id;
    } catch {}
    // Category events carry only an index, so remember each index's text while it's on screen.
    const shown = state.category;
    if (Number.isInteger(shown?.index) && typeof shown.text === 'string' && shown.text.trim()) titles.set(shown.index, shown.text.trim().slice(0, 500));
    let start = 0;
    for (let i=0;i<state.events.length;i++) if (['start','lobby'].includes(state.events[i].kind)) start=i+1;
    // Each answer belongs to the category of the latest category event before it. Its prompt is
    // '' when that category's text was never seen (e.g. it ended before this tab joined).
    let index = null;
    for (const event of state.events.slice(start)) {
      if (event.kind === 'category' && Number.isInteger(event.index)) index = event.index;
      const prompt = index === null ? '' : titles.get(index) || '';
      if (event.kind === 'pass' && typeof event.answer === 'string' && event.answer.length <= 120) {
        const key = event.answer.toLowerCase();
        used.set(key, {answer:event.answer, tier:typeof event.tier === 'string' ? event.tier : '', prompt: used.get(key)?.prompt || prompt, mine: !!used.get(key)?.mine || (me !== null && event.from === me)});
      }
      // why "miss": not on the game's answer list. why "repeat": already said this game.
      if (event.kind === 'reject' && typeof event.text === 'string' && event.text.length <= 120 && typeof event.why === 'string') {
        const key = event.why + ':' + event.text.toLowerCase();
        rejects.set(key, {text:event.text, why:event.why.slice(0, 20), prompt: rejects.get(key)?.prompt || prompt});
      }
    }
    publish();
  }
  function attach(socket, code, eventName, snapshot) {
    const token = {};
    owner = token; state = null; identity = ''; used = new Map(); rejects = new Map(); titles = new Map(); me = null;
    socket.addEventListener(eventName, event => {
      try { ingest(JSON.parse(String(event.data)), token, code, snapshot); } catch {}
    });
    socket.addEventListener('close', () => { if (owner === token) window.postMessage({channel, disconnected:true}, location.origin); });
  }
  window.addEventListener('message', event => {
    if (event.source === window && event.origin === location.origin && event.data?.channel === 'krillify-request-state' && state) publish();
  });
  if (socketType) window.WebSocket = new Proxy(socketType, {construct(Target,args,NewTarget) {
    const socket = Reflect.construct(Target,args,NewTarget);
    try { const url = new URL(String(args[0]),location.href); const match = url.pathname.match(/^\/rooms\/([^/]+)\/ws$/);
      if (url.protocol === 'wss:' && url.hostname === 'party.krillion.io' && match) attach(socket,match[1],'message',false);
    } catch {} return socket;
  }});
  if (streamType) window.EventSource = new Proxy(streamType, {construct(Target,args,NewTarget) {
    const stream = Reflect.construct(Target,args,NewTarget);
    try { const url = new URL(String(args[0]),location.href); const match = url.pathname.match(/^\/api\/party\/([^/]+)\/stream$/);
      if (url.origin === location.origin && match) attach(stream,match[1],'room',true);
    } catch {} return stream;
  }});
  // Solo modes (Daily Dive, Unlimited, themed packs) talk to the server with fetch. Read the
  // game's own responses from clones, after the game has them; never delay, change or send a
  // request. Forwarded: question texts and ids, your answer and the verdict on it, and answer
  // sheets the game itself loads to show results after you've played.
  const solo = 'krillify-solo-v1';
  const fetchType = window.fetch;
  const known = new Map();
  const say = data => { try { window.postMessage({channel: solo, ...data}, location.origin); } catch {} };
  const packPath = /^\/api\/(unlimited|packs\/[a-z0-9-]{1,40})\/([1-9]\d{0,7})(?:\/(submit|reveal))?$/;
  const promptsOf = list => (Array.isArray(list) ? list : []).slice(0, 40)
    .filter(p => p && (typeof p.id === 'string' || Number.isInteger(p.id)) && typeof p.text === 'string' && p.text.trim() && p.text.length <= 250)
    .map(p => ({id: String(p.id), text: p.text.trim()}));
  const rows = list => (Array.isArray(list) ? list : []).slice(0, 5000).map(row => Array.isArray(row) ? {answer: row[0], score: row[1]} : row)
    .filter(row => row && typeof row.answer === 'string' && row.answer.trim() && row.answer.length <= 120)
    .map(row => ({answer: row.answer.trim(), score: Number.isFinite(row.score) ? row.score : null}));
  function puzzle(scope, prompts) {
    const list = promptsOf(prompts);
    if (!list.length) return;
    known.set(scope, list);
    say({puzzle: {scope, prompts: list}});
  }
  const textFor = (scope, id) => known.get(scope)?.find(p => p.id === String(id))?.text || '';
  // React Server Components "flight" text: one JSON record per line, "id:value". Only plain
  // JSON records are parsed; references ("$1", "$@2") are resolved, everything else is ignored.
  function flight(text) {
    const records = new Map();
    for (const line of text.split('\n').slice(0, 5000)) {
      const match = line.match(/^([0-9a-f]{1,8}):(.*)$/);
      if (!match || !/^[[{"]/.test(match[2])) continue;
      try { records.set(match[1], JSON.parse(match[2])); } catch {}
    }
    let visits = 0;
    const resolve = (value, depth = 0) => {
      const ref = typeof value === 'string' && value.match(/^\$@?([0-9a-f]{1,8})$/);
      return ref && depth < 20 && records.has(ref[1]) ? resolve(records.get(ref[1]), depth + 1) : value;
    };
    const sheets = [];
    const walk = (value, depth = 0) => {
      value = resolve(value);
      if (!value || typeof value !== 'object' || depth > 30 || ++visits > 20000) return;
      if (typeof resolve(value.promptId) === 'string' && Array.isArray(resolve(value.answers))) {
        sheets.push({id: resolve(value.promptId), answers: rows(resolve(value.answers).map(row => { row = resolve(row); return row && typeof row === 'object' && !Array.isArray(row) ? {answer: resolve(row.answer), score: resolve(row.score)} : row; }))});
        return;
      }
      for (const child of Object.values(value)) walk(child, depth + 1);
    };
    // Walk from the root record; records it references are reached through it.
    if (records.has('0')) walk(records.get('0')); else for (const record of records.values()) walk(record);
    return sheets.filter((sheet, i) => sheets.findIndex(other => other.id === sheet.id) === i);
  }
  function observe(input, init, response) {
    let url;
    try { url = new URL(input instanceof Request ? input.url : String(input), location.href); } catch { return; }
    if (url.origin !== location.origin) return;
    const method = String(init?.method || (input instanceof Request ? input.method : 'GET')).toUpperCase();
    const body = typeof init?.body === 'string' && init.body.length <= 4096 ? init.body : '';
    const headers = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined));
    const pack = url.pathname.match(packPath);
    response.then(async reply => {
      if (!reply.ok || reply.redirected) return;
      const read = async limit => { const text = await reply.clone().text(); return text.length <= limit ? text : ''; };
      if (url.pathname === '/api/today' && method === 'GET') {
        const data = JSON.parse(await read(200000));
        if (/^\d{4}-\d{2}-\d{2}$/.test(data?.date || '')) puzzle('daily:' + data.date, data.prompts);
      } else if (pack && method === 'GET' && !pack[3]) {
        const data = JSON.parse(await read(200000));
        puzzle(pack[1] + ':' + pack[2], data?.prompts);
      } else if (pack && method === 'GET' && pack[3] === 'reveal') {
        const data = JSON.parse(await read(3000000));
        const scope = pack[1] + ':' + pack[2];
        const sheets = (Array.isArray(data?.rounds) ? data.rounds : []).slice(0, 40)
          .map(r => ({prompt: typeof r?.text === 'string' ? r.text.trim() : textFor(scope, r?.round ?? r?.id), answers: rows(r?.answers)}))
          .filter(r => r.prompt && r.prompt.length <= 250 && r.answers.length);
        if (sheets.length) say({reveal: {scope, sheets}});
      } else if (method === 'POST' && (url.pathname === '/api/submit' || pack?.[3] === 'submit') && body) {
        const sent = JSON.parse(body), outcome = JSON.parse(await read(16384));
        if (typeof sent?.answer !== 'string' || !outcome || typeof outcome !== 'object' || outcome.error) return;
        const scope = pack ? pack[1] + ':' + pack[2] : 'daily:' + sent.date;
        const id = pack ? sent.round : sent.promptId;
        // A spelling check or correction is the game asking again, not a verdict.
        if (outcome.checkSpelling || outcome.correction) return;
        const accepted = outcome.accepted === true;
        if (!accepted && outcome.accepted !== false) return;
        say({result: {scope, prompt: textFor(scope, id), answer: sent.answer.trim().slice(0, 120), accepted,
          tier: accepted && typeof outcome.tier === 'string' ? outcome.tier.slice(0, 30) : '',
          // Only "not on the list" counts as a miss; "already tried" and the like don't.
          miss: !accepted && !/repeat|already|duplicate|tried/i.test(String(outcome.rejectionReason || ''))}});
      } else if (method === 'POST' && headers.has('next-action') && /^text\/x-component/i.test(reply.headers.get('content-type') || '')) {
        const text = await read(6000000);
        const scope = [...known.keys()].filter(key => key.startsWith('daily:')).at(-1);
        if (!text || !scope) return;
        const sheets = flight(text).map(s => ({prompt: textFor(scope, s.id), answers: s.answers})).filter(s => s.prompt && s.answers.length);
        if (sheets.length) say({reveal: {scope, sheets}});
      }
    }).catch(() => {});
  }
  // Puffer Party reads the live feed, so the fetch wrapper stays off Party pages. With it in place
  // Chrome lists the site's own failed requests as Krillify errors, since Krillify is in the call
  // chain. Moving from Party to a solo game without a page load installs it then.
  const onParty = () => /^\/party(?:\/|$)/i.test(location.pathname || '/');
  let wrapped = false;
  function wrapFetch() {
    if (wrapped || !fetchType) return;
    wrapped = true;
    window.fetch = function (input, init) {
      const response = fetchType.apply(this, arguments);
      try { observe(input, init, response); } catch {}
      return response;
    };
  }
  if (!onParty()) wrapFetch();
  else { const timer = setInterval(() => { if (!onParty()) { clearInterval(timer); wrapFetch(); } }, 1000); }
  window.addEventListener('message', event => {
    if (event.source === window && event.origin === location.origin && event.data?.channel === 'krillify-request-state')
      for (const [scope, prompts] of known) say({puzzle: {scope, prompts}});
  });
})();
