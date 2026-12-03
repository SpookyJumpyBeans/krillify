// Party pages keep the site's own fetch (the game feed covers them), so the site's failed
// requests aren't listed as Krillify errors. Moving to a solo page adds the wrapper.
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const code = fs.readFileSync(path.join(__dirname, '../extension/game-events.js'), 'utf8');
function load(pathname) {
  const own = async () => ({}), timers = [];
  const w = {fetch: own, addEventListener() {}, postMessage() {}};
  const location = {origin: 'https://krillion.io', href: 'https://krillion.io' + pathname, pathname};
  vm.runInNewContext(code, {window: w, location, URL, Map, Proxy, Reflect, Headers, Request, document: {querySelector: () => null},
    setInterval: fn => timers.push(fn), clearInterval: () => { timers.length = 0; }});
  return {w, own, location, tick: () => timers.slice().forEach(fn => fn())};
}
const party = load('/party/YZBT');
assert.equal(party.w.fetch, party.own, 'Party keeps the native fetch');
party.tick(); assert.equal(party.w.fetch, party.own, 'still Party: no wrapper');
party.location.pathname = '/unlimited/3'; party.tick();
assert.notEqual(party.w.fetch, party.own, 'moving to a solo game adds the wrapper');
const daily = load('/');
assert.notEqual(daily.w.fetch, daily.own, 'solo pages are wrapped at once');
console.log('fetch-party ok');
