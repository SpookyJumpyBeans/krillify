// Runs the optional in-browser model (transformers.js on WebGPU). Model weights download from
// Hugging Face once, into this extension's cache; all code ships inside the extension.
import {pipeline, env} from './vendor/transformers.min.js';

env.allowLocalModels = false;
env.backends.onnx.wasm.wasmPaths = chrome.runtime.getURL('vendor/');
// Extension pages aren't cross-origin isolated, so the runtime can't use worker threads.
env.backends.onnx.wasm.numThreads = 1;
env.backends.onnx.wasm.proxy = false;

// Picked by testing on real categories. Llama 3.2 1B gave the fewest wrong answers. Qwen3 0.6B
// is smaller but invents more. Qwen3 1.7B ran out of WebAssembly memory loading its single 1.4 GB
// file, and Gemma 3 1B's output was too malformed to read reliably.
const models = {
  // Weights in a separate .onnx_data file.
  'onnx-community/Llama-3.2-1B-Instruct-ONNX': {external: true},
  'onnx-community/Qwen3-0.6B-ONNX': {}
};
let loaded = null, loading = null;
const report = state => chrome.runtime.sendMessage({type: 'aiProgress', state}).catch(() => {});

function load(model) {
  if (!models[model]) return Promise.reject(new Error('Choose one of the listed models.'));
  if (loaded?.model === model) return Promise.resolve(loaded.generator);
  if (loading?.model === model) return loading.promise;
  const files = new Map();
  let last = 0;
  const promise = (async () => {
    if (!navigator.gpu || !await navigator.gpu.requestAdapter().catch(() => null)) {
      throw new Error('This browser or GPU doesn’t support WebGPU, so the in-browser AI can’t run here. Try a local server like Ollama instead.');
    }
    if (loaded) { await loaded.generator.dispose?.().catch(() => {}); loaded = null; }
    report({status: 'loading', model, loaded: 0, total: 0});
    const generator = await pipeline('text-generation', model, {device: 'webgpu', dtype: 'q4f16', ...(models[model].external ? {use_external_data_format: true} : {}), progress_callback: info => {
      if (info?.status !== 'progress' || !info.file) return;
      files.set(info.file, {loaded: info.loaded || 0, total: info.total || 0});
      if (Date.now() - last < 400) return;
      last = Date.now();
      let done = 0, total = 0;
      for (const file of files.values()) { done += file.loaded; total += file.total; }
      report({status: 'loading', model, loaded: done, total});
    }});
    loaded = {model, generator};
    report({status: 'ready', model});
    return generator;
  })();
  loading = {model, promise};
  promise.catch(error => report({status: 'error', model, error: error.message || String(error)})).finally(() => { if (loading?.promise === promise) loading = null; });
  return promise;
}

async function generate({model, system, user, maxTokens}) {
  const generator = await load(model);
  const output = await generator([{role: 'system', content: String(system)}, {role: 'user', content: String(user)}],
    {max_new_tokens: Math.min(1200, Number(maxTokens) || 500), do_sample: false, repetition_penalty: 1.25, return_full_text: false});
  const text = output?.[0]?.generated_text;
  return Array.isArray(text) ? String(text.at(-1)?.content ?? '') : String(text ?? '');
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.target !== 'krillify-ai' || sender.id !== chrome.runtime.id) return false;
  if (message.type === 'load') {
    // Downloads can take minutes: answer at once and report progress separately.
    load(message.model).catch(() => {});
    reply({started: true});
    return false;
  }
  const work = message.type === 'generate' ? generate(message).then(text => ({text}))
    : message.type === 'unload' ? (async () => { await loaded?.generator.dispose?.(); loaded = null; return {}; })()
    : message.type === 'delete' ? (async () => { await loaded?.generator.dispose?.().catch(() => {}); loaded = null; await caches.delete('transformers-cache'); return {}; })()
    : Promise.resolve({error: 'Unknown request.'});
  work.then(reply, error => reply({error: error.message || String(error)}));
  return true;
});
