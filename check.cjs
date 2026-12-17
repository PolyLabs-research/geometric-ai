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

// Verify the two sets with a separate connectivity and neighbour count.
const depths = c.stamps.map((set, i) => {
  assert.equal(set.length, 3);
  assert.equal(new Set(set.map(stamp => [...stamp].sort().join(','))).size, 3);
  const coverage = Array(25).fill(0);
  let horizontal = 0, vertical = 0;
  for (const stamp of set) {
    assert.equal(stamp.length, 5);
    assert.equal(new Set(stamp).size, 5);
    const seen = new Set([stamp[0]]);
    for (const p of seen) {
      assert(Number.isInteger(p) && p >= 0 && p < 25);
      coverage[p]++;
      for (const q of stamp) {
        const dx = Math.abs(p % 5 - q % 5);
        const dy = Math.abs(Math.floor(p / 5) - Math.floor(q / 5));
        if (dx + dy !== 1) continue;
        seen.add(q);
        if (p < q) { horizontal += dx; vertical += dy; }
      }
    }
    assert.equal(seen.size, 5);
  }
  const {h,v,layers} = c.describeStamps(set);
  assert.deepEqual([horizontal,vertical], [6, i ? 8 : 6]);
  assert.deepEqual([h,v], [horizontal,vertical]);
  assert.deepEqual(Array.from(layers, layer => layer.length), coverage);
  return coverage;
});
assert.deepEqual(depths[0], depths[1]);
assert.equal(depths[0].filter(Boolean).length, 13);
for (const a of [0,1]) for (const b of [0,1]) {
  const [first,second] = c.stampOdds(a,b);
  assert(Math.abs(first + second - 1) < 1e-12);
  assert(Math.abs(first - (a === b ? 0.9 : 0.1)) < 1e-12);
}
console.log('The two stamp sets match at all 25 depths. All four clue patterns give the expected odds.');

// Recalculate reported rates from counts pooled over the three fits.
// This checks the arithmetic in the report tables, without running training.
const {memoryRepair: repair, controller} = require('./counts.json');
const report = fs.readFileSync(path.join(__dirname, 'EXPERIMENTS.md'), 'utf8').replaceAll('**', '');
const pct = rate => (100 * rate).toFixed(2) + '%';
const count = n => n.toLocaleString('en-US');
function checkRow(...values) {
  const row = '| ' + values.join(' | ') + ' |';
  assert(report.split('\n').includes(row), 'Expected a row in EXPERIMENTS.md\n' + row);
}
for (const model of repair.models) {
  const repaired = model.repaired / (repair.incompleteDrawings * repair.fits);
  const stopped = 1 - model.falseAlarms / (repair.completeDrawings * repair.fits);
  assert(repaired >= 0 && repaired <= 1 && stopped >= 0 && stopped <= 1);
  checkRow(model.name, pct(repaired), pct(stopped), pct((repaired + stopped) / 2));
}
const recovered = repair.guidedOriginalRecoveries / (repair.drawingsMissingOriginal * repair.fits);
assert(report.includes('that specific set ' + pct(recovered)));
const [always, , paired] = controller.policies;
assert.equal(always.attempts, controller.fits * controller.nonemptyDrawings);
for (const policy of controller.policies) {
  assert(policy.additions <= policy.attempts && policy.attempts <= always.attempts);
  const kept = policy.additions / always.additions;
  checkRow(policy.name, count(policy.attempts), count(policy.additions), kept === 1 ? '100%' : pct(kept));
}
assert(report.includes('skipped ' + pct(1 - paired.attempts / always.attempts)));
assert(report.includes('missed ' + (always.additions - paired.additions) + ' obtainable additions'));
console.log('Study 10 and 11 tables agree with the aggregate repair and controller counts.');

// Study 15 capacity check. Each two-input Boolean table has four entries,
// so the two stages admit 16 × 16 possible pairs of tables per input order.
function bestScore(target, order) {
  const lookup = (table, a, b) => (table >> (2 * a + b)) & 1;
  let best = 0;
  for (let first = 0; first < 16; first++) {
    for (let second = 0; second < 16; second++) {
      let correct = 0;
      for (let pattern = 0; pattern < 8; pattern++) {
        const [a, b, c] = order.map(i => (pattern >> i) & 1);
        const bit = lookup(first, a, b);
        if (lookup(second, bit, c) === target(a, b, c)) correct++;
      }
      best = Math.max(best, correct);
    }
  }
  return best;
}
for (const order of [[0,1,2], [1,2,0], [2,0,1]]) {
  assert.equal(bestScore((a,b,c) => a ^ b ^ c, order), 8);
  assert.equal(bestScore((a,b,c) => Number(a+b+c >= 2), order), 7);
}
console.log('Two stages with one intermediate bit can solve parity on 8/8 settings and majority on at most 7/8.');
