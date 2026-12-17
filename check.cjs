// Test the same pure functions used by the offline page. No separate model or dependencies.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const file = path.join(__dirname, 'docs', 'index.html');
const page = fs.readFileSync(file, 'utf8');
const core = page.match(/<script[^>]*>([\s\S]*?)<\/script>/);
assert(core, 'Missing the guide’s calculation script');
const context = {module: {exports: {}}};
vm.runInNewContext(core[1], context, {filename: file});
const c = context.module.exports;

for (const family of [2, 3]) {
  const domains = family === 2 ? [2, 2, 2] : [3, 2, 2, 2];
  const rows = c.examples(family);
  assert.equal(rows.length, family === 2 ? 8 : 24);
  for (const held of rows) {
    const loops = c.loops(family, held.row);
    const points = loops.flat();
    assert.equal(points.length, 400);
    assert.equal(new Set(points).size, 400);
    const training = rows.filter(row => row !== held);
    const {rule} = c.fit(training, domains);
    const prediction = c.predict(rule, held.row);
    const [selector, x, y, z] = held.row;
    assert.equal(held.label, [x, y, 1 - z][selector]);
    assert.equal(prediction.answer, held.label);
    assert.deepEqual([...prediction.reads], [0, selector + 1]);
  }
  const cost = c.bestFixed(rows, domains).cost;
  assert.equal(cost, family === 2 ? 2.5 : 3);
  assert.equal(c.fit([], domains).rule, null);
  console.log(`${rows.length}/${rows.length} held-out answers recovered in two reads. Best fixed mean: ${cost}.`);
}

const model = c.fit(c.examples(3), [3, 2, 2, 2]).rule;
const reversed = c.examples(3, true);
assert.equal(reversed.filter(({row, label}) => c.predict(model, row).answer === label).length, 14);
assert.equal(c.fit(reversed, [3, 2, 2, 2]).rule, null);
console.log('Reversed matching: 14/24 for the saved rule. Refitting abstains.');

for (const start of c.CORNERS) {
  const forecast = c.forecast(start, c.EVEN);
  let sum = 0;
  for (const target of c.EVEN) {
    const probability = forecast.counts.get(target) / 6;
    assert(Math.abs(probability - (1 + c.dot(start, target)) / 4) < 1e-12);
    sum += probability;
  }
  assert(Math.abs(sum - 1) < 1e-12);
}
console.log('All 32 tetrahedral probabilities agree with the directional formula.');
