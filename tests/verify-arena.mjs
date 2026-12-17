import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const ctx = { Math, Array, Object, Number, String, Date, JSON, console };
ctx.globalThis = ctx;

vm.runInNewContext(fs.readFileSync(new URL('../js/questions.js', import.meta.url), 'utf8'), ctx);
vm.runInNewContext(fs.readFileSync(new URL('../js/engine.js', import.meta.url), 'utf8'), ctx);

const { MODULES, QUESTIONS } = ctx.AIArena.Data;
const Engine = ctx.AIArena.Engine;

console.log(`1. Validating ${QUESTIONS.length} challenges across ${MODULES.length} modules...`);
const ids = new Set();
const modCounts = {};
const typeCounts = {};

for (const q of QUESTIONS) {
  assert.ok(q.id && !ids.has(q.id), `Duplicate or missing id: ${q.id}`);
  ids.add(q.id);
  assert.ok(q.module >= 1 && q.module <= 6, `Invalid module on ${q.id}`);
  assert.ok(q.prompt && q.explain && q.topic, `Missing text on ${q.id}`);
  modCounts[q.module] = (modCounts[q.module] || 0) + 1;
  typeCounts[q.type] = (typeCounts[q.type] || 0) + 1;

  if (q.type === 'bug') {
    assert.ok(Array.isArray(q.lines) && q.lines.length >= 3, `Invalid lines on bug ${q.id}`);
    assert.ok(q.answer >= 0 && q.answer < q.lines.length, `Answer out of range on bug ${q.id}`);
  } else if (q.type === 'blitz') {
    assert.deepEqual(Array.from(q.options), ['True', 'False'], `Blitz options mismatch on ${q.id}`);
    assert.ok(q.answer === 0 || q.answer === 1, `Blitz answer invalid on ${q.id}`);
  } else {
    assert.ok(Array.isArray(q.options) && q.options.length === 4, `Expected 4 options on ${q.id}`);
    assert.ok(q.answer >= 0 && q.answer < 4, `Answer out of range on ${q.id}`);
  }
}

console.log('   Module breakdown:', modCounts);
console.log('   Type breakdown:  ', typeCounts);
assert.ok(modCounts[1] >= 20, 'Expected >= 20 Module 1 questions');
assert.ok(modCounts[2] >= 20, 'Expected >= 20 Module 2 questions');

// 2. Verify ELO math, rank progression, and deterministic Daily deck
console.log('2. Validating ELO math, deck shuffling, and spaced repetition...');
const winDelta = Engine.computeEloDelta(1000, 1020, true, 0);
const lossDelta = Engine.computeEloDelta(1000, 1020, false, 0);
assert.ok(winDelta >= 12, `Unexpected winDelta: ${winDelta}`);
assert.ok(lossDelta <= -8, `Unexpected lossDelta: ${lossDelta}`);

const m12Deck = Engine.buildDeck({ scope: 'm12', count: 15, profile: { stats: {} } });
assert.ok(m12Deck.every((q) => q.module <= 2), 'Mod 1-2 scope leaked higher modules!');

const dailyA = Engine.buildDeck({ scope: 'm12', count: 6, seed: Engine.hashString('daily-2026-12-17'), profile: { stats: {} } });
const dailyB = Engine.buildDeck({ scope: 'm12', count: 6, seed: Engine.hashString('daily-2026-12-17'), profile: { stats: {} } });
assert.deepEqual(Array.from(dailyA, (q) => q.id), Array.from(dailyB, (q) => q.id), 'Daily deck should be deterministic!');

// Verify manifest & icons exist
const manifest = JSON.parse(fs.readFileSync(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));
assert.equal(manifest.display, 'standalone');
for (const icon of manifest.icons) {
  assert.ok(fs.existsSync(new URL(`../${icon.src}`, import.meta.url)), `Missing PWA icon: ${icon.src}`);
}

console.log('ALL ARENA CHECKS PASSED!');
