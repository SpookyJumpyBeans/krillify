// Bank picks fill the slots rarest tier first: every one in a krillion before any deep cut, and
// so on. Only the tier that overflows the slots is sampled at random.
const assert = require('assert'), path = require('path'), {pathToFileURL} = require('url');
(async () => {
  const {takeThree} = await import(pathToFileURL(path.resolve(__dirname, '../extension/core.js')));
  const pool = [
    {answer: 'R1', tier: 'rare'}, {answer: 'D1', tier: 'deepcut'}, {answer: 'K1', tier: 'krillion'}, {answer: 'S1', tier: 'schooler'},
    {answer: 'D2', tier: 'deepcut'}, {answer: 'R2', tier: 'rare'}, {answer: 'K2', tier: 'krillion'}, {answer: 'D3', tier: 'deepcut'},
    {answer: 'D4', tier: 'deepcut'}, {answer: 'P1', tier: 'plankton'}, 'Guess'];
  const tiersOf = picks => picks.map(x => x.tier);
  for (const r of [0, 0.3, 0.6, 0.99]) {
    const three = takeThree(pool, [], [], 3, () => r);
    assert.deepEqual(tiersOf(three), ['krillion', 'krillion', 'deepcut'], 'both krillions, then one deep cut');
    assert.deepEqual(three.slice(0, 2).map(x => x.answer), ['K1', 'K2']);
    assert.deepEqual(tiersOf(takeThree(pool, [], [], 7, () => r)), ['krillion', 'krillion', 'deepcut', 'deepcut', 'deepcut', 'deepcut', 'rare']);
  }
  // Deep cuts vary between players; krillions never get dropped for them.
  const seen = new Set();
  for (const r of [0, 0.3, 0.6, 0.99]) seen.add(takeThree(pool, [], [], 3, () => r)[2].answer);
  assert(seen.size > 1, 'the deep cut slot is random among deep cuts');
  // Used answers are skipped, and the next tier steps up.
  assert.deepEqual(takeThree(pool, ['K1', 'K2'], [], 3, () => 0).map(x => x.tier), ['deepcut', 'deepcut', 'deepcut']);
  assert.deepEqual(takeThree(pool, ['K1', 'K2', 'D1', 'D2', 'D3', 'D4'], [], 3, () => 0).map(x => x.answer), ['R1', 'R2', 'S1']);
  console.log('rarest ok');
})().catch(error => { console.error(error); process.exit(1); });
