import {normalize, cleanCandidates} from './core.js';
const $ = id => document.getElementById(id);
await chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'});
const fallback = {enabled: true, model: 'gpt-4.1-mini', provider: 'openai', anthropicModel: 'claude-haiku-5-5',
  localUrl: 'http://localhost:11434/v1', browserModel: 'onnx-community/Llama-3.2-1B-Instruct-ONNX', count: 3, typing: 'natural'};
const saved = async () => ({...fallback, ...(await chrome.storage.local.get('settings')).settings});
// Settings are saved by two forms; each writes its own fields over the latest copy.
const update = async fields => chrome.storage.local.set({settings: {...await saved(), ...fields}});

async function load() {
  const settings = await saved();
  $('enabled').checked = settings.enabled !== false;
  $('count').value = String(settings.count); $('typing').value = settings.typing; $('autoType').checked = !!settings.autoType; $('autoSubmit').checked = !!settings.autoSubmit;
  $('provider').value = settings.provider;
  for (const id of ['apiKey', 'model', 'anthropicKey', 'anthropicModel', 'localUrl', 'localModel', 'localKey', 'browserModel']) $(id).value = settings[id] || '';
  showProvider();
  $('count-info').textContent = 'Used answers are tracked separately for each game. New games can reuse previous answers.';
}
const showProvider = () => { for (const panel of document.querySelectorAll('.provider')) panel.hidden = panel.dataset.provider !== $('provider').value; };
$('provider').addEventListener('change', showProvider);
await load();
$('welcome').hidden = location.hash !== '#welcome';
$('version').textContent = 'v' + chrome.runtime.getManifest().version;

$('settings').addEventListener('submit', async event => {
  event.preventDefault();
  try {
    await update({enabled: $('enabled').checked, count: Number($('count').value), typing: $('typing').value, autoType: $('autoType').checked, autoSubmit: $('autoSubmit').checked});
    $('status').textContent = 'Saved. The game panel updates within a few seconds.';
  } catch { $('status').textContent = 'Could not save. Check extension storage.'; }
});

// Each AI asks Chrome for access to its address when it's saved, not at install.
function access(provider) {
  if (provider === 'anthropic') return ['https://api.anthropic.com/*'];
  if (provider === 'local') {
    const url = new URL($('localUrl').value.trim());
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('The server address must start with http:// or https://.');
    if (url.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(url.hostname)) throw new Error('Use https:// for a server that isn’t on this computer.');
    return [url.origin + '/*'];
  }
  return [];
}
$('ai').addEventListener('submit', async event => {
  event.preventDefault();
  const provider = $('provider').value;
  let granted;
  // Ask before any await so the click still counts as the user gesture Chrome requires.
  try { const origins = access(provider); granted = origins.length ? chrome.permissions.request({origins}) : Promise.resolve(true); }
  catch (error) { $('aiStatus').textContent = error.message; return; }
  try {
    if (!await granted) { $('aiStatus').textContent = 'Chrome access was declined, so this AI can’t be used. Nothing was changed.'; return; }
    if (provider === 'local' && !$('localModel').value.trim()) throw new Error('Enter the model name your server uses, such as qwen3:8b.');
    await update({provider, apiKey: $('apiKey').value.trim(), model: $('model').value.trim() || fallback.model,
      anthropicKey: $('anthropicKey').value.trim(), anthropicModel: $('anthropicModel').value.trim() || fallback.anthropicModel,
      localUrl: $('localUrl').value.trim() || fallback.localUrl, localModel: $('localModel').value.trim(), localKey: $('localKey').value.trim(),
      browserModel: $('browserModel').value});
    const settings = await saved();
    $('aiStatus').textContent = provider === 'browser' && settings.browserReady !== settings.browserModel
      ? 'Saved. Now click Download and load: the model has to download once before it can answer.'
      : provider === 'none' ? 'Saved. Only the banks are used.' : 'Saved. New categories now use this AI.';
  } catch (error) { $('aiStatus').textContent = error.message || 'Could not save.'; }
});

// In-browser model: download progress comes from the model page through extension storage.
const size = bytes => bytes >= 1e9 ? (bytes / 1e9).toFixed(2) + ' GB' : (bytes / 1e6).toFixed(0) + ' MB';
async function showAi() {
  const {aiState: state} = await chrome.storage.local.get('aiState');
  const settings = await saved();
  const bar = $('aiProgress');
  bar.hidden = state?.status !== 'loading';
  if (state?.status === 'loading') {
    bar.value = state.total ? state.loaded / state.total : 0;
    $('aiState').textContent = state.total ? `Downloading ${size(state.loaded)} of ${size(state.total)}… Keep this page open or come back later.` : 'Starting…';
  } else if (state?.status === 'error') $('aiState').textContent = state.error;
  else if (settings.browserReady && settings.browserReady === settings.browserModel) $('aiState').textContent = 'Downloaded. Ready to answer new categories.';
  else $('aiState').textContent = 'Not downloaded yet.';
}
chrome.storage.onChanged.addListener((changes, area) => { if (area === 'local' && (changes.aiState || changes.settings)) showAi(); });
await showAi();
$('aiLoad').onclick = async () => {
  await update({provider: 'browser', browserModel: $('browserModel').value}); $('provider').value = 'browser';
  const reply = await chrome.runtime.sendMessage({type: 'aiLoad', model: $('browserModel').value}).catch(error => ({error: error.message}));
  if (reply?.error) $('aiState').textContent = reply.error;
};
$('aiDelete').onclick = async () => {
  if (!confirm('Delete the downloaded model from this browser? You can download it again later.')) return;
  const reply = await chrome.runtime.sendMessage({type: 'aiDelete'}).catch(error => ({error: error.message}));
  $('aiState').textContent = reply?.error || 'Model deleted.';
};

// Daily Dive history.
const diveAccess = {origins: ['https://raw.githubusercontent.com/*']};
async function showDives() {
  const info = await chrome.runtime.sendMessage({type: 'dives'}).catch(() => ({}));
  $('divesAuto').checked = await chrome.permissions.contains(diveAccess);
  $('divesInfo').textContent = info?.prompts ? `${info.prompts} Daily Dive questions, up to ${info.newest}. Updated ${new Date(info.at).toLocaleString()}.`
    : 'The Daily Dive questions that shipped with this version are built in.';
}
await showDives();
$('divesAuto').addEventListener('change', async () => {
  const on = $('divesAuto').checked;
  const granted = on ? chrome.permissions.request(diveAccess) : chrome.permissions.remove(diveAccess).then(() => true);
  if (!await granted) { $('divesAuto').checked = false; $('divesStatus').textContent = 'Access was declined, so updates stay off.'; return; }
  $('divesStatus').textContent = on ? 'On. New dives download once a day while you play.' : 'Off. The built-in dives stay.';
  if (on) $('divesNow').click();
});
$('divesNow').onclick = async () => {
  if (!await chrome.permissions.contains(diveAccess)) {
    if (!await chrome.permissions.request(diveAccess)) { $('divesStatus').textContent = 'Access was declined.'; return; }
    $('divesAuto').checked = true;
  }
  $('divesStatus').textContent = 'Downloading…';
  const reply = await chrome.runtime.sendMessage({type: 'dives', refresh: true}).catch(error => ({error: error.message}));
  $('divesStatus').textContent = reply?.error || `Updated: ${reply.prompts} questions, newest dive ${reply.newest}.`;
  await showDives();
};

$('reset').onclick = async () => {
  if (!confirm('Clear used-answer lists for all tracked games? Cached answers and your API key will be kept.')) return;
  await chrome.storage.local.set({games:{},history:[]}); await load(); $('status').textContent = 'Used answers cleared. Press Next in the panel.';
};
$('bank').addEventListener('change', async () => {
  try {
    const file = $('bank').files[0]; if (!file) return;
    if (file.size > 2_000_000) throw new Error('Choose a JSON file smaller than 2 MB.');
    const bank = JSON.parse(await file.text());
    if (!bank || typeof bank !== 'object' || Array.isArray(bank)) throw new Error('Use a JSON object mapping prompts to lists of answers.');
    const {pools = {}} = await chrome.storage.local.get('pools'); let count = 0;
    for (const [prompt, values] of Object.entries(bank).slice(0,300)) {
      if (!normalize(prompt) || prompt.length > 500) continue;
      const answers = cleanCandidates(values); if (!answers.length) continue;
      const key = 'q:' + normalize(prompt);
      pools[key] = {prompt, answers:cleanCandidates([...answers,...(pools[key]?.answers || [])]),source:'imported bank',updated:Date.now()}; count++;
    }
    if (!count) throw new Error('No valid prompt/answer lists found.');
    await chrome.storage.local.set({pools}); $('bankStatus').textContent = `Imported ${count} prompt(s).`;
  } catch (error) { $('bankStatus').textContent = error.message; }
});

// Maintainer mode: GitHub access is an optional permission, requested only when it's turned on.
const github = {origins: ['https://api.github.com/*']};
// Store builds don't declare the GitHub permission, so there's no maintainer mode to show.
if (!(chrome.runtime.getManifest().optional_host_permissions || []).includes(github.origins[0])) $('maintainerPanel').hidden = true;
async function loadMaintainer() {
  const {maintainer = {}, syncState} = await chrome.storage.local.get(['maintainer', 'syncState']);
  $('mEnabled').checked = !!maintainer.enabled; $('mRepo').value = maintainer.repo || '';
  $('mBranch').value = maintainer.branch || 'bank-updates'; $('mToken').value = maintainer.token || '';
  if (syncState) $('mStatus').textContent = `Last sync ${new Date(syncState.at).toLocaleString()}: ${syncState.result}`;
}
await loadMaintainer();
$('maintainer').addEventListener('submit', async event => {
  event.preventDefault();
  const enabled = $('mEnabled').checked;
  // Ask before any await so the click still counts as the user gesture Chrome requires.
  const granted = enabled ? chrome.permissions.request(github) : chrome.permissions.remove(github).then(() => true);
  try {
    if (!await granted) { $('mStatus').textContent = 'GitHub access was declined, so maintainer mode stays off.'; $('mEnabled').checked = false; return; }
    await chrome.storage.local.set({maintainer: {enabled, repo: $('mRepo').value.trim(), branch: $('mBranch').value.trim() || 'bank-updates', token: $('mToken').value.trim()}});
    $('mStatus').textContent = enabled ? 'Saved. The bank syncs when each game ends.' : 'Saved. Maintainer mode is off.';
  } catch (error) { $('mStatus').textContent = error.message || 'Could not save.'; }
});
$('syncNow').onclick = async () => {
  $('mStatus').textContent = 'Syncing…';
  const result = await chrome.runtime.sendMessage({type: 'sync', force: true}).catch(error => ({error: error.message}));
  $('mStatus').textContent = result?.error || result?.skipped || result?.result || 'Done.';
};
