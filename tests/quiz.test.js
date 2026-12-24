const test = require('node:test'), assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..');
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'quiz-data.js'), 'utf8'), ctx);
const Q = ctx.window.QUIZ;
const L = require('../quiz-logic.js');
const gen = Q.filter(q => !q.s), be = Q.filter(q => q.s === 'BE');

test('counts: 300 general + 10 Berlin', () => { assert.equal(gen.length, 300); assert.equal(be.length, 10); assert.equal(Q.length, 310); });
test('general numbers 1..300 unique, Berlin 1..10', () => {
  assert.deepEqual(gen.map(q => q.n), Array.from({ length: 300 }, (_, i) => i + 1));
  assert.deepEqual(be.map(q => q.n), Array.from({ length: 10 }, (_, i) => i + 1));
});
test('every question: 4 options (de+tr), exactly one valid answer index', () => {
  for (const q of Q) {
    const id = (q.s || 'G') + q.n;
    assert.ok(q.de && q.tr, id + ' text');
    assert.equal(q.ade.length, 4, id); assert.equal(q.atr.length, 4, id);
    assert.ok(Number.isInteger(q.c) && q.c >= 0 && q.c <= 3, id + ' answer');
    for (const o of q.ade.concat(q.atr)) assert.ok(typeof o === 'string' && o.trim().length > 0, id + ' empty option');
    assert.equal(new Set(q.ade).size, 4, id + ' duplicate de options');
    assert.ok(!/[□☐�]|Teil II/.test(JSON.stringify(q)), id + ' scrape junk');
  }
});
test('image files referenced exist', () => {
  for (const q of Q) for (const u of q.img || []) assert.ok(fs.existsSync(path.join(root, u)), u);
});
test('pick modes', () => {
  const r = L.pick(Q, 'r30'); assert.equal(r.length, 30); assert.equal(new Set(r.map(q => q.n)).size, 30); assert.ok(r.every(q => !q.s));
  const e = L.pick(Q, 'exam'); assert.equal(e.length, 33); assert.equal(e.filter(q => q.s === 'BE').length, 3); assert.equal(e.filter(q => !q.s).length, 30);
  assert.equal(L.pick(Q, 'all').length, 310);
  assert.throws(() => L.pick(Q, 'x'));
  assert.notDeepEqual(L.pick(Q, 'r30').map(q => q.n), L.pick(Q, 'r30').map(q => q.n));
});
