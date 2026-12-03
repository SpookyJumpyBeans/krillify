import {normalize, cleanCandidates, takeThree, starterBanks} from './core.js';
import {indexBank, indexDives, divesToBank, similarPrompt, combinePool, mergeBank, serializeBank, cleanTier} from './bank.js';
import {answerSystemPrompt, answerUserMessage, gameExamples, smallModelPrompt, smallModelMessage} from './prompt.js';

// Secrets and history are available to extension pages and the worker, not page scripts/content scripts.
const ready = chrome.storage.local.setAccessLevel({accessLevel: 'TRUSTED_CONTEXTS'});
let queue = Promise.resolve();
const serial = action => { const result = queue.then(action); queue = result.catch(() => {}); return result; };
// Suggestions are on unless the user turns them off; the bundled banks need no key.
// provider: 'openai' | 'anthropic' | 'local' (an OpenAI-compatible server such as Ollama or
// LM Studio) | 'browser' (a model that runs inside Chrome) | 'none'.
const defaults = {enabled: true, model: 'gpt-4.1-mini', apiKey: '', provider: 'openai',
  anthropicKey: '', anthropicModel: 'claude-haiku-5-5', localUrl: 'http://localhost:11434/v1', localModel: '', localKey: '',
  browserModel: 'onnx-community/Llama-3.2-1B-Instruct-ONNX', count: 3, typing: 'natural', autoType: false, autoSubmit: false};
const settingsOf = saved => {
  const settings = {...defaults, ...saved};
  settings.count = Number.isInteger(settings.count) ? Math.min(8, Math.max(1, settings.count)) : 3;
  return settings;
};

// On a fresh install, save the defaults and open Settings with a short welcome, so new users
// know Krillify is on and where it appears. Updates leave settings alone.
chrome.runtime.onInstalled?.addListener(async ({reason}) => {
  if (reason !== 'install') return;
  await ready;
  const {settings} = await chrome.storage.local.get('settings');
  if (!settings) await chrome.storage.local.set({settings: defaults});
  await chrome.tabs.create({url: chrome.runtime.getURL('options.html#welcome')});
});
const active = new Map();

// The shared bank ships with the extension, so every install gets it without a key.
let bundledIndex;
const bundled = () => bundledIndex ??= fetch(chrome.runtime.getURL('banks.json'))
  .then(response => response.json()).then(indexBank).catch(() => new Map());

// Daily Dive history ships too (dives.json). With the user's permission it's refreshed from the
// public dataset once a day, since a new dive is added every day.
const diveSource = 'https://raw.githubusercontent.com/StruggleYang/krillion-dataset/main/data/krillion_dives.json';
const diveAccess = {origins: ['https://raw.githubusercontent.com/*']};
let diveIndex, diveRefresh;
const dives = () => diveIndex ??= (async () => {
  const {dives: saved} = await chrome.storage.local.get('dives');
  if (saved?.bank && typeof saved.bank === 'object') return indexDives(saved.bank);
  return fetch(chrome.runtime.getURL('dives.json')).then(response => response.json()).then(indexDives);
})().catch(() => new Map());
async function refreshDives(force) {
  const {dives: saved} = await chrome.storage.local.get('dives');
  if (!force && Date.now() - (saved?.at || 0) < 20 * 3600000) return {skipped: true, ...diveSummary(saved)};
  if (!await chrome.permissions.contains(diveAccess)) throw new Error('Allow Daily Dive updates in Settings first.');
  const response = await fetch(diveSource, {cache: 'no-store'});
  if (!response.ok) throw new Error(`Couldn’t download Daily Dive answers (${response.status}).`);
  const text = await response.text();
  if (text.length > 30_000_000) throw new Error('The Daily Dive dataset is unexpectedly large.');
  const data = JSON.parse(text);
  const bank = divesToBank(data);
  const newest = data.map(d => d?.date).filter(x => typeof x === 'string').sort().at(-1) || '';
  const record = {bank, at: Date.now(), newest};
  await chrome.storage.local.set({dives: record});
  diveIndex = Promise.resolve(indexDives(bank));
  return diveSummary(record);
}
function diveSummary(record) {
  const bank = record?.bank || {};
  return {prompts: Object.keys(bank).length, newest: record?.newest || '', at: record?.at || 0};
}
// Called on every suggestion request; does nothing unless the user turned updates on.
const maybeRefreshDives = () => { diveRefresh ??= refreshDives(false).catch(() => {}).finally(() => { diveRefresh = null; }); };

// Answers other players got accepted, with the rarity tier the game gave them.
async function recordSeen(message) {
  const prompt = typeof message.prompt === 'string' ? message.prompt.trim().slice(0, 500) : '';
  const values = Array.isArray(message.answers) ? message.answers.slice(0, 250) : [];
  if (!normalize(prompt) || !values.length) return {};
  const {verified = {}} = await chrome.storage.local.get('verified');
  const key = 'q:' + normalize(prompt);
  const record = verified[key] || {prompt, answers: {}};
  for (const value of values) {
    const answer = typeof value?.answer === 'string' ? value.answer.trim().slice(0, 120) : '';
    const id = normalize(answer);
    if (!id) continue;
    const previous = record.answers[id];
    // A verified acceptance is never overwritten by a later rejection of the same answer.
    let tier = cleanTier(value.tier) || previous?.tier || '';
    if (tier === 'miss' && previous?.tier && previous.tier !== 'miss') tier = previous.tier;
    // Other names the game accepted this answer under (what you submitted from a card).
    const aliases = [...(previous?.aliases || [])];
    const known = new Set([id, ...aliases.map(normalize)]);
    for (const alias of Array.isArray(value.aliases) ? value.aliases : []) {
      const text = typeof alias === 'string' ? alias.trim().slice(0, 120) : '';
      if (text && !known.has(normalize(text)) && aliases.length < 8) { aliases.push(text); known.add(normalize(text)); }
    }
    record.answers[id] = {answer: previous?.answer || answer, tier, n: (previous?.n || 0) + 1, ...(aliases.length ? {aliases} : {})};
  }
  record.answers = Object.fromEntries(Object.entries(record.answers).slice(-250));
  record.updated = Date.now(); verified[key] = record;
  await chrome.storage.local.set({verified: Object.fromEntries(Object.entries(verified).sort((a, b) => b[1].updated - a[1].updated).slice(0, 500))});
  return {};
}

// Maintainer mode: commit new prompts and verified answers to extension/banks.json on a branch.
const bankPath = 'extension/banks.json';
const fromBase64 = text => new TextDecoder().decode(Uint8Array.from(atob(text.replace(/\s/g, '')), c => c.charCodeAt(0)));
function toBase64(text) {
  const bytes = new TextEncoder().encode(text); let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
let syncing = null;
const syncBank = force => syncing ??= runSync(force).finally(() => { syncing = null; });
async function runSync(force) {
  const {maintainer = {}, pools = {}, verified = {}, syncState = {}} = await chrome.storage.local.get(['maintainer', 'pools', 'verified', 'syncState']);
  if (!maintainer.enabled) return {skipped: 'Maintainer mode is off.'};
  const repo = maintainer.repo || '', branch = maintainer.branch || 'bank-updates';
  if (!maintainer.token || !/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('Set the repository and GitHub token in Settings.');
  if (!force && Date.now() - (syncState.at || 0) < 60000) return {skipped: 'Synced less than a minute ago.'};
  if (!await chrome.permissions.contains({origins: ['https://api.github.com/*']})) throw new Error('GitHub access isn’t granted. Save the maintainer settings again.');
  const api = (path, init = {}) => fetch(`https://api.github.com${path}`, {...init, headers: {
    Accept: 'application/vnd.github+json', Authorization: `Bearer ${maintainer.token}`, 'X-GitHub-Api-Version': '2022-11-28',
    ...(init.body ? {'Content-Type': 'application/json'} : {}), ...init.headers}});
  const github = (path, init) => api(`/repos/${repo}${path}`, init);
  // Without an explicit author, GitHub stamps commits with the account's public profile email.
  // Commit as the token owner's noreply address instead, and refuse to commit if it's unknown.
  let identity;
  const author = async () => {
    if (identity) return identity;
    const response = await api('/user');
    const user = response.ok ? await response.json() : {};
    if (!Number.isInteger(user.id) || typeof user.login !== 'string') throw new Error(`Couldn’t look up the token’s GitHub account (${response.status}), so nothing was committed.`);
    return identity = {name: user.login, email: `${user.id}+${user.login}@users.noreply.github.com`};
  };
  const fail = (response, what) => {
    if (response.status === 401) throw new Error('GitHub rejected the token. Check it in Settings.');
    if (response.status === 403 || response.status === 404) throw new Error(`GitHub ${what} failed (${response.status}). The token needs Contents: read and write on ${repo}.`);
    throw new Error(`GitHub ${what} failed (${response.status}).`);
  };
  const ref = await github(`/git/ref/heads/${encodeURIComponent(branch)}`);
  if (ref.status === 404) {
    const info = await github(''); if (!info.ok) fail(info, 'repository lookup');
    const base = (await info.json()).default_branch;
    const head = await github(`/git/ref/heads/${encodeURIComponent(base)}`); if (!head.ok) fail(head, 'branch lookup');
    const created = await github('/git/refs', {method: 'POST', body: JSON.stringify({ref: `refs/heads/${branch}`, sha: (await head.json()).object.sha})});
    if (!created.ok && created.status !== 422) fail(created, 'branch creation');
  } else if (!ref.ok) fail(ref, 'branch lookup');
  const at = `/contents/${bankPath}?ref=${encodeURIComponent(branch)}`;
  for (let attempt = 0; attempt < 2; attempt++) {
    const file = await github(at);
    let sha, current = '', remote = {};
    if (file.ok) {
      const meta = await file.json(); sha = meta.sha;
      if (meta.encoding === 'base64' && meta.content) current = fromBase64(meta.content);
      else { const raw = await github(at, {headers: {Accept: 'application/vnd.github.raw+json'}}); if (!raw.ok) fail(raw, 'bank download'); current = await raw.text(); }
      try { remote = JSON.parse(current); } catch { throw new Error(`${bankPath} on ${branch} isn’t valid JSON. Fix it on GitHub, then sync again.`); }
    } else if (file.status !== 404) fail(file, 'bank download');
    const {bank, prompts, answers} = mergeBank(remote, pools, verified);
    const text = serializeBank(bank);
    let result = 'Already up to date.';
    if (text !== current) {
      const plural = (n, word) => `${n} new ${word}${n === 1 ? '' : 's'}`;
      const message = prompts || answers ? `Update answer bank: ${plural(prompts, 'prompt')}, ${plural(answers, 'answer')}` : 'Update answer bank rarity tiers';
      const put = await github(`/contents/${bankPath}`, {method: 'PUT', body: JSON.stringify({message, content: toBase64(text), branch, author: await author(), committer: await author(), ...(sha ? {sha} : {})})});
      if ((put.status === 409 || put.status === 422) && !attempt) continue;
      if (!put.ok) fail(put, 'commit');
      result = `Committed to ${branch}: ${message}.`;
    }
    await chrome.storage.local.set({syncState: {at: Date.now(), result}});
    return {result};
  }
  throw new Error('The bank changed on GitHub during the sync. Try again.');
}

// Which AI, if any, can answer prompts the banks don't cover.
function aiReady(settings) {
  switch (settings.provider) {
    case 'openai': return !!settings.apiKey;
    case 'anthropic': return !!settings.anthropicKey;
    case 'local': return !!settings.localUrl && !!settings.localModel;
    // Only once the model has been downloaded from Settings; a first download takes minutes.
    case 'browser': return !!settings.browserModel && settings.browserReady === settings.browserModel;
    default: return false;
  }
}
const aiName = settings => ({openai: 'OpenAI', anthropic: 'Claude', local: 'Local AI', browser: 'In-browser AI'})[settings.provider] || 'AI';
// Small local models wrap JSON in prose or code fences, so take the outermost object.
function parseAnswers(raw) {
  const text = String(raw ?? '').replace(/<think>[\s\S]*?<\/think>/g, '');
  const start = text.indexOf('{'), end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('AI response was incomplete. Retry.');
  let parsed;
  try { parsed = JSON.parse(text.slice(start, end + 1)); }
  catch {
    // Small models often break the JSON (a stray quote, a duplicated key, a cut-off list).
    // The answers themselves are still readable, so take them one by one.
    const found = [...text.matchAll(/"answer"\s*:\s*"([^"]{1,120})"/g)].map(match => match[1]);
    if (!found.length) throw new Error('AI response was incomplete. Retry.');
    parsed = {answers: found};
  }
  return cleanCandidates(parsed.answers);
}
function localBase(url) {
  const base = new URL(String(url || '').trim());
  if (!['http:', 'https:'].includes(base.protocol)) throw new Error('The local AI address must start with http:// or https://.');
  return base.href.replace(/\/+$/, '');
}

// The in-browser model runs in an offscreen document: the worker has no WebGPU device that
// survives its own shutdowns, and an offscreen page keeps the loaded model between requests.
let offscreenCreating;
async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument?.()) return;
  offscreenCreating ??= chrome.offscreen.createDocument({url: 'offscreen.html', reasons: ['WORKERS'],
    justification: 'Runs the optional on-device AI model that suggests answers.'}).finally(() => { offscreenCreating = null; });
  await offscreenCreating;
}
async function askOffscreen(message) {
  await ensureOffscreen();
  const reply = await chrome.runtime.sendMessage({target: 'krillify-ai', ...message});
  if (!reply) throw new Error('The in-browser AI didn’t respond. Open Settings and load the model again.');
  if (reply.error) throw new Error(reply.error);
  return reply;
}

async function generate(prompt, settings, excluded, controller, examples) {
  if (!aiReady(settings)) throw new Error('Open Settings and choose an AI, or import an answer bank.');
  const cloud = ['openai', 'anthropic'].includes(settings.provider);
  const limit = cloud ? 14000 : 45000;
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, limit);
  let onAbort;
  const aborted = new Promise((_, reject) => {
    onAbort = () => reject(Object.assign(new Error('Cancelled'), {name: 'AbortError'}));
    controller.signal.addEventListener('abort', onAbort, {once: true});
    if (controller.signal.aborted) onAbort();
  });
  const user = answerUserMessage(prompt, excluded, examples);
  const race = promise => Promise.race([promise, aborted]);
  const failed = async (response, keyHint) => {
    const detail = await race(Promise.resolve().then(() => response.json?.()).catch(() => ({})));
    const code = JSON.stringify(detail?.error || detail || '');
    if (response.status === 401 || (response.status === 403 && settings.provider === 'anthropic')) throw new Error(`${keyHint} Check it in Settings.`);
    if (response.status === 429) {
      if (/quota|credit|spend|usage_limit|billing/.test(code)) throw new Error('API credits or spending limit reached. Check API billing, then Retry.');
      throw new Error('API rate limit reached. Wait a minute, then Retry.');
    }
    if (response.status === 404) throw new Error('Model unavailable. Check the model name in Settings.');
    if (response.status === 403) throw new Error(`${aiName(settings)} refused the request (403). For Ollama, allow browser extensions with OLLAMA_ORIGINS.`);
    const failure = new Error(`${aiName(settings)} returned ${response.status}. Check the model in Settings or Retry.`);
    failure.retryable = response.status >= 500; throw failure;
  };
  try {
    if (settings.provider === 'openai') {
      const response = await race(fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST', signal: controller.signal,
        headers: {'Authorization': `Bearer ${settings.apiKey}`, 'Content-Type': 'application/json'},
        body: JSON.stringify({model: settings.model, store: false, max_completion_tokens: 1800,
          response_format: {type: 'json_object'},
          messages: [{role: 'system', content: answerSystemPrompt}, {role: 'user', content: user}]})
      }));
      if (!response.ok) await failed(response, 'API key rejected.');
      const data = await race(response.json());
      const raw = data.choices?.[0]?.message?.content;
      if (typeof raw !== 'string') throw new Error('AI returned no answers. Retry.');
      return parseAnswers(raw);
    }
    if (settings.provider === 'anthropic') {
      if (!await chrome.permissions.contains({origins: ['https://api.anthropic.com/*']})) throw new Error('Claude access isn’t granted. Save the AI settings again.');
      const response = await race(fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST', signal: controller.signal,
        headers: {'x-api-key': settings.anthropicKey, 'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true', 'Content-Type': 'application/json'},
        body: JSON.stringify({model: settings.anthropicModel || defaults.anthropicModel, max_tokens: 1800,
          system: answerSystemPrompt, messages: [{role: 'user', content: user}]})
      }));
      if (!response.ok) await failed(response, 'Claude API key rejected.');
      const data = await race(response.json());
      const raw = Array.isArray(data.content) ? data.content.filter(block => block?.type === 'text').map(block => block.text).join('') : '';
      return parseAnswers(raw);
    }
    if (settings.provider === 'local') {
      const base = localBase(settings.localUrl);
      if (!await chrome.permissions.contains({origins: [new URL(base).origin + '/*']})) throw new Error('Access to the local AI address isn’t granted. Save the AI settings again.');
      let response;
      try {
        response = await race(fetch(base + '/chat/completions', {
          method: 'POST', signal: controller.signal,
          headers: {'Content-Type': 'application/json', ...(settings.localKey ? {'Authorization': `Bearer ${settings.localKey}`} : {})},
          body: JSON.stringify({model: settings.localModel, stream: false, temperature: 0.3, max_tokens: 1800,
            messages: [{role: 'system', content: answerSystemPrompt}, {role: 'user', content: user + '\n/no_think'}]})
        }));
      } catch (error) {
        if (error.name === 'AbortError') throw error;
        throw new Error(`Couldn’t reach ${base}. Is Ollama or LM Studio running?`);
      }
      if (!response.ok) await failed(response, 'The local AI rejected the key.');
      const data = await race(response.json());
      return parseAnswers(data.choices?.[0]?.message?.content);
    }
    // A small model follows a short prompt better than the full one: with the full prompt it
    // copies the schema text into its answer and returns a single item.
    const reply = await race(askOffscreen({type: 'generate', model: settings.browserModel, system: smallModelPrompt,
      user: smallModelMessage(prompt, excluded, examples) + (/qwen3/i.test(settings.browserModel) ? '\n/no_think' : ''), maxTokens: 260}));
    return parseAnswers(reply.text);
  } catch (error) {
    if (error.name === 'AbortError') throw new Error(timedOut ? `${aiName(settings)} took more than ${limit / 1000} seconds. Retry; banked prompts are instant.` : 'Request cancelled because the prompt changed.');
    throw error;
  } finally { clearTimeout(timer); controller.signal.removeEventListener('abort', onAbort); }
}

const sourceLabel = {dives: 'Daily Dive history', shared: 'Shared bank', starter: 'Starter bank · acceptance unverified'};

async function handle(message, sender, controller) {
  await ready;
  const internal = sender.url?.startsWith(chrome.runtime.getURL(''));
  const game = sender.tab && /^https:\/\/(www\.)?krillion\.io\//.test(sender.url || '');
  if (!internal && !game) throw new Error('Unrecognized sender.');
  if (message.type === 'cancel') return {};
  if (message.type === 'settings') { await chrome.runtime.openOptionsPage(); return {}; }
  if (message.type === 'record') return serial(() => recordSeen(message));
  if (message.type === 'sync') {
    if (message.force && !internal) throw new Error('Unrecognized sender.');
    return syncBank(!!message.force).catch(async error => {
      await chrome.storage.local.set({syncState: {at: Date.now(), result: error.message, failed: true}});
      throw error;
    });
  }
  if (message.type === 'status') {
    const {settings: saved = {}} = await chrome.storage.local.get('settings');
    const settings = settingsOf(saved);
    return {enabled: settings.enabled !== false, version: chrome.runtime.getManifest().version,
      count: settings.count, typing: settings.typing, autoType: !!settings.autoType, autoSubmit: !!settings.autoSubmit};
  }
  // Settings-page actions.
  if (['dives', 'aiProgress', 'aiLoad', 'aiUnload', 'aiDelete'].includes(message.type) && !internal) throw new Error('Unrecognized sender.');
  if (message.type === 'dives') return message.refresh ? serial(() => refreshDives(true)) : diveSummary((await chrome.storage.local.get('dives')).dives);
  if (message.type === 'aiProgress') {
    const state = message.state && typeof message.state === 'object' ? message.state : {};
    await serial(async () => {
      await chrome.storage.local.set({aiState: {...state, at: Date.now()}});
      if (state.status === 'ready' && typeof state.model === 'string') {
        const {settings: saved = {}} = await chrome.storage.local.get('settings');
        await chrome.storage.local.set({settings: {...saved, browserReady: state.model}});
      }
    });
    return {};
  }
  if (message.type === 'aiLoad') return askOffscreen({type: 'load', model: typeof message.model === 'string' ? message.model : defaults.browserModel});
  if (message.type === 'aiUnload' || message.type === 'aiDelete') {
    if (!await chrome.offscreen.hasDocument?.() && message.type === 'aiUnload') return {};
    const reply = await askOffscreen({type: message.type === 'aiDelete' ? 'delete' : 'unload'});
    await chrome.offscreen.closeDocument?.().catch(() => {});
    await chrome.storage.local.set({aiState: {status: message.type === 'aiDelete' ? 'deleted' : 'unloaded', at: Date.now()}});
    if (message.type === 'aiDelete') {
      const {settings: saved = {}} = await chrome.storage.local.get('settings');
      await chrome.storage.local.set({settings: {...saved, browserReady: ''}});
    }
    return reply;
  }
  const data = await chrome.storage.local.get(['settings', 'games', 'pools', 'verified']);
  const settings = settingsOf(data.settings);
  const games = data.games && typeof data.games === 'object' ? data.games : {};
  const scope = typeof message.game === 'string' && /^[a-z0-9:._/-]{1,200}$/i.test(message.game) ? message.game : '';
  const history = Array.isArray(games[scope]?.used) ? games[scope].used : [];
  const pools = data.pools && typeof data.pools === 'object' ? data.pools : {};
  if (!scope) throw new Error('Game not detected yet. Refresh the game page.');
  if (message.type === 'remember') {
    const values = Array.isArray(message.answers) ? message.answers : [];
    const next = new Set([...history, ...values.slice(0, 2500).filter(x => typeof x === 'string').map(normalize)].filter(Boolean));
    // Expand a submitted name to its known aliases, without marking unused suggestions.
    for (const pool of Object.values(pools)) for (const item of cleanCandidates(pool.answers)) {
      const keys = [item.answer, ...item.aliases].map(normalize);
      if (keys.some(key => next.has(key))) keys.forEach(key => next.add(key));
    }
    games[scope] = {used: [...next], updated: Date.now()};
    await chrome.storage.local.set({games: Object.fromEntries(Object.entries(games).sort((a,b) => b[1].updated - a[1].updated).slice(0,30))}); return {};
  }
  if (message.type !== 'suggest') throw new Error('Unknown request.');
  if (!settings.enabled) throw new Error('Paused. Enable Krillify in Settings.');
  const prompt = typeof message.prompt === 'string' ? message.prompt.trim().slice(0, 500) : '';
  if (!prompt) throw new Error('No prompt detected.');
  maybeRefreshDives();
  const key = 'q:' + normalize(prompt);
  const ai = aiReady(settings);
  const excluded = Array.isArray(message.excluded) ? message.excluded.filter(x => typeof x === 'string').slice(0, 2500) : [];
  const [sharedIndex, diveBank] = await Promise.all([bundled(), dives()]);
  const shared = sharedIndex.get(normalize(prompt))?.answers || [];
  const daily = diveBank.get(normalize(prompt))?.answers || [];
  const starter = starterBanks[normalize(prompt)];
  const seen = data.verified?.[key];
  // Later sources' tiers win, so Puffer Party results (shared bank, then this player's own
  // games) override Daily Dive tiers for the same answer.
  let pool = combinePool([pools[key]?.answers, daily, shared, starter], seen);
  let similar = null;
  // Nothing for this exact prompt: try one worded the same apart from filler words.
  if (!pool.length) {
    similar = similarPrompt(prompt, [sharedIndex, diveBank]);
    if (similar) pool = combinePool([similar.answers], data.verified?.['q:' + normalize(similar.prompt)]);
  }
  // The overlay asks only for the slots it has free, so a used answer is replaced in place.
  const want = Number.isInteger(message.want) ? Math.min(settings.count, Math.max(1, message.want)) : settings.count;
  let picks = takeThree(pool, history, excluded, want);
  let source = similar ? `Similar prompt: “${similar.prompt}”` : pools[key]?.source || (shared.length ? sourceLabel.shared : daily.length ? sourceLabel.dives : starter ? sourceLabel.starter : 'cache');
  if (!similar && shared.length && daily.length) source = 'Shared bank + Daily Dive';
  let fresh = [];
  // A new prompt shows a partial cached batch at once; a top-up request may wait for the AI
  // because the answers already on screen stay visible meanwhile.
  if (ai && (!picks.length || (message.topUp && picks.length < want))) {
    const retryStarted = Date.now();
    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        try { fresh = await generate(prompt, settings, [...history, ...pool.flatMap(x => [x.answer, ...x.aliases]), ...excluded].slice(-2500), controller, gameExamples(similar ? [] : pool)); break; }
        catch (error) {
          if (!error.retryable || attempt || controller.signal.aborted || Date.now()-retryStarted > 1500) throw error;
          await new Promise(resolve => setTimeout(resolve, 750));
        }
      }
    } catch (error) { if (!picks.length || controller.signal.aborted) throw error; }
    if (fresh.length) {
      // A similar prompt's answers only stand in until the AI answers the real one.
      if (similar) { pool = []; similar = null; }
      // Retain the rarest cached entries for reuse in later games, but leave room for new answers.
      pool = combinePool([pool.slice(0, Math.max(0, 60 - fresh.length)), fresh], seen);
      picks = takeThree(pool, history, excluded, want);
      source = settings.provider === 'browser' || settings.provider === 'local' ? 'Local AI estimate' : 'AI estimate';
    }
  }
  if (!picks.length) throw new Error(ai ? 'No unused answers available for this prompt. Try another prompt or reset history in Settings.' : 'No banked answers for this category yet. Choose an AI in Settings (a free in-browser one works without a key) to cover every category.');
  return serial(async () => {
    if (controller?.signal.aborted) throw new Error('Request cancelled because the prompt changed.');
    // Network calls run outside the storage lock. Merge against the latest state so other
    // tabs and answers submitted while a request was running cannot be overwritten.
    const latest = await chrome.storage.local.get(['pools', 'games']);
    const latestPools = latest.pools || {};
    const latestHistory = latest.games?.[scope]?.used || [];
    if (fresh.length) pool = combinePool([combinePool([latestPools[key]?.answers, pool], seen).slice(0, Math.max(0, 60 - fresh.length)), fresh], seen);
    picks = takeThree(pool, latestHistory, excluded, want);
    if (!picks.length) throw new Error('No unused answers left in this batch. Click Retry.');
    // A similar prompt's answers aren't cached under this prompt: they may not fit it.
    if (!similar) {
      latestPools[key] = {prompt, answers: pool, source, updated: Date.now()};
      const entries = Object.entries(latestPools).sort((a,b) => b[1].updated - a[1].updated).slice(0, 300);
      await chrome.storage.local.set({pools: Object.fromEntries(entries)});
    }
    return {answers: picks, source, count: latestHistory.length, more: picks.length < want && !message.topUp && ai};
  });
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  // Messages for the in-browser model page are answered there, not here.
  if (message?.target === 'krillify-ai') return false;
  let controller;
  // Cancel synchronously, before the next request can replace this tab's controller.
  if (message?.type === 'cancel' && sender.tab && /^https:\/\/(www\.)?krillion\.io\//.test(sender.url || '')) active.get(sender.tab.id)?.abort();
  if (message?.type === 'suggest') {
    active.get(sender.tab?.id)?.abort();
    controller = new AbortController(); active.set(sender.tab?.id, controller);
  }
  const run = () => handle(message || {}, sender, controller);
  const result = message?.type === 'remember' ? serial(run) : run();
  // 'record' takes the storage lock inside handle(); 'sync' runs its network calls outside it.
  result.then(reply, error => reply({error: error.message || 'Unexpected error. Reload the page.'})).finally(() => {
    if (controller && active.get(sender.tab?.id) === controller) active.delete(sender.tab?.id);
  });
  return true;
});
