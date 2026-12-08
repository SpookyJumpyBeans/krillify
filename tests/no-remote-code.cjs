// Chrome Web Store: a Manifest V3 item may not load code from the web. v1.7.1 was taken down
// because the bundled transformers.js named the jsDelivr CDN as its default runtime location.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.join(__dirname, '..');
// Use the build's own guard, so the test and the packaging step can't disagree.
const build = fs.readFileSync(path.join(root, 'tools/build-store.mjs'), 'utf8');
const line = build.split('\n').find(l => l.startsWith('const cdn = /'));
assert(line, 'build-store.mjs has no CDN guard');
const cdn = eval(line.slice('const cdn = '.length).replace(/;\s*$/, ''));
assert(cdn.test('https://cdn.jsdelivr.net/npm/onnxruntime-web@1.0.0/dist/'), 'guard misses jsDelivr');
assert(cdn.test('import x from "https://unpkg.com/lib"'), 'guard misses unpkg');
assert(!cdn.test('https://huggingface.co/onnx-community/m/resolve/main/model.onnx'), 'guard flags model weights');
assert(!cdn.test('https://raw.githubusercontent.com/StruggleYang/krillion-dataset/main/data/x.json'), 'guard flags JSON data');
const shipped = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(m?js|html)$/.test(entry.name)) shipped.push(full);
  }
})(path.join(root, 'extension'));
const offenders = shipped.filter(file => cdn.test(fs.readFileSync(file, 'utf8'))).map(file => path.relative(root, file));
assert.deepEqual(offenders, [], 'shipped files name a code CDN');
console.log(`PASS no code CDN in ${shipped.length} shipped scripts and pages; the build guard catches jsDelivr and unpkg but not data downloads`);
